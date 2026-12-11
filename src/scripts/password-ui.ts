import { passwordsMatch, validatePassword } from '../lib/password';

const BAR_BASE = 'h-1.5 flex-1 rounded-full transition-colors';
const REQ_BASE = 'flex items-center gap-1.5 text-[11px] font-medium transition-colors';
const ICON_BASE =
  'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border text-[8px] leading-none transition-colors';
const ICON_PENDING = `${ICON_BASE} border-stone-200 text-stone-300`;
const ICON_MET = `${ICON_BASE} border-emerald-300 bg-emerald-50 text-emerald-600`;
const LABEL_BASE =
  'min-w-[4.5rem] text-right text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors';

const strengthMeta = {
  weak: { bars: 1, bar: 'bg-red-400', label: 'Débil', text: 'text-red-600' },
  medium: { bars: 2, bar: 'bg-amber-400', label: 'Media', text: 'text-amber-600' },
  strong: { bars: 3, bar: 'bg-emerald-500', label: 'Fuerte', text: 'text-emerald-600' },
} as const;

/**
 * Conecta los campos de contraseña/confirmación (fortaleza, checklist,
 * mostrar/ocultar y validación antes de enviar) presentes en la página.
 */
export function initPasswordFields() {
  const passwordInput = document.getElementById('password') as HTMLInputElement | null;
  const confirmInput = document.getElementById(
    'confirm_password'
  ) as HTMLInputElement | null;

  if (!passwordInput && !confirmInput) return;

  const form =
    passwordInput?.closest('form') ?? confirmInput?.closest('form') ?? null;
  const submitButton = form?.querySelector<HTMLButtonElement>('button[type="submit"]') ?? null;
  const strengthBars = Array.from(
    document.querySelectorAll<HTMLElement>('[data-strength-bar]')
  );
  const strengthLabel = document.querySelector<HTMLElement>('[data-strength-label]');
  const confirmError = document.getElementById('confirm-password-error');

  function render() {
    if (!passwordInput) return;

    const value = passwordInput.value;
    const validation = validatePassword(value);
    const hasValue = value.length > 0;
    const meta = strengthMeta[validation.strength];

    strengthBars.forEach((bar, index) => {
      const active = hasValue && index < meta.bars;
      bar.className = `${BAR_BASE} ${active ? meta.bar : 'bg-stone-200'}`;
    });

    if (strengthLabel) {
      strengthLabel.textContent = hasValue ? meta.label : 'Fortaleza';
      strengthLabel.className = `${LABEL_BASE} ${hasValue ? meta.text : 'text-stone-400'}`;
    }

    validation.requirements.forEach((requirement) => {
      const item = document.querySelector<HTMLElement>(
        `[data-requirement="${requirement.id}"]`
      );
      if (!item) return;
      const icon = item.querySelector<HTMLElement>('[data-req-icon]');
      item.className = `${REQ_BASE} ${requirement.met ? 'text-emerald-700' : 'text-stone-400'}`;
      if (icon) {
        icon.className = requirement.met ? ICON_MET : ICON_PENDING;
        icon.textContent = requirement.met ? '✓' : '•';
      }
    });

    const mismatch =
      Boolean(confirmInput?.value) && !passwordsMatch(value, confirmInput?.value ?? '');
    confirmError?.classList.toggle('hidden', !mismatch);
    confirmInput?.setAttribute('aria-invalid', String(mismatch));

    const confirmValid = confirmInput
      ? passwordsMatch(value, confirmInput.value)
      : true;

    if (submitButton) {
      submitButton.disabled = !(validation.isValid && confirmValid);
    }
  }

  passwordInput?.addEventListener('input', render);
  confirmInput?.addEventListener('input', render);

  form?.addEventListener('submit', (event) => {
    if (!passwordInput) return;
    const validation = validatePassword(passwordInput.value);
    const matches = confirmInput
      ? passwordsMatch(passwordInput.value, confirmInput.value)
      : true;

    if (!validation.isValid || !matches) {
      event.preventDefault();
      render();
      (validation.isValid && confirmInput ? confirmInput : passwordInput).focus();
    }
  });

  document
    .querySelectorAll<HTMLButtonElement>('[data-toggle-password]')
    .forEach((button) => {
      button.addEventListener('click', () => {
        const targetId = button.getAttribute('data-toggle-password');
        if (!targetId) return;
        const input = document.getElementById(targetId) as HTMLInputElement | null;
        if (!input) return;

        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        button.setAttribute('aria-pressed', String(show));
        button.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
        button.querySelector('[data-icon-show]')?.classList.toggle('hidden', show);
        button.querySelector('[data-icon-hide]')?.classList.toggle('hidden', !show);
      });
    });

  render();
}
