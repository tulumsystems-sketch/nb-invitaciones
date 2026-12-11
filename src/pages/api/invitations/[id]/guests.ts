import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import {
  generateInviteCode,
  generateReceptionToken,
  normalizeGuestName,
  normalizeGuestNotes,
  normalizeMaxGuests,
} from '../../../../lib/guest-passes';

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export const POST: APIRoute = async ({ params, request, locals }) => {
  const { supabase, user, isAnonymous } = locals;
  const invitationId = params.id?.trim() || '';

  if (!user || isAnonymous) {
    return json({ ok: false, error: 'Sesión no válida.' }, 401);
  }

  if (!invitationId) {
    return json({ ok: false, error: 'Falta el ID de la invitación.' }, 400);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const guestName = normalizeGuestName(body.guestName);
  const maxGuests = normalizeMaxGuests(body.maxGuests);
  const notes = normalizeGuestNotes(body.notes);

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

  const { data: invitation, error: invitationError } = await supabase
    .from('invitations')
    .select('id, slug, reception_token')
    .eq('id', invitationId)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (invitationError) {
    console.error(
      '[POST /api/invitations/[id]/guests] Error buscando invitación:',
      invitationError.message
    );
    return json({ ok: false, error: 'No pudimos validar la invitación.' }, 500);
  }

  if (!invitation) {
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

  let receptionToken =
    typeof invitation.reception_token === 'string'
      ? invitation.reception_token
      : '';

  if (!receptionToken) {
    for (let attempt = 0; attempt < 3 && !receptionToken; attempt += 1) {
      const candidate = generateReceptionToken();
      const { data: updated, error: tokenError } = await admin
        .from('invitations')
        .update({ reception_token: candidate })
        .eq('id', invitation.id)
        .is('reception_token', null)
        .select('reception_token')
        .maybeSingle();

      if (!tokenError && updated?.reception_token) {
        receptionToken = updated.reception_token;
        break;
      }

      const { data: current } = await admin
        .from('invitations')
        .select('reception_token')
        .eq('id', invitation.id)
        .maybeSingle();
      if (typeof current?.reception_token === 'string') {
        receptionToken = current.reception_token;
      }
    }
  }

  let created: {
    id: string;
    guest_name: string;
    max_guests: number;
    checked_in_count: number;
    invite_code: string;
    notes: string | null;
    checked_in_at: string | null;
    created_at: string;
  } | null = null;
  let lastError = '';

  for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
    const inviteCode = generateInviteCode();
    const { data, error } = await admin
      .from('invitation_guests')
      .insert({
        invitation_id: invitation.id,
        guest_name: guestName,
        max_guests: maxGuests,
        checked_in_count: 0,
        invite_code: inviteCode,
        notes,
      })
      .select(
        'id, guest_name, max_guests, checked_in_count, invite_code, notes, checked_in_at, created_at'
      )
      .single();

    if (!error && data) {
      created = data;
      break;
    }

    lastError = error?.message || 'No se pudo crear el pase.';
    if (error?.code !== '23505') break;
  }

  if (!created) {
    console.error(
      '[POST /api/invitations/[id]/guests] Error creando invitado:',
      lastError
    );
    return json(
      { ok: false, error: 'No pudimos crear el pase. Intentá de nuevo.' },
      500
    );
  }

  return json(
    {
      ok: true,
      guest: created,
      receptionToken,
      passPath: `/i/${invitation.slug}?p=${created.invite_code}`,
    },
    201
  );
};
