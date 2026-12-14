package ru.knigasudeb.app;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AppUpdates")
public class AppUpdatesPlugin extends Plugin {
    private final AtomicBoolean busy = new AtomicBoolean(false);

    @PluginMethod
    public void install(PluginCall call) {
        String url = call.getString("url", "");
        String checksum = call.getString("sha256", "");
        Uri uri = Uri.parse(url);
        if (!"https".equals(uri.getScheme()) || !"gidoxqnmukizxugemrog.supabase.co".equals(uri.getHost()) ||
            !uri.getPath().startsWith("/storage/v1/object/public/app-updates/") || !checksum.matches("[a-fA-F0-9]{64}")) {
            call.reject("Некорректный адрес обновления"); return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())));
            JSObject result = new JSObject(); result.put("permissionRequired", true); call.resolve(result); return;
        }
        if (!busy.compareAndSet(false, true)) { call.reject("Обновление уже загружается"); return; }
        getBridge().execute(() -> {
            HttpURLConnection connection = null;
            File apk = null;
            try {
                File dir = new File(getContext().getCacheDir(), "updates");
                if (!dir.exists() && !dir.mkdirs()) throw new IOException("Не удалось создать папку загрузки");
                apk = new File(dir, "update.apk");
                connection = (HttpURLConnection) new URL(url).openConnection();
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(20000); connection.setReadTimeout(60000);
                if (connection.getResponseCode() != 200) throw new IOException("Не удалось скачать обновление");
                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                long total = 0;
                try (InputStream input = connection.getInputStream(); OutputStream output = new FileOutputStream(apk)) {
                    byte[] buffer = new byte[65536]; int read;
                    while ((read = input.read(buffer)) != -1) {
                        total += read;
                        if (total > 200L * 1024 * 1024) throw new IOException("Слишком большой пакет обновления");
                        digest.update(buffer, 0, read); output.write(buffer, 0, read);
                    }
                }
                StringBuilder hex = new StringBuilder();
                for (byte b : digest.digest()) hex.append(String.format("%02x", b));
                if (!hex.toString().equalsIgnoreCase(checksum)) throw new IOException("Проверка целостности APK не пройдена");
                PackageManager pm = getContext().getPackageManager();
                @SuppressWarnings("deprecation")
                int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
                PackageInfo installed = pm.getPackageInfo(getContext().getPackageName(), flags);
                PackageInfo candidate = pm.getPackageArchiveInfo(apk.getAbsolutePath(), flags);
                if (candidate == null || !installed.packageName.equals(candidate.packageName)) throw new IOException("APK другого приложения");
                if (version(candidate) <= version(installed)) throw new IOException("Эта версия уже установлена или устарела");
                if (!Arrays.equals(signatures(installed), signatures(candidate))) throw new IOException("Подпись APK не совпадает с установленным приложением");
                Uri apkUri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent intent = new Intent(Intent.ACTION_VIEW).setDataAndType(apkUri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().runOnUiThread(() -> {
                    try { getContext().startActivity(intent); call.resolve(new JSObject()); }
                    catch (Exception e) { call.reject("Не удалось открыть установщик Android", e); }
                });
            } catch (Exception e) {
                if (apk != null) apk.delete();
                call.reject(e.getMessage(), e);
            } finally {
                if (connection != null) connection.disconnect();
                busy.set(false);
            }
        });
    }
    private long version(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }
    @SuppressWarnings("deprecation")
    private Signature[] signatures(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 && info.signingInfo != null ? info.signingInfo.getApkContentsSigners() : info.signatures;
    }
}
