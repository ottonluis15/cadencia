const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export interface ParsedYouTubeUrl {
  valid: boolean;
  videoId: string | null;
  canonicalUrl: string | null;
  error?: string;
}

export function parseYouTubeUrl(input: string): ParsedYouTubeUrl {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: true, videoId: null, canonicalUrl: null };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return {
      valid: false,
      videoId: null,
      canonicalUrl: null,
      error: 'Informe uma URL válida do YouTube.',
    };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return {
      valid: false,
      videoId: null,
      canonicalUrl: null,
      error: 'Use um link http:// ou https:// do YouTube.',
    };
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      valid: false,
      videoId: null,
      canonicalUrl: null,
      error: 'Apenas links do YouTube (youtube.com ou youtu.be) são aceitos.',
    };
  }

  let candidate: string | null = null;
  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    candidate = segments[0] ?? null;
  } else if (segments[0] === 'watch' || url.searchParams.has('v')) {
    candidate = url.searchParams.get('v');
  } else if (
    (segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live') &&
    segments[1]
  ) {
    candidate = segments[1];
  }

  if (!candidate || !VIDEO_ID_REGEX.test(candidate)) {
    return {
      valid: false,
      videoId: null,
      canonicalUrl: null,
      error: 'Não foi possível identificar o vídeo neste link do YouTube.',
    };
  }

  return {
    valid: true,
    videoId: candidate,
    canonicalUrl: `https://www.youtube.com/watch?v=${candidate}`,
  };
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}
