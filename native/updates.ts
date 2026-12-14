import { registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { UPDATE_BASE, validateRelease } from '../app/update-manifest.js';
const installer=registerPlugin<{install(options:{url:string;sha256:string}):Promise<{permissionRequired?:boolean}>}>('AppUpdates');
export async function showUpdates(){
 const dialog=document.querySelector<HTMLDialogElement>('#dialog');
 if(!dialog)return;
 dialog.innerHTML='<div class="dialog-header"><h2>Обновления приложения</h2><button class="close" data-action="close" aria-label="Закрыть">×</button></div><div class="dialog-body"><p role="status" id="update-status">Проверяем обновления…</p><p id="update-notes"></p><button class="button primary" id="update-install" hidden>Скачать и установить</button></div>';
 if(!dialog.open)dialog.showModal();
 const status=dialog.querySelector<HTMLElement>('#update-status')!;
 const notes=dialog.querySelector<HTMLElement>('#update-notes')!;
 const button=dialog.querySelector<HTMLButtonElement>('#update-install')!;
 try{
  const info=await App.getInfo();
  const response=await fetch(UPDATE_BASE+'latest.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(response.status===404){status.textContent=`Установлена версия ${info.version}. Канал обновлений ещё не опубликован.`;return;}
  if(!response.ok)throw Error('Хранилище обновлений недоступно');
  const release=validateRelease(await response.json());
  if(release.versionCode<=Number(info.build)){status.textContent=`Установлена актуальная версия ${info.version}.`;return;}
  status.textContent=`Доступна версия ${release.versionName}. Установлена ${info.version}.`;
  notes.textContent=release.notes;button.hidden=false;
  button.onclick=async()=>{
   button.disabled=true;status.textContent='Загружаем APK и проверяем подпись. Затем Android предложит установить обновление.';
   try{const result=await installer.install({url:release.url,sha256:release.sha256});status.textContent=result.permissionRequired?'Разрешите установку из этого приложения в настройках Android, вернитесь и снова нажмите «Скачать и установить».':'Подтвердите обновление в установщике Android. Данные приложения сохранятся.';}
   catch(error){status.textContent=error instanceof Error?error.message:'Не удалось установить обновление. Повторите попытку.';}
   finally{button.disabled=false;}
  };
 }catch(error){status.textContent=error instanceof Error?error.message:'Не удалось проверить обновления. Проверьте подключение.';}
}
