import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import { generateReceptionToken } from '../../../../lib/guest-passes';

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export const POST: APIRoute = async ({ params, locals }) => {
  const { supabase, user, isAnonymous } = locals;
  const invitationId = params.id?.trim() || '';

  if (!user || isAnonymous) {
    return json({ ok: false, error: 'Sesión no válida.' }, 401);
  }

  if (!invitationId) {
    return json({ ok: false, error: 'Falta el ID de la invitación.' }, 400);
  }

  const { data: invitation, error: invitationError } = await supabase
    .from('invitations')
    .select('id')
    .eq('id', invitationId)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (invitationError) {
    console.error(
      '[POST /api/invitations/[id]/reception-token] Error buscando invitación:',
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
      { ok: false, error: 'La recepción no está disponible en este momento.' },
      500
    );
  }

  let lastError = '';

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const token = generateReceptionToken();
    const { data: updated, error: updateError } = await admin
      .from('invitations')
      .update({ reception_token: token })
      .eq('id', invitation.id)
      .select('reception_token')
      .single();

    if (!updateError && updated?.reception_token) {
      return json({ ok: true, receptionToken: updated.reception_token });
    }

    lastError = updateError?.message || 'No se pudo regenerar el token.';
    if (updateError?.code !== '23505') break;
  }

  console.error(
    '[POST /api/invitations/[id]/reception-token] Error:',
    lastError
  );
  return json(
    { ok: false, error: 'No pudimos regenerar el link de recepción.' },
    500
  );
};
