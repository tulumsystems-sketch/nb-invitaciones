import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import { normalizeVenueName } from '../../../../lib/codes';
import { PAYMENT_PROOF_BUCKET } from '../../../../lib/payments';

interface CodeBody {
  code?: string;
}

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ params, request, locals }) => {
  const { supabase, user, isAnonymous } = locals;
  const id = params.id?.trim();

  if (!user || isAnonymous) {
    return json({ ok: false, error: 'Sesión no iniciada.' }, 401);
  }

  if (!id) {
    return json({ ok: false, error: 'Falta el ID de la invitación.' }, 400);
  }

  let body: CodeBody;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (code.length < 2 || code.length > 64) {
    return json({ ok: false, error: 'Ingresá un código válido.' }, 400);
  }

  const { data: invitation, error: invitationError } = await supabase
    .from('invitations')
    .select('id, owner_id, status, code_id')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (invitationError || !invitation) {
    return json(
      { ok: false, error: 'Invitación no encontrada o sin permisos.' },
      404
    );
  }

  if (
    invitation.status !== 'draft' &&
    invitation.status !== 'pending_payment'
  ) {
    return json(
      {
        ok: false,
        error: 'Esta invitación no admite un código en su estado actual.',
      },
      409
    );
  }

  if (invitation.code_id) {
    return json(
      { ok: false, error: 'Esta invitación ya tiene un código aplicado.' },
      409
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json(
      { ok: false, error: 'La validación de códigos no está disponible.' },
      500
    );
  }

  const { data: paidOrder } = await admin
    .from('orders')
    .select('id')
    .eq('invitation_id', invitation.id)
    .eq('status', 'paid')
    .limit(1)
    .maybeSingle();

  if (paidOrder) {
    return json(
      { ok: false, error: 'Esta invitación ya tiene un pago aprobado.' },
      409
    );
  }

  const { data: codeRow, error: codeError } = await admin
    .from('codes')
    .select('id, code, status, invitation_id, venue_name')
    .ilike('code', code)
    .limit(1)
    .maybeSingle();

  if (codeError) {
    console.error(
      '[POST invitation code] Error buscando código:',
      codeError.message
    );
    return json({ ok: false, error: 'No se pudo validar el código.' }, 500);
  }

  if (!codeRow) {
    return json({ ok: false, error: 'El código no existe.' }, 404);
  }

  if (codeRow.status === 'void') {
    return json({ ok: false, error: 'Este código ya no es válido.' }, 400);
  }

  if (codeRow.status === 'used' && codeRow.invitation_id !== invitation.id) {
    return json(
      { ok: false, error: 'Este código ya fue utilizado en otra invitación.' },
      409
    );
  }

  const now = new Date().toISOString();
  let codeIsValid =
    codeRow.status === 'used' && codeRow.invitation_id === invitation.id;
  let claimedNow = false;

  if (codeRow.status === 'unused') {
    const { data: claimedCode, error: claimError } = await admin
      .from('codes')
      .update({ status: 'used', invitation_id: invitation.id, used_at: now })
      .eq('id', codeRow.id)
      .eq('status', 'unused')
      .select('id')
      .maybeSingle();

    if (claimError) {
      console.error(
        '[POST invitation code] Error usando código:',
        claimError.message
      );
      return json({ ok: false, error: 'No se pudo aplicar el código.' }, 500);
    }

    if (claimedCode) {
      codeIsValid = true;
      claimedNow = true;
    } else {
      const { data: currentCode } = await admin
        .from('codes')
        .select('id, status, invitation_id')
        .eq('id', codeRow.id)
        .maybeSingle();
      codeIsValid = Boolean(
        currentCode &&
        currentCode.status === 'used' &&
        currentCode.invitation_id === invitation.id
      );
    }
  }

  if (!codeIsValid) {
    return json({ ok: false, error: 'Este código no está disponible.' }, 409);
  }

  const nextStatus =
    invitation.status === 'pending_payment' ? 'draft' : invitation.status;
  const courtesyVenueName = normalizeVenueName(codeRow.venue_name);
  const { error: updateInvitationError } = await admin
    .from('invitations')
    .update({
      code_id: codeRow.id,
      status: nextStatus,
      courtesy_venue_name: courtesyVenueName || null,
      updated_at: now,
    })
    .eq('id', invitation.id);

  if (updateInvitationError) {
    console.error(
      '[POST invitation code] Error actualizando invitación:',
      updateInvitationError.message
    );

    if (claimedNow) {
      const { error: rollbackError } = await admin
        .from('codes')
        .update({ status: 'unused', invitation_id: null, used_at: null })
        .eq('id', codeRow.id)
        .eq('invitation_id', invitation.id);

      if (rollbackError) {
        console.error(
          '[POST invitation code] Error revirtiendo código:',
          rollbackError.message
        );
      }
    }

    return json({ ok: false, error: 'No se pudo aplicar el código.' }, 500);
  }

  const { data: pendingOrders } = await admin
    .from('orders')
    .select('id, reference')
    .eq('invitation_id', invitation.id)
    .eq('status', 'pending');

  if (pendingOrders && pendingOrders.length > 0) {
    const proofPaths = pendingOrders
      .map((order) => order.reference)
      .filter(
        (reference): reference is string =>
          typeof reference === 'string' &&
          Boolean(reference) &&
          !reference.startsWith('http')
      );

    if (proofPaths.length > 0) {
      await admin.storage.from(PAYMENT_PROOF_BUCKET).remove(proofPaths);
    }

    await admin
      .from('orders')
      .delete()
      .in(
        'id',
        pendingOrders.map((order) => order.id)
      );
  }

  const { data: existingCodeOrder } = await admin
    .from('orders')
    .select('id')
    .eq('invitation_id', invitation.id)
    .eq('method', 'code')
    .limit(1)
    .maybeSingle();

  if (existingCodeOrder) {
    await admin
      .from('orders')
      .update({ status: 'paid', code_id: codeRow.id, confirmed_at: now })
      .eq('id', existingCodeOrder.id);
  } else {
    const { error: codeOrderError } = await admin.from('orders').insert({
      invitation_id: invitation.id,
      method: 'code',
      amount: 0,
      status: 'paid',
      code_id: codeRow.id,
      confirmed_at: now,
    });

    if (codeOrderError) {
      console.error(
        '[POST invitation code] Error creando orden:',
        codeOrderError.message
      );
    }
  }

  return json({ ok: true, code: codeRow.code });
};
