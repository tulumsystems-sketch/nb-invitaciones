export const PASSWORD_MIN_LENGTH = 8;

export type PasswordStrength = 'weak' | 'medium' | 'strong';

export type PasswordRequirementId = 'length' | 'uppercase' | 'number';

export interface PasswordRequirement {
  id: PasswordRequirementId;
  label: string;
  met: boolean;
}

export interface PasswordValidation {
  isValid: boolean;
  strength: PasswordStrength;
  score: number;
  requirements: PasswordRequirement[];
  missing: string[];
}

const UPPERCASE_RE = /[A-ZÁÉÍÓÚÜÑ]/;
const NUMBER_RE = /\d/;
const SPECIAL_RE = /[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ\s]/;

/**
 * Valida una contraseña con las reglas de NB Invitaciones:
 * mínimo 8 caracteres, al menos una mayúscula y al menos un número.
 * Los símbolos se aceptan y suman fortaleza.
 */
export function validatePassword(password: string): PasswordValidation {
  const value = typeof password === 'string' ? password : '';

  const requirements: PasswordRequirement[] = [
    {
      id: 'length',
      label: `Al menos ${PASSWORD_MIN_LENGTH} caracteres`,
      met: value.length >= PASSWORD_MIN_LENGTH,
    },
    {
      id: 'uppercase',
      label: 'Una letra mayúscula',
      met: UPPERCASE_RE.test(value),
    },
    {
      id: 'number',
      label: 'Un número',
      met: NUMBER_RE.test(value),
    },
  ];

  const metCount = requirements.filter((r) => r.met).length;
  const missing = requirements.filter((r) => !r.met).map((r) => r.label);

  const hasExtra =
    value.length >= 12 || (SPECIAL_RE.test(value) && value.length >= PASSWORD_MIN_LENGTH);

  let strength: PasswordStrength = 'weak';
  if (metCount === requirements.length) {
    strength = hasExtra ? 'strong' : 'medium';
  } else if (metCount === 2 && value.length >= PASSWORD_MIN_LENGTH) {
    strength = 'medium';
  }

  const score = metCount + (hasExtra ? 1 : 0);

  return {
    isValid: missing.length === 0,
    strength,
    score,
    requirements,
    missing,
  };
}

export function passwordsMatch(password: string, confirmation: string): boolean {
  return Boolean(password) && password === confirmation;
}

/**
 * Devuelve un mensaje en español a partir de un texto de error de auth
 * (Supabase suele responder en inglés).
 */
export function translateAuthError(message: string | undefined | null): string {
  const raw = (message ?? '').trim();

  if (!raw) return 'No pudimos completar la operación. Intentá de nuevo.';

  if (/password should be at least (\d+)/i.test(raw)) {
    const length = raw.match(/password should be at least (\d+)/i)?.[1] ?? PASSWORD_MIN_LENGTH;
    return `La contraseña debe tener al menos ${length} caracteres.`;
  }
  if (/password.*(weak|strength|leaked|pwned)/i.test(raw)) {
    return 'La contraseña es demasiado débil. Elegí una más segura.';
  }
  if (/user already registered|already.*registered|email.*already.*in use/i.test(raw)) {
    return 'Ya existe una cuenta con este correo electrónico.';
  }
  if (/unable to validate email|invalid email|email.*invalid|invalid.*email/i.test(raw)) {
    return 'El correo electrónico no es válido.';
  }
  if (/(signup|sign up).*disabled|signups.*disabled/i.test(raw)) {
    return 'El registro está deshabilitado temporalmente. Probá más tarde.';
  }
  if (/rate limit|too many requests|email rate limit/i.test(raw)) {
    return 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.';
  }
  if (/invalid login credentials/i.test(raw)) {
    return 'Correo o contraseña incorrectos.';
  }
  if (/email not confirmed/i.test(raw)) {
    return 'Tenés que confirmar tu correo electrónico antes de ingresar.';
  }

  return 'No pudimos completar la operación. Intentá de nuevo.';
}
