import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import { normalizeCheckedInCount } from '../../../../lib/guest-passes';

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function getTotals(
  admin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  invitationId: string
) {
  const { data } = await admin
    .from('invitation_guests')
    .select('max_guests, checked_in_count')
    .eq('invitation_id', invitationId);

  return (data ?? []).reduce(
    (totals, guest) => {
      totals.maxGuests += Number(guest.max_guests) || 0;
      totals.checkedIn += Number(guest.checked_in_count) || 0;
      totals.passes += 1;
      return totals;
    },
    { maxGuests: 0, checkedIn: 0, passes: 0 }
  );
}

export const POST: APIRoute = async ({ params, request }) => {
  const token = params.token?.trim() || '';

  if (!token) {
    return json({ ok: false, error: 'Link de recepción inválido.' }, 404);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const guestId = typeof body.guestId === 'string' ? body.guestId.trim() : '';
  if (!guestId) {
    return json({ ok: false, error: 'Falta identificar el pase.' }, 400);
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json(
      { ok: false, error: 'La recepción no está disponible en este momento.' },
      500
    );
  }

  const { data: invitation, error: invitationError } = await admin
    .from('invitations')
    .select('id')
    .eq('reception_token', token)
    .maybeSingle();

  if (invitationError) {
    console.error(
      '[POST /api/reception/[token]/check-in] Error buscando invitación:',
      invitationError.message
    );
    return json({ ok: false, error: 'No pudimos validar la recepción.' }, 500);
  }

  if (!invitation) {
    return json(
      { ok: false, error: 'Este link de recepción ya no es válido.' },
      404
    );
  }

  const { data: guest, error: guestError } = await admin
    .from('invitation_guests')
    .select(
      'id, invitation_id, guest_name, max_guests, checked_in_count, invite_code, notes, checked_in_at, created_at'
    )
    .eq('id', guestId)
    .eq('invitation_id', invitation.id)
    .maybeSingle();

  if (guestError || !guest) {
    return json({ ok: false, error: 'Pase no encontrado.' }, 404);
  }

  const current = normalizeCheckedInCount(
    Number(guest.checked_in_count) || 0,
    Number(guest.max_guests) || 0
  );
  const maxGuests = Math.max(0, Math.trunc(Number(guest.max_guests) || 0));

  const addValue = Number(body.add);
  const totalValue = Number(body.checkedInCount);
  let target: number;

  if (body.add !== undefined && Number.isFinite(addValue)) {
    target = current + Math.trunc(addValue);
  } else if (body.checkedInCount !== undefined && Number.isFinite(totalValue)) {
    target = Math.trunc(totalValue);
  } else {
    return json({ ok: false, error: 'Indicá cuántas personas ingresan.' }, 400);
  }

  target = Math.max(0, Math.min(maxGuests, target));

  if (target === current) {
    return json({
      ok: true,
      guest,
      totals: await getTotals(admin, invitation.id),
    });
  }

  const checkedInAt =
    target === 0
      ? null
      : target > current
        ? new Date().toISOString()
        : guest.checked_in_at;

  const { data: updated, error: updateError } = await admin
    .from('invitation_guests')
    .update({
      checked_in_count: target,
      checked_in_at: checkedInAt,
    })
    .eq('id', guest.id)
    .eq('invitation_id', invitation.id)
    .eq('checked_in_count', current)
    .select(
      'id, invitation_id, guest_name, max_guests, checked_in_count, invite_code, notes, checked_in_at, created_at'
    )
    .maybeSingle();

  if (updateError) {
    console.error(
      '[POST /api/reception/[token]/check-in] Error actualizando:',
      updateError.message
    );
    return json(
      {
        ok: false,
        error: 'No pudimos registrar el ingreso. Intentá de nuevo.',
      },
      500
    );
  }

  if (!updated) {
    const { data: latest } = await admin
      .from('invitation_guests')
      .select(
        'id, invitation_id, guest_name, max_guests, checked_in_count, invite_code, notes, checked_in_at, created_at'
      )
      .eq('id', guest.id)
      .eq('invitation_id', invitation.id)
      .maybeSingle();

    const latestCount = latest
      ? normalizeCheckedInCount(
          Number(latest.checked_in_count) || 0,
          Number(latest.max_guests) || 0
        )
      : null;
    const alreadyApplied =
      latestCount !== null &&
      (target > current ? latestCount >= target : latestCount <= target);

    if (latest && alreadyApplied) {
      return json({
        ok: true,
        guest: latest,
        totals: await getTotals(admin, invitation.id),
      });
    }

    return json(
      {
        ok: false,
        error:
          'El pase cambió mientras registrabas el ingreso. Actualizá e intentá de nuevo.',
        guest: latest ?? guest,
        totals: await getTotals(admin, invitation.id),
      },
      409
    );
  }

  return json({
    ok: true,
    guest: updated,
    totals: await getTotals(admin, invitation.id),
  });
};
