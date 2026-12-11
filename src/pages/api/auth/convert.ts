import type { APIRoute } from 'astro';
import {
  passwordsMatch,
  translateAuthError,
  validatePassword,
} from '../../../lib/password';

/**
 * Convierte la sesión anónima actual en una cuenta real (email + contraseña)
 * conservando el mismo `user.id` y todos los borradores asociados a `owner_id`.
 * Confirmación de email desactivada en el piloto.
 */
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const { supabase, user } = locals;

  if (!user) {
    return redirect('/registro?error=' + encodeURIComponent('No hay una sesión activa para guardar.'));
  }

  const formData = await request.formData();
  const email = formData.get('email')?.toString().trim();
  const password = formData.get('password')?.toString() ?? '';
  const confirmPassword = formData.get('confirm_password')?.toString() ?? '';
  const fullName = formData.get('full_name')?.toString().trim();
  const returnTo = formData.get('return_to')?.toString() || '/mis-invitaciones';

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

  const { data, error } = await supabase.auth.updateUser({
    email,
    password,
    data: fullName ? { full_name: fullName } : undefined,
  });

  if (error) {
    console.error('[POST /api/auth/convert] Error:', error.message);
    return fail(translateAuthError(error.message));
  }

  // Sincronizar full_name en profiles si se envió
  if (data.user && fullName) {
    await supabase
      .from('profiles')
      .upsert({ id: data.user.id, full_name: fullName }, { onConflict: 'id' });
  }

  const safeRedirect = returnTo.startsWith('/') ? returnTo : '/mis-invitaciones';
  return redirect(safeRedirect);
};
