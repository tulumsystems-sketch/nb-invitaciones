import React, { useEffect, useRef, useState } from 'react';
import {
  ANIMATION_OPTIONS,
  DEFAULT_WELCOME_MESSAGE,
  FONT_OPTIONS,
  TEMPLATES,
  getTemplateMeta,
  getTemplateTheme,
  type AnimationPreset,
  type FontPreset,
  type InvitationStyleConfig,
  type TemplateKey,
} from '../../lib/templates';
import { validateAndCompressImage } from '../../lib/image-compression';
import { validateVideoFile } from '../../lib/video-upload';
import { DEFAULT_MUSIC_TITLE, getFontFamily } from '../../lib/invitation-data';
import InvitationPreview, {
  extractYouTubeId,
  type InvitationMusicConfig,
  type InvitationPhotos,
  type InvitationVideos,
} from './InvitationPreview';

type EventType =
  'casamiento' | 'quince' | 'cumple' | 'baby_shower' | 'bautismo' | 'otro';

interface MusicTrackOption {
  id: string;
  title: string;
  artist: string | null;
  file_url: string;
  mood: string | null;
}

export interface InitialDraftPayload {
  id: string;
  slug: string;
  status: string;
  event_type: string | null;
  event_type_other: string | null;
  wizard_step: number | null;
  data: Record<string, unknown> | null;
  style: Record<string, unknown> | null;
}

interface WizardData {
  event_type: EventType;
  event_type_other: string;
  title: string;
  event_date: string;
  welcome_phrase: string;
  venue_name: string;
  venue_address: string;
  venue_maps_url: string;
  ceremony_name: string;
  ceremony_address: string;
  ceremony_maps_url: string;
  parents_or_hosts: string;
  godparents: string;
  age: string;
  baby_name: string;
  host_whatsapp: string;
  sheet_email: string;
  rsvp_deadline: string;
  gift_alias: string;
  dress_code: string;
  enable_countdown: boolean;
  schedule_text: string;
  lodging_text: string;
  hashtag: string;
  photos: InvitationPhotos;
  videos: InvitationVideos;
  music: InvitationMusicConfig;
}

interface Props {
  initialHasSession: boolean;
  isAnonymous: boolean;
  initialDraft?: InitialDraftPayload | null;
  legacy?: boolean;
}

const STEPS = [
  '1. Evento',
  '2. Principal',
  '3. Lugar',
  '4. Protagonistas',
  '5. Fotos y videos',
  '6. Música',
  '7. Confirmación',
  '8. Extras',
  '9. Estilo',
];

const SERIF_STACK = "'Cormorant Garamond', Georgia, serif";
const inputClass = 'nb-wiz-input mt-2';
const labelClass = 'nb-wiz-label';
const secondaryButtonClass = 'nb-wiz-btn nb-wiz-btn-secondary';
const primaryButtonClass = 'nb-wiz-btn nb-wiz-btn-primary';
const accentButtonClass = 'nb-wiz-btn nb-wiz-btn-accent';
const panelClass = 'nb-wiz-panel';

const EVENT_TYPES: { id: EventType; label: string; desc: string }[] = [
  {
    id: 'casamiento',
    label: 'Casamiento',
    desc: 'Ceremonia, fiesta, padrinos y regalos',
  },
  {
    id: 'quince',
    label: '15 Años',
    desc: 'Fiesta, padres, padrinos y dress code',
  },
  { id: 'cumple', label: 'Cumpleaños', desc: 'Festejo, edad y ubicación' },
  {
    id: 'baby_shower',
    label: 'Baby Shower',
    desc: 'Nombre del bebé, papás y lista',
  },
  {
    id: 'bautismo',
    label: 'Bautismo',
    desc: 'Ceremonia, padrinos y recepción',
  },
  {
    id: 'otro',
    label: 'Otro evento',
    desc: 'Aniversario, recepción o evento privado',
  },
];

const STEP_INFO: {
  title: string;
  description: string;
  impact: string;
  optional?: boolean;
}[] = [
  {
    title: '¿Qué evento vas a celebrar?',
    description:
      'Empezá por el tipo de celebración. El asistente va a adaptar los campos y las sugerencias a tu evento.',
    impact:
      'Define qué datos te vamos a pedir y cómo se nombran las secciones de la invitación final.',
  },
  {
    title: 'Datos principales',
    description:
      'Estos son los datos que tus invitados van a ver primero. Podés ajustar el texto las veces que quieras.',
    impact:
      'El nombre, la fecha y la frase de bienvenida aparecen en la portada de la invitación.',
  },
  {
    title: 'Ubicación',
    description:
      'Cargá dónde será el evento. Si tenés ceremonia y fiesta en lugares distintos, podés completar ambos.',
    impact:
      'Se muestra en el bloque Ubicación y en los botones para abrir Google Maps.',
  },
  {
    title: 'Protagonistas',
    description:
      'Sumá los nombres y detalles que le dan contexto a la celebración. Todos los campos de este paso son opcionales.',
    impact:
      'Se muestra en el bloque Protagonistas y detalles de la invitación.',
  },
  {
    title: 'Fotos y videos',
    description:
      'La portada abre la invitación; la galería y la foto de cierre suman contexto. Podés sumar videos cortos para la portada o la galería.',
    impact:
      'El video de portada reemplaza la foto como fondo. Los videos de galería se muestran junto a las fotos.',
  },
  {
    title: 'Música',
    description:
      'Elegí una pista de la biblioteca o un video de YouTube. La música no se reproduce automáticamente.',
    impact:
      'Si la activás, aparece un botón de reproducción en la parte superior de la invitación.',
    optional: true,
  },
  {
    title: 'Confirmación y vestimenta',
    description:
      'Decidí si querés recibir confirmaciones online y definí el código de vestimenta para tus invitados.',
    impact:
      'Controla el formulario de confirmación y el dato de vestimenta que aparece en la invitación.',
  },
  {
    title: 'Información útil',
    description:
      'Agregá detalles que ayuden a tus invitados: cronograma, hospedaje, regalos o un hashtag.',
    impact:
      'Todo lo que completes acá se agrupa en el bloque Información útil de la invitación.',
    optional: true,
  },
  {
    title: 'Diseño y estilo',
    description:
      'Elegí el diseño, el color y la tipografía. También podés revisar qué secciones querés mostrar.',
    impact:
      'Aplica el estilo visual y la visibilidad de secciones en toda la invitación.',
  },
];

function WizardStepHeader({
  step,
  sectionMode = false,
}: {
  step: number;
  sectionMode?: boolean;
}) {
  const info = STEP_INFO[step - 1];
  if (!info) return null;

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="h-px w-7 bg-[#1d8bff]/50" aria-hidden="true" />
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#0b5fb8]">
          {sectionMode ? 'Sección' : 'Paso'} {step} de 9
        </span>
        {info.optional && (
          <span className="rounded-full border border-[#e4d6c2] bg-[#faf5ec] px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#8a6547]">
            Opcional
          </span>
        )}
      </div>
      <h2
        style={{ fontFamily: SERIF_STACK }}
        className="mt-2.5 text-[1.9rem] font-semibold italic leading-[1.05] tracking-tight text-stone-900 sm:text-[2.15rem]"
      >
        {info.title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-500">
        {info.description}
      </p>
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#eadfce] bg-[#faf6ee] px-3.5 py-2.5">
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1d8bff] font-mono text-[9px] font-bold text-white">
          i
        </span>
        <p className="text-xs leading-relaxed text-stone-600">
          <span className="font-semibold text-stone-800">
            Impacto en la invitación:{' '}
          </span>
          {info.impact}
        </p>
      </div>
    </div>
  );
}

function FieldHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1.5 text-xs leading-relaxed text-stone-500">{children}</p>
  );
}

const TEMPLATE_PERSONALITY: Record<TemplateKey, string> = {
  'clasico-elegante': 'Marco editorial',
  'minimalista-moderno': 'Grilla suiza',
  'floral-romantico': 'Botánico suave',
  'colorido-divertido': 'Póster festivo',
  'oscuro-dorado': 'Gala nocturna',
  editorial: 'Revista full-bleed',
  corporativa: 'Módulos sobrios',
};

function TemplateThumb({ templateKey }: { templateKey: TemplateKey }) {
  const meta = getTemplateMeta(templateKey);
  const theme = getTemplateTheme({
    template_key: templateKey,
    primary_color: meta.defaultPrimaryColor,
    accent_color: meta.defaultAccentColor,
    font_preset: meta.defaultFont,
    animation: meta.defaultAnimation,
    sections: {
      hero: true,
      details: true,
      location: true,
      gallery: true,
      extras: true,
      rsvp: true,
    },
    welcome_screen: {
      enabled: true,
      message: DEFAULT_WELCOME_MESSAGE,
    },
  });

  return (
    <div
      className="relative h-20 overflow-hidden border"
      style={{
        background: theme.pageTint,
        borderColor: theme.line,
        borderRadius:
          theme.key === 'minimalista-moderno'
            ? 2
            : theme.key === 'colorido-divertido'
              ? 12
              : theme.key === 'floral-romantico'
                ? 18
                : theme.key === 'editorial'
                  ? 2
                  : theme.key === 'corporativa'
                    ? 1
                    : 4,
        fontFamily: getFontFamily(meta.defaultFont),
      }}
    >
      <div
        className="absolute inset-1.5 overflow-hidden border"
        style={{
          background: theme.surface,
          backgroundImage: theme.pattern || undefined,
          backgroundSize: theme.patternSize,
          borderColor: theme.line,
          borderRadius:
            theme.key === 'minimalista-moderno'
              ? 1
              : theme.key === 'colorido-divertido'
                ? 9
                : theme.key === 'floral-romantico'
                  ? 14
                  : theme.key === 'editorial'
                    ? 1
                    : theme.key === 'corporativa'
                      ? 0
                      : 3,
        }}
      >
        <span
          className="absolute inset-x-0 top-0 h-1"
          style={{
            background:
              theme.key === 'colorido-divertido' ? theme.accent : theme.primary,
          }}
        />
        <div
          className={`flex h-full flex-col justify-center px-2.5 ${
            theme.centered
              ? 'items-center text-center'
              : 'items-start text-left'
          }`}
        >
          <span
            className="text-[5px] font-bold uppercase tracking-[0.18em]"
            style={{ color: theme.primary }}
          >
            {TEMPLATE_PERSONALITY[templateKey]}
          </span>
          <span
            className="mt-0.5 text-xl leading-none"
            style={{
              color: theme.ink,
              fontStyle: theme.titleItalic ? 'italic' : 'normal',
              fontWeight: theme.key === 'colorido-divertido' ? 800 : 600,
            }}
          >
            Aa
          </span>
          <div
            className={`mt-1 flex items-center gap-1 ${
              theme.centered ? 'justify-center' : ''
            }`}
          >
            <span className="h-px w-5" style={{ background: theme.accent }} />
            <span
              className="h-1 w-1 rounded-full"
              style={{ background: theme.primary }}
            />
            <span className="h-px w-5" style={{ background: theme.accent }} />
          </div>
        </div>
        <span
          className="absolute bottom-1.5 right-2 text-[5px] font-bold uppercase tracking-[0.15em]"
          style={{ color: theme.muted }}
        >
          {meta.defaultFont}
        </span>
      </div>
    </div>
  );
}

function QuickStartPanel({
  eventType,
  title,
  eventDate,
  templateKey,
  onEventTypeChange,
  onTitleChange,
  onEventDateChange,
  onTemplateChange,
  onStart,
  onSkip,
}: {
  eventType: EventType;
  title: string;
  eventDate: string;
  templateKey: TemplateKey;
  onEventTypeChange: (value: EventType) => void;
  onTitleChange: (value: string) => void;
  onEventDateChange: (value: string) => void;
  onTemplateChange: (value: TemplateKey) => void;
  onStart: () => void;
  onSkip: () => void;
}) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onSkip();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onSkip]);

  return (
    <div
      data-testid="quick-start"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#151210]/75 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="nb-wiz-card mx-auto my-3 overflow-hidden sm:my-8">
        <div className="relative overflow-hidden border-b border-[#e8dfd0] bg-[#fbf8f2] px-5 py-6 sm:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#d8b892]/25 blur-3xl"
          />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#0b5fb8]">
                <span className="h-px w-6 bg-[#1d8bff]" />
                Paso 0 · Inicio rápido
              </span>
              <h2
                style={{ fontFamily: SERIF_STACK }}
                className="mt-2.5 max-w-2xl text-[2rem] font-semibold italic leading-[1.05] tracking-tight text-stone-900 sm:text-[2.6rem]"
              >
                Armá tu borrador en 30 segundos
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-500">
                Elegí el evento, el diseño y, si querés, el nombre y la fecha.
                Después entrás al editor completo para terminar el resto.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  '1 · Elegís lo básico',
                  '2 · Entrás al editor de 9 pasos',
                  '3 · Completás y publicás',
                ].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-[#dbe8f6] bg-white/80 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-[#0b5fb8]"
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p className="mt-3 max-w-xl rounded-xl border border-[#d9e8fa] bg-[#f5faff] px-3.5 py-2.5 text-[11px] leading-relaxed text-stone-600">
                <strong className="font-semibold text-stone-800">
                  Es solo un atajo:
                </strong>{' '}
                no crea una invitación aparte ni duplica el formulario. Lo que
                elijas acá queda cargado en el editor y lo podés cambiar cuando
                quieras. Crear y previsualizar es gratis.
              </p>
            </div>
            <button
              type="button"
              onClick={onSkip}
              className="nb-wiz-btn nb-wiz-btn-secondary"
            >
              Saltar e ir al editor
            </button>
          </div>
        </div>

        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="flex items-baseline gap-2 text-sm font-semibold text-stone-900">
                <span
                  style={{ fontFamily: SERIF_STACK }}
                  className="text-xl italic text-[#1d8bff]"
                >
                  01
                </span>
                ¿Qué vas a celebrar?
              </h3>
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                Obligatorio
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {EVENT_TYPES.map((item) => {
                const selected = eventType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onEventTypeChange(item.id)}
                    className={`group cursor-pointer rounded-xl border p-3.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1d8bff]/25 ${
                      selected
                        ? 'border-stone-900 bg-stone-900 text-white shadow-[0_14px_30px_-18px_rgba(28,25,23,0.7)]'
                        : 'border-[#e8dfd0] bg-[#fffdfa] text-stone-900 hover:-translate-y-0.5 hover:border-[#c9b79c] hover:shadow-[0_12px_24px_-20px_rgba(28,25,23,0.5)]'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{item.label}</span>
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 items-center justify-center rounded-full border text-[8px] ${
                          selected
                            ? 'border-[#d8b892] bg-[#d8b892] text-stone-950'
                            : 'border-[#ddd1bf] text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                    </span>
                    <span
                      className={`mt-1 block text-[10px] leading-relaxed ${
                        selected ? 'text-stone-400' : 'text-stone-500'
                      }`}
                    >
                      {item.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="quick-title">
                  Nombre de la invitación
                </label>
                <input
                  id="quick-title"
                  value={title}
                  onChange={(event) => onTitleChange(event.target.value)}
                  placeholder="Ej.: Camila & Mateo"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="quick-date">
                  Fecha y hora
                </label>
                <input
                  id="quick-date"
                  type="datetime-local"
                  value={eventDate}
                  onChange={(event) => onEventDateChange(event.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="flex items-baseline gap-2 text-sm font-semibold text-stone-900">
                <span
                  style={{ fontFamily: SERIF_STACK }}
                  className="text-xl italic text-[#1d8bff]"
                >
                  02
                </span>
                Elegí un diseño
              </h3>
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                Podés cambiarlo después
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TEMPLATES.map((template) => {
                const selected = templateKey === template.key;
                return (
                  <button
                    key={template.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onTemplateChange(template.key)}
                    className={`group cursor-pointer rounded-xl border p-1.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1d8bff]/25 ${
                      selected
                        ? 'border-stone-900 bg-white shadow-[0_16px_32px_-22px_rgba(28,25,23,0.6)] ring-1 ring-stone-900/10'
                        : 'border-[#e8dfd0] bg-[#fffdfa] hover:-translate-y-0.5 hover:border-[#c9b79c]'
                    }`}
                  >
                    <TemplateThumb templateKey={template.key} />
                    <span className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                      <span className="truncate text-[10px] font-bold text-stone-800">
                        {template.name.replace(/^\d+\.\s*/, '')}
                      </span>
                      {selected && (
                        <span className="shrink-0 text-[10px] font-bold text-[#8a6547]">
                          ✓
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-[#e8dfd0] bg-[#fbf8f2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-[11px] leading-relaxed text-stone-500">
              Esto crea tu borrador y abre el editor completo. Podés empezar sin
              título ni fecha y completarlos allá.
            </p>
            <a
              href="/ayuda"
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0b5fb8] underline decoration-[#1d8bff]/40 underline-offset-4 transition hover:text-[#084a8f]"
            >
              ¿Cómo funciona? Ver guía rápida <span aria-hidden="true">→</span>
            </a>
          </div>
          <button
            type="button"
            onClick={onStart}
            className="nb-wiz-btn nb-wiz-btn-primary px-5 py-3"
          >
            Empezar a editar →
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionToggle({
  enabled,
  onToggle,
  title,
  description,
}: {
  enabled: boolean;
  onToggle: () => void;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={`flex w-full cursor-pointer items-start justify-between gap-4 rounded-2xl border p-4 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1d8bff]/25 ${
        enabled
          ? 'border-[#cdd6c4] bg-[#f4f7ef] hover:border-[#b6c4a8]'
          : 'border-[#e8dfd0] bg-[#faf7f1] hover:border-[#d5c5ae]'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-stone-900">{title}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] ${
              enabled
                ? 'bg-[#dfe8d5] text-[#3f5233]'
                : 'bg-[#ebe4d8] text-stone-600'
            }`}
          >
            {enabled ? 'Incluida' : 'Oculta'}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-stone-500">
          {description}
        </p>
      </div>
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-6 w-11 shrink-0 rounded-full p-0.5 transition ${
          enabled ? 'bg-[#6b7c59]' : 'bg-stone-300'
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            enabled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

const DEFAULT_FORM: WizardData = {
  event_type: 'casamiento',
  event_type_other: '',
  title: '',
  event_date: '',
  welcome_phrase: 'Nos encantaría compartir este momento tan especial con vos.',
  venue_name: '',
  venue_address: '',
  venue_maps_url: '',
  ceremony_name: '',
  ceremony_address: '',
  ceremony_maps_url: '',
  parents_or_hosts: '',
  godparents: '',
  age: '',
  baby_name: '',
  host_whatsapp: '',
  sheet_email: '',
  rsvp_deadline: '',
  gift_alias: '',
  dress_code: 'Elegante',
  enable_countdown: true,
  schedule_text: '',
  lodging_text: '',
  hashtag: '',
  photos: {
    cover: null,
    gallery: [],
    closing: null,
  },
  videos: {
    cover: null,
    gallery: [],
  },
  music: {
    mode: 'none',
    trackId: null,
    trackTitle: '',
    trackUrl: '',
    youtubeUrl: '',
  },
};

const DEFAULT_STYLE: InvitationStyleConfig = {
  template_key: 'clasico-elegante',
  primary_color: '#292524',
  accent_color: '#c2b8a3',
  font_preset: 'serif',
  animation: 'editorial',
  sections: {
    hero: true,
    details: true,
    location: true,
    gallery: true,
    extras: true,
    rsvp: true,
  },
  welcome_screen: {
    enabled: true,
    message: DEFAULT_WELCOME_MESSAGE,
  },
  background_image: null,
};

function hydrateFormFromDraft(draft?: InitialDraftPayload | null): WizardData {
  if (!draft) return DEFAULT_FORM;
  const raw = draft.data && typeof draft.data === 'object' ? draft.data : {};
  const rawPhotos =
    raw.photos && typeof raw.photos === 'object'
      ? (raw.photos as Partial<InvitationPhotos>)
      : {};
  const rawVideos =
    raw.videos && typeof raw.videos === 'object'
      ? (raw.videos as Partial<InvitationVideos>)
      : {};
  const rawMusic =
    raw.music && typeof raw.music === 'object'
      ? (raw.music as Partial<InvitationMusicConfig>)
      : {};

  const validEventTypes: EventType[] = [
    'casamiento',
    'quince',
    'cumple',
    'baby_shower',
    'bautismo',
    'otro',
  ];
  const candidateType =
    (typeof raw.event_type === 'string' ? raw.event_type : draft.event_type) ||
    'casamiento';
  const resolvedEventType: EventType = validEventTypes.includes(
    candidateType as EventType
  )
    ? (candidateType as EventType)
    : 'casamiento';

  return {
    ...DEFAULT_FORM,
    event_type: resolvedEventType,
    event_type_other:
      typeof raw.event_type_other === 'string'
        ? raw.event_type_other
        : draft.event_type_other || '',
    title: typeof raw.title === 'string' ? raw.title : '',
    event_date: typeof raw.event_date === 'string' ? raw.event_date : '',
    welcome_phrase:
      typeof raw.welcome_phrase === 'string'
        ? raw.welcome_phrase
        : DEFAULT_FORM.welcome_phrase,
    venue_name: typeof raw.venue_name === 'string' ? raw.venue_name : '',
    venue_address:
      typeof raw.venue_address === 'string' ? raw.venue_address : '',
    venue_maps_url:
      typeof raw.venue_maps_url === 'string' ? raw.venue_maps_url : '',
    ceremony_name:
      typeof raw.ceremony_name === 'string' ? raw.ceremony_name : '',
    ceremony_address:
      typeof raw.ceremony_address === 'string' ? raw.ceremony_address : '',
    ceremony_maps_url:
      typeof raw.ceremony_maps_url === 'string' ? raw.ceremony_maps_url : '',
    parents_or_hosts:
      typeof raw.parents_or_hosts === 'string' ? raw.parents_or_hosts : '',
    godparents: typeof raw.godparents === 'string' ? raw.godparents : '',
    age: typeof raw.age === 'string' ? raw.age : raw.age ? String(raw.age) : '',
    baby_name: typeof raw.baby_name === 'string' ? raw.baby_name : '',
    host_whatsapp:
      typeof raw.host_whatsapp === 'string' ? raw.host_whatsapp : '',
    sheet_email: typeof raw.sheet_email === 'string' ? raw.sheet_email : '',
    rsvp_deadline:
      typeof raw.rsvp_deadline === 'string' ? raw.rsvp_deadline : '',
    gift_alias: typeof raw.gift_alias === 'string' ? raw.gift_alias : '',
    dress_code:
      typeof raw.dress_code === 'string'
        ? raw.dress_code
        : DEFAULT_FORM.dress_code,
    enable_countdown:
      typeof raw.enable_countdown === 'boolean' ? raw.enable_countdown : true,
    schedule_text:
      typeof raw.schedule_text === 'string' ? raw.schedule_text : '',
    lodging_text: typeof raw.lodging_text === 'string' ? raw.lodging_text : '',
    hashtag: typeof raw.hashtag === 'string' ? raw.hashtag : '',
    photos: {
      cover: typeof rawPhotos.cover === 'string' ? rawPhotos.cover : null,
      gallery: Array.isArray(rawPhotos.gallery) ? rawPhotos.gallery : [],
      closing: typeof rawPhotos.closing === 'string' ? rawPhotos.closing : null,
    },
    videos: {
      cover: typeof rawVideos.cover === 'string' ? rawVideos.cover : null,
      gallery: Array.isArray(rawVideos.gallery) ? rawVideos.gallery : [],
    },
    music: {
      mode:
        rawMusic.mode === 'library' ||
        rawMusic.mode === 'youtube' ||
        rawMusic.mode === 'none'
          ? rawMusic.mode
          : 'none',
      trackId: typeof rawMusic.trackId === 'string' ? rawMusic.trackId : null,
      trackTitle:
        typeof rawMusic.trackTitle === 'string' ? rawMusic.trackTitle : '',
      trackUrl: typeof rawMusic.trackUrl === 'string' ? rawMusic.trackUrl : '',
      youtubeUrl:
        typeof rawMusic.youtubeUrl === 'string' ? rawMusic.youtubeUrl : '',
    },
  };
}

function hydrateStyleFromDraft(
  draft?: InitialDraftPayload | null
): InvitationStyleConfig {
  if (!draft || !draft.style || typeof draft.style !== 'object') {
    return DEFAULT_STYLE;
  }
  const s = draft.style as Partial<InvitationStyleConfig>;
  const validTemplates: TemplateKey[] = [
    'clasico-elegante',
    'minimalista-moderno',
    'floral-romantico',
    'colorido-divertido',
    'oscuro-dorado',
    'editorial',
    'corporativa',
  ];
  const tplKey: TemplateKey =
    s.template_key && validTemplates.includes(s.template_key as TemplateKey)
      ? (s.template_key as TemplateKey)
      : 'clasico-elegante';
  const meta = getTemplateMeta(tplKey);

  const validFonts: FontPreset[] = [
    'serif',
    'sans',
    'mono',
    'display',
    'humanist',
    'rounded',
  ];
  const fontPreset: FontPreset = validFonts.includes(
    s.font_preset as FontPreset
  )
    ? (s.font_preset as FontPreset)
    : meta.defaultFont;
  const validAnimations: AnimationPreset[] = [
    'editorial',
    'dynamic',
    'subtle',
    'none',
  ];
  const animation: AnimationPreset = validAnimations.includes(
    s.animation as AnimationPreset
  )
    ? (s.animation as AnimationPreset)
    : meta.defaultAnimation;
  const rawWelcome =
    s.welcome_screen && typeof s.welcome_screen === 'object'
      ? (s.welcome_screen as Partial<InvitationStyleConfig['welcome_screen']>)
      : {};
  const welcomeMessage =
    typeof rawWelcome.message === 'string'
      ? rawWelcome.message.trim().slice(0, 120)
      : '';

  return {
    template_key: tplKey,
    primary_color:
      typeof s.primary_color === 'string' &&
      /^#[0-9a-fA-F]{6}$/.test(s.primary_color)
        ? s.primary_color
        : meta.defaultPrimaryColor,
    accent_color:
      typeof s.accent_color === 'string' &&
      /^#[0-9a-fA-F]{6}$/.test(s.accent_color)
        ? s.accent_color
        : meta.defaultAccentColor,
    font_preset: fontPreset,
    animation,
    sections: {
      hero: typeof s.sections?.hero === 'boolean' ? s.sections.hero : true,
      details:
        typeof s.sections?.details === 'boolean' ? s.sections.details : true,
      location:
        typeof s.sections?.location === 'boolean' ? s.sections.location : true,
      gallery:
        typeof s.sections?.gallery === 'boolean' ? s.sections.gallery : true,
      extras:
        typeof s.sections?.extras === 'boolean' ? s.sections.extras : true,
      rsvp: typeof s.sections?.rsvp === 'boolean' ? s.sections.rsvp : true,
    },
    welcome_screen: {
      enabled: true,
      message: welcomeMessage || DEFAULT_WELCOME_MESSAGE,
    },
    background_image:
      typeof s.background_image === 'string' &&
      /^https?:\/\//i.test(s.background_image)
        ? s.background_image
        : null,
  };
}

export default function EventWizard({
  initialHasSession,
  isAnonymous,
  initialDraft = null,
  legacy = false,
}: Props) {
  const initialStep =
    typeof initialDraft?.wizard_step === 'number' &&
    initialDraft.wizard_step >= 1 &&
    initialDraft.wizard_step <= 9
      ? initialDraft.wizard_step
      : 1;

  const [step, setStep] = useState<number>(initialStep);
  const [quickStartOpen, setQuickStartOpen] = useState<boolean>(
    () => !legacy && !initialDraft
  );
  const [sessionReady, setSessionReady] = useState<boolean>(initialHasSession);
  const [sessionIsAnonymous, setSessionIsAnonymous] =
    useState<boolean>(isAnonymous);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const contentRef = useRef<HTMLDivElement | null>(null);
  const mountedRef = useRef(false);

  const [draftId, setDraftId] = useState<string | null>(
    initialDraft?.id ?? null
  );
  const [draftSlug, setDraftSlug] = useState<string | null>(
    initialDraft?.slug ?? null
  );
  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [uploadingVideo, setUploadingVideo] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(
    initialDraft ? `Editando borrador existente (${initialDraft.slug})` : null
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [tracks, setTracks] = useState<MusicTrackOption[]>([]);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [form, setForm] = useState<WizardData>(() =>
    hydrateFormFromDraft(initialDraft)
  );
  const [styleConfig, setStyleConfig] = useState<InvitationStyleConfig>(() =>
    hydrateStyleFromDraft(initialDraft)
  );
  const selectedTemplate = getTemplateMeta(styleConfig.template_key);
  const showAllSections = !legacy;

  useEffect(() => {
    if (sessionReady) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/anon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        const data = await res.json();
        if (!cancelled) {
          if (res.ok && data.ok) {
            setSessionReady(true);
            setSessionIsAnonymous(Boolean(data.isAnonymous));
          } else {
            setSessionError(
              data.error || 'No se pudo iniciar la sesión de invitado.'
            );
          }
        }
      } catch {
        if (!cancelled) {
          setSessionError('Error de conexión al iniciar sesión de invitado.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionReady]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/music');
        const json = await res.json();
        if (active && res.ok && Array.isArray(json.tracks)) {
          setTracks(json.tracks);
        }
      } catch {
        // Silencioso
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (!legacy) return;
    const target = contentRef.current;
    if (!target) return;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    target.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [legacy, step]);

  useEffect(() => {
    if (legacy) return;
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('[data-editor-section]')
    );
    if (sections.length === 0) return;

    const syncActiveSection = () => {
      const header = document.querySelector<HTMLElement>(
        '[data-testid="editor-shell"] > header'
      );
      const focusLine = (header?.getBoundingClientRect().bottom ?? 0) + 56;
      const active = sections
        .map((section) => ({
          section,
          rect: section.getBoundingClientRect(),
        }))
        .filter(
          ({ rect }) => rect.top <= focusLine && rect.bottom > focusLine
        )
        .at(-1);

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      const nextStep = atBottom
        ? Number(
            sections[sections.length - 1].getAttribute('data-editor-section')
          )
        : Number(active?.section.getAttribute('data-editor-section'));
      if (!active && !atBottom) return;
      if (Number.isFinite(nextStep)) {
        setStep((current) => (current === nextStep ? current : nextStep));
      }
    };

    let frame = 0;
    const scheduleSync = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        syncActiveSection();
      });
    };

    syncActiveSection();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync);

    return () => {
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [legacy]);

  const updateField = <K extends keyof WizardData>(
    key: K,
    value: WizardData[K]
  ) => {
    setStepError(null);
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const clearFieldError = (key: string) => {
    if (!fieldErrors[key]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const selectTemplate = (key: TemplateKey) => {
    const meta = TEMPLATES.find((t) => t.key === key);
    if (!meta) return;
    setStyleConfig((prev) => ({
      ...prev,
      template_key: key,
      primary_color: meta.defaultPrimaryColor,
      accent_color: meta.defaultAccentColor,
      font_preset: meta.defaultFont,
      animation: meta.defaultAnimation,
    }));
  };

  const applyPalette = (primary: string, accent: string) => {
    setStyleConfig((prev) => ({
      ...prev,
      primary_color: primary,
      accent_color: accent,
    }));
  };

  const toggleSection = (sec: keyof InvitationStyleConfig['sections']) => {
    setStyleConfig((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [sec]: !prev.sections[sec],
      },
    }));
  };

  const handleSaveDraft = async (
    targetStep: number = step,
    overridePhotos?: InvitationPhotos
  ): Promise<string | null> => {
    setSavingDraft(true);
    setSaveError(null);
    setSaveMessage(null);

    const payloadData = {
      ...form,
      photos: overridePhotos ?? form.photos,
    };

    try {
      const res = await fetch('/api/invitations/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftId,
          event_type: form.event_type,
          event_type_other: form.event_type_other,
          wizard_step: targetStep,
          data: payloadData,
          style: styleConfig,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        setSaveError(result.error || 'No se pudo guardar el borrador.');
        return null;
      }
      setDraftId(result.draftId);
      setDraftSlug(result.slug);
      setSaveMessage(`Borrador guardado · ${result.slug}`);
      return result.draftId as string;
    } catch {
      setSaveError('Error de red al guardar el borrador.');
      return null;
    } finally {
      setSavingDraft(false);
    }
  };

  const handleOpenFullPreview = async () => {
    if (previewLoading || !sessionReady) return;

    const previewWindow = window.open('about:blank', '_blank');
    if (!previewWindow) {
      setPreviewError(
        'Tu navegador bloqueó la nueva pestaña. Habilitala para abrir la vista previa.'
      );
      return;
    }

    setPreviewError(null);
    setPreviewLoading(true);

    try {
      const savedId = await handleSaveDraft(step);
      if (!savedId) {
        previewWindow.close();
        setPreviewError(
          'No se pudo guardar el borrador antes de abrir la vista previa.'
        );
        return;
      }

      const res = await fetch(
        `/api/invitations/${encodeURIComponent(savedId)}/preview-token`,
        { method: 'POST' }
      );
      const data = await res.json();

      if (!res.ok || !data.ok) {
        previewWindow.close();
        setPreviewError(
          data.error || 'No se pudo preparar el link de vista previa.'
        );
        return;
      }

      const path =
        typeof data.path === 'string'
          ? data.path
          : `/preview/${String(data.token || '')}`;
      const previewUrl = new URL(path, window.location.origin);
      previewUrl.searchParams.set('inv', 'Familia Gómez');
      previewUrl.searchParams.set('pax', '4');
      previewWindow.location.href = previewUrl.href;
    } catch {
      previewWindow.close();
      setPreviewError('Error de red al preparar la vista previa.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePhotoUpload = async (
    slot: 'cover' | 'gallery' | 'closing',
    rawFile: File | undefined
  ) => {
    if (!rawFile) return;
    setSaveError(null);
    setSaveMessage(null);
    setUploadingPhoto(true);

    try {
      const activeDraftId = draftId ?? (await handleSaveDraft(step));
      if (!activeDraftId) {
        setUploadingPhoto(false);
        return;
      }

      const compressed = await validateAndCompressImage(rawFile);
      const body = new FormData();
      body.append('draftId', activeDraftId);
      body.append('slot', slot);
      body.append('file', compressed.file);

      const res = await fetch('/api/invitations/upload', {
        method: 'POST',
        body,
      });
      const result = await res.json();

      if (!res.ok || !result.ok) {
        setSaveError(result.error || 'No se pudo subir la imagen.');
        return;
      }

      setForm((prev) => ({
        ...prev,
        photos: result.photos,
      }));
      setSaveMessage(
        `Foto subida (${compressed.originalSizeMb} MB → ${compressed.compressedSizeMb} MB)`
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Error al procesar la imagen.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleBackgroundUpload = async (rawFile: File | undefined) => {
    if (!rawFile) return;
    setSaveError(null);
    setSaveMessage(null);
    setUploadingPhoto(true);

    try {
      const activeDraftId = draftId ?? (await handleSaveDraft(step));
      if (!activeDraftId) return;

      const compressed = await validateAndCompressImage(rawFile);
      const body = new FormData();
      body.append('draftId', activeDraftId);
      body.append('slot', 'background');
      body.append('file', compressed.file);

      const res = await fetch('/api/invitations/upload', {
        method: 'POST',
        body,
      });
      const result = await res.json();

      if (!res.ok || !result.ok) {
        setSaveError(result.error || 'No se pudo subir la imagen de fondo.');
        return;
      }

      const backgroundImage =
        typeof result.background_image === 'string'
          ? result.background_image
          : result.url;

      if (typeof backgroundImage !== 'string') {
        setSaveError('La imagen subió pero no se pudo guardar como fondo.');
        return;
      }

      setStyleConfig((prev) => ({
        ...prev,
        background_image: backgroundImage,
      }));
      setSaveMessage(
        `Fondo subido (${compressed.originalSizeMb} MB → ${compressed.compressedSizeMb} MB)`
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Error al procesar la imagen.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removeBackgroundImage = () => {
    setStyleConfig((prev) => ({
      ...prev,
      background_image: null,
    }));
  };

  const handleVideoUpload = async (
    slot: 'cover' | 'gallery',
    rawFile: File | undefined
  ) => {
    if (!rawFile) return;
    setSaveError(null);
    setSaveMessage(null);
    setUploadingVideo(true);

    try {
      const activeDraftId = draftId ?? (await handleSaveDraft(step));
      if (!activeDraftId) return;

      const video = await validateVideoFile(rawFile, {
        maxMb: 500,
        maxDurationSeconds: 180,
      });

      const prepareRes = await fetch('/api/invitations/upload-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftId: activeDraftId,
          slot,
          contentType: rawFile.type,
          fileSize: rawFile.size,
        }),
      });
      const prepared = await prepareRes.json();

      if (!prepareRes.ok || !prepared.ok) {
        setSaveError(prepared.error || 'No se pudo preparar la subida del video.');
        return;
      }

      const uploadRes = await fetch(prepared.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': rawFile.type },
        body: rawFile,
      });

      if (!uploadRes.ok) {
        setSaveError('No se pudo subir el video a Supabase Storage.');
        return;
      }

      const finalizeRes = await fetch('/api/invitations/upload-video', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftId: activeDraftId,
          slot,
          path: prepared.path,
        }),
      });
      const result = await finalizeRes.json();

      if (!finalizeRes.ok || !result.ok) {
        setSaveError(result.error || 'No se pudo guardar el video en el borrador.');
        return;
      }

      setForm((prev) => ({
        ...prev,
        videos: result.videos,
      }));
      setSaveMessage(
        `Video subido (${video.sizeMb.toFixed(1)} MB · ${Math.round(video.durationSeconds)} s)`
      );
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Error al procesar el video.'
      );
    } finally {
      setUploadingVideo(false);
    }
  };

  const removeGalleryPhoto = (indexToRemove: number) => {
    setForm((prev) => ({
      ...prev,
      photos: {
        ...prev.photos,
        gallery: prev.photos.gallery.filter((_, idx) => idx !== indexToRemove),
      },
    }));
  };

  const removeSlotPhoto = (slot: 'cover' | 'closing') => {
    setForm((prev) => ({
      ...prev,
      photos: {
        ...prev.photos,
        [slot]: null,
      },
    }));
  };

  const removeGalleryVideo = (indexToRemove: number) => {
    setForm((prev) => ({
      ...prev,
      videos: {
        ...prev.videos,
        gallery: prev.videos.gallery.filter((_, idx) => idx !== indexToRemove),
      },
    }));
  };

  const removeCoverVideo = () => {
    setForm((prev) => ({
      ...prev,
      videos: {
        ...prev.videos,
        cover: null,
      },
    }));
  };

  const handleTogglePreviewTrack = (track: MusicTrackOption) => {
    if (!track.file_url) {
      setPlayingTrackId((prev) => (prev === track.id ? null : track.id));
      return;
    }
    if (playingTrackId === track.id) {
      audioRef.current?.pause();
      setPlayingTrackId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.src = track.file_url;
      audioRef.current.play().catch(() => {});
    }
    setPlayingTrackId(track.id);
  };

  const handleSelectLibraryTrack = (track: MusicTrackOption) => {
    updateField('music', {
      mode: 'library',
      trackId: track.id,
      trackTitle: track.title,
      trackUrl: track.file_url,
      youtubeUrl: '',
    });
  };

  const validateStep = (
    currentStep: number
  ): {
    summary: string;
    fields: Record<string, string>;
    focusId: string;
  } | null => {
    if (
      currentStep === 1 &&
      form.event_type === 'otro' &&
      !form.event_type_other.trim()
    ) {
      return {
        summary: 'Falta el nombre del evento para personalizar la invitación.',
        fields: {
          event_type_other:
            'Contanos qué evento es. Por ejemplo: Aniversario de 25 años.',
        },
        focusId: 'event-type-other',
      };
    }
    if (currentStep === 2) {
      const fields: Record<string, string> = {};
      if (!form.title.trim()) {
        fields.title = 'Escribí el nombre que va a encabezar la invitación.';
      }
      if (!form.event_date) {
        fields.event_date = 'Elegí la fecha y la hora del evento.';
      }
      if (Object.keys(fields).length > 0) {
        return {
          summary:
            'Completá los datos principales para que la portada se vea como la imaginás.',
          fields,
          focusId: fields.title ? 'invitation-title' : 'event-date',
        };
      }
    }
    if (
      currentStep === 6 &&
      form.music.mode === 'youtube' &&
      form.music.youtubeUrl.trim() &&
      !extractYouTubeId(form.music.youtubeUrl)
    ) {
      return {
        summary:
          'El link de YouTube no parece válido. Revisalo o elegí “Sin música”.',
        fields: {
          youtubeUrl:
            'Pegá un link de YouTube válido o cambiá el modo de música.',
        },
        focusId: 'music-youtube-url',
      };
    }
    return null;
  };

  const scrollToSection = (targetStep: number) => {
    if (legacy) return;
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`section-${targetStep}`);
      if (!target) return;
      target.scrollIntoView({
        behavior: 'auto',
        block: 'start',
      });
    });
  };

  const goToStep = (targetStep: number) => {
    setStepError(null);
    setFieldErrors({});
    setStep(targetStep);
    scrollToSection(targetStep);
  };

  const handleQuickStart = () => {
    setQuickStartOpen(false);
    setStepError(null);
    setFieldErrors({});
    const targetStep = form.title.trim() && form.event_date ? 2 : 1;
    setStep(targetStep);
    if (targetStep > 1) scrollToSection(targetStep);
  };

  const handleQuickStartSkip = () => {
    setQuickStartOpen(false);
    setStep(1);
  };

  const handleNext = async () => {
    if (showAllSections) {
      goToStep(Math.min(9, step + 1));
      return;
    }
    const validation = validateStep(step);
    if (validation) {
      setStepError(validation.summary);
      setFieldErrors(validation.fields);
      window.setTimeout(() => {
        document.getElementById(validation.focusId)?.focus();
      }, 80);
      return;
    }
    setStepError(null);
    setFieldErrors({});
    const nextStep = Math.min(9, step + 1);
    await handleSaveDraft(nextStep);
    setStep(nextStep);
  };

  const handleSaveAndRegister = async () => {
    const savedId = await handleSaveDraft(step);
    if (!savedId) return;
    window.location.href = '/registro?next=/mis-invitaciones';
  };

  const totalPhotos =
    (form.photos.cover ? 1 : 0) +
    form.photos.gallery.length +
    (form.photos.closing ? 1 : 0);
  const totalVideos =
    (form.videos.cover ? 1 : 0) + form.videos.gallery.length;

  const ytPreviewId = extractYouTubeId(form.music.youtubeUrl);
  const currentStepName = STEPS[step - 1]?.replace(/^\d+\.\s*/, '');
  const nextStepName = STEPS[Math.min(step, 8)]?.replace(/^\d+\.\s*/, '');

  const formCard = (
    <div
      className={`nb-wiz-card overflow-hidden ${
        legacy ? 'lg:col-span-7' : ''
      }`}
    >
      <div
        className={`border-b border-[#e8dfd0] bg-[#fbf8f2] px-4 pb-4 pt-5 sm:px-8 ${
          legacy ? '' : 'lg:hidden'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              style={{ fontFamily: SERIF_STACK }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#dccdb7] bg-[#fffdf9] text-lg font-semibold italic text-[#8a6547] shadow-[0_8px_18px_-12px_rgba(28,25,23,0.4)]"
            >
              {String(step).padStart(2, '0')}
            </span>
            <div>
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-stone-400">
                Tu invitación · {showAllSections ? 'Sección' : 'Paso'} {step} de
                9
              </p>
              <p className="mt-0.5 text-sm font-semibold text-stone-900">
                {currentStepName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenFullPreview}
              disabled={previewLoading || savingDraft || !sessionReady}
              className="nb-wiz-btn nb-wiz-btn-secondary px-3 py-2 text-[10px]"
            >
              {previewLoading ? 'Preparando...' : 'Ver completa'}
            </button>
            <span className="hidden rounded-full border border-[#e4d6c2] bg-white/70 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-stone-500 sm:inline-flex">
              {draftId ? 'Borrador guardado' : 'Borrador nuevo'}
            </span>
            <span className="rounded-full bg-stone-900 px-2.5 py-1 font-mono text-[9px] font-semibold text-[#fbf8f2]">
              {Math.round((step / 9) * 100)}%
            </span>
          </div>
        </div>

        <div className="mt-4 flex gap-1">
          {STEPS.map((label, idx) => {
            const stepNum = idx + 1;
            const active = stepNum === step;
            const completed = stepNum < step;
            return (
              <span
                key={label}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  active
                    ? 'bg-[#1d8bff]'
                    : completed
                      ? 'bg-[#8cc7ff]'
                      : 'bg-[#e8dfd0]'
                }`}
              />
            );
          })}
        </div>

        <div className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {STEPS.map((label, idx) => {
            const stepNum = idx + 1;
            const active = stepNum === step;
            const completed = stepNum < step;
            const stepName = label.replace(/^\d+\.\s*/, '');
            return (
              <button
                key={label}
                type="button"
                aria-current={active ? 'step' : undefined}
                aria-label={`Ir a ${showAllSections ? `la sección ${stepNum}` : `el paso ${stepNum}`}: ${stepName}`}
                onClick={() => goToStep(stepNum)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1d8bff]/25 ${
                  active
                    ? 'border-transparent bg-linear-to-r from-[#1d8bff] to-[#0b5fb8] text-white shadow-[0_10px_22px_-14px_rgba(29,139,255,0.8)]'
                    : completed
                      ? 'border-[#b9dcff] bg-[#f1f8ff] text-[#084a8f] hover:border-[#7cc0ff]'
                      : 'border-[#e8dfd0] bg-[#fffdfa] text-stone-500 hover:border-[#b9dcff] hover:text-stone-800'
                }`}
              >
                <span
                  className={`flex h-[18px] w-[18px] items-center justify-center rounded-full font-mono text-[9px] ${
                    active
                      ? 'bg-white/20 text-white'
                      : completed
                        ? 'bg-[#d7ebff] text-[#084a8f]'
                        : 'bg-[#f0eae0] text-stone-500'
                  }`}
                >
                  {completed ? '✓' : stepNum}
                </span>
                <span>{stepName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {sessionError && (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium leading-relaxed text-red-700 sm:mx-8"
        >
          {sessionError}
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium leading-relaxed text-red-700 sm:mx-8"
        >
          {saveError}
        </div>
      )}

      {saveMessage && !saveError && (
        <div
          role="status"
          className="mx-5 mt-4 rounded-xl border border-[#cdd6c4] bg-[#f4f7ef] px-4 py-3 text-xs font-medium leading-relaxed text-[#3f5233] sm:mx-8"
        >
          {saveMessage}
        </div>
      )}

      {stepError && (
        <div
          role="alert"
          className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium leading-relaxed text-amber-900 sm:mx-8"
        >
          {stepError}
        </div>
      )}

      <div ref={contentRef} className="scroll-mt-24 p-5 sm:p-8">
        <div
          className={
            showAllSections
              ? 'divide-y divide-[#e8dfd0] [&>div]:py-8 [&>div:first-child]:pt-0'
              : ''
          }
        >
        {(showAllSections || step === 1) && (
          <div id="section-1" data-editor-section="1" className="scroll-mt-52 lg:scroll-mt-44">
            <WizardStepHeader step={1} sectionMode={showAllSections} />

            <div className="grid gap-3 sm:grid-cols-2">
              {EVENT_TYPES.map((item) => {
                const selected = form.event_type === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateField('event_type', item.id)}
                    className={`cursor-pointer rounded-2xl border p-4 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/10 ${
                      selected
                        ? 'border-stone-900 bg-stone-900 text-white shadow-sm'
                        : 'border-stone-200 bg-white text-stone-900 hover:border-stone-400 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div
                      className={`mt-1 text-xs ${
                        selected ? 'text-stone-300' : 'text-stone-500'
                      }`}
                    >
                      {item.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            {form.event_type === 'otro' && (
              <div className="mt-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
                <label className={labelClass}>
                  ¿Qué evento es? <span className="text-red-500">*</span>
                </label>
                <input
                  id="event-type-other"
                  type="text"
                  value={form.event_type_other}
                  onChange={(e) =>
                    updateField('event_type_other', e.target.value)
                  }
                  placeholder="Ej: Aniversario de 25 años"
                  aria-invalid={Boolean(fieldErrors.event_type_other)}
                  className={`${inputClass} ${
                    fieldErrors.event_type_other
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500/10'
                      : ''
                  }`}
                />
                {fieldErrors.event_type_other ? (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {fieldErrors.event_type_other}
                  </p>
                ) : (
                  <FieldHint>
                    Este nombre reemplaza a “Otro evento” en la invitación.
                  </FieldHint>
                )}
              </div>
            )}
          </div>
        )}

        {(showAllSections || step === 2) && (
          <div id="section-2" data-editor-section="2" className="scroll-mt-52 lg:scroll-mt-44">
            <WizardStepHeader step={2} sectionMode={showAllSections} />

            <div className="space-y-4">
              <div>
                <label className={labelClass}>
                  {form.event_type === 'casamiento'
                    ? 'Nombres de los novios'
                    : 'Nombre o título'}{' '}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  id="invitation-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Ej: Camila & Mateo"
                  aria-invalid={Boolean(fieldErrors.title)}
                  className={`${inputClass} ${
                    fieldErrors.title
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500/10'
                      : ''
                  }`}
                />
                {fieldErrors.title ? (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {fieldErrors.title}
                  </p>
                ) : (
                  <FieldHint>
                    Es el título principal de la portada. Podés usar nombres,
                    apodos o el nombre del festejado.
                  </FieldHint>
                )}
              </div>
              <div>
                <label className={labelClass}>
                  Fecha y hora <span className="text-red-500">*</span>
                </label>
                <input
                  id="event-date"
                  type="datetime-local"
                  value={form.event_date}
                  onChange={(e) => updateField('event_date', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.event_date)}
                  className={`${inputClass} ${
                    fieldErrors.event_date
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-500/10'
                      : ''
                  }`}
                />
                {fieldErrors.event_date ? (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {fieldErrors.event_date}
                  </p>
                ) : (
                  <FieldHint>
                    Se muestra en la portada y en el bloque de fecha. Si todavía
                    no tenés el horario exacto, podés ajustarlo más adelante.
                  </FieldHint>
                )}
              </div>
              <div>
                <label className={labelClass}>Frase de bienvenida</label>
                <textarea
                  rows={3}
                  value={form.welcome_phrase}
                  onChange={(e) =>
                    updateField('welcome_phrase', e.target.value)
                  }
                  className={inputClass}
                />
                <FieldHint>
                  Una o dos frases cálidas para recibir a tus invitados. Aparece
                  debajo de la portada.
                </FieldHint>
              </div>
            </div>
          </div>
        )}

        {(showAllSections || step === 3) && (
          <div id="section-3" data-editor-section="3" className="scroll-mt-52 lg:scroll-mt-44">
            <WizardStepHeader step={3} sectionMode={showAllSections} />

            <SectionToggle
              enabled={styleConfig.sections.location}
              onToggle={() => toggleSection('location')}
              title="Mostrar ubicación en la invitación"
              description="Si lo desactivás, la invitación no muestra el bloque de lugar ni los botones de Maps."
            />

            {styleConfig.sections.location ? (
              <div className="mt-4 space-y-4">
                {form.event_type === 'casamiento' && (
                  <div className={`space-y-3 ${panelClass}`}>
                    <div className="text-xs font-bold uppercase tracking-wider text-stone-700">
                      Ceremonia
                    </div>
                    <input
                      type="text"
                      value={form.ceremony_name}
                      onChange={(e) =>
                        updateField('ceremony_name', e.target.value)
                      }
                      placeholder="Nombre de la iglesia o registro civil"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={form.ceremony_address}
                      onChange={(e) =>
                        updateField('ceremony_address', e.target.value)
                      }
                      placeholder="Dirección de la ceremonia"
                      className={inputClass}
                    />
                    <input
                      type="url"
                      value={form.ceremony_maps_url}
                      onChange={(e) =>
                        updateField('ceremony_maps_url', e.target.value)
                      }
                      placeholder="Link de Google Maps de la ceremonia (opcional)"
                      className={inputClass}
                    />
                    <FieldHint>
                      Si completás el link, tus invitados podrán abrir la
                      ubicación desde el celular.
                    </FieldHint>
                  </div>
                )}

                <div className={`space-y-3 ${panelClass}`}>
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-700">
                    {form.event_type === 'casamiento'
                      ? 'Fiesta / Recepción'
                      : 'Lugar del evento'}
                  </div>
                  <input
                    type="text"
                    value={form.venue_name}
                    onChange={(e) => updateField('venue_name', e.target.value)}
                    placeholder="Nombre del salón o quinta"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={form.venue_address}
                    onChange={(e) =>
                      updateField('venue_address', e.target.value)
                    }
                    placeholder="Dirección completa"
                    className={inputClass}
                  />
                  <input
                    type="url"
                    value={form.venue_maps_url}
                    onChange={(e) =>
                      updateField('venue_maps_url', e.target.value)
                    }
                    placeholder="Link de Google Maps (https://maps.google.com/...)"
                    className={inputClass}
                  />
                  <FieldHint>
                    Podés pegar el link de Google Maps del lugar. Si no lo
                    tenés, la dirección se muestra igual.
                  </FieldHint>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-[#d8c9b4] bg-[#faf7f1] px-4 py-3 text-xs leading-relaxed text-stone-500">
                La ubicación está oculta. Activá la sección para cargar el lugar
                y los links de Maps.
              </div>
            )}
          </div>
        )}

        {(showAllSections || step === 4) && (
          <div id="section-4" data-editor-section="4" className="scroll-mt-52 lg:scroll-mt-44">
            <WizardStepHeader step={4} sectionMode={showAllSections} />

            <SectionToggle
              enabled={styleConfig.sections.details}
              onToggle={() => toggleSection('details')}
              title="Mostrar protagonistas y detalles"
              description="Agrupa padres, padrinos, edad o nombre del bebé según el tipo de evento."
            />

            {styleConfig.sections.details ? (
              <div className="mt-4 space-y-4">
                {(form.event_type === 'casamiento' ||
                  form.event_type === 'quince' ||
                  form.event_type === 'baby_shower' ||
                  form.event_type === 'otro') && (
                  <div>
                    <label className={labelClass}>Padres / Anfitriones</label>
                    <input
                      type="text"
                      value={form.parents_or_hosts}
                      onChange={(e) =>
                        updateField('parents_or_hosts', e.target.value)
                      }
                      placeholder="Ej: Marta & Jorge · Silvia & Carlos"
                      className={inputClass}
                    />
                    <FieldHint>
                      Se muestra como “Familias” o “Anfitriones” según el
                      evento.
                    </FieldHint>
                  </div>
                )}
                {(form.event_type === 'casamiento' ||
                  form.event_type === 'quince' ||
                  form.event_type === 'bautismo') && (
                  <div>
                    <label className={labelClass}>Padrinos</label>
                    <input
                      type="text"
                      value={form.godparents}
                      onChange={(e) =>
                        updateField('godparents', e.target.value)
                      }
                      placeholder="Nombres de los padrinos"
                      className={inputClass}
                    />
                    <FieldHint>
                      Opcional. Aparecen junto a los anfitriones en la
                      invitación.
                    </FieldHint>
                  </div>
                )}
                {form.event_type === 'cumple' && (
                  <div>
                    <label className={labelClass}>Edad que cumple</label>
                    <input
                      type="number"
                      value={form.age}
                      onChange={(e) => updateField('age', e.target.value)}
                      placeholder="Ej: 30"
                      className={inputClass}
                    />
                    <FieldHint>
                      Se muestra como “30 años” junto al título de la
                      invitación.
                    </FieldHint>
                  </div>
                )}
                {(form.event_type === 'baby_shower' ||
                  form.event_type === 'bautismo') && (
                  <div>
                    <label className={labelClass}>Nombre del bebé</label>
                    <input
                      type="text"
                      value={form.baby_name}
                      onChange={(e) => updateField('baby_name', e.target.value)}
                      placeholder="Nombre del bebé"
                      className={inputClass}
                    />
                    <FieldHint>
                      Se usa junto a la fecha y a la frase de bienvenida.
                    </FieldHint>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-[#d8c9b4] bg-[#faf7f1] px-4 py-3 text-xs leading-relaxed text-stone-500">
                Los protagonistas están ocultos. Activá la sección para mostrar
                padres, padrinos o edad en la invitación.
              </div>
            )}
          </div>
        )}

        {(showAllSections || step === 5) && (
          <div id="section-5" data-editor-section="5" className="scroll-mt-52 lg:scroll-mt-44">
            <WizardStepHeader step={5} sectionMode={showAllSections} />

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3">
              <p className="text-xs leading-relaxed text-stone-500">
                Fotos JPG, PNG o WEBP con compresión automática (máximo 8). Videos
                MP4 o WEBM de hasta 3 min y 500 MB.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-stone-800 ring-1 ring-stone-200">
                  {totalPhotos} / 8 fotos
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-stone-800 ring-1 ring-stone-200">
                  {totalVideos} videos
                </span>
              </div>
            </div>

            {uploadingPhoto && (
              <div className="mb-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-800">
                Comprimiendo imagen y subiendo a Storage...
              </div>
            )}

            {uploadingVideo && (
              <div className="mb-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-800">
                Subiendo video a Storage...
              </div>
            )}

            <SectionToggle
              enabled={styleConfig.sections.gallery}
              onToggle={() => toggleSection('gallery')}
              title="Mostrar galería de fotos y videos"
              description="Si la ocultás, las fotos y videos de galería se conservan pero no aparecen en la invitación."
            />

            <div className="mt-4 space-y-4">
              <div className={panelClass}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-stone-900">
                      1. Foto de portada
                    </span>
                    <span className="ml-2 rounded-full bg-stone-900 px-2 py-0.5 text-xs font-semibold text-white">
                      Obligatoria · 1 foto
                    </span>
                  </div>
                  {form.photos.cover && (
                    <button
                      type="button"
                      onClick={() => removeSlotPhoto('cover')}
                      className="cursor-pointer text-xs font-medium text-red-600 hover:underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>

                <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3 text-xs font-semibold text-stone-600 transition hover:border-stone-400 hover:bg-stone-50">
                  <span>
                    {form.photos.cover
                      ? 'Cambiar foto de portada'
                      : 'Seleccionar foto de portada'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPhoto || uploadingVideo}
                    onChange={(e) =>
                      handlePhotoUpload('cover', e.target.files?.[0])
                    }
                    className="hidden"
                  />
                </label>
                <FieldHint>
                  Es la primera imagen que ven tus invitados. Elegí una foto
                  horizontal y con buena luz.
                </FieldHint>

                {form.photos.cover && (
                  <img
                    src={form.photos.cover}
                    alt="Miniatura de portada"
                    className="mt-3 h-28 w-full rounded-xl border border-stone-200 object-cover"
                  />
                )}
              </div>

              <div className={panelClass}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-stone-900">
                      2. Video de portada
                    </span>
                    <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-700">
                      Opcional · 1 video
                    </span>
                  </div>
                  {form.videos.cover && (
                    <button
                      type="button"
                      onClick={removeCoverVideo}
                      className="cursor-pointer text-xs font-medium text-red-600 hover:underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <FieldHint>
                  Se reproduce en silencio y en loop como fondo de la portada.
                  Si no hay video, se sigue usando la foto de portada.
                </FieldHint>
                <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3 text-xs font-semibold text-stone-600 transition hover:border-stone-400 hover:bg-stone-50">
                  <span>
                    {form.videos.cover
                      ? 'Cambiar video de portada'
                      : 'Seleccionar video de portada'}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    disabled={uploadingPhoto || uploadingVideo}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      handleVideoUpload('cover', file);
                    }}
                    className="hidden"
                  />
                </label>
                {form.videos.cover && (
                  <video
                    src={form.videos.cover}
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    className="mt-3 max-h-52 w-full rounded-xl border border-stone-200 bg-black object-cover"
                  />
                )}
              </div>

              {styleConfig.sections.gallery ? (
                <div className={panelClass}>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-stone-900">
                        3. Galería de fotos
                      </span>
                      <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-800">
                        Hasta 6 fotos ({form.photos.gallery.length}/6)
                      </span>
                    </div>
                  </div>
                  <FieldHint>
                    Se muestra como una grilla curada después de la portada.
                    Podés subir menos de 6.
                  </FieldHint>

                  {form.photos.gallery.length < 6 && (
                    <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3 text-xs font-semibold text-stone-600 transition hover:border-stone-400 hover:bg-stone-50">
                      <span>+ Agregar foto a la galería</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadingPhoto || uploadingVideo}
                        onChange={(e) =>
                          handlePhotoUpload('gallery', e.target.files?.[0])
                        }
                        className="hidden"
                      />
                    </label>
                  )}

                  {form.photos.gallery.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {form.photos.gallery.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative overflow-hidden rounded-xl border border-stone-200"
                        >
                          <img
                            src={url}
                            alt={`Galería ${idx + 1}`}
                            className="h-20 w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeGalleryPhoto(idx)}
                            className="absolute top-1 right-1 cursor-pointer rounded-md bg-stone-900/80 px-1.5 py-0.5 text-xs font-semibold text-white hover:bg-red-600"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d8c9b4] bg-[#faf7f1] px-4 py-3 text-xs leading-relaxed text-stone-500">
                  La galería está oculta. Podés volver a activarla cuando
                  quieras sin perder las fotos ni los videos cargados.
                </div>
              )}

              {styleConfig.sections.gallery && (
                <div className={panelClass}>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-stone-900">
                        4. Videos de la galería
                      </span>
                      <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-800">
                        Hasta 3 videos ({form.videos.gallery.length}/3)
                      </span>
                    </div>
                  </div>
                  <FieldHint>
                    Se muestran en la misma grilla que las fotos, después de
                    ellas. MP4 o WEBM de hasta 3 min y 500 MB.
                  </FieldHint>
                  {form.videos.gallery.length < 3 && (
                    <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3 text-xs font-semibold text-stone-600 transition hover:border-stone-400 hover:bg-stone-50">
                      <span>+ Agregar video a la galería</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        disabled={uploadingPhoto || uploadingVideo}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleVideoUpload('gallery', file);
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                  {form.videos.gallery.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {form.videos.gallery.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative overflow-hidden rounded-xl border border-stone-200 bg-black"
                        >
                          <video
                            src={url}
                            muted
                            playsInline
                            preload="metadata"
                            className="h-24 w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeGalleryVideo(idx)}
                            className="absolute top-1 right-1 cursor-pointer rounded-md bg-stone-900/80 px-1.5 py-0.5 text-xs font-semibold text-white hover:bg-red-600"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className={panelClass}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-stone-900">
                      5. Foto de cierre
                    </span>
                    <span className="ml-2 rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold text-stone-700">
                      Opcional · 1 foto
                    </span>
                  </div>
                  {form.photos.closing && (
                    <button
                      type="button"
                      onClick={() => removeSlotPhoto('closing')}
                      className="cursor-pointer text-xs font-medium text-red-600 hover:underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>

                <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3 text-xs font-semibold text-stone-600 transition hover:border-stone-400 hover:bg-stone-50">
                  <span>
                    {form.photos.closing
                      ? 'Cambiar foto de cierre'
                      : 'Seleccionar foto de cierre'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPhoto || uploadingVideo}
                    onChange={(e) =>
                      handlePhotoUpload('closing', e.target.files?.[0])
                    }
                    className="hidden"
                  />
                </label>
                <FieldHint>
                  Se muestra cerca de la confirmación, como cierre emocional de
                  la invitación.
                </FieldHint>

                {form.photos.closing && (
                  <img
                    src={form.photos.closing}
                    alt="Miniatura de cierre"
                    className="mt-3 h-24 w-full rounded-xl border border-stone-200 object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {(showAllSections || step === 6) && (
          <div
            id="section-6"
            data-editor-section="6"
            className="scroll-mt-52 lg:scroll-mt-44 space-y-4"
          >
            <WizardStepHeader step={6} sectionMode={showAllSections} />

            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['none', 'Sin música'],
                  ['library', 'Biblioteca libre de derechos'],
                  ['youtube', 'Link de YouTube'],
                ] as const
              ).map(([modeKey, modeLabel]) => {
                const active = form.music.mode === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() =>
                      updateField('music', {
                        ...form.music,
                        mode: modeKey,
                      })
                    }
                    className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/10 ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-white shadow-sm'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400 hover:bg-stone-50'
                    }`}
                  >
                    {modeLabel}
                  </button>
                );
              })}
            </div>

            {form.music.mode !== 'none' && (
              <div>
                <label className={labelClass} htmlFor="music-track-title">
                  Nombre de la canción
                </label>
                <input
                  id="music-track-title"
                  type="text"
                  maxLength={80}
                  value={form.music.trackTitle}
                  onChange={(e) =>
                    updateField('music', {
                      ...form.music,
                      trackTitle: e.target.value,
                    })
                  }
                  placeholder="Ej.: Perfect — Ed Sheeran"
                  className={inputClass}
                />
                <FieldHint>
                  Es el nombre que se muestra en el reproductor compacto de la
                  invitación. Si lo dejás vacío, usamos “{DEFAULT_MUSIC_TITLE}
                  ”.
                </FieldHint>
              </div>
            )}

            {form.music.mode === 'library' && (
              <div className={`space-y-2.5 ${panelClass}`}>
                <div className="text-xs font-semibold text-stone-700">
                  Pistas disponibles ({tracks.length})
                </div>
                {tracks.map((track) => {
                  const isSelected = form.music.trackId === track.id;
                  const isPlaying = playingTrackId === track.id;
                  return (
                    <div
                      key={track.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                        isSelected
                          ? 'border-stone-900 bg-white shadow-2xs'
                          : 'border-stone-200 bg-white/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectLibraryTrack(track)}
                        className="cursor-pointer flex-1 text-left"
                      >
                        <div className="text-sm font-semibold text-stone-900">
                          {track.title}{' '}
                          {isSelected && (
                            <span className="text-xs text-emerald-700">
                              (Seleccionada)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-stone-500">
                          {track.artist || 'NB Invitaciones'}
                          {track.mood ? ` · ${track.mood}` : ''}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTogglePreviewTrack(track)}
                        className="cursor-pointer rounded-lg border border-stone-300 bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-200"
                      >
                        {isPlaying ? 'Pausar' : '▶ Escuchar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {form.music.mode === 'youtube' && (
              <div className={`space-y-3 ${panelClass}`}>
                <label className={labelClass}>Pegá el enlace de YouTube</label>
                <input
                  id="music-youtube-url"
                  type="url"
                  value={form.music.youtubeUrl}
                  onChange={(e) => {
                    clearFieldError('youtubeUrl');
                    updateField('music', {
                      ...form.music,
                      mode: 'youtube',
                      youtubeUrl: e.target.value,
                    });
                  }}
                  placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/..."
                  aria-invalid={Boolean(fieldErrors.youtubeUrl)}
                  className={`${inputClass} ${
                    fieldErrors.youtubeUrl ||
                    (form.music.youtubeUrl && !ytPreviewId)
                      ? 'border-amber-300 focus:border-amber-500 focus:ring-amber-500/10'
                      : ''
                  }`}
                />
                {fieldErrors.youtubeUrl ? (
                  <p className="text-xs font-medium text-red-600">
                    {fieldErrors.youtubeUrl}
                  </p>
                ) : form.music.youtubeUrl && !ytPreviewId ? (
                  <p className="text-xs text-amber-700">
                    Ingresá una URL válida de YouTube para detectar el video.
                  </p>
                ) : null}
                {ytPreviewId && (
                  <p className="text-xs font-medium text-emerald-700">
                    Audio detectado (ID: {ytPreviewId}). Se reproduce en segundo
                    plano desde el reproductor compacto, sin mostrar el video.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {(showAllSections || step === 7) && (
          <div id="section-7" data-editor-section="7" className="scroll-mt-52 lg:scroll-mt-44">
            <WizardStepHeader step={7} sectionMode={showAllSections} />

            <SectionToggle
              enabled={styleConfig.sections.rsvp}
              onToggle={() => toggleSection('rsvp')}
              title="Recibir confirmaciones online"
              description="Muestra el formulario de RSVP y el botón de confirmación en la invitación."
            />

            {styleConfig.sections.rsvp ? (
              <div className="mt-4 space-y-4">
                <div>
                  <label className={labelClass}>
                    Fecha límite para confirmar
                  </label>
                  <input
                    type="date"
                    value={form.rsvp_deadline}
                    onChange={(e) =>
                      updateField('rsvp_deadline', e.target.value)
                    }
                    className={inputClass}
                  />
                  <FieldHint>
                    Opcional. Si no la completás, no se muestra fecha límite.
                    Pasada esta fecha, el formulario se cierra automáticamente.
                  </FieldHint>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-[#d8c9b4] bg-[#faf7f1] px-4 py-3 text-xs leading-relaxed text-stone-500">
                La confirmación está oculta. La invitación se muestra como
                información abierta, sin formulario de RSVP.
              </div>
            )}

            <div className="mt-4">
              <label className={labelClass}>Código de vestimenta</label>
              <input
                type="text"
                value={form.dress_code}
                onChange={(e) => updateField('dress_code', e.target.value)}
                placeholder="Ej: Elegante Sport"
                className={inputClass}
              />
              <FieldHint>
                Si lo dejás vacío, la invitación no muestra la sección de
                vestimenta.
              </FieldHint>
            </div>
          </div>
        )}

        {(showAllSections || step === 8) && (
          <div id="section-8" data-editor-section="8" className="scroll-mt-52 lg:scroll-mt-44">
            <WizardStepHeader step={8} sectionMode={showAllSections} />

            <SectionToggle
              enabled={styleConfig.sections.extras}
              onToggle={() => toggleSection('extras')}
              title="Mostrar información útil"
              description="Agrupa cronograma, hospedaje, regalos y hashtag en un solo bloque."
            />

            {styleConfig.sections.extras ? (
              <div className="mt-4 space-y-4">
                <div>
                  <label className={labelClass}>Cronograma</label>
                  <input
                    type="text"
                    value={form.schedule_text}
                    onChange={(e) =>
                      updateField('schedule_text', e.target.value)
                    }
                    placeholder="21:00 Recepción · 22:30 Cena · 01:00 Fiesta"
                    className={inputClass}
                  />
                  <FieldHint>
                    Separá los momentos con “·” para que se muestren como una
                    línea de tiempo.
                  </FieldHint>
                </div>
                <div>
                  <label className={labelClass}>Hospedaje</label>
                  <input
                    type="text"
                    value={form.lodging_text}
                    onChange={(e) =>
                      updateField('lodging_text', e.target.value)
                    }
                    placeholder="Hoteles o recomendaciones cercanas"
                    className={inputClass}
                  />
                  <FieldHint>
                    Opcional. Ideal para invitados que vienen de otra ciudad.
                  </FieldHint>
                </div>
                <div>
                  <label className={labelClass}>Alias / CBU para regalos</label>
                  <input
                    type="text"
                    value={form.gift_alias}
                    onChange={(e) => updateField('gift_alias', e.target.value)}
                    placeholder="Ej: camila.mateo.boda"
                    className={inputClass}
                  />
                  <FieldHint>
                    Si lo completás, aparece en Información útil. Dejalo vacío
                    si no querés incluir regalos.
                  </FieldHint>
                </div>
                <div>
                  <label className={labelClass}>Hashtag</label>
                  <input
                    type="text"
                    value={form.hashtag}
                    onChange={(e) => updateField('hashtag', e.target.value)}
                    placeholder="#CamiYMateo2026"
                    className={inputClass}
                  />
                  <FieldHint>
                    Opcional. Se muestra como etiqueta para compartir fotos en
                    redes.
                  </FieldHint>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-[#d8c9b4] bg-[#faf7f1] px-4 py-3 text-xs leading-relaxed text-stone-500">
                La información útil está oculta. Podés activarla para mostrar
                cronograma, hospedaje, regalos o hashtag.
              </div>
            )}
          </div>
        )}

        {(showAllSections || step === 9) && (
          <div
            id="section-9"
            data-editor-section="9"
            className="scroll-mt-52 lg:scroll-mt-44 space-y-5"
          >
            <WizardStepHeader step={9} sectionMode={showAllSections} />

            <div>
              <div className="mb-2.5">
                <div className="text-xs font-semibold text-stone-700">
                  Estilo visual
                </div>
                <p className="mt-0.5 text-xs text-stone-400">
                  Cada diseño combina estructura, paleta y tipografía. Después
                  podés ajustar todo.
                </p>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {TEMPLATES.map((tpl) => {
                  const active = styleConfig.template_key === tpl.key;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => selectTemplate(tpl.key)}
                      aria-pressed={active}
                      className={`cursor-pointer rounded-2xl border p-2.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/10 ${
                        active
                          ? 'border-stone-900 bg-stone-950 text-white shadow-lg'
                          : 'border-stone-200 bg-white text-stone-900 hover:border-stone-400 hover:bg-stone-50'
                      }`}
                    >
                      <TemplateThumb templateKey={tpl.key} />
                      <div className="mt-2.5 flex items-start justify-between gap-2 px-0.5">
                        <div>
                          <div className="text-[11px] font-bold leading-tight">
                            {tpl.name}
                          </div>
                          <div
                            className={`mt-0.5 text-[10px] font-medium ${
                              active ? 'text-amber-200' : 'text-stone-500'
                            }`}
                          >
                            {TEMPLATE_PERSONALITY[tpl.key]}
                          </div>
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            active
                              ? 'bg-amber-300 text-stone-950'
                              : 'bg-stone-100 text-stone-500'
                          }`}
                        >
                          {active ? '✓' : ''}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`space-y-4 ${panelClass}`}>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-stone-700">
                      Paletas recomendadas
                    </div>
                    <p className="mt-0.5 text-xs text-stone-400">
                      Combinaciones armónicas para {selectedTemplate.name}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTemplate(styleConfig.template_key)}
                    className="cursor-pointer text-[10px] font-semibold text-stone-500 underline decoration-stone-300 underline-offset-4 transition hover:text-stone-900"
                  >
                    Restablecer estilo
                  </button>
                </div>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {selectedTemplate.palettes.map((palette) => {
                    const active =
                      styleConfig.primary_color.toLowerCase() ===
                        palette.primary.toLowerCase() &&
                      styleConfig.accent_color.toLowerCase() ===
                        palette.accent.toLowerCase();
                    return (
                      <button
                        key={palette.name}
                        type="button"
                        onClick={() =>
                          applyPalette(palette.primary, palette.accent)
                        }
                        aria-pressed={active}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/10 ${
                          active
                            ? 'border-stone-900 bg-stone-900 text-white'
                            : 'border-stone-200 bg-white text-stone-800 hover:border-stone-400'
                        }`}
                      >
                        <span className="flex -space-x-1">
                          <span
                            className="h-5 w-5 rounded-full ring-2 ring-white/70"
                            style={{ backgroundColor: palette.primary }}
                          />
                          <span
                            className="h-5 w-5 rounded-full ring-2 ring-white/70"
                            style={{ backgroundColor: palette.accent }}
                          />
                        </span>
                        <span className="text-xs font-semibold">
                          {palette.name}
                        </span>
                        {active && <span className="ml-auto text-xs">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Color principal</label>
                  <div className="mt-1.5 flex items-center gap-3">
                    <input
                      type="color"
                      value={styleConfig.primary_color}
                      onChange={(e) =>
                        setStyleConfig((prev) => ({
                          ...prev,
                          primary_color: e.target.value,
                        }))
                      }
                      className="h-10 w-14 cursor-pointer rounded-lg border border-stone-300 bg-white"
                    />
                    <span className="font-mono text-xs text-stone-600">
                      {styleConfig.primary_color}
                    </span>
                  </div>
                  <FieldHint>Botones, títulos y acentos principales.</FieldHint>
                </div>

                <div>
                  <label className={labelClass}>Color de acento</label>
                  <div className="mt-1.5 flex items-center gap-3">
                    <input
                      type="color"
                      value={styleConfig.accent_color}
                      onChange={(e) =>
                        setStyleConfig((prev) => ({
                          ...prev,
                          accent_color: e.target.value,
                        }))
                      }
                      className="h-10 w-14 cursor-pointer rounded-lg border border-stone-300 bg-white"
                    />
                    <span className="font-mono text-xs text-stone-600">
                      {styleConfig.accent_color}
                    </span>
                  </div>
                  <FieldHint>
                    Detalles, líneas y fondos suaves decorativos.
                  </FieldHint>
                </div>
              </div>
            </div>

            <div className={`space-y-4 ${panelClass}`}>
              <div>
                <div className="flex items-end justify-between gap-2">
                  <label className={labelClass}>Tipografía</label>
                  <span className="text-[10px] text-stone-400">
                    Se aplica a títulos y textos
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {FONT_OPTIONS.map((font) => {
                    const active = styleConfig.font_preset === font.key;
                    return (
                      <button
                        key={font.key}
                        type="button"
                        onClick={() =>
                          setStyleConfig((prev) => ({
                            ...prev,
                            font_preset: font.key,
                          }))
                        }
                        aria-pressed={active}
                        className={`relative cursor-pointer overflow-hidden rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/10 ${
                          active
                            ? 'border-stone-900 bg-stone-950 text-white'
                            : 'border-stone-200 bg-white text-stone-900 hover:border-stone-400'
                        }`}
                        style={{ fontFamily: getFontFamily(font.key) }}
                      >
                        <span className="text-2xl leading-none">Aa</span>
                        <span className="mt-1 block text-[11px] font-semibold">
                          {font.name}
                        </span>
                        <span
                          className={`mt-0.5 block text-[10px] leading-snug ${
                            active ? 'text-white/60' : 'text-stone-500'
                          }`}
                        >
                          {font.description}
                        </span>
                        {active && (
                          <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-amber-300 text-[9px] font-bold text-stone-950">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div
                  className="mt-3 rounded-xl border border-stone-200 bg-white px-4 py-3"
                  style={{
                    fontFamily: getFontFamily(styleConfig.font_preset),
                  }}
                >
                  <p className="text-[10px] font-sans font-semibold uppercase tracking-[0.18em] text-stone-400">
                    Así se va a leer
                  </p>
                  <p className="mt-1 text-2xl leading-tight text-stone-900">
                    Sofía & Mariano
                  </p>
                  <p className="mt-1 text-sm text-stone-500">
                    La elección perfecta para tu celebración.
                  </p>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-stone-700">
                  Animaciones
                </div>
                <p className="mt-0.5 text-xs text-stone-400">
                  Se respeta automáticamente la preferencia de movimiento
                  reducido del dispositivo.
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {ANIMATION_OPTIONS.map((option) => {
                    const active = styleConfig.animation === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() =>
                          setStyleConfig((prev) => ({
                            ...prev,
                            animation: option.key,
                          }))
                        }
                        aria-pressed={active}
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/10 ${
                          active
                            ? 'border-stone-900 bg-stone-900 text-white'
                            : 'border-stone-200 bg-white text-stone-800 hover:border-stone-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold">
                            {option.name}
                          </span>
                          {active && <span className="text-xs">✓</span>}
                        </div>
                        <p
                          className={`mt-0.5 text-[11px] leading-snug ${active ? 'text-white/65' : 'text-stone-500'}`}
                        >
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className={`space-y-3 ${panelClass}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-stone-700">
                    Imagen de fondo
                  </div>
                  <p className="mt-0.5 text-xs text-stone-400">
                    Se muestra detrás de toda la invitación con un velo suave
                    para mantener la legibilidad.
                  </p>
                </div>
                {styleConfig.background_image && (
                  <button
                    type="button"
                    onClick={removeBackgroundImage}
                    className="cursor-pointer text-xs font-medium text-red-600 hover:underline"
                  >
                    Quitar
                  </button>
                )}
              </div>
              <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3 text-xs font-semibold text-stone-600 transition hover:border-stone-400 hover:bg-stone-50">
                <span>
                  {uploadingPhoto
                    ? 'Subiendo imagen...'
                    : styleConfig.background_image
                      ? 'Cambiar imagen de fondo'
                      : 'Seleccionar imagen de fondo'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingPhoto || uploadingVideo}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    handleBackgroundUpload(file);
                  }}
                  className="hidden"
                />
              </label>
              {styleConfig.background_image && (
                <img
                  src={styleConfig.background_image}
                  alt="Fondo de la invitación"
                  className="h-32 w-full rounded-xl border border-stone-200 object-cover"
                />
              )}
              <FieldHint>
                JPG, PNG o WEBP. Se comprime automáticamente antes de subirla.
              </FieldHint>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
              <div>
                <div className="text-xs font-semibold text-stone-700">
                  Pantalla de bienvenida
                </div>
                <p className="mt-0.5 text-xs text-stone-400">
                  Todas las invitaciones incluyen un sobre inicial antes de
                  abrir la invitación. Ideal para recibir a cada invitado por su
                  nombre.
                </p>
              </div>

              <div className="mt-4">
                <label
                  className={labelClass}
                  htmlFor="welcome-screen-message"
                >
                  Mensaje de bienvenida
                </label>
                <input
                  id="welcome-screen-message"
                  type="text"
                  maxLength={120}
                  value={styleConfig.welcome_screen.message}
                  onChange={(event) =>
                    setStyleConfig((prev) => ({
                      ...prev,
                      welcome_screen: {
                        ...prev.welcome_screen,
                        message: event.target.value,
                      },
                    }))
                  }
                  placeholder={DEFAULT_WELCOME_MESSAGE}
                  className={inputClass}
                />
                <FieldHint>
                  Aparece antes de abrir la invitación, junto al título del
                  evento y los anfitriones.
                </FieldHint>
                <p className="mt-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-[11px] leading-relaxed text-stone-500">
                  Personalizá por invitado agregando{' '}
                  <code className="rounded bg-stone-100 px-1 py-0.5 text-[10px] text-stone-700">
                    {'?inv=Familia Gómez&pax=4'}
                  </code>{' '}
                  al final del link. Así se muestra su nombre y la cantidad de
                  lugares reservados.
                </p>
              </div>
            </div>

            <div>
              <SectionToggle
                enabled={form.enable_countdown}
                onToggle={() =>
                  updateField('enable_countdown', !form.enable_countdown)
                }
                title="Cuenta regresiva en vivo"
                description="Muestra días, horas, minutos y segundos hasta la fecha del evento. Se activa por defecto cuando hay fecha cargada."
              />
              {!form.event_date && (
                <p className="mt-2 text-xs font-medium text-amber-700">
                  Cargá la fecha y hora en el paso 2 para que la cuenta
                  regresiva aparezca en la invitación.
                </p>
              )}
            </div>

            <div>
              <div className="mb-2.5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-stone-700">
                    Secciones incluidas
                  </div>
                  <p className="mt-0.5 text-xs text-stone-400">
                    La portada y los datos principales siempre se muestran.
                  </p>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    [
                      'details',
                      'Protagonistas',
                      'Padres, padrinos, edad o bebé',
                    ],
                    [
                      'location',
                      'Ubicación',
                      'Lugar, dirección y links de Maps',
                    ],
                    [
                      'gallery',
                      'Galería',
                      'Grilla de fotos después de la portada',
                    ],
                    [
                      'extras',
                      'Información útil',
                      'Cronograma, hospedaje, regalos y hashtag',
                    ],
                    [
                      'rsvp',
                      'Confirmación',
                      'Formulario de RSVP y fecha límite',
                    ],
                  ] as const
                ).map(([key, label, description]) => {
                  const enabled = styleConfig.sections[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleSection(key)}
                      aria-pressed={enabled}
                      className={`cursor-pointer rounded-2xl border p-3.5 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/10 ${
                        enabled
                          ? 'border-emerald-200 bg-emerald-50/60 hover:border-emerald-300'
                          : 'border-stone-200 bg-stone-50 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="text-sm font-semibold text-stone-900">
                            {label}
                          </span>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-stone-500">
                            {description}
                          </p>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-9 shrink-0 rounded-full p-0.5 transition ${
                            enabled ? 'bg-emerald-600' : 'bg-stone-300'
                          }`}
                        >
                          <span
                            className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                              enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </div>
                      <span
                        className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                          enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {enabled ? 'Se muestra' : 'Oculta'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        </div>

        <div className="mt-8 border-t border-[#e8dfd0] pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToStep(Math.max(1, step - 1))}
                disabled={step === 1 || savingDraft || uploadingPhoto || uploadingVideo}
                className={secondaryButtonClass}
              >
                ← Anterior
              </button>
              <span className="hidden text-[10px] font-medium text-stone-400 sm:inline">
                {currentStepName} · {Math.round((step / 9) * 100)}%
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSaveDraft(step)}
                disabled={savingDraft || uploadingPhoto || uploadingVideo || !sessionReady}
                className={secondaryButtonClass}
              >
                {savingDraft
                  ? 'Guardando...'
                  : draftId
                    ? 'Guardar cambios'
                    : 'Guardar borrador'}
              </button>

              {sessionIsAnonymous && (
                <button
                  type="button"
                  onClick={handleSaveAndRegister}
                  disabled={savingDraft || uploadingPhoto || uploadingVideo || !sessionReady}
                  className={accentButtonClass}
                >
                  Guardar con mi cuenta
                </button>
              )}

              {step < 9 && (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={savingDraft || uploadingPhoto || uploadingVideo || !sessionReady}
                  className={primaryButtonClass}
                >
                  Siguiente
                  <span className="hidden sm:inline">: {nextStepName} →</span>
                  <span className="sm:hidden"> →</span>
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-stone-400">
            {showAllSections
              ? 'Usá Guardar para conservar los cambios. Podés moverte entre secciones libremente.'
              : 'Al avanzar guardamos tu borrador. Podés volver a cualquier paso sin perder los cambios.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#e8dfd0] bg-[#fbf8f2] px-5 py-3 text-[11px] text-stone-500 sm:px-8">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${sessionReady ? 'bg-emerald-500' : 'bg-amber-500'}`}
          ></span>
          {!sessionReady
            ? 'Sin sesión'
            : sessionIsAnonymous
              ? 'Modo invitado'
              : 'Cuenta registrada'}
          {sessionReady ? ' (conectada)' : ''}
        </span>
        <span className="text-stone-300">·</span>
        <span>{draftSlug ? `Editando: ${draftSlug}` : 'Borrador nuevo'}</span>
      </div>
    </div>
  );

  const previewPanel = (
    <InvitationPreview
      data={form}
      style={styleConfig}
      onOpenFullPreview={handleOpenFullPreview}
      previewLoading={previewLoading}
      previewError={previewError}
    />
  );

  if (legacy) {
    return (
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <audio
          ref={audioRef}
          onEnded={() => setPlayingTrackId(null)}
          className="hidden"
        />
        {formCard}
        <div className="lg:col-span-5">{previewPanel}</div>
      </div>
    );
  }

  return (
    <div
      data-testid="editor-shell"
      className="nb-wiz-shell relative min-h-screen"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#d8b892]/15 to-transparent"
      />
      <audio
        ref={audioRef}
        onEnded={() => setPlayingTrackId(null)}
        className="hidden"
      />

      <header className="nb-wiz-header sticky top-16 z-30 border-b">
        <div className="relative mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <a
              href="/mis-invitaciones"
              aria-label="Volver a mis invitaciones"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dccdb7] bg-[#fffdf9] text-sm text-stone-700 transition hover:border-[#b08968] hover:text-stone-900"
            >
              ←
            </a>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 font-mono">
                <span className="rounded-full bg-stone-900 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#fbf8f2]">
                  {draftId ? 'Borrador' : 'Nuevo'}
                </span>
                <span className="rounded-full border border-[#e4d6c2] bg-[#fffdf9] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-stone-500">
                  {selectedTemplate.name.replace(/^\d+\.\s*/, '')}
                </span>
              </div>
              <p
                data-testid="editor-title"
                className="mt-0.5 truncate text-sm font-bold text-stone-900"
              >
                {form.title.trim() || 'Invitación sin título'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {saveMessage && !saveError && (
              <span className="hidden items-center gap-1.5 rounded-full border border-[#cdd6c4] bg-[#f4f7ef] px-2.5 py-1 text-[10px] font-semibold text-[#3f5233] md:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6b7c59]" />
                {saveMessage}
              </span>
            )}
            <a
              href="/ayuda"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center rounded-full border border-[#dbe8f6] bg-[#f5faff] px-3 py-2 text-[11px] font-semibold text-[#0b5fb8] transition hover:border-[#9fcbff] hover:text-[#084a8f] sm:inline-flex"
            >
              ¿Cómo funciona?
            </a>
            <button
              type="button"
              onClick={() => handleSaveDraft(step)}
              disabled={savingDraft || uploadingPhoto || uploadingVideo || !sessionReady}
              className="nb-wiz-btn nb-wiz-btn-secondary px-3.5 py-2 text-[11px]"
            >
              {savingDraft ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              type="button"
              onClick={handleOpenFullPreview}
              disabled={previewLoading || savingDraft || !sessionReady}
              className="nb-wiz-btn nb-wiz-btn-primary px-3.5 py-2 text-[11px]"
            >
              {previewLoading ? 'Preparando...' : 'Vista previa'}
            </button>
            {sessionIsAnonymous && (
              <button
                type="button"
                onClick={handleSaveAndRegister}
                disabled={savingDraft || uploadingPhoto || uploadingVideo || !sessionReady}
                className={`${accentButtonClass} px-3.5 py-2 text-[11px]`}
              >
                Guardar cuenta
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[210px_minmax(0,1fr)_minmax(0,420px)]">
          <aside className="hidden lg:block">
            <div className="sticky top-[140px] space-y-3">
              <nav className="rounded-2xl border border-[#e8dfd0] bg-[#fffdf9]/95 p-2.5 shadow-[0_18px_40px_-32px_rgba(28,25,23,0.45)]">
                <p className="flex items-center gap-2 px-2 pb-2 pt-1 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#8a6547]">
                  <span className="h-px w-4 bg-[#d8c6ae]" />
                  Pasos del editor
                </p>
                <div className="space-y-0.5">
                  {STEPS.map((label, idx) => {
                    const stepNum = idx + 1;
                    const active = stepNum === step;
                    const completed = stepNum < step;
                    const stepName = label.replace(/^\d+\.\s*/, '');
                    return (
                      <button
                        key={label}
                        type="button"
                        aria-current={active ? 'step' : undefined}
                        onClick={() => goToStep(stepNum)}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                          active
                            ? 'bg-linear-to-r from-[#1d8bff] to-[#0b5fb8] text-white shadow-[0_12px_24px_-18px_rgba(29,139,255,0.8)]'
                            : completed
                              ? 'text-[#084a8f] hover:bg-[#f1f8ff]'
                              : 'text-stone-600 hover:bg-[#f6f0e6]'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[9px] ${
                            active
                              ? 'bg-white/20 text-white'
                              : completed
                                ? 'bg-[#d7ebff] text-[#084a8f]'
                                : 'bg-[#f0eae0] text-stone-500'
                          }`}
                        >
                          {completed ? '✓' : stepNum}
                        </span>
                        <span className="truncate">{stepName}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>

              <div className="rounded-2xl border border-[#e8dfd0] bg-[#fbf8f2] p-3.5">
                <div className="flex items-center justify-between font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-stone-500">
                  <span>Progreso</span>
                  <span className="text-[#0b5fb8]">
                    {Math.round((step / 9) * 100)}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#ece3d5]">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-[#1d8bff] to-[#0b5fb8] transition-all"
                    style={{ width: `${Math.round((step / 9) * 100)}%` }}
                  />
                </div>
                <p className="mt-2 truncate font-mono text-[9px] text-stone-400">
                  {draftSlug
                    ? `Editando: ${draftSlug}`
                    : 'Borrador sin guardar'}
                </p>
                <button
                  type="button"
                  onClick={() => setQuickStartOpen(true)}
                  className="mt-2.5 w-full cursor-pointer rounded-full border border-[#e0d5c3] bg-[#fffdf9] px-2 py-1.5 text-[10px] font-semibold text-stone-600 transition hover:border-[#c9b79c] hover:text-stone-900"
                >
                  Cambiar inicio rápido
                </button>
              </div>
            </div>
          </aside>

          <div className="min-w-0">{formCard}</div>

          <aside className="hidden xl:block">
            <div className="sticky top-[140px]">{previewPanel}</div>
          </aside>
        </div>
      </div>

      {quickStartOpen && (
        <QuickStartPanel
          eventType={form.event_type}
          title={form.title}
          eventDate={form.event_date}
          templateKey={styleConfig.template_key}
          onEventTypeChange={(value) => updateField('event_type', value)}
          onTitleChange={(value) => updateField('title', value)}
          onEventDateChange={(value) => updateField('event_date', value)}
          onTemplateChange={selectTemplate}
          onStart={handleQuickStart}
          onSkip={handleQuickStartSkip}
        />
      )}
    </div>
  );
}
