-- Impide que usuarios normales (incluidos invitados anónimos) puedan publicar
-- invitaciones, extender su vigencia o asociar códigos/pagos sin pasar por la API.
-- El service role y los administradores siguen pudiendo actualizar estos campos.

create or replace function public.prevent_unauthorized_invitation_publication_changes()
returns trigger
language plpgsql
security invoker
set search_path = public, auth
as $$
declare
  is_privileged boolean :=
    auth.role() = 'service_role'
    or current_user in ('postgres', 'supabase_admin', 'service_role')
    or public.is_admin();
begin
  if is_privileged then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status is distinct from 'draft'
      or new.published_at is not null
      or new.expires_at is not null
      or new.code_id is not null
      or new.partner_id is not null
      or new.courtesy_venue_name is not null
    then
      raise exception
        'No autorizado a definir campos de publicación o pago al crear una invitación'
        using errcode = '42501';
    end if;

    return new;
  end if;

  if new.owner_id is distinct from old.owner_id
    or new.slug is distinct from old.slug
    or new.status is distinct from old.status
    or new.published_at is distinct from old.published_at
    or new.expires_at is distinct from old.expires_at
    or new.code_id is distinct from old.code_id
    or new.partner_id is distinct from old.partner_id
    or new.courtesy_venue_name is distinct from old.courtesy_venue_name
  then
    raise exception
      'No autorizado a modificar campos de publicación o pago de la invitación'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_unauthorized_invitation_publication_changes
  on public.invitations;

create trigger prevent_unauthorized_invitation_publication_changes
  before insert or update on public.invitations
  for each row
  execute function public.prevent_unauthorized_invitation_publication_changes();

-- Consolida policies equivalentes para evitar evaluaciones duplicadas.
-- Se mantienen las policies de `authenticated` para owner_id = auth.uid().
drop policy if exists owner_insert_invitations on public.invitations;
drop policy if exists owner_select_invitations on public.invitations;
drop policy if exists owner_update_invitations on public.invitations;

-- `owner_own_profile` (ALL) ya cubre lectura y actualización del perfil propio.
drop policy if exists "Permitir actualización de perfiles propios" on public.profiles;
drop policy if exists "Permitir lectura de perfiles propios" on public.profiles;
