import React, { useState } from 'react';
import {
  getTemplateTheme,
  type InvitationStyleConfig,
} from '../../lib/templates';
import { getFontFamily } from '../../lib/invitation-data';

export interface InvitationPhotos {
  cover: string | null;
  gallery: string[];
  closing: string | null;
}

export interface InvitationMusicConfig {
  mode: 'none' | 'library' | 'youtube';
  trackId: string | null;
  trackTitle: string;
  trackUrl: string;
  youtubeUrl: string;
}

export interface PreviewData {
  event_type: string;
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
  dress_code: string;
  gift_alias: string;
  schedule_text: string;
  lodging_text: string;
  hashtag: string;
  photos?: InvitationPhotos;
  music?: InvitationMusicConfig;
}

interface Props {
  data: PreviewData;
  style: InvitationStyleConfig;
}

function formatEventDate(raw: string): string {
  if (!raw) return 'Fecha y hora por confirmar';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('es-AR', {
    dateStyle: 'full',
    timeStyle: 'short',
    hour12: false,
  });
}

function getDateParts(raw: string) {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  const capitalize = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1);
  return {
    day: parsed.toLocaleDateString('es-AR', { day: '2-digit' }),
    month: capitalize(parsed.toLocaleDateString('es-AR', { month: 'long' })),
    year: parsed.toLocaleDateString('es-AR', { year: 'numeric' }),
    weekday: capitalize(
      parsed.toLocaleDateString('es-AR', { weekday: 'long' })
    ),
    time: parsed.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
  };
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  return match ? match[1] : null;
}

export default function InvitationPreview({ data, style }: Props) {
  const [audioPlaying, setAudioPlaying] = useState(false);

  const theme = getTemplateTheme(style);
  const fontFamily = getFontFamily(style.font_preset);
  const dateParts = getDateParts(data.event_date);

  const themeVars = {
    '--nb-page': theme.pageTint,
    '--nb-surface': theme.surface,
    '--nb-card': theme.card,
    '--nb-soft': theme.soft,
    '--nb-ink': theme.ink,
    '--nb-muted': theme.muted,
    '--nb-line': theme.line,
    '--nb-primary': theme.primary,
    '--nb-accent': theme.accent,
    '--nb-on-primary': theme.onPrimary,
    '--nb-on-accent': theme.onAccent,
  } as React.CSSProperties;

  const animationClass =
    style.animation === 'editorial'
      ? 'nb-preview-anim-editorial'
      : style.animation === 'dynamic'
        ? 'nb-preview-anim-dynamic'
        : style.animation === 'subtle'
          ? 'nb-preview-anim-subtle'
          : '';

  const displayTitle = data.title.trim() || 'Camila & Mateo';
  const eventLabel =
    data.event_type === 'otro'
      ? data.event_type_other.trim() || 'Celebración especial'
      : data.event_type.replace('_', ' ');

  const coverUrl = data.photos?.cover || null;
  const galleryUrls = (data.photos?.gallery || []).slice(0, 6);
  const closingUrl = data.photos?.closing || null;
  const showGallery =
    style.sections.gallery !== false && galleryUrls.length > 0;
  const hasLocation =
    Boolean(data.ceremony_name) ||
    Boolean(data.ceremony_address) ||
    Boolean(data.ceremony_maps_url) ||
    Boolean(data.venue_name) ||
    Boolean(data.venue_address) ||
    Boolean(data.venue_maps_url);

  const music = data.music;
  const ytId =
    music?.mode === 'youtube' ? extractYouTubeId(music.youtubeUrl) : null;
  const hasMusic =
    (music?.mode === 'library' && Boolean(music.trackTitle)) ||
    (music?.mode === 'youtube' && Boolean(ytId));
  const hasDetails = Boolean(
    data.parents_or_hosts ||
    data.godparents ||
    data.age ||
    data.baby_name ||
    data.dress_code
  );
  const hasExtras = Boolean(
    data.schedule_text || data.lodging_text || data.gift_alias || data.hashtag
  );

  return (
    <div className="sticky top-20 overflow-hidden rounded-3xl border border-stone-300/80 bg-gradient-to-b from-stone-200/75 to-stone-200/45 p-3.5 shadow-sm sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-300/70 bg-amber-100/95 px-3.5 py-2 text-[11px] font-semibold text-amber-950">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-600" />
          VISTA PREVIA · BORRADOR
        </span>
        <span className="rounded-lg bg-white/90 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-stone-800 shadow-2xs">
          {theme.number} · {theme.name}
        </span>
      </div>

      <div
        key={`${style.template_key}-${style.font_preset}-${style.animation}`}
        data-template={style.template_key}
        style={{
          ...themeVars,
          fontFamily,
          backgroundColor: theme.surface,
          backgroundImage: theme.pattern || undefined,
          backgroundSize: theme.patternSize,
          borderTopWidth: theme.key === 'colorido-divertido' ? 4 : 1,
          borderTopColor:
            theme.key === 'colorido-divertido' ? theme.accent : theme.line,
        }}
        className={`nb-invitation nb-preview ${animationClass} mx-auto max-w-md overflow-hidden border border-[color:var(--nb-line)] shadow-sm transition-all duration-300`}
      >
        {hasMusic && (
          <div className="nb-music">
            <span className="truncate">
              ♪{' '}
              {music?.mode === 'youtube'
                ? 'Tema en YouTube'
                : music?.trackTitle}
            </span>
            <button
              type="button"
              onClick={() => setAudioPlaying((prev) => !prev)}
              className="nb-button shrink-0 px-3 py-1 text-[10px]"
            >
              {audioPlaying ? 'Pausar' : 'Reproducir'}
            </button>
          </div>
        )}

        {audioPlaying && ytId && (
          <div className="animate-nb-fade-up border-b border-[color:var(--nb-line)] bg-stone-950 p-2">
            <iframe
              className="h-36 w-full rounded-xl"
              src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
              title="Música de la invitación"
              allow="autoplay; encrypted-media"
            />
          </div>
        )}

        {coverUrl ? (
          <div className="nb-cover relative h-72 w-full overflow-hidden bg-stone-950">
            <img
              src={coverUrl}
              alt={`Portada de ${displayTitle}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="nb-cover-shade absolute inset-0" />
            <div className="nb-cover-content text-white">
              <div className="nb-cover-meta">
                <span className="truncate">NB · {eventLabel}</span>
                <span>Digital</span>
              </div>
              <div className="pb-1">
                <p className="nb-cover-kicker">
                  {data.event_type === 'casamiento'
                    ? 'Nos casamos'
                    : data.event_type === 'quince'
                      ? 'Mis quince'
                      : data.event_type === 'cumple'
                        ? 'Una vuelta más'
                        : 'Un nuevo comienzo'}
                </p>
                <div className="nb-ornament mx-auto mt-3 text-[10px]">
                  <span>{theme.ornament}</span>
                </div>
                <h3 className="nb-display mx-auto mt-3">{displayTitle}</h3>
                <p className="nb-cover-date mt-3">
                  {formatEventDate(data.event_date)}
                </p>
                {data.venue_name && (
                  <p className="nb-cover-venue mt-1">{data.venue_name}</p>
                )}
              </div>
              <p className="nb-cover-scroll">Deslizá para ver más ↓</p>
            </div>
          </div>
        ) : (
          <header className="nb-header">
            <span className="nb-watermark">{theme.ornament}</span>
            <div className="nb-header-inner">
              <span className="nb-kicker">{eventLabel}</span>
              <p className="nb-cover-kicker mt-4">Celebremos juntos</p>
              <h3 className="nb-display mt-3 text-[color:var(--nb-ink)]">
                {displayTitle}
              </h3>
              <div className="nb-ornament mt-4 text-[10px]">
                <span>{theme.ornament}</span>
              </div>
              <p className="nb-cover-date mt-3">
                {formatEventDate(data.event_date)}
              </p>
            </div>
          </header>
        )}

        <section className="nb-intro !py-8">
          <span className="nb-watermark">{theme.ornament}</span>
          <div className="nb-intro-inner">
            <p className="nb-kicker">Bienvenida</p>
            <p className="nb-lead !text-lg">
              {data.welcome_phrase ||
                'Nos encantaría compartir este momento tan especial con vos.'}
            </p>
            <div className="nb-divider">
              <span>{theme.ornament}</span>
            </div>
          </div>
        </section>

        <div className="nb-date-strip">
          <div
            className={`nb-date-grid ${dateParts ? '' : 'nb-date-grid--single'}`}
          >
            {dateParts ? (
              <>
                <div className="nb-date-cell">
                  <p className="nb-date-label">Fecha</p>
                  <p className="nb-date-value">{dateParts.day}</p>
                  <p className="nb-date-note">
                    {dateParts.month} · {dateParts.year}
                  </p>
                </div>
                <div className="nb-date-cell">
                  <p className="nb-date-label">Hora</p>
                  <p className="nb-date-value">{dateParts.time}</p>
                  <p className="nb-date-note">{dateParts.weekday}</p>
                </div>
                <div className="nb-date-cell">
                  <p className="nb-date-label">Lugar</p>
                  <p className="nb-date-value truncate !text-sm !not-italic">
                    {data.venue_name || 'A confirmar'}
                  </p>
                  <p className="nb-date-note truncate">
                    {data.venue_address || 'Consultá la ubicación'}
                  </p>
                </div>
              </>
            ) : (
              <div className="nb-date-cell">
                <p className="nb-date-label">Fecha</p>
                <p className="nb-date-value truncate !text-sm !not-italic">
                  {formatEventDate(data.event_date)}
                </p>
              </div>
            )}
          </div>
        </div>

        {style.sections.details && hasDetails && (
          <section className="nb-section !py-7">
            <div className="nb-section-head">
              <div className="nb-section-copy">
                <p className="nb-kicker">01 · Los detalles</p>
                <h4 className="nb-heading !text-2xl">Protagonistas</h4>
              </div>
              <span className="nb-section-rule" />
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {data.parents_or_hosts && (
                <div className="nb-panel">
                  <p className="nb-panel-label">Padres / Anfitriones</p>
                  <p className="nb-panel-value">{data.parents_or_hosts}</p>
                </div>
              )}
              {data.godparents && (
                <div className="nb-panel">
                  <p className="nb-panel-label">Padrinos</p>
                  <p className="nb-panel-value">{data.godparents}</p>
                </div>
              )}
              {data.age && (
                <div className="nb-panel">
                  <p className="nb-panel-label">Festeja</p>
                  <p className="nb-panel-value nb-panel-value--xl !text-4xl">
                    {data.age}
                  </p>
                </div>
              )}
              {data.baby_name && (
                <div className="nb-panel">
                  <p className="nb-panel-label">Protagonista</p>
                  <p className="nb-panel-value">{data.baby_name}</p>
                </div>
              )}
              {data.dress_code && (
                <div className="nb-panel sm:col-span-2">
                  <p className="nb-panel-label">Código de vestimenta</p>
                  <p className="nb-panel-value text-sm">{data.dress_code}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {style.sections.location && hasLocation && (
          <section className="nb-section !py-7">
            <div className="nb-section-head">
              <div className="nb-section-copy">
                <p className="nb-kicker">02 · Ubicación</p>
                <h4 className="nb-heading !text-2xl">Dónde nos vemos</h4>
              </div>
              <span className="nb-section-rule" />
            </div>
            <div className="mt-4 space-y-2.5">
              {data.ceremony_name && (
                <div className="nb-panel nb-place">
                  <span className="nb-place-index">01</span>
                  <p className="nb-panel-label">Ceremonia</p>
                  <p className="nb-place-title">{data.ceremony_name}</p>
                  {data.ceremony_address && (
                    <p className="nb-place-address">{data.ceremony_address}</p>
                  )}
                  {data.ceremony_maps_url && (
                    <a
                      href={data.ceremony_maps_url}
                      target="_blank"
                      rel="noreferrer"
                      className="nb-link"
                    >
                      Ver en Maps →
                    </a>
                  )}
                </div>
              )}
              <div className="nb-panel nb-place">
                <span className="nb-place-index">02</span>
                <p className="nb-panel-label">
                  {data.event_type === 'casamiento'
                    ? 'Fiesta / Recepción'
                    : 'Lugar del evento'}
                </p>
                <p className="nb-place-title">
                  {data.venue_name || 'Lugar por confirmar'}
                </p>
                {data.venue_address && (
                  <p className="nb-place-address">{data.venue_address}</p>
                )}
                {data.venue_maps_url && (
                  <a
                    href={data.venue_maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="nb-link"
                  >
                    Ver en Maps →
                  </a>
                )}
              </div>
            </div>
          </section>
        )}

        {showGallery && (
          <section className="nb-section !py-7">
            <div className="nb-section-head">
              <div className="nb-section-copy">
                <p className="nb-kicker">03 · Galería</p>
                <h4 className="nb-heading !text-2xl">Momentos</h4>
              </div>
              <span className="nb-section-rule" />
            </div>
            <div className="nb-gallery mt-4">
              {galleryUrls.map((url, idx) => (
                <div key={`${url}-${idx}`} className="nb-gallery-item">
                  <img src={url} alt={`Galería ${idx + 1}`} />
                  <span className="nb-gallery-index">0{idx + 1}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {style.sections.extras && hasExtras && (
          <section className="nb-section !py-7">
            <div className="nb-section-head">
              <div className="nb-section-copy">
                <p className="nb-kicker">04 · Información útil</p>
                <h4 className="nb-heading !text-2xl">Para tener en cuenta</h4>
              </div>
              <span className="nb-section-rule" />
            </div>
            <div className="mt-4 space-y-2.5">
              {data.schedule_text && (
                <div className="nb-panel">
                  <p className="nb-panel-label">Cronograma</p>
                  <p className="nb-panel-value text-sm">{data.schedule_text}</p>
                </div>
              )}
              {data.lodging_text && (
                <div className="nb-panel">
                  <p className="nb-panel-label">Hospedaje</p>
                  <p className="nb-panel-value text-sm">{data.lodging_text}</p>
                </div>
              )}
              {data.gift_alias && (
                <div className="nb-panel">
                  <p className="nb-panel-label">Regalos</p>
                  <p className="nb-gift-alias">{data.gift_alias}</p>
                </div>
              )}
              {data.hashtag && (
                <p className="nb-hashtag !text-xl">{data.hashtag}</p>
              )}
            </div>
          </section>
        )}

        {closingUrl && (
          <div className="nb-closing !h-40">
            <img src={closingUrl} alt="Foto de cierre" />
            <div className="nb-closing-shade" />
            <p className="nb-closing-phrase">Gracias por ser parte.</p>
          </div>
        )}

        {style.sections.rsvp && (
          <section className="nb-rsvp !py-8">
            <div className="nb-rsvp-head">
              <p className="nb-kicker">Confirmación</p>
              <h4 className="nb-heading !text-2xl">¿Nos acompañás?</h4>
            </div>
            <div className="nb-rsvp-card !p-4">
              <button
                type="button"
                disabled
                className="nb-button nb-submit cursor-default opacity-95"
              >
                Confirmar asistencia
              </button>
              <p className="mt-2 text-center text-[10px] text-[color:var(--nb-muted)]">
                Se habilita al publicar la invitación
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
