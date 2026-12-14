import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { showUpdates } from './updates';

declare global {
  interface Window {
    bookNative?: {
      shareJson: (name: string, value: unknown) => Promise<void>;
      checkUpdates: () => Promise<void>;
    };
  }
}

if (Capacitor.isNativePlatform()) {
  document.documentElement.dataset.platform = Capacitor.getPlatform();
  window.bookNative = {
    checkUpdates: showUpdates,
    async shareJson(name, value) {
      // Share only files in the app cache: no broad storage permission needed.
      const path = `exports/${Date.now()}-${name.replace(/[^\p{L}\p{N}._-]/gu, '_')}`;
      const { uri } = await Filesystem.writeFile({
        path, data: JSON.stringify(value, null, 2),
        directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true,
      });
      await Share.share({ title: 'Книга судеб', dialogTitle: 'Сохранить или отправить копию', files: [uri] });
    },
  };
  await App.addListener('backButton', () => {
    const event = new Event('book:native-back', { cancelable: true });
    if (window.dispatchEvent(event)) void App.minimizeApp();
  });
  await App.addListener('appStateChange', ({ isActive }) => {
    window.dispatchEvent(new Event(isActive ? 'book:native-resume' : 'book:native-pause'));
  });
}

// Boot only after the native bridge and Android back handler are ready.
await import('../app/app.js');
