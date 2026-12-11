import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import {
  buildDefaultBatchLabel,
  normalizeBatchLabel,
  normalizeVenueName,
} from '../../../../lib/codes';

interface UpdateBatchBody {
  packId?: string;
  venueName?: string;
  batchLabel?: string;
}

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  const { user, isAdmin } = locals;

  if (!user) {
    return json({ ok: false, error: 'Sesión no iniciada.' }, 401);
  }

  if (!isAdmin) {
    return json(
      { ok: false, error: 'No tenés permisos de administrador.' },
      403
    );
  }

  let body: UpdateBatchBody;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const packId = typeof body.packId === 'string' ? body.packId.trim() : '';
  if (!packId) {
    return json({ ok: false, error: 'Elegí un lote para actualizar.' }, 400);
  }

  const venueName = normalizeVenueName(body.venueName);
  const batchLabel = normalizeBatchLabel(body.batchLabel);

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json(
      { ok: false, error: 'No se pudo acceder a la base de datos.' },
      500
    );
  }

  const { data: pack, error: packError } = await admin
    .from('packs')
    .select('id, name, quantity')
    .eq('id', packId)
    .maybeSingle();

  if (packError) {
    console.error(
      '[POST /api/admin/codes/update-batch] Error buscando pack:',
      packError.message
    );
    return json({ ok: false, error: 'No se pudo validar el lote.' }, 500);
  }

  if (!pack) {
    return json({ ok: false, error: 'El lote no existe.' }, 404);
  }

  const { data: updatedCodes, error: codesError } = await admin
    .from('codes')
    .update({
      venue_name: venueName || null,
      batch_label: batchLabel || null,
    })
    .eq('pack_id', pack.id)
    .select('id, invitation_id');

  if (codesError) {
    console.error(
      '[POST /api/admin/codes/update-batch] Error actualizando códigos:',
      codesError.message
    );
    return json(
      { ok: false, error: 'No se pudieron actualizar los códigos.' },
      500
    );
  }

  const packName =
    batchLabel ||
    (typeof pack.name === 'string' && pack.name.trim()
      ? pack.name
      : buildDefaultBatchLabel(Number(pack.quantity) || 0));

  const { error: packUpdateError } = await admin
    .from('packs')
    .update({ name: packName })
    .eq('id', pack.id);

  if (packUpdateError) {
    console.error(
      '[POST /api/admin/codes/update-batch] Error actualizando lote:',
      packUpdateError.message
    );
  }

  const invitationIds = [
    ...new Set(
      ((updatedCodes ?? []) as Array<{ invitation_id: string | null }>)
        .map((code) => code.invitation_id)
        .filter((value): value is string => Boolean(value))
    ),
  ];

  if (invitationIds.length > 0) {
    const { error: invitationsError } = await admin
      .from('invitations')
      .update({ courtesy_venue_name: venueName || null })
      .in('id', invitationIds);

    if (invitationsError) {
      console.error(
        '[POST /api/admin/codes/update-batch] Error actualizando invitaciones:',
        invitationsError.message
      );
    }
  }

  return json({
    ok: true,
    packId: pack.id,
    venueName,
    batchLabel,
    updatedCount: updatedCodes?.length ?? 0,
  });
};
