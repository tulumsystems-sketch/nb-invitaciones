import React, { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_WELCOME_MESSAGE,
  getTemplateTheme,
  type InvitationStyleConfig,
} from '../../lib/templates';
import {
  getCountdownMessage,
  getCountdownState,
  type CountdownState,
} from '../../lib/countdown';
import {
  DEFAULT_MUSIC_TITLE,
  getFontFamily,
  getSafeHttpUrl,
} from '../../lib/invitation-data';

export interface InvitationPhotos {
  cover: string | null;
  gallery: string[];
  closing: string | null;
}

export interface InvitationVideos {
  cover: string | null;
  gallery: string[];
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
  enable_countdown?: boolean;
  photos?: InvitationPhotos;
  videos?: InvitationVideos;
  music?: InvitationMusicConfig;
}

interface Props {
  data: PreviewData;
  style: InvitationStyleConfig;
  onOpenFullPreview?: () => void;
  previewLoading?: boolean;
  previewError?: string | null;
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

export default function InvitationPreview({
  data,
  style,
  onOpenFullPreview,
  previewLoading = false,
  previewError = null,
}: Props) {
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicStarted, setMusicStarted] = useState(false);
  const [welcomePreviewOpen, setWelcomePreviewOpen] = useState(false);
  const [countdown, setCountdown] = useState<CountdownState | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const youtubeReadyRef = useRef(false);
  const pendingYoutubePlayRef = useRef(false);

  const theme = getTemplateTheme(style);
  const fontFamily = getFontFamily(style.font_preset);
  const dateParts = getDateParts(data.event_date);
  const isClassic = theme.key === 'clasico-elegante';
  const isEditorial = theme.key === 'editorial';
  const isCorporate = theme.key === 'corporativa';
  const isColorful = theme.key === 'colorido-divertido';
  const isDark = theme.key === 'oscuro-dorado';
  const layoutClass = `nb-layout-${theme.key}`;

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
    '--nb-radius': theme.radius,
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

  const backgroundImageUrl = getSafeHttpUrl(style.background_image || '');
  const backgroundImageValue = backgroundImageUrl
    ? `linear-gradient(color-mix(in srgb, ${theme.surface} 82%, transparent), color-mix(in srgb, ${theme.surface} 82%, transparent)), url("${backgroundImageUrl}")`
    : undefined;
  const coverUrl = data.photos?.cover || null;
  const galleryUrls = (data.photos?.gallery || []).slice(0, 6);
  const closingUrl = data.photos?.closing || null;
  const coverVideoUrl = data.videos?.cover || null;
  const galleryVideoUrls = (data.videos?.gallery || []).filter(Boolean);
  const galleryItems = [
    ...galleryUrls.map((url) => ({ type: 'image' as const, url })),
    ...galleryVideoUrls.map((url) => ({ type: 'video' as const, url })),
  ];
  const showGallery =
    style.sections.gallery !== false && galleryItems.length > 0;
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
    (music?.mode === 'library' && Boolean(music.trackUrl)) ||
    (music?.mode === 'youtube' && Boolean(ytId));
  const youtubeEmbedUrl = ytId
    ? `https://www.youtube.com/embed/${ytId}?enablejsapi=1&playsinline=1&controls=0&modestbranding=1&rel=0&loop=1&playlist=${ytId}`
    : null;
  const musicTitle = music?.trackTitle?.trim() || DEFAULT_MUSIC_TITLE;
  const showCountdown =
    data.enable_countdown !== false && Boolean(data.event_date);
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
  const scheduleItems = (data.schedule_text || '')
    .split(/\s*(?:·|\||•)\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
  const titleWords = displayTitle.split(/\s+/).filter(Boolean);
  const monogram =
    titleWords.length > 1
      ? `${titleWords[0].charAt(0)} & ${titleWords[titleWords.length - 1].charAt(0)}`
      : titleWords[0]?.charAt(0) || 'NB';
  const editorialStoryUrl = galleryUrls[0] || closingUrl || null;
  const mainVenueName = data.venue_name || data.ceremony_name;

  useEffect(() => {
    if (!showCountdown) {
      setCountdown(null);
      return;
    }

    const update = () => setCountdown(getCountdownState(data.event_date));
    update();
    const intervalId = window.setInterval(update, 1000);
    return () => window.clearInterval(intervalId);
  }, [data.event_date, showCountdown]);

  useEffect(() => {
    setMusicPlaying(false);
    setMusicStarted(false);
    youtubeReadyRef.current = false;
    pendingYoutubePlayRef.current = false;
    audioRef.current?.pause();
  }, [music?.mode, music?.trackUrl, music?.youtubeUrl]);

  const sendYouTubeCommand = (func: 'playVideo' | 'pauseVideo') => {
    const iframe = iframeRef.current;
    if (!(iframe instanceof HTMLIFrameElement)) return;
    iframe.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args: [] }),
      '*'
    );
  };

  const startMusic = () => {
    if (!hasMusic || musicPlaying) return;

    if (music?.mode === 'library') {
      const audio = audioRef.current;
      if (!audio) return;

      audio
        .play()
        .then(() => {
          setMusicStarted(true);
          setMusicPlaying(true);
        })
        .catch(() => {
          setMusicStarted(false);
          setMusicPlaying(false);
        });
      return;
    }

    const iframe = iframeRef.current;
    if (
      !(iframe instanceof HTMLIFrameElement) ||
      !ytId ||
      !youtubeEmbedUrl
    ) {
      return;
    }

    setMusicStarted(true);
    setMusicPlaying(true);
    if (youtubeReadyRef.current) {
      sendYouTubeCommand('playVideo');
      return;
    }

    pendingYoutubePlayRef.current = true;
    iframe.src = `${youtubeEmbedUrl}&autoplay=1`;
  };

  const toggleMusic = () => {
    if (!hasMusic) return;

    if (musicPlaying) {
      if (music?.mode === 'library') {
        audioRef.current?.pause();
      } else {
        pendingYoutubePlayRef.current = false;
        sendYouTubeCommand('pauseVideo');
      }
      setMusicPlaying(false);
      return;
    }

    startMusic();
  };

  return (
    <div className="nb-preview-shell sticky top-20 flex max-h-[calc(100vh-10rem)] flex-col overflow-hidden rounded-[1.75rem] border border-[#e0d4c2] bg-[#fbf8f2] p-3.5 shadow-[0_28px_60px_-42px_rgba(28,25,23,0.5)] sm:p-4">
      <div className="mb-3 flex items-start justify-between gap-2 px-1">
        <div>
          <p className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#8a6547]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b08968]" />
            Vista previa en vivo
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-stone-900">
            {displayTitle}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[#e4d6c2] bg-[#fffdf9] px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-stone-500">
          {theme.number} · {theme.name}
        </span>
      </div>

      {onOpenFullPreview && (
        <button
          type="button"
          onClick={onOpenFullPreview}
          disabled={previewLoading}
          className="nb-wiz-btn nb-wiz-btn-primary mb-2.5 flex w-full items-center justify-center gap-2 px-3 py-2.5 text-[11px] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span aria-hidden="true">↗</span>
          {previewLoading ? 'Preparando vista previa...' : 'Ver invitación completa'}
        </button>
      )}

      {previewError && (
        <p
          role="alert"
          className="mb-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[10px] font-medium leading-relaxed text-red-700"
        >
          {previewError}
        </p>
      )}

      <button
        type="button"
        onClick={() => setWelcomePreviewOpen(true)}
        className="nb-wiz-btn nb-wiz-btn-secondary mb-2.5 flex w-full items-center justify-center gap-2 px-3 py-2 text-[11px]"
      >
        <span aria-hidden="true" className="text-sm">
          ✉
        </span>
        Ver pantalla de bienvenida
      </button>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[1.4rem]">
        <div className="h-full overflow-y-auto overscroll-contain">
          <div
            key={`${style.template_key}-${style.font_preset}-${style.animation}`}
            data-template={style.template_key}
            style={{
              ...themeVars,
              fontFamily,
              backgroundColor: theme.surface,
              backgroundImage:
                backgroundImageValue ?? (theme.pattern || undefined),
              backgroundSize: backgroundImageValue
                ? 'cover'
                : theme.patternSize,
              backgroundPosition: backgroundImageValue ? 'center' : undefined,
              backgroundRepeat: backgroundImageValue ? 'no-repeat' : undefined,
              borderTopWidth: theme.key === 'colorido-divertido' ? 4 : 1,
              borderTopColor:
                theme.key === 'colorido-divertido'
                  ? theme.accent
                  : theme.line,
            }}
            className={`nb-invitation nb-preview ${layoutClass} ${animationClass} mx-auto max-w-md overflow-hidden border border-[color:var(--nb-line)] shadow-sm transition-all duration-300`}
          >
            {hasMusic && (
          <div
            className={`nb-player ${musicPlaying ? 'is-playing' : ''}`}
            data-music-player
          >
            <span className="nb-player-art" aria-hidden="true">
              <span className="nb-player-eq">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </span>
            </span>
            <div className="nb-player-copy">
              <p className="nb-player-kicker">Música</p>
              <p className="nb-player-title">{musicTitle}</p>
            </div>
            <button
              type="button"
              onClick={toggleMusic}
              aria-pressed={musicPlaying}
              className="nb-player-toggle"
            >
              {musicPlaying
                ? 'Pausar'
                : musicStarted
                  ? 'Continuar'
                  : 'Reproducir'}
            </button>
          </div>
        )}

        {music?.mode === 'library' && music.trackUrl && (
          <audio
            ref={audioRef}
            src={music.trackUrl}
            loop
            preload="auto"
            className="hidden"
          />
        )}

        {music?.mode === 'youtube' && ytId && (
          <div className="nb-player-sr" aria-hidden="true">
            <iframe
              ref={iframeRef}
              src={youtubeEmbedUrl ?? undefined}
              onLoad={() => {
                youtubeReadyRef.current = true;
                if (pendingYoutubePlayRef.current) {
                  pendingYoutubePlayRef.current = false;
                  sendYouTubeCommand('playVideo');
                }
              }}
              title="Audio de la invitación"
              allow="autoplay; encrypted-media"
              tabIndex={-1}
            />
          </div>
        )}

        {isEditorial ? (
          <div className="nb-editorial-hero nb-editorial-hero--preview relative isolate overflow-hidden bg-stone-950 text-white">
            {coverVideoUrl ? (
              <video
                src={coverVideoUrl}
                poster={coverUrl || undefined}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : coverUrl ? (
              <img
                src={coverUrl}
                alt={`Portada de ${displayTitle}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="nb-editorial-fallback" aria-hidden="true">
                <span className="nb-editorial-fallback-word">{eventLabel}</span>
              </div>
            )}
            <div className="nb-editorial-shade absolute inset-0" />
            <div className="nb-editorial-rail">
              <span>NB · {eventLabel}</span>
              <span>Digital</span>
            </div>
            <div className="nb-editorial-hero-inner">
              <div className="nb-editorial-hero-copy">
                <p className="nb-cover-kicker">Edición especial</p>
                <h3 className="nb-display nb-editorial-title">
                  {displayTitle}
                </h3>
                <p className="nb-editorial-date">
                  {formatEventDate(data.event_date)}
                </p>
                {mainVenueName && (
                  <p className="nb-editorial-venue">{mainVenueName}</p>
                )}
              </div>
              <div className="nb-editorial-scroll">
                <span>Deslizá</span>
                <span aria-hidden="true">↓</span>
              </div>
            </div>
            <span aria-hidden="true" className="nb-editorial-issue">
              {theme.number}
            </span>
          </div>
        ) : isCorporate ? (
          <header className="nb-corporate-header nb-corporate-header--preview">
            <div className="nb-corporate-topline">
              <span>{eventLabel}</span>
              <span>NB Invitaciones</span>
            </div>
            <div className="nb-corporate-heading">
              <p className="nb-corporate-kicker">Celebración formal</p>
              <h3 className="nb-display">{displayTitle}</h3>
              {data.welcome_phrase && (
                <p className="nb-corporate-intro">{data.welcome_phrase}</p>
              )}
            </div>
            <div className="nb-corporate-key-grid">
              <div>
                <span>Fecha</span>
                <strong>
                  {dateParts ? `${dateParts.day} ${dateParts.month}` : '—'}
                </strong>
                <em>{dateParts?.year || 'A confirmar'}</em>
              </div>
              <div>
                <span>Horario</span>
                <strong>{dateParts?.time || '—'}</strong>
                <em>{dateParts?.weekday || 'A confirmar'}</em>
              </div>
              <div>
                <span>Lugar</span>
                <strong>{mainVenueName || 'A confirmar'}</strong>
                <em>{data.venue_address || 'Ubicación por definir'}</em>
              </div>
              <div>
                <span>Modalidad</span>
                <strong>{data.dress_code || 'Presencial'}</strong>
                <em>{scheduleItems.length > 0 ? 'Agenda' : 'Formal'}</em>
              </div>
            </div>
            {scheduleItems.length > 0 && (
              <div className="nb-corporate-header-agenda">
                <span>Agenda</span>
                <ol>
                  {scheduleItems.slice(0, 4).map((item, index) => (
                    <li key={`${item}-${index}`}>
                      <span>0{index + 1}</span>
                      <p>{item}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {(coverVideoUrl || coverUrl) && (
              <div className="nb-corporate-photo">
                {coverVideoUrl ? (
                  <video
                    src={coverVideoUrl}
                    poster={coverUrl || undefined}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-hidden="true"
                  />
                ) : (
                  <img src={coverUrl || ''} alt={`Imagen de ${displayTitle}`} />
                )}
              </div>
            )}
          </header>
        ) : coverVideoUrl || coverUrl ? (
          <div className="nb-cover relative h-72 w-full overflow-hidden bg-stone-950">
            {coverVideoUrl ? (
              <video
                src={coverVideoUrl}
                poster={coverUrl || undefined}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <img
                src={coverUrl || ''}
                alt={`Portada de ${displayTitle}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="nb-cover-shade absolute inset-0" />
            <div className="nb-cover-content text-white">
              <div className="nb-cover-meta">
                <span className="truncate">NB · {eventLabel}</span>
                <span>Digital</span>
              </div>
              <div className="pb-1">
                {isClassic && (
                  <div className="nb-classic-monogram" aria-hidden="true">
                    <span>{monogram}</span>
                  </div>
                )}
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
              {isClassic && (
                <div className="nb-classic-monogram" aria-hidden="true">
                  <span>{monogram}</span>
                </div>
              )}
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

        {!isCorporate && (
          <section
            className={`nb-intro !py-8 ${isEditorial ? 'nb-editorial-story' : ''}`}
          >
            {isEditorial ? (
              <div className="nb-editorial-story-grid">
                {editorialStoryUrl && (
                  <figure className="nb-editorial-story-media">
                    <img
                      src={editorialStoryUrl}
                      alt={`Historia de ${displayTitle}`}
                    />
                    <figcaption>Una historia para recordar</figcaption>
                  </figure>
                )}
                <div className="nb-editorial-story-copy">
                  <p className="nb-kicker">Nuestra historia</p>
                  <p className="nb-editorial-quote">
                    {data.welcome_phrase ||
                      'Nos encantaría compartir este momento tan especial con vos.'}
                  </p>
                  <div className="nb-editorial-story-rule" />
                  <p className="nb-editorial-signature">
                    {eventLabel} · {dateParts?.year || 'NB Invitaciones'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <span className="nb-watermark">{theme.ornament}</span>
                <div className="nb-intro-inner">
                  <p className="nb-kicker">Bienvenida</p>
                  <p className="nb-lead !text-lg">
                    {data.welcome_phrase ||
                      'Nos encantaría compartir este momento tan especial con vos.'}
                  </p>
                  {isColorful && (
                    <span className="nb-poster-sticker">{eventLabel}</span>
                  )}
                  {isDark && <span className="nb-gala-line" />}
                  <div className="nb-divider">
                    <span>{theme.ornament}</span>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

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
                  <p className="nb-date-value !text-sm !not-italic">
                    {data.venue_name || 'A confirmar'}
                  </p>
                  <p className="nb-date-note">
                    {data.venue_address || 'Consultá la ubicación'}
                  </p>
                </div>
              </>
            ) : (
              <div className="nb-date-cell">
                <p className="nb-date-label">Fecha</p>
                <p className="nb-date-value !text-sm !not-italic">
                  {formatEventDate(data.event_date)}
                </p>
              </div>
            )}
          </div>
        </div>

        {countdown && (
          <section
            className="nb-countdown nb-countdown--layout"
            aria-label="Cuenta regresiva para el evento"
          >
            <p className="nb-countdown-kicker">Cuenta regresiva</p>
            {countdown.status === 'upcoming' ? (
              <div className="nb-countdown-grid">
                {(
                  [
                    ['Días', countdown.parts.days, 0],
                    ['Horas', countdown.parts.hours, 2],
                    ['Minutos', countdown.parts.minutes, 2],
                    ['Segundos', countdown.parts.seconds, 2],
                  ] as const
                ).map(([label, value, pad]) => (
                  <div key={label} className="nb-countdown-cell">
                    <span className="nb-countdown-value">
                      {pad > 0 ? String(value).padStart(pad, '0') : value}
                    </span>
                    <span className="nb-countdown-label">{label}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="nb-countdown-message">
                {getCountdownMessage(countdown.status)}
              </p>
            )}
          </section>
        )}

        {style.sections.details && hasDetails && (
          <section className="nb-section nb-section--details !py-7">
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
          <section className="nb-section nb-section--location !py-7">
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
          <section className="nb-section nb-section--gallery !py-7">
            <div className="nb-section-head">
              <div className="nb-section-copy">
                <p className="nb-kicker">03 · Galería</p>
                <h4 className="nb-heading !text-2xl">Momentos</h4>
              </div>
              <span className="nb-section-rule" />
            </div>
            <div className="nb-gallery mt-4">
              {galleryItems.map((item, idx) => (
                <div key={`${item.url}-${idx}`} className="nb-gallery-item">
                  {item.type === 'video' ? (
                    <video
                      src={item.url}
                      controls
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <img src={item.url} alt={`Galería ${idx + 1}`} />
                  )}
                  <span className="nb-gallery-index">0{idx + 1}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {style.sections.extras && hasExtras && (
          <section className="nb-section nb-section--extras !py-7">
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
          <section className="nb-rsvp nb-rsvp--layout !py-8">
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

        {welcomePreviewOpen && (
          <div
            data-template={style.template_key}
            className="nb-welcome nb-welcome--embedded"
            role="dialog"
            aria-modal="true"
            aria-label="Pantalla de bienvenida"
            style={
              backgroundImageUrl
                ? {
                    fontFamily,
                    backgroundColor: theme.surface,
                    backgroundImage: `linear-gradient(color-mix(in srgb, ${theme.surface} 82%, transparent), color-mix(in srgb, ${theme.surface} 82%, transparent)), url("${backgroundImageUrl}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                  }
                : { fontFamily }
            }
          >
            <div className="nb-welcome-card">
              <span aria-hidden="true" className="nb-welcome-ornament">
                {theme.ornament}
              </span>
              <p className="nb-welcome-kicker">
                {eventLabel} · NB Invitaciones
              </p>
              <p className="nb-welcome-message">
                {style.welcome_screen?.message || DEFAULT_WELCOME_MESSAGE}
              </p>
              <h4 className="nb-welcome-title">{displayTitle}</h4>
              {data.parents_or_hosts && (
                <p className="nb-welcome-hosts">{data.parents_or_hosts}</p>
              )}
              <div className="nb-welcome-guest">
                <p className="nb-welcome-guest-label">Invitación para</p>
                <p className="nb-welcome-guest-name">Familia Gómez</p>
                <div className="nb-welcome-seats">
                  <span className="nb-welcome-seats-badge">
                    Válido para 4 personas
                  </span>
                  <p className="nb-welcome-seats-note">
                    Invitado + 3 acompañantes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWelcomePreviewOpen(false);
                  startMusic();
                }}
                className="nb-welcome-open nb-button"
              >
                Abrir invitación
              </button>
              <p className="nb-welcome-foot">
                {'Ejemplo con ?inv=Familia Gómez&pax=4'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
