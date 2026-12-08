import { useRef, useState, type SubmitEventHandler } from 'react';
import { formatRsvpDeadline, isRsvpClosed } from '../../lib/invitation-data';

interface Props {
  slug: string;
  deadline?: string;
}

type AttendanceChoice = 'yes' | 'no';
type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

const fieldClass = 'nb-input';

export default function RsvpForm({ slug, deadline = '' }: Props) {
  const [guestName, setGuestName] = useState('');
  const [attending, setAttending] = useState<AttendanceChoice>('yes');
  const [confirmedCount, setConfirmedCount] = useState('1');
  const [message, setMessage] = useState('');
  const [showMessage, setShowMessage] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [nameError, setNameError] = useState('');
  const [formError, setFormError] = useState('');
  const [closed] = useState(() => isRsvpClosed(deadline));
  const nameInputRef = useRef<HTMLInputElement>(null);

  const deadlineLabel = formatRsvpDeadline(deadline);
  const firstName = guestName.trim().split(/\s+/)[0] || '';
  const guestCount = Math.min(10, Math.max(1, Number(confirmedCount) || 1));

  const resetForm = () => {
    setGuestName('');
    setAttending('yes');
    setConfirmedCount('1');
    setMessage('');
    setShowMessage(false);
    setSubmitState('idle');
    setNameError('');
    setFormError('');
  };

  const handleNameChange = (value: string) => {
    setGuestName(value);
    if (nameError) setNameError('');
    if (formError) setFormError('');
  };

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    if (submitState === 'submitting' || closed) return;

    const cleanName = guestName.trim();
    if (cleanName.length < 2) {
      setNameError('Contanos tu nombre y apellido para poder identificarte.');
      setSubmitState('idle');
      nameInputRef.current?.focus();
      nameInputRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }

    setSubmitState('submitting');
    setNameError('');
    setFormError('');

    try {
      const response = await fetch('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          guestName: cleanName,
          attending: attending === 'yes',
          confirmedCount: attending === 'yes' ? guestCount : 0,
          message: message.trim(),
        }),
      });
      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !result.ok) {
        setSubmitState('error');
        setFormError(
          result.error ||
            'No pudimos registrar tu confirmación. Intentá de nuevo.'
        );
        return;
      }

      setSubmitState('success');
    } catch {
      setSubmitState('error');
      setFormError('Error de conexión. Revisá tu internet e intentá otra vez.');
    }
  };

  if (closed) {
    return (
      <div className="nb-rsvp-state nb-rsvp-state--muted">
        <span className="nb-rsvp-state-icon" aria-hidden="true">
          ◷
        </span>
        <p className="nb-rsvp-state-kicker">Confirmación cerrada</p>
        <p className="nb-rsvp-state-title">El plazo ya finalizó</p>
        <p className="nb-rsvp-state-copy">
          {deadlineLabel
            ? `El plazo para confirmar asistencia venció el ${deadlineLabel}.`
            : 'El plazo para confirmar asistencia ya finalizó.'}
        </p>
        <p className="nb-rsvp-state-note">
          Si necesitás avisar algo, escribile directamente a los anfitriones.
        </p>
      </div>
    );
  }

  if (submitState === 'success') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="nb-rsvp-state nb-rsvp-state--success animate-nb-fade-up"
      >
        <span className="nb-rsvp-state-icon" aria-hidden="true">
          ✓
        </span>
        <p className="nb-rsvp-state-kicker">Confirmación recibida</p>
        <p className="nb-rsvp-state-title">
          {attending === 'yes'
            ? `¡Gracias, ${firstName}!`
            : `Gracias por avisarnos, ${firstName}.`}
        </p>
        <p className="nb-rsvp-state-copy">
          {attending === 'yes'
            ? 'Ya tenemos tu lugar reservado. Te esperamos para celebrar juntos.'
            : 'Vamos a extrañarte, pero agradecemos que nos hayas avisado.'}
        </p>
        <div className="nb-rsvp-summary">
          <span>
            {attending === 'yes'
              ? `${guestCount} ${guestCount === 1 ? 'persona' : 'personas'}`
              : 'No podré asistir'}
          </span>
          {deadlineLabel && attending === 'yes' && (
            <span>Confirmado antes del {deadlineLabel}</span>
          )}
        </div>
        <button
          type="button"
          onClick={resetForm}
          className="nb-button nb-button--ghost mt-5"
        >
          Confirmar otra persona
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {deadlineLabel && (
        <p className="nb-deadline-chip">
          <span aria-hidden="true">◷</span> Confirmá antes del {deadlineLabel}.
        </p>
      )}

      <div>
        <label htmlFor="rsvp-name" className="nb-field-label">
          Nombre y apellido
        </label>
        <input
          ref={nameInputRef}
          id="rsvp-name"
          name="guestName"
          type="text"
          required
          autoComplete="name"
          value={guestName}
          onChange={(event) => handleNameChange(event.target.value)}
          placeholder="Ej: Camila Cordeiro"
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? 'rsvp-name-error' : undefined}
          className={`${fieldClass} ${nameError ? 'is-invalid' : ''}`}
        />
        {nameError && (
          <p id="rsvp-name-error" role="alert" className="nb-field-error">
            {nameError}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="nb-field-label">¿Vas a asistir?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(
            [
              { value: 'yes', label: 'Sí, asistiré', mark: '✓' },
              { value: 'no', label: 'No podré asistir', mark: '×' },
            ] as const
          ).map((option) => {
            const selected = attending === option.value;
            return (
              <label
                key={option.value}
                className={`nb-choice ${selected ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="attending"
                  value={option.value}
                  checked={selected}
                  onChange={() => setAttending(option.value)}
                  className="sr-only"
                />
                <span className="nb-choice-mark" aria-hidden="true">
                  {option.mark}
                </span>
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {attending === 'yes' && (
        <div className="animate-nb-fade-up">
          <label htmlFor="rsvp-count" className="nb-field-label">
            Cantidad de personas
          </label>
          <select
            id="rsvp-count"
            name="confirmedCount"
            value={confirmedCount}
            onChange={(event) => setConfirmedCount(event.target.value)}
            className={fieldClass}
          >
            {Array.from({ length: 10 }, (_, index) => index + 1).map(
              (count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? 'persona' : 'personas'}
                </option>
              )
            )}
          </select>
        </div>
      )}

      <button
        type="button"
        className="nb-message-toggle"
        aria-expanded={showMessage}
        onClick={() => setShowMessage((current) => !current)}
      >
        <span aria-hidden="true">{showMessage ? '−' : '+'}</span>
        {showMessage
          ? 'Ocultar mensaje'
          : 'Agregar un mensaje para los anfitriones (opcional)'}
      </button>

      {showMessage && (
        <div className="animate-nb-fade-up">
          <label htmlFor="rsvp-message" className="nb-field-label">
            Mensaje para los anfitriones
          </label>
          <textarea
            id="rsvp-message"
            name="message"
            rows={3}
            maxLength={800}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Restricciones alimentarias, una dedicatoria o un mensaje cariñoso..."
            className={fieldClass}
          />
          <p className="mt-1 text-right text-[0.62rem] text-[color:var(--nb-muted)]">
            {message.length}/800
          </p>
        </div>
      )}

      {formError && (
        <div role="alert" className="nb-form-alert">
          <span className="nb-form-alert-icon" aria-hidden="true">
            !
          </span>
          <span>{formError}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitState === 'submitting'}
        aria-busy={submitState === 'submitting'}
        className="nb-button nb-submit"
      >
        {submitState === 'submitting' && (
          <span className="nb-spinner" aria-hidden="true" />
        )}
        {submitState === 'submitting'
          ? 'Enviando confirmación...'
          : 'Confirmar asistencia'}
      </button>

      <p className="nb-form-note">
        Tus datos se usan únicamente para organizar la celebración.
      </p>
    </form>
  );
}
