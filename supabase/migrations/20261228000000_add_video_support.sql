-- Habilita videos en el bucket de invitaciones y define límites por defecto.
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'invitations',
  'invitations',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into public.settings (key, value, updated_at)
values (
  'video_limits',
  jsonb_build_object(
    'cover', 1,
    'gallery', 3,
    'max_mb', 50,
    'max_duration_seconds', 60
  ),
  now()
)
on conflict (key) do nothing;
