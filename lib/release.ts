/**
 * Bold lists a video as soon as it is set to public, whatever its publish
 * date says. Here a publish date in the future means "not out yet".
 *
 * Bold sends the date without a zone ("2026-11-25T09:39:00"); it is UTC.
 */
export function isReleased(publishedAt: string | null | undefined, now: number = Date.now()): boolean {
  if (!publishedAt) return true;
  const zoned = /(Z|[+-]\d{2}:?\d{2})$/.test(publishedAt) ? publishedAt : `${publishedAt}Z`;
  const at = Date.parse(zoned);
  return Number.isNaN(at) || at <= now;
}
