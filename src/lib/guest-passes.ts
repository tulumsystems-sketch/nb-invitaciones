export const MAX_GUESTS_PER_PASS = 50;
export const DEFAULT_GUESTS_PER_PASS = 2;

const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface InvitationGuestRow {
  id: string;
  invitation_id: string;
  guest_name: string;
  max_guests: number;
  checked_in_count: number;
  invite_code: string;
  notes: string | null;
  checked_in_at: string | null;
  created_at: string;
}

export interface PublicGuestPass {
  guestName: string;
  maxGuests: number;
  checkedInCount: number;
  inviteCode: string;
  notes: string | null;
}

export interface GuestPassCard extends PublicGuestPass {
  passUrl: string;
  qrSvg: string;
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export function generateInviteCode(length = 10): string {
  const size = Math.max(6, Math.min(20, Math.trunc(length)));
  return Array.from(
    randomBytes(size),
    (byte) => INVITE_CODE_ALPHABET[byte % INVITE_CODE_ALPHABET.length]
  ).join('');
}

export function generateReceptionToken(): string {
  return Array.from(randomBytes(16), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

export function normalizeInviteCode(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toUpperCase() : '';
}

export function normalizeGuestName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

export function normalizeGuestNotes(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .slice(0, 200);
  return value || null;
}

export function normalizeMaxGuests(raw: unknown): number | null {
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  const integer = Math.trunc(value);
  if (integer < 1 || integer > MAX_GUESTS_PER_PASS) return null;
  return integer;
}

export function normalizeCheckedInCount(
  value: number,
  maxGuests: number
): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(Math.trunc(value), Math.max(0, maxGuests)));
}

export function getRemainingSeats(
  maxGuests: number,
  checkedInCount: number
): number {
  return Math.max(0, maxGuests - checkedInCount);
}

export function passesRemainingText(
  maxGuests: number,
  checkedInCount: number
): string {
  const remaining = getRemainingSeats(maxGuests, checkedInCount);
  if (remaining === 0) return 'Pase completo';
  if (checkedInCount === 0) {
    return `Válido para ${maxGuests} ${maxGuests === 1 ? 'persona' : 'personas'}`;
  }
  return `Ingresaron ${checkedInCount} de ${maxGuests} · ${
    remaining === 1 ? 'Resta 1 lugar' : `Restan ${remaining} lugares`
  }`;
}

export function buildPassUrl(
  baseUrl: string | URL,
  slug: string,
  inviteCode: string
): string {
  const url = new URL(
    `/i/${encodeURIComponent(slug)}`,
    baseUrl instanceof URL ? baseUrl : new URL(baseUrl)
  );
  url.searchParams.set('p', inviteCode);
  return url.href;
}

export function extractInviteCodeFromScan(raw: string): string {
  const value = raw.trim();
  if (!value) return '';

  try {
    const parsed = new URL(value);
    const code = parsed.searchParams.get('p');
    if (code) return normalizeInviteCode(code);
  } catch {
    // Not a URL: treat the scan result as a raw code below.
  }

  const queryMatch = value.match(/[?&]p=([^&#\s]+)/i);
  if (queryMatch?.[1]) {
    try {
      return normalizeInviteCode(decodeURIComponent(queryMatch[1]));
    } catch {
      return normalizeInviteCode(queryMatch[1]);
    }
  }

  return normalizeInviteCode(value);
}
