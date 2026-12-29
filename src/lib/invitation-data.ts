import {
  DEFAULT_WELCOME_MESSAGE,
  getTemplateMeta,
  type AnimationPreset,
  type FontPreset,
  type InvitationStyleConfig,
  type TemplateKey,
} from './templates';

export const DEFAULT_MUSIC_TITLE = 'Música de la invitación';

export interface InvitationPhotos {
  cover: string | null;
  gallery: string[];
  closing: string | null;
}

export interface InvitationVideos {
  cover: string | null;
  gallery: string[];
}

export interface InvitationMusicConfig {
  mode: 'none' | 'library' | 'youtube';
  trackId: string | null;
  trackTitle: string;
  trackUrl: string;
  youtubeUrl: string;
}

export interface InvitationContent {
  event_type: string;
  event_type_other: string;
  title: string;
  event_date: string;
  welcome_phrase: string;
  venue_name: string;
  venue_address: string;
  venue_maps_url: string;
  ceremony_name: string;
  ceremony_address: string;
  ceremony_maps_url: string;
  parents_or_hosts: string;
  godparents: string;
  age: string;
  baby_name: string;
  host_whatsapp: string;
  sheet_email: string;
  rsvp_deadline: string;
  gift_alias: string;
  dress_code: string;
  enable_countdown: boolean;
  schedule_text: string;
  lodging_text: string;
  hashtag: string;
  photos: InvitationPhotos;
  videos: InvitationVideos;
  music: InvitationMusicConfig;
}

const VALID_TEMPLATES: TemplateKey[] = [
  'clasico-elegante',
  'minimalista-moderno',
  'floral-romantico',
  'colorido-divertido',
  'oscuro-dorado',
  'editorial',
  'corporativa',
];

export const DEFAULT_PUBLIC_STYLE: InvitationStyleConfig = {
  template_key: 'clasico-elegante',
  primary_color: '#292524',
  accent_color: '#c2b8a3',
  font_preset: 'serif',
  animation: 'editorial',
  sections: {
    hero: true,
    details: true,
    location: true,
    gallery: true,
    extras: true,
    rsvp: true,
  },
  welcome_screen: {
    enabled: true,
    message: DEFAULT_WELCOME_MESSAGE,
  },
  background_image: null,
};

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function normalizePhotos(raw: unknown): InvitationPhotos {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    cover:
      typeof source.cover === 'string' && source.cover ? source.cover : null,
    gallery: Array.isArray(source.gallery)
      ? source.gallery.filter(
          (url): url is string => typeof url === 'string' && Boolean(url)
        )
      : [],
    closing:
      typeof source.closing === 'string' && source.closing
        ? source.closing
        : null,
  };
}

export function normalizeInvitationVideos(raw: unknown): InvitationVideos {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    cover:
      typeof source.cover === 'string' && source.cover ? source.cover : null,
    gallery: Array.isArray(source.gallery)
      ? source.gallery.filter(
          (url): url is string => typeof url === 'string' && Boolean(url)
        )
      : [],
  };
}

function normalizeMusic(raw: unknown): InvitationMusicConfig {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const mode =
    source.mode === 'library' ||
    source.mode === 'youtube' ||
    source.mode === 'none'
      ? source.mode
      : 'none';
  return {
    mode,
    trackId: typeof source.trackId === 'string' ? source.trackId : null,
    trackTitle: asString(source.trackTitle),
    trackUrl: asString(source.trackUrl),
    youtubeUrl: asString(source.youtubeUrl),
  };
}

export function normalizeInvitationData(
  raw: unknown,
  fallbackEventType?: string | null
): InvitationContent {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    event_type: asString(source.event_type, fallbackEventType || 'casamiento'),
    event_type_other: asString(source.event_type_other),
    title: asString(source.title),
    event_date: asString(source.event_date),
    welcome_phrase: asString(
      source.welcome_phrase,
      'Nos encantaría compartir este momento tan especial con vos.'
    ),
    venue_name: asString(source.venue_name),
    venue_address: asString(source.venue_address),
    venue_maps_url: asString(source.venue_maps_url),
    ceremony_name: asString(source.ceremony_name),
    ceremony_address: asString(source.ceremony_address),
    ceremony_maps_url: asString(source.ceremony_maps_url),
    parents_or_hosts: asString(source.parents_or_hosts),
    godparents: asString(source.godparents),
    age: asString(source.age),
    baby_name: asString(source.baby_name),
    host_whatsapp: asString(source.host_whatsapp),
    sheet_email: asString(source.sheet_email),
    rsvp_deadline: asString(source.rsvp_deadline),
    gift_alias: asString(source.gift_alias),
    dress_code: asString(source.dress_code),
    enable_countdown: asBoolean(source.enable_countdown, true),
    schedule_text: asString(source.schedule_text),
    lodging_text: asString(source.lodging_text),
    hashtag: asString(source.hashtag),
    photos: normalizePhotos(source.photos),
    videos: normalizeInvitationVideos(source.videos),
    music: normalizeMusic(source.music),
  };
}

export function normalizeInvitationStyle(raw: unknown): InvitationStyleConfig {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const sections =
    source.sections && typeof source.sections === 'object'
      ? (source.sections as Record<string, unknown>)
      : {};
  const welcomeScreen =
    source.welcome_screen && typeof source.welcome_screen === 'object'
      ? (source.welcome_screen as Record<string, unknown>)
      : {};
  const welcomeMessage = asString(welcomeScreen.message).trim().slice(0, 120);

  const template = VALID_TEMPLATES.includes(source.template_key as TemplateKey)
    ? (source.template_key as TemplateKey)
    : DEFAULT_PUBLIC_STYLE.template_key;
  const meta = getTemplateMeta(template);
  const validFonts: FontPreset[] = [
    'serif',
    'sans',
    'mono',
    'display',
    'humanist',
    'rounded',
  ];
  const fontPreset: FontPreset = validFonts.includes(
    source.font_preset as FontPreset
  )
    ? (source.font_preset as FontPreset)
    : meta.defaultFont;
  const primaryColor =
    typeof source.primary_color === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(source.primary_color)
      ? source.primary_color
      : meta.defaultPrimaryColor;
  const accentColor =
    typeof source.accent_color === 'string' &&
    /^#[0-9a-fA-F]{6}$/.test(source.accent_color)
      ? source.accent_color
      : meta.defaultAccentColor;
  const validAnimations: AnimationPreset[] = [
    'editorial',
    'dynamic',
    'subtle',
    'none',
  ];
  const animation: AnimationPreset = validAnimations.includes(
    source.animation as AnimationPreset
  )
    ? (source.animation as AnimationPreset)
    : meta.defaultAnimation;

  return {
    template_key: template,
    primary_color: primaryColor,
    accent_color: accentColor,
    font_preset: fontPreset,
    animation,
    sections: {
      hero: asBoolean(sections.hero, true),
      details: asBoolean(sections.details, true),
      location: asBoolean(sections.location, true),
      gallery: asBoolean(sections.gallery, true),
      extras: asBoolean(sections.extras, true),
      rsvp: asBoolean(sections.rsvp, true),
    },
    welcome_screen: {
      enabled: true,
      message: welcomeMessage || DEFAULT_WELCOME_MESSAGE,
    },
    background_image:
      typeof source.background_image === 'string' &&
      /^https?:\/\//i.test(source.background_image)
        ? source.background_image
        : null,
  };
}

export function getFontFamily(preset: FontPreset): string {
  if (preset === 'serif') return "'Cormorant Garamond', Georgia, serif";
  if (preset === 'mono') return "'JetBrains Mono', monospace";
  if (preset === 'display') return "'Playfair Display', Georgia, serif";
  if (preset === 'humanist') return "'Lora', Georgia, serif";
  if (preset === 'rounded') return "'Quicksand', system-ui, sans-serif";
  return "'Plus Jakarta Sans', system-ui, sans-serif";
}

export function formatEventDate(raw: string): string {
  if (!raw) return 'Fecha y hora por confirmar';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('es-AR', {
    dateStyle: 'full',
    timeStyle: 'short',
    hour12: false,
  });
}

export function formatRsvpDeadline(raw: string): string {
  if (!raw) return '';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('es-AR', { dateStyle: 'long' });
}

export function getEventLabel(content: InvitationContent): string {
  const labels: Record<string, string> = {
    casamiento: 'Casamiento',
    quince: '15 años',
    cumple: 'Cumpleaños',
    baby_shower: 'Baby shower',
    bautismo: 'Bautismo',
  };
  if (content.event_type === 'otro') {
    return content.event_type_other.trim() || 'Celebración especial';
  }
  return labels[content.event_type] || 'Celebración especial';
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  return match ? match[1] : null;
}

export function getSafeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

export function isRsvpClosed(deadline: string): boolean {
  if (!deadline) return false;
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < Date.now();
}
