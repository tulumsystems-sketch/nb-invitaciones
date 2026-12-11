export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export type CountdownStatus = 'upcoming' | 'today' | 'past';

export interface CountdownState {
  status: CountdownStatus;
  parts: CountdownParts;
}

const ARGENTINA_OFFSET = '-03:00';
const ARGENTINA_TIME_ZONE = 'America/Argentina/Buenos_Aires';

const ZERO_PARTS: CountdownParts = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

export function parseEventDate(raw: string): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const hasTimeZone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  let normalized = trimmed;

  if (!hasTimeZone) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      normalized = `${trimmed}T00:00:00${ARGENTINA_OFFSET}`;
    } else if (
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\.\d{1,3})?$/.test(trimmed)
    ) {
      normalized = `${trimmed}${ARGENTINA_OFFSET}`;
    }
  }

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function sameArgentinaDay(a: Date, b: Date): boolean {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: ARGENTINA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(a) === formatter.format(b);
}

export function getCountdownState(
  rawEventDate: string,
  now: Date = new Date()
): CountdownState | null {
  const target = parseEventDate(rawEventDate);
  if (!target) return null;

  const diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    return {
      status: sameArgentinaDay(target, now) ? 'today' : 'past',
      parts: { ...ZERO_PARTS },
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    status: 'upcoming',
    parts: { days, hours, minutes, seconds },
  };
}

export function getCountdownMessage(status: CountdownStatus): string {
  return status === 'today' ? '¡Hoy es el gran día!' : 'Evento celebrado';
}
