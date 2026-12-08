export const PAYMENT_PROOF_BUCKET = 'payment-proofs';
export const PAYMENT_PROOF_MAX_BYTES = 10 * 1024 * 1024;
export const PAYMENT_PROOF_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];
export const PAYMENT_PROOF_ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];

export type PaymentState = 'unpaid' | 'pending_review' | 'approved' | 'rejected' | 'code';

export const PAYMENT_STATE_LABELS: Record<PaymentState, string> = {
  unpaid: 'Pago pendiente',
  pending_review: 'Comprobante en revisión',
  approved: 'Pago aprobado',
  rejected: 'Pago rechazado',
  code: 'Código aplicado',
};
