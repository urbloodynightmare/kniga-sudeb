// Stored with the shared note so pin changes use the same revision/conflict checks.
const marker='<!--book-of-fates:pinned:v1-->';
export const notePinned=note=>String(note?.body||'').includes(marker);
export const noteContent=body=>String(body||'').split(marker).join('');
export const pinBody=(body,pinned)=> (pinned?marker:'')+noteContent(body);
export const orderedNotes=notes=>notes.filter(n=>!n.archived).slice().sort((a,b)=>Number(notePinned(b))-Number(notePinned(a)));
