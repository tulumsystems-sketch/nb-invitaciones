export type TemplateKey =
  | 'clasico-elegante'
  | 'minimalista-moderno'
  | 'floral-romantico'
  | 'colorido-divertido'
  | 'oscuro-dorado'
  | 'editorial'
  | 'corporativa';

export type FontPreset =
  'serif' | 'sans' | 'mono' | 'display' | 'humanist' | 'rounded';

export type AnimationPreset = 'editorial' | 'dynamic' | 'subtle' | 'none';

export interface ColorPalette {
  name: string;
  primary: string;
  accent: string;
}

export const DEFAULT_WELCOME_MESSAGE = 'Bienvenidos a nuestra invitación';

export interface WelcomeScreenConfig {
  enabled: boolean;
  message: string;
}

export interface InvitationStyleConfig {
  template_key: TemplateKey;
  primary_color: string;
  accent_color: string;
  font_preset: FontPreset;
  animation: AnimationPreset;
  sections: {
    hero: boolean;
    details: boolean;
    location: boolean;
    gallery: boolean;
    extras: boolean;
    rsvp: boolean;
  };
  welcome_screen: WelcomeScreenConfig;
  background_image?: string | null;
}

export interface TemplateMeta {
  key: TemplateKey;
  name: string;
  badge: string;
  description: string;
  readyInPilot: boolean;
  defaultPrimaryColor: string;
  defaultAccentColor: string;
  defaultFont: FontPreset;
  defaultAnimation: AnimationPreset;
  palettes: ColorPalette[];
  fieldsSchema: {
    key: string;
    type:
      'text' | 'textarea' | 'datetime' | 'url' | 'phone' | 'color' | 'image';
  }[];
}

export interface TemplateTheme {
  key: TemplateKey;
  name: string;
  number: string;
  pageTint: string;
  surface: string;
  card: string;
  soft: string;
  ink: string;
  muted: string;
  line: string;
  primary: string;
  accent: string;
  onPrimary: string;
  onAccent: string;
  radius: string;
  centered: boolean;
  titleItalic: boolean;
  frame: boolean;
  pattern: string;
  patternSize: string;
  kicker: 'plain' | 'pill' | 'line';
  ornament: string;
}

export const FONT_OPTIONS: {
  key: FontPreset;
  name: string;
  description: string;
}[] = [
  {
    key: 'serif',
    name: 'Cormorant',
    description: 'Editorial clásica, elegante y romántica',
  },
  {
    key: 'sans',
    name: 'Plus Jakarta Sans',
    description: 'Moderna, limpia y versátil',
  },
  {
    key: 'mono',
    name: 'JetBrains Mono',
    description: 'Minimal, técnica y contemporánea',
  },
  {
    key: 'display',
    name: 'Playfair Display',
    description: 'Alto contraste, dramática y sofisticada',
  },
  {
    key: 'humanist',
    name: 'Lora',
    description: 'Serif cálida, legible y literaria',
  },
  {
    key: 'rounded',
    name: 'Quicksand',
    description: 'Amable, redondeada y festiva',
  },
];

export const ANIMATION_OPTIONS: {
  key: AnimationPreset;
  name: string;
  description: string;
}[] = [
  {
    key: 'editorial',
    name: 'Editorial suave',
    description: 'Apariciones pausadas con desplazamiento leve',
  },
  {
    key: 'dynamic',
    name: 'Dinámica',
    description: 'Entradas más notorias y con movimiento',
  },
  {
    key: 'subtle',
    name: 'Discreta',
    description: 'Solo un fundido sutil, sin desplazamientos',
  },
  {
    key: 'none',
    name: 'Sin animación',
    description: 'Contenido fijo para máxima accesibilidad',
  },
];

export const TEMPLATES: TemplateMeta[] = [
  {
    key: 'clasico-elegante',
    name: '1. Clásico elegante',
    badge: 'Disponible',
    description:
      'Marco editorial sereno, tipografía clásica y jerarquía formal para ceremonias y celebraciones.',
    readyInPilot: true,
    defaultPrimaryColor: '#292524',
    defaultAccentColor: '#c2b8a3',
    defaultFont: 'serif',
    defaultAnimation: 'editorial',
    palettes: [
      { name: 'Tinta y arena', primary: '#292524', accent: '#c2b8a3' },
      { name: 'Tierra', primary: '#7c5c3b', accent: '#b08968' },
      { name: 'Bosque', primary: '#3f5e4c', accent: '#a3b18a' },
      { name: 'Burdeos', primary: '#6b1f2a', accent: '#c08b8b' },
    ],
    fieldsSchema: [
      { key: 'title', type: 'text' },
      { key: 'welcome_phrase', type: 'textarea' },
      { key: 'event_date', type: 'datetime' },
      { key: 'venue_name', type: 'text' },
      { key: 'venue_maps_url', type: 'url' },
    ],
  },
  {
    key: 'minimalista-moderno',
    name: '2. Minimalista moderno',
    badge: 'Disponible',
    description:
      'Líneas limpias, mucho aire visual y foco directo en fecha, lugar y confirmación.',
    readyInPilot: true,
    defaultPrimaryColor: '#0f172a',
    defaultAccentColor: '#94a3b8',
    defaultFont: 'sans',
    defaultAnimation: 'subtle',
    palettes: [
      { name: 'Grafito', primary: '#0f172a', accent: '#94a3b8' },
      { name: 'Oliva', primary: '#3f4a3c', accent: '#b7c4a3' },
      { name: 'Terracota', primary: '#7c2d12', accent: '#fdba74' },
      { name: 'Cobalto', primary: '#1e3a8a', accent: '#93c5fd' },
    ],
    fieldsSchema: [
      { key: 'title', type: 'text' },
      { key: 'welcome_phrase', type: 'textarea' },
      { key: 'event_date', type: 'datetime' },
      { key: 'venue_name', type: 'text' },
      { key: 'venue_maps_url', type: 'url' },
    ],
  },
  {
    key: 'floral-romantico',
    name: '3. Floral romántico',
    badge: 'Disponible',
    description:
      'Estética suave y romántica con detalles botánicos para bodas y aniversarios.',
    readyInPilot: true,
    defaultPrimaryColor: '#9f1239',
    defaultAccentColor: '#e8b4b8',
    defaultFont: 'serif',
    defaultAnimation: 'editorial',
    palettes: [
      { name: 'Rosa antiguo', primary: '#9f1239', accent: '#e8b4b8' },
      { name: 'Lavanda', primary: '#6d5a8c', accent: '#c4b5e0' },
      { name: 'Salvia', primary: '#4a6b57', accent: '#c7d2b5' },
      { name: 'Durazno', primary: '#b4533c', accent: '#f3c6a5' },
    ],
    fieldsSchema: [
      { key: 'title', type: 'text' },
      { key: 'welcome_phrase', type: 'textarea' },
      { key: 'event_date', type: 'datetime' },
      { key: 'venue_name', type: 'text' },
      { key: 'venue_maps_url', type: 'url' },
    ],
  },
  {
    key: 'colorido-divertido',
    name: '4. Colorido y divertido',
    badge: 'Disponible',
    description:
      'Paleta vibrante y amigable pensada para cumpleaños, baby shower y bautismos.',
    readyInPilot: true,
    defaultPrimaryColor: '#0369a1',
    defaultAccentColor: '#f59e0b',
    defaultFont: 'rounded',
    defaultAnimation: 'dynamic',
    palettes: [
      { name: 'Cielo y sol', primary: '#0369a1', accent: '#f59e0b' },
      { name: 'Fiesta', primary: '#be123c', accent: '#fbbf24' },
      { name: 'Tropical', primary: '#047857', accent: '#fb7185' },
      { name: 'Uva', primary: '#6d28d9', accent: '#f472b6' },
    ],
    fieldsSchema: [
      { key: 'title', type: 'text' },
      { key: 'welcome_phrase', type: 'textarea' },
      { key: 'event_date', type: 'datetime' },
      { key: 'venue_name', type: 'text' },
      { key: 'venue_maps_url', type: 'url' },
    ],
  },
  {
    key: 'oscuro-dorado',
    name: '5. Oscuro y dorado premium',
    badge: 'Disponible',
    description:
      'Fondo profundo con acentos cálidos y contraste alto para eventos nocturnos.',
    readyInPilot: true,
    defaultPrimaryColor: '#b45309',
    defaultAccentColor: '#fbbf24',
    defaultFont: 'display',
    defaultAnimation: 'editorial',
    palettes: [
      { name: 'Oro viejo', primary: '#b45309', accent: '#fbbf24' },
      { name: 'Champagne', primary: '#a17345', accent: '#e7d3a1' },
      { name: 'Cobre', primary: '#9a3412', accent: '#f59e0b' },
      { name: 'Plata', primary: '#64748b', accent: '#cbd5e1' },
    ],
    fieldsSchema: [
      { key: 'title', type: 'text' },
      { key: 'welcome_phrase', type: 'textarea' },
      { key: 'event_date', type: 'datetime' },
      { key: 'venue_name', type: 'text' },
      { key: 'venue_maps_url', type: 'url' },
    ],
  },
  {
    key: 'editorial',
    name: '6. Editorial fotográfica',
    badge: 'Nuevo',
    description:
      'Portada full-bleed, relato a dos columnas y ritmo de revista para celebraciones con fotografía protagonista.',
    readyInPilot: true,
    defaultPrimaryColor: '#27272a',
    defaultAccentColor: '#d4c5ad',
    defaultFont: 'display',
    defaultAnimation: 'editorial',
    palettes: [
      { name: 'Papel y tinta', primary: '#27272a', accent: '#d4c5ad' },
      { name: 'Sepia', primary: '#5b4636', accent: '#d6b98c' },
      { name: 'Verde editorial', primary: '#30443a', accent: '#c8cdb7' },
      { name: 'Azul revista', primary: '#1e3a5f', accent: '#c9d6df' },
    ],
    fieldsSchema: [
      { key: 'title', type: 'text' },
      { key: 'welcome_phrase', type: 'textarea' },
      { key: 'event_date', type: 'datetime' },
      { key: 'venue_name', type: 'text' },
      { key: 'venue_maps_url', type: 'url' },
    ],
  },
  {
    key: 'corporativa',
    name: '7. Sobria corporativa',
    badge: 'Nuevo',
    description:
      'Arquitectura neutra y modular para civiles, aniversarios formales y eventos de empresa.',
    readyInPilot: true,
    defaultPrimaryColor: '#1f2a37',
    defaultAccentColor: '#8b9aa8',
    defaultFont: 'sans',
    defaultAnimation: 'subtle',
    palettes: [
      { name: 'Grafito y piedra', primary: '#1f2a37', accent: '#8b9aa8' },
      { name: 'Azul institucional', primary: '#1e3a5f', accent: '#9fb3c8' },
      { name: 'Verde oliva', primary: '#3f4a3c', accent: '#aab5a1' },
      { name: 'Arena', primary: '#4a4037', accent: '#c7b7a3' },
    ],
    fieldsSchema: [
      { key: 'title', type: 'text' },
      { key: 'welcome_phrase', type: 'textarea' },
      { key: 'event_date', type: 'datetime' },
      { key: 'venue_name', type: 'text' },
      { key: 'venue_maps_url', type: 'url' },
    ],
  },
];

export function getTemplateMeta(key: TemplateKey): TemplateMeta {
  return TEMPLATES.find((template) => template.key === key) ?? TEMPLATES[0];
}

export function getContrastColor(hex: string): string {
  const value = hex.replace('#', '');
  if (value.length !== 6) return '#ffffff';
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const linear = (channel: number) =>
    channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4);
  const luminance =
    0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return luminance > 0.52 ? '#1c1917' : '#ffffff';
}

export function getTemplateTheme(style: InvitationStyleConfig): TemplateTheme {
  const meta = getTemplateMeta(style.template_key);
  const primary = style.primary_color || meta.defaultPrimaryColor;
  const accent = style.accent_color || meta.defaultAccentColor;
  const number =
    meta.key === 'clasico-elegante'
      ? '01'
      : meta.key === 'minimalista-moderno'
        ? '02'
        : meta.key === 'floral-romantico'
          ? '03'
          : meta.key === 'colorido-divertido'
            ? '04'
            : meta.key === 'oscuro-dorado'
              ? '05'
              : meta.key === 'editorial'
                ? '06'
                : '07';
  const base = {
    key: meta.key,
    name: meta.name.replace(/^\d+\.\s*/, ''),
    number,
    primary,
    accent,
    onPrimary: getContrastColor(primary),
    onAccent: getContrastColor(accent),
  };

  if (meta.key === 'minimalista-moderno') {
    return {
      ...base,
      pageTint: '#f1f0ec',
      surface: '#ffffff',
      card: '#fafaf9',
      soft: '#f5f5f4',
      ink: '#0c0a09',
      muted: '#78716c',
      line: '#e7e5e4',
      radius: '1.25rem',
      centered: false,
      titleItalic: false,
      frame: false,
      pattern: '',
      patternSize: 'auto',
      kicker: 'plain',
      ornament: '·',
    };
  }

  if (meta.key === 'floral-romantico') {
    return {
      ...base,
      pageTint: '#f4ebe7',
      surface: '#fdf8f6',
      card: 'rgba(255, 255, 255, 0.72)',
      soft: '#faece9',
      ink: '#3b1d24',
      muted: '#7f5c64',
      line: '#ead6d2',
      radius: '2.25rem',
      centered: true,
      titleItalic: true,
      frame: true,
      pattern: `radial-gradient(circle at 8% 4%, ${accent}30, transparent 30%), radial-gradient(circle at 94% 18%, ${accent}22, transparent 28%)`,
      patternSize: 'auto',
      kicker: 'pill',
      ornament: '❧',
    };
  }

  if (meta.key === 'colorido-divertido') {
    return {
      ...base,
      pageTint: '#f8efdf',
      surface: '#fffdf7',
      card: '#ffffff',
      soft: '#fff4d6',
      ink: '#3b2a1a',
      muted: '#8a6a4b',
      line: '#f0dfc4',
      radius: '1.5rem',
      centered: false,
      titleItalic: false,
      frame: false,
      pattern: `radial-gradient(circle at 10% 8%, ${accent}24, transparent 28%), radial-gradient(${primary}14 1px, transparent 1px)`,
      patternSize: 'auto, 18px 18px',
      kicker: 'pill',
      ornament: '★',
    };
  }

  if (meta.key === 'oscuro-dorado') {
    return {
      ...base,
      pageTint: '#12100f',
      surface: '#1c1917',
      card: 'rgba(41, 37, 36, 0.78)',
      soft: 'rgba(180, 83, 9, 0.14)',
      ink: '#faf5eb',
      muted: '#c4b8a5',
      line: 'rgba(245, 230, 200, 0.18)',
      radius: '1.75rem',
      centered: true,
      titleItalic: true,
      frame: true,
      pattern: `radial-gradient(65% 55% at 50% 0%, ${primary}3d, transparent 72%)`,
      patternSize: 'auto',
      kicker: 'line',
      ornament: '✦',
    };
  }

  if (meta.key === 'editorial') {
    return {
      ...base,
      pageTint: '#e9e7e1',
      surface: '#f7f5f0',
      card: '#fffefa',
      soft: '#edeae3',
      ink: '#191817',
      muted: '#6f6a62',
      line: '#d8d3c8',
      radius: '0.45rem',
      centered: false,
      titleItalic: false,
      frame: false,
      pattern: '',
      patternSize: 'auto',
      kicker: 'line',
      ornament: '—',
    };
  }

  if (meta.key === 'corporativa') {
    return {
      ...base,
      pageTint: '#eef0ed',
      surface: '#ffffff',
      card: '#f7f8f5',
      soft: '#e9ece7',
      ink: '#1f2a37',
      muted: '#68727f',
      line: '#d7dcd5',
      radius: '0.2rem',
      centered: false,
      titleItalic: false,
      frame: false,
      pattern: '',
      patternSize: 'auto',
      kicker: 'plain',
      ornament: '■',
    };
  }

  return {
    ...base,
    pageTint: '#f4efe5',
    surface: '#fcfaf5',
    card: 'rgba(255, 255, 255, 0.72)',
    soft: '#f1e8d9',
    ink: '#1c1917',
    muted: '#78716c',
    line: '#e7dcc8',
    radius: '2rem',
    centered: true,
    titleItalic: true,
    frame: true,
    pattern: '',
    patternSize: 'auto',
    kicker: 'line',
    ornament: '✦',
  };
}
