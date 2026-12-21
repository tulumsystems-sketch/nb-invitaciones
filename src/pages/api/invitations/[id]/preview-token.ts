import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function generatePreviewToken() {
  return crypto.randomUUID().replace(/-/g, '');
}

function isMissingPreviewTokenColumn(error: { code?: string; message?: string }) {
  return (
    error.code === '42703' ||
    Boolean(error.message?.toLowerCase().includes('preview_token'))
  );
}

export const POST: APIRoute = async ({ params, request, locals }) => {
  const { supabase, user } = locals;
  const id = params.id?.trim();

  if (!user) {
    return json({ ok: false, error: 'Sesión no iniciada.' }, 401);
  }

  if (!id) {
    return json({ ok: false, error: 'Falta el ID de la invitación.' }, 400);
  }

  let rotate = false;
  try {
    const body = await request.json();
    rotate = Boolean(body?.rotate);
  } catch {
    rotate = false;
  }

  const { data: owned, error: ownedError } = await supabase
    .from('invitations')
    .select('id')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (ownedError || !owned) {
    return json(
      { ok: false, error: 'Invitación no encontrada o sin permisos.' },
      404
    );
  }

  const db = getSupabaseAdmin() ?? supabase;
  const { data: existing, error: fetchError } = await db
    .from('invitations')
    .select('id, preview_token')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (fetchError || !existing) {
    if (fetchError && isMissingPreviewTokenColumn(fetchError)) {
      return json(
        {
          ok: false,
          error:
            'Falta aplicar la migración de Supabase para habilitar los links de preview.',
        },
        500
      );
    }
    return json(
      { ok: false, error: 'No se pudo preparar el link de preview.' },
      500
    );
  }

  if (existing.preview_token && !rotate) {
    return json({
      ok: true,
      token: existing.preview_token,
      path: `/preview/${existing.preview_token}`,
    });
  }

  let token = generatePreviewToken();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { error: updateError } = await db
      .from('invitations')
      .update({ preview_token: token })
      .eq('id', id)
      .eq('owner_id', user.id);

    if (!updateError) {
      return json({ ok: true, token, path: `/preview/${token}` });
    }

    if (isMissingPreviewTokenColumn(updateError)) {
      return json(
        {
          ok: false,
          error:
            'Falta aplicar la migración de Supabase para habilitar los links de preview.',
        },
        500
      );
    }

    if (updateError.code !== '23505') {
      console.error(
        '[POST /api/invitations/[id]/preview-token] Error:',
        updateError.message
      );
      return json(
        { ok: false, error: 'No se pudo generar el link de preview.' },
        500
      );
    }

    token = generatePreviewToken();
  }

  return json(
    { ok: false, error: 'No se pudo generar un token único. Intentá de nuevo.' },
    500
  );
};

export const DELETE: APIRoute = async ({ params, locals }) => {
  const { supabase, user } = locals;
  const id = params.id?.trim();

  if (!user) {
    return json({ ok: false, error: 'Sesión no iniciada.' }, 401);
  }

  if (!id) {
    return json({ ok: false, error: 'Falta el ID de la invitación.' }, 400);
  }

  const { data: owned, error: ownedError } = await supabase
    .from('invitations')
    .select('id')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (ownedError || !owned) {
    return json(
      { ok: false, error: 'Invitación no encontrada o sin permisos.' },
      404
    );
  }

  const db = getSupabaseAdmin() ?? supabase;
  const { error: updateError } = await db
    .from('invitations')
    .update({ preview_token: null })
    .eq('id', id)
    .eq('owner_id', user.id);

  if (updateError) {
    if (isMissingPreviewTokenColumn(updateError)) {
      return json(
        {
          ok: false,
          error:
            'Falta aplicar la migración de Supabase para habilitar los links de preview.',
        },
        500
      );
    }
    console.error(
      '[DELETE /api/invitations/[id]/preview-token] Error:',
      updateError.message
    );
    return json(
      { ok: false, error: 'No se pudo revocar el link de preview.' },
      500
    );
  }

  return json({ ok: true });
};
