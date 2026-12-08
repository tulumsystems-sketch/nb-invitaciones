import type { SupabaseClient } from '@supabase/supabase-js';

export type PricePresetKey = 'individual_1' | 'pack_25' | 'pack_50' | 'pack_100';

export interface PricePresetMeta {
  key: PricePresetKey;
  label: string;
  description: string;
  quantity: 1 | 25 | 50 | 100;
}

export interface PricePreset extends PricePresetMeta {
  enabled: boolean;
  amount: number;
  currency: string;
}

export type PricePresetMap = Record<PricePresetKey, PricePreset>;

export interface PricePresetSettings {
  presets: PricePresetMap;
  updatedAt: string | null;
  error: string;
}

export const PRICE_PRESETS_SETTING_KEY = 'price_presets';
export const LEGACY_PRICE_SETTING_KEY = 'price_retail';

export const PRICE_PRESET_META: PricePresetMeta[] = [
  {
    key: 'individual_1',
    label: 'Invitación individual',
    description: '1 invitación para un usuario individual',
    quantity: 1,
  },
  {
    key: 'pack_25',
    label: 'Pack 25 invitaciones',
    description: 'Lote mayorista de 25 códigos de acceso',
    quantity: 25,
  },
  {
    key: 'pack_50',
    label: 'Pack 50 invitaciones',
    description: 'Lote mayorista de 50 códigos de acceso',
    quantity: 50,
  },
  {
    key: 'pack_100',
    label: 'Pack 100 invitaciones',
    description: 'Lote mayorista de 100 códigos de acceso',
    quantity: 100,
  },
];

export const PACK_QUANTITIES = [25, 50, 100] as const;
export const PACK_PRESET_KEYS: PricePresetKey[] = ['pack_25', 'pack_50', 'pack_100'];

export function createDefaultPricePresets(): PricePresetMap {
  return PRICE_PRESET_META.reduce((acc, meta) => {
    acc[meta.key] = {
      ...meta,
      enabled: true,
      amount: 0,
      currency: 'ARS',
    };
    return acc;
  }, {} as PricePresetMap);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeCurrency(value: unknown, fallback = 'ARS'): string {
  return typeof value === 'string' && /^[A-Za-z]{3}$/.test(value)
    ? value.toUpperCase()
    : fallback;
}

export function normalizePricePresets(raw: unknown): PricePresetMap {
  const defaultPresets = createDefaultPricePresets();
  if (!isRecord(raw)) return defaultPresets;

  const currency = normalizeCurrency(raw.currency);
  const source = isRecord(raw.presets) ? raw.presets : {};

  for (const meta of PRICE_PRESET_META) {
    const entry = source[meta.key];
    const current = defaultPresets[meta.key];

    if (!isRecord(entry)) {
      current.currency = currency;
      continue;
    }

    current.enabled =
      typeof entry.enabled === 'boolean' ? entry.enabled : current.enabled;
    current.amount =
      typeof entry.amount === 'number' && Number.isFinite(entry.amount) && entry.amount >= 0
        ? entry.amount
        : current.amount;
    current.currency = currency;
  }

  return defaultPresets;
}

export function serializePricePresets(presets: PricePresetMap): Record<string, unknown> {
  return {
    currency: presets.individual_1.currency || 'ARS',
    presets: PRICE_PRESET_META.reduce<Record<string, { enabled: boolean; amount: number }>>(
      (acc, meta) => {
        const preset = presets[meta.key];
        acc[meta.key] = { enabled: preset.enabled, amount: preset.amount };
        return acc;
      },
      {}
    ),
  };
}

export async function loadPricePresets(admin: SupabaseClient | null): Promise<PricePresetSettings> {
  const defaults = createDefaultPricePresets();
  if (!admin) {
    return {
      presets: defaults,
      updatedAt: null,
      error: 'No se pudo acceder a la configuración de precios.',
    };
  }

  const { data, error } = await admin
    .from('settings')
    .select('key, value, updated_at')
    .in('key', [PRICE_PRESETS_SETTING_KEY, LEGACY_PRICE_SETTING_KEY]);

  if (error) {
    console.error('[pricing] Error cargando presets:', error.message);
    return {
      presets: defaults,
      updatedAt: null,
      error: 'No se pudieron cargar los precios configurados.',
    };
  }

  const rows = (data ?? []) as Array<{ key: string; value: unknown; updated_at: string }>;
  const presetRow = rows.find((row) => row.key === PRICE_PRESETS_SETTING_KEY);
  const legacyRow = rows.find((row) => row.key === LEGACY_PRICE_SETTING_KEY);

  if (presetRow) {
    const presets = normalizePricePresets(presetRow.value);
    return { presets, updatedAt: presetRow.updated_at, error: '' };
  }

  const presets = createDefaultPricePresets();
  if (legacyRow && isRecord(legacyRow.value)) {
    const legacyAmount = legacyRow.value.amount;
    if (typeof legacyAmount === 'number' && Number.isFinite(legacyAmount) && legacyAmount >= 0) {
      presets.individual_1.amount = legacyAmount;
    }
    presets.individual_1.currency = normalizeCurrency(legacyRow.value.currency);
  }

  return { presets, updatedAt: legacyRow?.updated_at ?? null, error: '' };
}

export function getPackPresetByQuantity(
  presets: PricePresetMap,
  quantity: number
): PricePreset | null {
  const meta = PRICE_PRESET_META.find(
    (preset) => preset.quantity === quantity && preset.key !== 'individual_1'
  );
  return meta ? presets[meta.key] : null;
}

export function formatPrice(amount: number, currency = 'ARS'): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency || 'ARS',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}
