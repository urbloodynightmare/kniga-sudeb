export const UPDATE_BASE='https://gidoxqnmukizxugemrog.supabase.co/storage/v1/object/public/app-updates/';
export function validateRelease(value){
 if(!value||!Number.isSafeInteger(value.versionCode)||value.versionCode<1||typeof value.versionName!=='string'||value.versionName.length>80||!/^\d+\.\d+\.\d+$/.test(value.versionName)||!/^[a-f0-9]{64}$/i.test(value.sha256||''))throw Error('Некорректное описание обновления');
 const url=new URL(value.url);
 if(!url.href.startsWith(UPDATE_BASE)||url.username||url.password||url.search||url.hash||!url.pathname.endsWith('.apk'))throw Error('Недопустимый адрес APK');
 return {versionCode:value.versionCode,versionName:value.versionName,url:url.href,sha256:value.sha256,notes:String(value.notes||'').slice(0,4000)};
}
