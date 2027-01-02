/** Minimal TypeScript types for the subset of the YouTube IFrame Player API we use. */
export interface YouTubePlayerInstance {
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  destroy: () => void;
}

export interface YouTubePlayerEvent {
  target: YouTubePlayerInstance;
  data: number;
}

export interface YouTubePlayerOptions {
  host?: string;
  videoId: string;
  width?: string | number;
  height?: string | number;
  playerVars?: {
    rel?: 0 | 1;
    playsinline?: 0 | 1;
    start?: number;
    modestbranding?: 0 | 1;
  };
  events?: {
    onReady?: (event: YouTubePlayerEvent) => void;
    onStateChange?: (event: YouTubePlayerEvent) => void;
    onError?: (event: YouTubePlayerEvent) => void;
  };
}

export interface YouTubeNamespace {
  Player: new (
    element: HTMLElement | string,
    options: YouTubePlayerOptions,
  ) => YouTubePlayerInstance;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_API_SCRIPT_SRC = 'https://www.youtube.com/iframe_api';

let apiLoadPromise: Promise<YouTubeNamespace> | null = null;

/**
 * Extract the 11-character YouTube video ID from common YouTube URL formats:
 * - youtube.com/watch?v=ID
 * - youtu.be/ID
 * - youtube.com/embed/ID or youtube-nocookie.com/embed/ID
 * - youtube.com/shorts/ID
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parsed.pathname === '/watch') {
      candidate = parsed.searchParams.get('v');
    } else if (parsed.pathname.startsWith('/embed/')) {
      candidate = parsed.pathname.split('/')[2] ?? null;
    } else if (parsed.pathname.startsWith('/shorts/')) {
      candidate = parsed.pathname.split('/')[2] ?? null;
    }
  }

  if (!candidate) return null;
  return YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
}

/** Map YouTube IFrame API numeric error codes to readable user messages. */
export function getYouTubeErrorMessage(code: number): string {
  switch (code) {
    case 2:
      return 'This video URL contains an invalid YouTube video ID.';
    case 5:
      return 'This video cannot be played in the embedded HTML5 player.';
    case 100:
      return 'This video was removed or marked as private on YouTube.';
    case 101:
    case 150:
      return 'The video owner has disabled inline embedding for this video.';
    default:
      return 'Could not load this YouTube video. Please check the URL or try again later.';
  }
}

/** Format seconds as MM:SS (or H:MM:SS for videos >= 1 hour). */
export function formatPlaybackTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Load the YouTube IFrame API script once and reuse the same promise across mounts. */
export function loadYouTubeIframeApi(): Promise<YouTubeNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube Player API requires a browser environment.'));
  }

  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<YouTubeNamespace>((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        apiLoadPromise = null;
        reject(new Error('YouTube Player API loaded without YT.Player.'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${YOUTUBE_API_SCRIPT_SRC}"]`,
    );

    if (existingScript) {
      return;
    }

    const script = document.createElement('script');
    script.src = YOUTUBE_API_SCRIPT_SRC;
    script.async = true;
    script.onerror = () => {
      apiLoadPromise = null;
      reject(new Error('Could not load the YouTube player script. Check your connection.'));
    };
    document.head.appendChild(script);
  });

  return apiLoadPromise;
}
