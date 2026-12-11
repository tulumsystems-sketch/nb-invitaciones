import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../../lib/supabase-admin';
import {
  normalizeGuestName,
  normalizeGuestNotes,
  normalizeMaxGuests,
} from '../../../../../lib/guest-passes';

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function getOwnedInvitation(
  supabase: App.Locals['supabase'],
  userId: string,
  invitationId: string
) {
  const { data, error } = await supabase
    .from('invitations')
    .select('id, slug')
    .eq('id', invitationId)
    .eq('owner_id', userId)
    .maybeSingle();

  return { invitation: data, error };
}

async function getGuest(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  invitationId: string,
  guestId: string
) {
  const { data, error } = await admin
    .from('invitation_guests')
    .select(
      'id, invitation_id, guest_name, max_guests, checked_in_count, invite_code, notes, checked_in_at, created_at'
    )
    .eq('id', guestId)
    .eq('invitation_id', invitationId)
    .maybeSingle();

  return { guest: data, error };
}

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const { supabase, user, isAnonymous } = locals;
  const invitationId = params.id?.trim() || '';
  const guestId = params.guestId?.trim() || '';

  if (!user || isAnonymous) {
    return json({ ok: false, error: 'Sesión no válida.' }, 401);
  }

  if (!invitationId || !guestId) {
    return json({ ok: false, error: 'Faltan datos del pase.' }, 400);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const { invitation, error: invitationError } = await getOwnedInvitation(
    supabase,
    user.id,
    invitationId
  );

  if (invitationError || !invitation) {
    return json(
      { ok: false, error: 'Invitación no encontrada o sin permisos.' },
      404
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json(
      { ok: false, error: 'La gestión de invitados no está disponible.' },
      500
    );
  }

  const { guest, error: guestError } = await getGuest(
    admin,
    invitation.id,
    guestId
  );

  if (guestError || !guest) {
    return json({ ok: false, error: 'Pase no encontrado.' }, 404);
  }

  const guestName =
    body.guestName === undefined
      ? guest.guest_name
      : normalizeGuestName(body.guestName);
  const maxGuests =
    body.maxGuests === undefined
      ? guest.max_guests
      : normalizeMaxGuests(body.maxGuests);
  const notes =
    body.notes === undefined ? guest.notes : normalizeGuestNotes(body.notes);

  if (guestName.length < 2) {
    return json(
      { ok: false, error: 'Ingresá un nombre o familia válida.' },
      400
    );
  }

  if (!maxGuests) {
    return json(
      { ok: false, error: 'Los cupos deben ser un número entre 1 y 50.' },
      400
    );
  }

  if (maxGuests < guest.checked_in_count) {
    return json(
      {
        ok: false,
        error:
          'No podés reducir el cupo por debajo de las personas que ya ingresaron.',
      },
      409
    );
  }

  const { data: updated, error: updateError } = await admin
    .from('invitation_guests')
    .update({
      guest_name: guestName,
      max_guests: maxGuests,
      notes,
    })
    .eq('id', guest.id)
    .eq('invitation_id', invitation.id)
    .select(
      'id, guest_name, max_guests, checked_in_count, invite_code, notes, checked_in_at, created_at'
    )
    .single();

  if (updateError || !updated) {
    console.error(
      '[PATCH /api/invitations/[id]/guests/[guestId]] Error:',
      updateError?.message
    );
    return json({ ok: false, error: 'No pudimos actualizar el pase.' }, 500);
  }

  return json({ ok: true, guest: updated });
};

export const DELETE: APIRoute = async ({ params, locals }) => {
  const { supabase, user, isAnonymous } = locals;
  const invitationId = params.id?.trim() || '';
  const guestId = params.guestId?.trim() || '';

  if (!user || isAnonymous) {
    return json({ ok: false, error: 'Sesión no válida.' }, 401);
  }

  if (!invitationId || !guestId) {
    return json({ ok: false, error: 'Faltan datos del pase.' }, 400);
  }

  const { invitation, error: invitationError } = await getOwnedInvitation(
    supabase,
    user.id,
    invitationId
  );

  if (invitationError || !invitation) {
    return json(
      { ok: false, error: 'Invitación no encontrada o sin permisos.' },
      404
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json(
      { ok: false, error: 'La gestión de invitados no está disponible.' },
      500
    );
  }

  const { error: deleteError } = await admin
    .from('invitation_guests')
    .delete()
    .eq('id', guestId)
    .eq('invitation_id', invitation.id);

  if (deleteError) {
    console.error(
      '[DELETE /api/invitations/[id]/guests/[guestId]] Error:',
      deleteError.message
    );
    return json({ ok: false, error: 'No pudimos borrar el pase.' }, 500);
  }

  return json({ ok: true, deletedId: guestId });
};
