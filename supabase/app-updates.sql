-- Run once as the project owner. Clients can read; no client write policy is created.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('app-updates','app-updates',true,209715200,array['application/vnd.android.package-archive','application/json'])
on conflict(id) do nothing;
