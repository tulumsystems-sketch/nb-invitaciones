const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);

export interface ValidatedVideo {
  durationSeconds: number;
  sizeMb: number;
}

function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const cleanup = () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
    };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('No se pudo leer la duración del video.'));
    }, 8000);

    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const duration = video.duration;
      cleanup();
      resolve(duration);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error('No se pudo leer el video. Probá con un MP4 o WEBM válido.'));
    };
    video.src = url;
  });
}

export async function validateVideoFile(
  file: File,
  options?: { maxMb?: number; maxDurationSeconds?: number }
): Promise<ValidatedVideo> {
  const maxMb = options?.maxMb ?? 500;
  const maxDurationSeconds = options?.maxDurationSeconds ?? 180;

  if (!ALLOWED_VIDEO_TYPES.has(file.type)) {
    throw new Error('Formato no permitido. Solo se aceptan videos MP4 o WEBM.');
  }

  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > maxMb) {
    throw new Error(`El video supera el peso máximo de ${maxMb} MB.`);
  }

  const durationSeconds = await readVideoDuration(file);
  if (durationSeconds > maxDurationSeconds) {
    throw new Error(
      `El video dura ${Math.round(durationSeconds)} s y supera el máximo de ${maxDurationSeconds} s.`
    );
  }

  return {
    durationSeconds,
    sizeMb: Number(sizeMb.toFixed(2)),
  };
}
