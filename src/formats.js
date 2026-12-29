// Shared by Node and the browser.
export const FORMATS = {
  reels: [1080, 1920],
  feed: [1080, 1350],
  square: [1080, 1080],
  youtube: [1920, 1080],
  '4k': [3840, 2160],
};

export function parseSize(text) {
  const m = /^(\d+)x(\d+)$/i.exec(text || '');
  if (!m) return null;
  const size = [Number(m[1]), Number(m[2])];
  // H.264 with yuv420p needs even dimensions.
  return size.every((n) => n >= 16 && n <= 7680 && n % 2 === 0) ? size : null;
}
