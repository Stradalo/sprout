-- Public bucket for images embedded in lesson content.
--
-- Run this in the Supabase SQL editor. Re-runnable.
--
-- Public on purpose: lesson content stores a plain markdown image url, and a
-- signed url would expire and break every lesson that used it. So the trade-off
-- is deliberate — anyone holding the url can open the image. Diagrams and
-- graphs only; nothing private belongs here.
--
-- No svg in the list: an svg served from our own domain can carry script.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'lesson-images',
    'lesson-images',
    true,
    10485760, -- 10 МБ
    array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Only a teacher writes here, and only inside the folder named after their own
-- id. Reading is public, so it needs no policy.
drop policy if exists sprout_lesson_images_insert_teacher on storage.objects;

create policy sprout_lesson_images_insert_teacher
on storage.objects
for insert
to authenticated
with check (
    bucket_id = 'lesson-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid()) and p.role = 'teacher'
    )
);

drop policy if exists sprout_lesson_images_delete_teacher on storage.objects;

create policy sprout_lesson_images_delete_teacher
on storage.objects
for delete
to authenticated
using (
    bucket_id = 'lesson-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid()) and p.role = 'teacher'
    )
);
