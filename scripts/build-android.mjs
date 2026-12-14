import { existsSync, readdirSync, mkdirSync, mkdtempSync, cpSync, symlinkSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import {createHash} from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const win = process.platform === 'win32';
const javaBinary = win ? 'bin/java.exe' : 'bin/java';
const tools = path.join(root, 'tmp/android-tools');
const candidates = existsSync(tools) ? readdirSync(tools).map(n => path.join(tools, n)) : [];
const javaHome = [process.env.JAVA_HOME, ...candidates].find(p => p && existsSync(path.join(p, javaBinary)));
if (!javaHome) throw new Error('Set JAVA_HOME to JDK 21 before building Android.');
const sdkRoot = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || [
  path.join(process.env.LOCALAPPDATA || '', 'Android/Sdk'), 'D:/Android/Sdk',
].find(p => existsSync(path.join(p, 'platforms')));
if (!sdkRoot) throw new Error('Set ANDROID_HOME to your Android SDK before building.');
let android = path.join(root, 'android');
if (win && /[^\x00-\x7f]/.test(root)) {
  // AAPT2 on Windows can lose library resources under non-ASCII project paths.
  // Stage build inputs only; all editable sources stay in the shared checkout.
  const stage = mkdtempSync(path.join(os.tmpdir(), 'kniga-sudeb-android-'));
  if (/[^\x00-\x7f]/.test(stage)) throw new Error('Set TEMP to a directory with an ASCII path for Android builds.');
  const target = path.join(stage, 'android');
  cpSync(android, target, {
    recursive: true,
    filter: source => !['build', '.gradle', '.idea', 'local.properties'].includes(path.basename(source)),
  });
  symlinkSync(path.join(root, 'node_modules'), path.join(stage, 'node_modules'), 'junction');
  android = target;
  console.log(`Android build directory: ${android}`);
}
writeFileSync(path.join(android, 'local.properties'), `sdk.dir=${sdkRoot.replaceAll('\\', '/')}\n`);
const env = { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdkRoot };
const result = spawnSync(win ? 'cmd.exe' : './gradlew',
  win ? ['/d', '/s', '/c', 'gradlew.bat :app:assembleDebug --console=plain'] : [':app:assembleDebug', '--console=plain'],
  { cwd: android, env, stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);
mkdirSync(path.join(root, 'releases'), { recursive: true });
const apk = path.join(root, 'releases/kniga-sudeb-debug.apk');
copyFileSync(path.join(android, 'app/build/outputs/apk/debug/app-debug.apk'), apk);
const metadata=JSON.parse(readFileSync(path.join(android,'app/build/outputs/apk/debug/output-metadata.json'),'utf8'));
metadata.sha256=createHash('sha256').update(readFileSync(apk)).digest('hex');
writeFileSync(path.join(root,'releases/apk-metadata.json'),JSON.stringify(metadata,null,2));
console.log(`APK ready: ${apk}`);
