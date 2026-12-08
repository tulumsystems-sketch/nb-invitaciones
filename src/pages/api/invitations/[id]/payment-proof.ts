import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../../../lib/supabase-admin';
import { loadPricePresets } from '../../../../lib/pricing';
import {
  PAYMENT_PROOF_ALLOWED_EXTENSIONS,
  PAYMENT_PROOF_ALLOWED_MIME_TYPES,
  PAYMENT_PROOF_BUCKET,
  PAYMENT_PROOF_MAX_BYTES,
} from '../../../../lib/payments';

function json(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ params, request, locals }) => {
  const { supabase, user, isAnonymous } = locals;
  const id = params.id?.trim();

  if (!user || isAnonymous) {
    return json({ ok: false, error: 'Sesión no iniciada.' }, 401);
  }

  if (!id) {
    return json({ ok: false, error: 'Falta el ID de la invitación.' }, 400);
  }

  const { data: invitation, error: invitationError } = await supabase
    .from('invitations')
    .select('id, owner_id, status, code_id')
    .eq('id', id)
    .eq('owner_id', user.id)
    .maybeSingle();

  if (invitationError || !invitation) {
    return json({ ok: false, error: 'Invitación no encontrada o sin permisos.' }, 404);
  }

  if (invitation.status === 'published') {
    return json({ ok: false, error: 'La invitación ya está publicada.' }, 409);
  }

  if (invitation.status !== 'draft' && invitation.status !== 'pending_payment') {
    return json(
      { ok: false, error: 'Esta invitación no admite un comprobante en su estado actual.' },
      409
    );
  }

  if (invitation.code_id) {
    return json({ ok: false, error: 'Esta invitación ya tiene un código aplicado.' }, 409);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ ok: false, error: 'No se pudo leer el comprobante.' }, 400);
  }

  const proof = formData.get('proof');
  if (!(proof instanceof File) || proof.size === 0) {
    return json({ ok: false, error: 'Adjuntá un comprobante de pago.' }, 400);
  }

  if (proof.size > PAYMENT_PROOF_MAX_BYTES) {
    return json({ ok: false, error: 'El comprobante no puede superar los 10 MB.' }, 400);
  }

  const originalExtension = (proof.name.split('.').pop() || '').toLowerCase();
  const hasAllowedType = PAYMENT_PROOF_ALLOWED_MIME_TYPES.includes(proof.type);
  const hasAllowedExtension = PAYMENT_PROOF_ALLOWED_EXTENSIONS.includes(originalExtension);

  if (!hasAllowedType && !hasAllowedExtension) {
    return json(
      { ok: false, error: 'El comprobante debe ser una imagen JPG, PNG, WEBP o un PDF.' },
      400
    );
  }

  const extension = hasAllowedExtension
    ? originalExtension
    : proof.type === 'application/pdf'
      ? 'pdf'
      : proof.type === 'image/png'
        ? 'png'
        : proof.type === 'image/webp'
          ? 'webp'
          : 'jpg';
  const contentType =
    proof.type ||
    (extension === 'pdf'
      ? 'application/pdf'
      : `image/${extension === 'jpg' ? 'jpeg' : extension}`);

  const admin = getSupabaseAdmin();
  if (!admin) {
    return json({ ok: false, error: 'El pago no está disponible en este momento.' }, 500);
  }

  const { data: paidOrder } = await admin
    .from('orders')
    .select('id')
    .eq('invitation_id', invitation.id)
    .eq('status', 'paid')
    .limit(1)
    .maybeSingle();

  if (paidOrder) {
    return json({ ok: false, error: 'Esta invitación ya tiene un pago aprobado.' }, 409);
  }

  const { data: latestOrder, error: latestOrderError } = await admin
    .from('orders')
    .select('id, status, reference')
    .eq('invitation_id', invitation.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestOrderError) {
    console.error('[POST payment-proof] Error buscando orden:', latestOrderError.message);
    return json({ ok: false, error: 'No se pudo preparar el pago.' }, 500);
  }

  const priceSettings = await loadPricePresets(admin);
  if (priceSettings.error) {
    return json({ ok: false, error: priceSettings.error }, 500);
  }

  const individualPreset = priceSettings.presets.individual_1;
  const isUpdatingPendingProof = latestOrder?.status === 'pending';

  if (!isUpdatingPendingProof && !individualPreset.enabled) {
    return json(
      {
        ok: false,
        error: 'La compra individual está desactivada. Podés aplicar un código o contactar al administrador.',
      },
      409
    );
  }

  try {
    const { data: buckets, error: bucketsError } = await admin.storage.listBuckets();
    if (bucketsError) {
      console.error('[POST payment-proof] Error listando buckets:', bucketsError.message);
      return json({ ok: false, error: 'No se pudo preparar el almacenamiento.' }, 500);
    }

    if (!buckets?.some((bucket) => bucket.name === PAYMENT_PROOF_BUCKET)) {
      const { error: createBucketError } = await admin.storage.createBucket(
        PAYMENT_PROOF_BUCKET,
        {
          public: false,
          fileSizeLimit: PAYMENT_PROOF_MAX_BYTES,
          allowedMimeTypes: PAYMENT_PROOF_ALLOWED_MIME_TYPES,
        }
      );
      if (createBucketError) {
        console.error('[POST payment-proof] Error creando bucket:', createBucketError.message);
        return json({ ok: false, error: 'No se pudo preparar el almacenamiento.' }, 500);
      }
    }
  } catch (error) {
    console.error('[POST payment-proof] Error preparando bucket:', error);
    return json({ ok: false, error: 'No se pudo preparar el almacenamiento.' }, 500);
  }

  const path = `${user.id}/${invitation.id}/proof-${Date.now()}-${crypto
    .randomUUID()
    .slice(0, 8)}.${extension}`;
  const bytes = await proof.arrayBuffer();
  const { error: uploadError } = await admin.storage
    .from(PAYMENT_PROOF_BUCKET)
    .upload(path, bytes, { contentType, upsert: false });

  if (uploadError) {
    console.error('[POST payment-proof] Error subiendo archivo:', uploadError.message);
    return json({ ok: false, error: 'No se pudo subir el comprobante. Intentá de nuevo.' }, 500);
  }

  const previousReference =
    latestOrder?.status === 'pending' && latestOrder.reference ? latestOrder.reference : null;

  const now = new Date().toISOString();
  const { error: statusError } = await admin
    .from('invitations')
    .update({ status: 'pending_payment', updated_at: now })
    .eq('id', invitation.id);

  if (statusError) {
    console.error('[POST payment-proof] Error actualizando invitación:', statusError.message);
    await admin.storage.from(PAYMENT_PROOF_BUCKET).remove([path]);
    return json({ ok: false, error: 'No se pudo actualizar la invitación.' }, 500);
  }

  if (latestOrder?.status === 'pending') {
    const { error: updateOrderError } = await admin
      .from('orders')
      .update({ method: 'transfer', reference: path })
      .eq('id', latestOrder.id);

    if (updateOrderError) {
      console.error('[POST payment-proof] Error actualizando orden:', updateOrderError.message);
      await admin.storage.from(PAYMENT_PROOF_BUCKET).remove([path]);
      await admin
        .from('invitations')
        .update({ status: invitation.status, updated_at: now })
        .eq('id', invitation.id);
      return json({ ok: false, error: 'No se pudo registrar el comprobante.' }, 500);
    }
  } else {
    const { error: insertOrderError } = await admin.from('orders').insert({
      invitation_id: invitation.id,
      method: 'transfer',
      amount: individualPreset.amount,
      status: 'pending',
      reference: path,
    });

    if (insertOrderError) {
      console.error('[POST payment-proof] Error creando orden:', insertOrderError.message);
      await admin.storage.from(PAYMENT_PROOF_BUCKET).remove([path]);
      await admin
        .from('invitations')
        .update({ status: invitation.status, updated_at: now })
        .eq('id', invitation.id);
      return json({ ok: false, error: 'No se pudo registrar el comprobante.' }, 500);
    }
  }

  if (previousReference && previousReference !== path && !previousReference.startsWith('http')) {
    await admin.storage.from(PAYMENT_PROOF_BUCKET).remove([previousReference]);
  }

  return json({ ok: true, status: 'pending_payment' });
};
