import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase-admin';
import { isRsvpClosed, normalizeInvitationData } from '../../lib/invitation-data';

interface RsvpBody {
  slug?: string;
  guestName?: string;
  attending?: boolean;
  confirmedCount?: number;
  message?: string;
}

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return json({ ok: false, error: 'La confirmación no está disponible en este momento.' }, 500);
  }

  let body: RsvpBody;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  const guestName = typeof body.guestName === 'string' ? body.guestName.trim() : '';
  const attending = body.attending;
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 800) : '';

  if (!slug) {
    return json({ ok: false, error: 'Falta identificar la invitación.' }, 400);
  }

  if (guestName.length < 2 || guestName.length > 120) {
    return json({ ok: false, error: 'Ingresá un nombre válido (entre 2 y 120 caracteres).' }, 400);
  }

  if (typeof attending !== 'boolean') {
    return json({ ok: false, error: 'Indicá si vas a asistir.' }, 400);
  }

  const requestedCount = Number(body.confirmedCount);
  const confirmedCount = attending
    ? Math.min(20, Math.max(1, Number.isFinite(requestedCount) ? Math.trunc(requestedCount) : 1))
    : 0;

  const { data: invitation, error: invitationError } = await admin
    .from('invitations')
    .select('id, status, expires_at, event_type, data')
    .eq('slug', slug)
    .maybeSingle();

  if (invitationError) {
    console.error('[POST /api/rsvp] Error buscando invitación:', invitationError.message);
    return json({ ok: false, error: 'No pudimos validar la invitación.' }, 500);
  }

  if (!invitation || invitation.status !== 'published') {
    return json({ ok: false, error: 'Esta invitación no está disponible.' }, 404);
  }

  if (invitation.expires_at && new Date(invitation.expires_at).getTime() < Date.now()) {
    return json({ ok: false, error: 'Esta invitación ya expiró.' }, 410);
  }

  const content = normalizeInvitationData(invitation.data, invitation.event_type);
  if (isRsvpClosed(content.rsvp_deadline)) {
    return json({ ok: false, error: 'El plazo para confirmar asistencia ya cerró.' }, 403);
  }

  const { data: created, error: insertError } = await admin
    .from('rsvps')
    .insert({
      invitation_id: invitation.id,
      guest_name: guestName,
      attending,
      confirmed_count: confirmedCount,
      message: message || null,
    })
    .select('id')
    .single();

  if (insertError || !created) {
    console.error('[POST /api/rsvp] Error insertando RSVP:', insertError?.message);
    return json(
      { ok: false, error: 'No pudimos guardar tu confirmación. Intentá de nuevo.' },
      500
    );
  }

  return json({ ok: true, rsvpId: created.id });
};
