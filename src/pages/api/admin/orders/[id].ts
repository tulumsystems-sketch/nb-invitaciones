import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';

interface ReviewBody {
  action?: 'approve' | 'reject';
}

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const PATCH: APIRoute = async ({ params, request, locals }) => {
  const { user, isAdmin } = locals;
  const id = params.id?.trim();

  if (!user) {
    return json({ ok: false, error: 'Sesión no iniciada.' }, 401);
  }

  if (!isAdmin) {
    return json({ ok: false, error: 'No tenés permisos de administrador.' }, 403);
  }

  if (!id) {
    return json({ ok: false, error: 'Falta el ID de la orden.' }, 400);
  }

  let body: ReviewBody;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  if (body.action !== 'approve' && body.action !== 'reject') {
    return json({ ok: false, error: 'Acción inválida.' }, 400);
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json({ ok: false, error: 'No se pudo acceder a la base de datos.' }, 500);
  }

  const { data: order, error: orderError } = await admin
    .from('orders')
    .select('id, invitation_id, status')
    .eq('id', id)
    .maybeSingle();

  if (orderError || !order) {
    return json({ ok: false, error: 'Orden no encontrada.' }, 404);
  }

  if (order.status !== 'pending') {
    return json({ ok: false, error: 'Esta orden ya fue revisada.' }, 409);
  }

  const { data: invitation, error: invitationError } = await admin
    .from('invitations')
    .select('id, status')
    .eq('id', order.invitation_id)
    .maybeSingle();

  if (invitationError || !invitation) {
    return json({ ok: false, error: 'Invitación no encontrada.' }, 404);
  }

  const now = new Date().toISOString();
  const orderStatus = body.action === 'approve' ? 'paid' : 'rejected';

  const { error: updateOrderError } = await admin
    .from('orders')
    .update({
      status: orderStatus,
      confirmed_by: user.id,
      confirmed_at: now,
    })
    .eq('id', order.id)
    .eq('status', 'pending');

  if (updateOrderError) {
    console.error('[PATCH /api/admin/orders/[id]] Error orden:', updateOrderError.message);
    return json({ ok: false, error: 'No se pudo actualizar la orden.' }, 500);
  }

  const invitationStatus = invitation.status === 'pending_payment' ? 'draft' : invitation.status;
  const { error: updateInvitationError } = await admin
    .from('invitations')
    .update({ status: invitationStatus, updated_at: now })
    .eq('id', invitation.id);

  if (updateInvitationError) {
    console.error(
      '[PATCH /api/admin/orders/[id]] Error invitación:',
      updateInvitationError.message
    );
    return json(
      {
        ok: false,
        error: 'El pago se guardó, pero no se pudo actualizar el estado de la invitación.',
      },
      500
    );
  }

  return json({ ok: true, orderStatus, invitationStatus });
};
