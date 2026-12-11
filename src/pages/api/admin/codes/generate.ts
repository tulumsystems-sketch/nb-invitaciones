import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import {
  buildDefaultBatchLabel,
  normalizeBatchLabel,
  normalizeVenueName,
} from '../../../../lib/codes';
import {
  getPackPresetByQuantity,
  loadPricePresets,
  PACK_QUANTITIES,
} from '../../../../lib/pricing';

interface GenerateBody {
  quantity?: number;
  label?: string;
  batchLabel?: string;
  venueName?: string;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INTERNAL_PARTNER_NAME = 'NB Invitaciones';

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function generateCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let value = '';

  for (const byte of bytes) {
    value += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  }

  return `NB-${value.slice(0, 4)}-${value.slice(4, 8)}`;
}

function generateBatch(quantity: number): string[] {
  const codes = new Set<string>();
  while (codes.size < quantity) {
    codes.add(generateCode());
  }
  return [...codes];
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

  let body: GenerateBody;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  const rawQuantity = Number(body.quantity);
  const quantity = Number.isFinite(rawQuantity) ? Math.trunc(rawQuantity) : 0;
  const batchLabel = normalizeBatchLabel(body.batchLabel ?? body.label);
  const venueName = normalizeVenueName(body.venueName);

  if (!PACK_QUANTITIES.includes(quantity as (typeof PACK_QUANTITIES)[number])) {
    return json(
      { ok: false, error: 'El lote debe ser de 25, 50 o 100 invitaciones.' },
      400
    );
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json(
      { ok: false, error: 'No se pudo acceder a la base de datos.' },
      500
    );
  }

  const priceSettings = await loadPricePresets(admin);
  if (priceSettings.error) {
    return json({ ok: false, error: priceSettings.error }, 500);
  }

  const packPreset = getPackPresetByQuantity(priceSettings.presets, quantity);
  if (!packPreset) {
    return json(
      { ok: false, error: 'No hay un preset configurado para este lote.' },
      400
    );
  }

  if (!packPreset.enabled) {
    return json(
      {
        ok: false,
        error: `El ${packPreset.label.toLowerCase()} está desactivado en Precios.`,
      },
      400
    );
  }

  let partnerId: string;
  const { data: existingPartner, error: partnerLookupError } = await admin
    .from('partners')
    .select('id')
    .eq('name', INTERNAL_PARTNER_NAME)
    .limit(1)
    .maybeSingle();

  if (partnerLookupError) {
    console.error(
      '[POST /api/admin/codes/generate] Error buscando partner:',
      partnerLookupError.message
    );
    return json(
      { ok: false, error: 'No se pudo preparar el lote de códigos.' },
      500
    );
  }

  if (existingPartner) {
    partnerId = existingPartner.id;
  } else {
    const { data: createdPartner, error: partnerCreateError } = await admin
      .from('partners')
      .insert({
        name: INTERNAL_PARTNER_NAME,
        share_pct: 0,
        active: true,
      })
      .select('id')
      .single();

    if (partnerCreateError || !createdPartner) {
      console.error(
        '[POST /api/admin/codes/generate] Error creando partner:',
        partnerCreateError?.message
      );
      return json(
        { ok: false, error: 'No se pudo preparar el lote de códigos.' },
        500
      );
    }

    partnerId = createdPartner.id;
  }

  const packName = batchLabel || buildDefaultBatchLabel(quantity);
  const { data: pack, error: packError } = await admin
    .from('packs')
    .insert({
      partner_id: partnerId,
      name: packName,
      quantity,
      price_total: packPreset.amount,
      partner_pct: 0,
      paid: true,
    })
    .select('id, name, price_total, created_at')
    .single();

  if (packError || !pack) {
    console.error(
      '[POST /api/admin/codes/generate] Error creando pack:',
      packError?.message
    );
    return json(
      { ok: false, error: 'No se pudo crear el lote de códigos.' },
      500
    );
  }

  let insertedCodes: Array<{
    id: string;
    code: string;
    status: string;
    created_at: string;
  }> = [];
  let lastError: string | null = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const codes = generateBatch(quantity);
    const { data, error } = await admin
      .from('codes')
      .insert(
        codes.map((code) => ({
          code,
          pack_id: pack.id,
          status: 'unused',
          venue_name: venueName || null,
          batch_label: batchLabel || null,
        }))
      )
      .select('id, code, status, created_at');

    if (!error && data) {
      insertedCodes = data;
      lastError = null;
      break;
    }

    lastError = error?.message ?? 'Error desconocido';
    if (error?.code !== '23505') {
      break;
    }
  }

  if (lastError || insertedCodes.length === 0) {
    console.error(
      '[POST /api/admin/codes/generate] Error creando códigos:',
      lastError
    );
    await admin.from('packs').delete().eq('id', pack.id);
    return json(
      {
        ok: false,
        error: 'No se pudieron generar los códigos. Intentá de nuevo.',
      },
      500
    );
  }

  return json(
    {
      ok: true,
      pack: {
        id: pack.id,
        name: pack.name,
        priceTotal: pack.price_total,
        currency: packPreset.currency,
        createdAt: pack.created_at,
        venueName,
        batchLabel,
      },
      count: insertedCodes.length,
      codes: insertedCodes,
    },
    201
  );
};
