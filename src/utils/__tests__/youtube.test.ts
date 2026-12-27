import { describe, expect, it } from 'vitest';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  parseYouTubeUrl,
} from '../youtube';

describe('youtube utilities', () => {
  it('extracts IDs from youtu.be, watch?v=, /shorts/, and extra params', () => {
    expect(parseYouTubeUrl('https://youtu.be/5jDEulwWs04?si=abc123')).toMatchObject({
      valid: true,
      videoId: '5jDEulwWs04',
      canonicalUrl: 'https://www.youtube.com/watch?v=5jDEulwWs04',
    });
    expect(
      parseYouTubeUrl('https://www.youtube.com/watch?v=Sa4ZWmnSC5o&t=42s'),
    ).toMatchObject({
      valid: true,
      videoId: 'Sa4ZWmnSC5o',
    });
    expect(
      parseYouTubeUrl('https://youtube.com/shorts/ncpMkhXAykg?feature=share'),
    ).toMatchObject({
      valid: true,
      videoId: 'ncpMkhXAykg',
    });
  });

  it('rejects non-YouTube domains and malformed URLs', () => {
    expect(parseYouTubeUrl('https://vimeo.com/123456789').valid).toBe(false);
    expect(parseYouTubeUrl('https://evil.com/watch?v=5jDEulwWs04').valid).toBe(false);
    expect(parseYouTubeUrl('not-a-url').valid).toBe(false);
  });

  it('accepts empty string as valid optional link', () => {
    expect(parseYouTubeUrl('   ')).toEqual({
      valid: true,
      videoId: null,
      canonicalUrl: null,
    });
  });

  it('builds thumbnail and nocookie embed URLs', () => {
    expect(getYouTubeThumbnailUrl('5jDEulwWs04')).toBe(
      'https://i.ytimg.com/vi/5jDEulwWs04/hqdefault.jpg',
    );
    expect(getYouTubeEmbedUrl('5jDEulwWs04')).toBe(
      'https://www.youtube-nocookie.com/embed/5jDEulwWs04?rel=0',
    );
  });
});
