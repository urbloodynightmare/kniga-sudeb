import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {cloudConfig} from '../app/cloud-config.js';
import {UPDATE_BASE,validateRelease} from '../app/update-manifest.js';

const apk=await readFile('releases/kniga-sudeb-debug.apk');
const gradle=await readFile('android/app/build.gradle','utf8');
const versionCode=Number(gradle.match(/versionCode\s+(\d+)/)?.[1]);
const versionName=gradle.match(/versionName\s+"([^"]+)"/)?.[1];
const metadata=JSON.parse(await readFile('releases/apk-metadata.json','utf8'));
if(metadata.elements?.[0]?.versionCode!==versionCode||metadata.sha256!==createHash('sha256').update(apk).digest('hex'))throw Error('APK does not match the current version. Run pnpm android:apk first.');
const name=`android/${versionCode}/kniga-sudeb-${versionName}.apk`;
const manifest=validateRelease({versionCode,versionName,url:UPDATE_BASE+name,sha256:createHash('sha256').update(apk).digest('hex'),notes:process.env.RELEASE_NOTES||'Улучшения и исправления Книги судеб.'});
await mkdir('releases',{recursive:true});
await writeFile('releases/latest.json',JSON.stringify(manifest,null,2)+'\n');
if(process.argv.includes('--prepare-only')){
 console.log('Prepared releases/latest.json. Upload the APK to '+name+' before publishing latest.json.');
 process.exit(0);
}
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!key)throw Error('Set SUPABASE_SERVICE_ROLE_KEY in the publishing environment only. Never put it in app/cloud-config.js. Or use --prepare-only and upload from the dashboard.');
const client=createClient(cloudConfig.url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const latest=await fetch(UPDATE_BASE+'latest.json?t='+Date.now());
if(latest.ok&&validateRelease(await latest.json()).versionCode>=versionCode)throw Error('Increase Android versionCode before publishing a new release.');
if(!latest.ok&&latest.status!==404&&latest.status!==400)throw Error('Could not inspect current release. Publication stopped.');
const {error:apkError}=await client.storage.from('app-updates').upload(name,apk,{contentType:'application/vnd.android.package-archive',cacheControl:'31536000',upsert:false});
if(apkError)throw apkError;
// Publish the pointer only after the APK is durably uploaded.
const {error}=await client.storage.from('app-updates').upload('latest.json',JSON.stringify(manifest),{contentType:'application/json',cacheControl:'0',upsert:true});
if(error)throw error;
console.log('Published Android release '+versionName+' ('+versionCode+').');
