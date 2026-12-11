import type { APIRoute } from 'astro';
import {
  passwordsMatch,
  translateAuthError,
  validatePassword,
} from '../../../lib/password';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const formData = await request.formData();
  const email = formData.get('email')?.toString().trim();
  const password = formData.get('password')?.toString() ?? '';
  const confirmPassword = formData.get('confirm_password')?.toString() ?? '';
  const fullName = formData.get('full_name')?.toString().trim();

  const fail = (message: string) =>
    redirect('/registro?error=' + encodeURIComponent(message));

  if (!email || !password) {
    return fail('El correo y la contraseña son obligatorios.');
  }

  const validation = validatePassword(password);
  if (!validation.isValid) {
    return fail(
      `La contraseña no cumple los requisitos: ${validation.missing.join(', ')}.`
    );
  }

  if (!passwordsMatch(password, confirmPassword)) {
    return fail('Las contraseñas no coinciden.');
  }

  const { error } = await locals.supabase.auth.signUp({
    email,
    password,
    options: {
      data: fullName ? { full_name: fullName } : undefined,
    },
  });

  if (error) {
    console.error('[POST /api/auth/signup] Error:', error.message);
    return fail(translateAuthError(error.message));
  }

  return redirect('/inicio');
};
