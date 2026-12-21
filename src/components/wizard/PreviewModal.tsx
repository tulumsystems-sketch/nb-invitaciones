import React, { useEffect, useRef, useState } from 'react';

interface Props {
  open: boolean;
  url: string | null;
  title: string;
  onClose: () => void;
}

type PreviewDevice = 'mobile' | 'desktop';

export default function PreviewModal({ open, url, title, onClose }: Props) {
  const [device, setDevice] = useState<PreviewDevice>('mobile');
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.setTimeout(() => closeRef.current?.focus(), 30);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  if (!open || !url) return null;

  const embedUrl = `${url}${url.includes('?') ? '&' : '?'}embed=1`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-[#14110f]/92 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${title}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#d8b892]" />
          <div className="min-w-0">
            <p className="truncate font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-[#d8b892]">
              Vista previa privada
            </p>
            <p
              className="truncate text-base font-semibold italic text-white"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              {title}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-white/15 bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`cursor-pointer rounded-full px-3 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] transition ${
                device === 'mobile'
                  ? 'bg-[#fbf8f2] text-stone-900'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Mobile
            </button>
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`cursor-pointer rounded-full px-3 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] transition ${
                device === 'desktop'
                  ? 'bg-[#fbf8f2] text-stone-900'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Desktop
            </button>
          </div>

          <button
            type="button"
            onClick={copyLink}
            className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-[11px] font-semibold text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
          >
            {copied ? 'Link copiado ✓' : 'Copiar link'}
          </button>

          <button
            type="button"
            onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
            className="hidden cursor-pointer rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-[11px] font-semibold text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            Abrir en pestaña
          </button>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full bg-[#fbf8f2] px-4 py-2 text-[11px] font-semibold text-stone-900 transition hover:bg-white"
          >
            Cerrar
          </button>
        </div>
      </div>

      <div
        className="flex min-h-0 flex-1 justify-center overflow-hidden p-3 sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          className={`flex min-h-0 w-full flex-col overflow-hidden rounded-[1.5rem] border border-white/10 bg-[#fbf8f2] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.7)] transition-[max-width] duration-300 ${
            device === 'mobile' ? 'max-w-[390px]' : 'max-w-6xl'
          }`}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <iframe
            title={`Vista previa de ${title}`}
            src={embedUrl}
            className="h-full min-h-[70vh] w-full flex-1 bg-white"
            allow="autoplay; encrypted-media; fullscreen"
          />
        </div>
      </div>
    </div>
  );
}
