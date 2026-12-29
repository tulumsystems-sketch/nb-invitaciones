import type { APIRoute } from 'astro';
import { createClient } from '@supabase/supabase-js';
import { normalizeInvitationVideos } from '../../../lib/invitation-data';

const BUCKET_NAME = 'invitations';
const ALLOWED_SLOTS = new Set(['cover', 'gallery']);
const ALLOWED_TYPES = new Map([
  ['video/mp4', 'mp4'],
  ['video/webm', 'webm'],
]);
const DEFAULT_LIMITS = {
  cover: 1,
  gallery: 3,
  maxMb: 500,
};

function getAdminStorageClient() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const serviceKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function jsonError(error: string, status: number) {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function normalizeLimits(raw: unknown) {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    cover: typeof source.cover === 'number' ? source.cover : DEFAULT_LIMITS.cover,
    gallery:
      typeof source.gallery === 'number'
        ? source.gallery
        : DEFAULT_LIMITS.gallery,
    maxMb:
      typeof source.max_mb === 'number' ? source.max_mb : DEFAULT_LIMITS.maxMb,
  };
}

export const POST: APIRoute = async ({ request, locals }) => {
  const { supabase, user } = locals;

  if (!user) {
    return jsonError('Sesión no iniciada.', 401);
  }

  const adminClient = getAdminStorageClient();
  if (!adminClient) {
    return jsonError('Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.', 500);
  }

  let payload: {
    draftId?: string;
    slot?: string;
    contentType?: string;
    fileSize?: number;
  };
  try {
    payload = await request.json();
  } catch {
    return jsonError('JSON inválido en la solicitud.', 400);
  }

  const draftId = typeof payload.draftId === 'string' ? payload.draftId.trim() : '';
  const slot = typeof payload.slot === 'string' ? payload.slot.trim() : '';
  const contentType =
    typeof payload.contentType === 'string' ? payload.contentType.trim() : '';
  const fileSize =
    typeof payload.fileSize === 'number' && Number.isFinite(payload.fileSize)
      ? payload.fileSize
      : 0;

  if (!draftId) {
    return jsonError('Primero guardá el borrador antes de subir videos.', 400);
  }
  if (!ALLOWED_SLOTS.has(slot)) {
    return jsonError('Tipo de video inválido.', 400);
  }
  const ext = ALLOWED_TYPES.get(contentType);
  if (!ext) {
    return jsonError('Formato inválido (solo MP4 o WEBM).', 400);
  }

  const { data: invitation, error: invErr } = await supabase
    .from('invitations')
    .select('id, owner_id, data')
    .eq('id', draftId)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (invErr || !invitation) {
    return jsonError('Borrador no encontrado o sin permisos.', 404);
  }

  const { data: limitRow } = await adminClient
    .from('settings')
    .select('value')
    .eq('key', 'video_limits')
    .maybeSingle();
  const limits = normalizeLimits(limitRow?.value);

  if (fileSize <= 0) {
    return jsonError('No se recibió un video válido.', 400);
  }
  if (fileSize > limits.maxMb * 1024 * 1024) {
    return jsonError(`El video supera el tope de ${limits.maxMb} MB.`, 400);
  }

  const rawData =
    invitation.data && typeof invitation.data === 'object'
      ? (invitation.data as Record<string, unknown>)
      : {};
  const currentVideos = normalizeInvitationVideos(rawData.videos);

  if (slot === 'gallery' && currentVideos.gallery.length >= limits.gallery) {
    return jsonError(
      `Alcanzaste el máximo de ${limits.gallery} videos en la galería.`,
      400
    );
  }

  const filePath = `${user.id}/${invitation.id}/${slot}-video-${Date.now()}.${ext}`;
  const { data: signed, error: signErr } = await adminClient.storage
    .from(BUCKET_NAME)
    .createSignedUploadUrl(filePath);

  if (signErr || !signed) {
    console.error(
      '[POST /api/invitations/upload-video] Error creando URL firmada:',
      signErr?.message
    );
    return jsonError('No se pudo preparar la subida del video.', 500);
  }

  const publicUrl = adminClient.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath).data.publicUrl;

  return new Response(
    JSON.stringify({
      ok: true,
      slot,
      path: filePath,
      token: signed.token,
      uploadUrl: signed.signedUrl,
      publicUrl,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const { supabase, user } = locals;

  if (!user) {
    return jsonError('Sesión no iniciada.', 401);
  }

  const adminClient = getAdminStorageClient();
  if (!adminClient) {
    return jsonError('Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.', 500);
  }

  let payload: {
    draftId?: string;
    slot?: string;
    path?: string;
  };
  try {
    payload = await request.json();
  } catch {
    return jsonError('JSON inválido en la solicitud.', 400);
  }

  const draftId = typeof payload.draftId === 'string' ? payload.draftId.trim() : '';
  const slot = typeof payload.slot === 'string' ? payload.slot.trim() : '';
  const path = typeof payload.path === 'string' ? payload.path.trim() : '';

  if (!draftId) {
    return jsonError('Falta el borrador.', 400);
  }
  if (!ALLOWED_SLOTS.has(slot)) {
    return jsonError('Tipo de video inválido.', 400);
  }

  const { data: invitation, error: invErr } = await supabase
    .from('invitations')
    .select('id, owner_id, data')
    .eq('id', draftId)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (invErr || !invitation) {
    return jsonError('Borrador no encontrado o sin permisos.', 404);
  }

  const pathPrefix = `${user.id}/${invitation.id}/`;
  if (
    !path.startsWith(pathPrefix) ||
    path.includes('..') ||
    !/\.(mp4|webm)$/i.test(path)
  ) {
    return jsonError('Archivo de video inválido.', 400);
  }

  const rawData =
    invitation.data && typeof invitation.data === 'object'
      ? (invitation.data as Record<string, unknown>)
      : {};
  const currentVideos = normalizeInvitationVideos(rawData.videos);
  const publicUrl = adminClient.storage
    .from(BUCKET_NAME)
    .getPublicUrl(path).data.publicUrl;

  const updatedVideos = {
    cover: slot === 'cover' ? publicUrl : currentVideos.cover,
    gallery:
      slot === 'gallery' && !currentVideos.gallery.includes(publicUrl)
        ? [...currentVideos.gallery, publicUrl]
        : currentVideos.gallery,
  };

  const { error: updateErr } = await supabase
    .from('invitations')
    .update({
      data: { ...rawData, videos: updatedVideos },
      updated_at: new Date().toISOString(),
    })
    .eq('id', invitation.id)
    .eq('owner_id', user.id);

  if (updateErr) {
    console.error(
      '[PUT /api/invitations/upload-video] Error guardando video:',
      updateErr.message
    );
    return jsonError('El video subió pero no se pudo guardar en el borrador.', 500);
  }

  return new Response(
    JSON.stringify({ ok: true, slot, url: publicUrl, videos: updatedVideos }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
