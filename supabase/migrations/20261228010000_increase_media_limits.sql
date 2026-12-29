-- Aumenta los límites de almacenamiento para videos y fotos de calidad.
update storage.buckets
set
  file_size_limit = 524288000,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
where id = 'invitations';

insert into public.settings (key, value, updated_at)
values (
  'video_limits',
  jsonb_build_object(
    'cover', 1,
    'gallery', 3,
    'max_mb', 500,
    'max_duration_seconds', 180
  ),
  now()
)
on conflict (key) do update
set
  value = settings.value || jsonb_build_object(
    'max_mb', 500,
    'max_duration_seconds', 180
  ),
  updated_at = now();

insert into public.settings (key, value, updated_at)
values (
  'photo_limits',
  jsonb_build_object(
    'cover', 1,
    'gallery', 6,
    'closing', 1,
    'max_mb', 25
  ),
  now()
)
on conflict (key) do update
set
  value = settings.value || jsonb_build_object('max_mb', 25),
  updated_at = now();
