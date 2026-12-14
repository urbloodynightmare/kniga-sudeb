import test from 'node:test';
import assert from 'node:assert/strict';
import {UPDATE_BASE,validateRelease} from '../app/update-manifest.js';
const release={versionCode:3,versionName:'1.2.0',url:UPDATE_BASE+'android/3/app.apk',sha256:'a'.repeat(64)};
test('release metadata accepts a versioned APK on the configured Supabase project',()=>{
 assert.equal(validateRelease(release).versionCode,3);
 for(const patch of [{versionCode:-1},{versionCode:2.5},{sha256:'bad'},{url:'http://evil.test/app.apk'},{url:UPDATE_BASE+'../../other/app.apk'},{url:UPDATE_BASE+'app.apk?redirect=evil'},{versionName:'<script>'}])assert.throws(()=>validateRelease({...release,...patch}));
});
