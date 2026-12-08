import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import {
  LEGACY_PRICE_SETTING_KEY,
  PRICE_PRESET_META,
  PRICE_PRESETS_SETTING_KEY,
  loadPricePresets,
  serializePricePresets,
  type PricePresetKey,
} from '../../../../lib/pricing';

interface PresetInput {
  enabled?: unknown;
  amount?: unknown;
}

interface PricesBody {
  presets?: Record<string, PresetInput>;
}

const MAX_AMOUNT = 1_000_000_000;

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const PATCH: APIRoute = async ({ request, locals }) => {
  const { user, isAdmin } = locals;

  if (!user) {
    return json({ ok: false, error: 'Sesión no iniciada.' }, 401);
  }

  if (!isAdmin) {
    return json({ ok: false, error: 'No tenés permisos de administrador.' }, 403);
  }

  let body: PricesBody;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Solicitud inválida.' }, 400);
  }

  if (!body.presets || typeof body.presets !== 'object') {
    return json({ ok: false, error: 'No se recibieron presets de precios.' }, 400);
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json({ ok: false, error: 'No se pudo acceder a la base de datos.' }, 500);
  }

  const current = await loadPricePresets(admin);
  if (current.error) {
    return json({ ok: false, error: current.error }, 500);
  }

  const presets = current.presets;
  const validKeys = new Set(PRICE_PRESET_META.map((preset) => preset.key));
  const receivedKeys = Object.keys(body.presets);

  if (receivedKeys.length === 0) {
    return json({ ok: false, error: 'No se recibieron cambios de precios.' }, 400);
  }

  for (const key of receivedKeys) {
    if (!validKeys.has(key as PricePresetKey)) {
      return json({ ok: false, error: 'Se recibió un preset de precio inválido.' }, 400);
    }

    const input = body.presets[key];
    if (!input || typeof input !== 'object') {
      return json({ ok: false, error: 'Los datos de un preset son inválidos.' }, 400);
    }

    const preset = presets[key as PricePresetKey];

    if (input.enabled !== undefined) {
      if (typeof input.enabled !== 'boolean') {
        return json({ ok: false, error: 'El estado del preset debe ser booleano.' }, 400);
      }
      preset.enabled = input.enabled;
    }

    if (input.amount !== undefined) {
      const amount = Number(input.amount);
      if (!Number.isInteger(amount) || amount < 0 || amount > MAX_AMOUNT) {
        return json(
          {
            ok: false,
            error: 'Los precios deben ser importes enteros entre 0 y 1.000.000.000.',
          },
          400
        );
      }
      preset.amount = amount;
    }
  }

  const now = new Date().toISOString();
  const serialized = serializePricePresets(presets);
  const individualCurrency = presets.individual_1.currency || 'ARS';

  const { error: upsertError } = await admin.from('settings').upsert(
    [
      {
        key: PRICE_PRESETS_SETTING_KEY,
        value: serialized,
        updated_at: now,
      },
      {
        key: LEGACY_PRICE_SETTING_KEY,
        value: { amount: presets.individual_1.amount, currency: individualCurrency },
        updated_at: now,
      },
    ],
    { onConflict: 'key' }
  );

  if (upsertError) {
    console.error('[PATCH /api/admin/settings/prices] Error:', upsertError.message);
    return json({ ok: false, error: 'No se pudieron guardar los precios.' }, 500);
  }

  return json({ ok: true, presets, updatedAt: now });
};
