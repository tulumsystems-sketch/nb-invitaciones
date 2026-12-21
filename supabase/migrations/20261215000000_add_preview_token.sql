alter table public.invitations
  add column if not exists preview_token text;

create unique index if not exists invitations_preview_token_key
  on public.invitations (preview_token)
  where preview_token is not null;

comment on column public.invitations.preview_token is
  'Token privado y revocable para compartir una vista previa de la invitación.';
