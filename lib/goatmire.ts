import "server-only";

import { unstable_cache } from "next/cache";
import type { Video } from "@boldvideo/bold-js";
import { getTenantContext } from "@/lib/get-tenant-context";
import { isReleased } from "@/lib/release";
import content2025 from "@/content/2025.json";
import content2026 from "@/content/2026.json";

export type Year = 2025 | 2026;

export interface Speaker {
  name: string;
  role?: string;
  photo?: string | null;
}

export interface TalkEntry {
  kind: "talk";
  time: string;
  minutes: number;
  title: string;
  sessionId: string;
  speakers: Speaker[];
  description?: string;
  /** URL segment: /2025/<slug> */
  slug: string;
  /** Bold hashid; kept for old links only */
  videoId?: string | null;
  /** Bold internal id; what the server fetches by */
  uuid?: string;
}

export interface Extra {
  slug: string;
  title: string;
  videoId: string;
  uuid: string;
}

export interface NoteEntry {
  kind: "note" | "break";
  time: string;
  minutes: number;
  title: string;
}

export type Entry = TalkEntry | NoteEntry;

export interface Day {
  id: string;
  date: string;
  title: string;
  track: string;
  entries: Entry[];
}

export interface Programme {
  year: Year;
  days: Day[];
  extras?: Extra[];
}

export const PROGRAMMES: Record<Year, Programme> = {
  2025: content2025 as Programme,
  2026: content2026 as Programme,
};

export function isYear(value: string): value is "2025" | "2026" {
  return value === "2025" || value === "2026";
}

export function talks(year: Year): TalkEntry[] {
  return PROGRAMMES[year].days.flatMap((d) =>
    d.entries.filter((e): e is TalkEntry => e.kind === "talk")
  );
}

export function talkHref(year: Year, t: { slug: string }): string {
  return `/${year}/${t.slug}`;
}

/** Bold internal id → where it lives here, for routing search results. */
export async function searchIndex(): Promise<Record<string, { year: Year; slug: string }>> {
  const map: Record<string, { year: Year; slug: string }> = {};
  for (const year of [2025, 2026] as Year[]) {
    for (const t of talks(year)) if (t.uuid) map[t.uuid] = { year, slug: t.slug };
    for (const x of PROGRAMMES[year].extras ?? []) map[x.uuid] = { year, slug: x.slug };
    // What is actually out wins: a replaced recording or a video the JSON
    // does not know still routes to its page.
    for (const l of await getListing(year)) map[l.video.uuid] = { year, slug: l.slug };
  }
  return map;
}

export function speakerLine(t: TalkEntry): string {
  const names = t.speakers.map((s) => s.name);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

export interface VideoSummary {
  /** Bold hashid (watch progress is keyed by it) */
  id: string;
  uuid: string;
  title: string;
  duration: number;
  thumbnail: string | null;
  publishedAt?: string | null;
  /** Bold's own slug for the video ("title-speaker") */
  boldSlug?: string | null;
}

/**
 * Everything Lars has published in Bold, by internal id. This is the single
 * source of truth for what plays here: unlisted or draft videos never appear,
 * so a talk goes from "Soon" to playable the moment he publishes it. Bold also
 * lists videos whose publish date is still ahead; getAvailable holds those back.
 */
export const getPublished = unstable_cache(
  async (): Promise<Record<string, VideoSummary>> => {
    const context = await getTenantContext({ includeSettings: false });
    if (!context) return {};
    const res = await context.client.videos.list(200);
    const out: Record<string, VideoSummary> = {};
    for (const v of (res?.data ?? []) as Video[]) {
      const internalId = (v as unknown as { internalId?: string }).internalId;
      if (!internalId) continue;
      out[internalId] = {
        id: v.id,
        uuid: internalId,
        title: v.title,
        duration: v.duration ?? 0,
        thumbnail: v.thumbnail ?? null,
        publishedAt: (v as unknown as { publishedAt?: string | null }).publishedAt ?? null,
        boldSlug: v.slug ?? null,
      };
    }
    return out;
  },
  ["goatmire-published-v3"],
  { revalidate: 60 }
);

const getUnpublished = unstable_cache(
  async (uuid: string): Promise<VideoSummary | null> => {
    const context = await getTenantContext({ includeSettings: false });
    if (!context) return null;
    try {
      const { data: v } = await context.client.videos.get(uuid);
      return { id: v.id, uuid, title: v.title, duration: v.duration ?? 0, thumbnail: v.thumbnail ?? null };
    } catch {
      return null;
    }
  },
  ["goatmire-unpublished"],
  { revalidate: 60 }
);

const YEARS: Year[] = [2025, 2026];

function editionStart(year: Year): string {
  return PROGRAMMES[year].days[0]?.date ?? "1970-01-01";
}

/** "Title - Speaker", as videos are named in Bold. */
function splitTitle(title: string): { title: string; by: string } {
  const at = title.lastIndexOf(" - ");
  return at < 0 ? { title, by: "" } : { title: title.slice(0, at).trim(), by: title.slice(at + 3).trim() };
}

/**
 * Whether a Bold title ("Title - Speaker & Speaker") names exactly these
 * speakers, in any order and however their shared surname is written.
 */
function credits(title: string, speakers: string[]): boolean {
  const named = new Set(speakers.flatMap(words));
  const by = words(splitTitle(title).by).filter((w) => w !== "and");
  if (by.length > 0 && by.every((w) => named.has(w)) && Array.from(named).every((w) => by.includes(w))) return true;
  return speakers.length === 1 && title.toLowerCase().endsWith(speakers[0].toLowerCase());
}

/**
 * What Bold has out for an edition. A video belongs to the edition it was
 * published during. The JSON only decorates a video (speaker, photo,
 * description, a readable URL): it is joined by id, or failing that by the
 * speakers credited in the video title, so a replaced recording still finds
 * its talk. A video the JSON knows nothing about is listed all the same.
 */
async function resolve(
  year: Year,
  withScheduled = false
): Promise<{ bySlug: Record<string, VideoSummary>; loose: VideoSummary[] }> {
  // Checked per request, outside the cache: a video scheduled for later stays
  // hidden until its publish date passes, then appears by itself.
  // withScheduled also lets through the ones still waiting for their date.
  const published = Object.fromEntries(
    Object.entries(await getPublished()).filter(([, v]) => withScheduled || isReleased(v.publishedAt))
  );
  // Ids the JSON pins to a talk are never handed to another one. A returning
  // speaker's older talk must never fill a new slot.
  const claimed = new Set<string>();
  for (const y of YEARS) {
    for (const t of talks(y)) if (t.uuid) claimed.add(t.uuid);
    for (const x of PROGRAMMES[y].extras ?? []) claimed.add(x.uuid);
  }
  const from = editionStart(year);
  const until = YEARS.map(editionStart).filter((d) => d > from).sort()[0] ?? "9999";
  const free = Object.values(published).filter((v) => {
    const at = v.publishedAt ?? "";
    return !claimed.has(v.uuid) && at >= from && at < until;
  });

  const bySlug: Record<string, VideoSummary> = {};
  const items: Array<{ slug: string; uuid?: string; speakers?: string[] }> = [
    ...talks(year).map((t) => ({ slug: t.slug, uuid: t.uuid, speakers: t.speakers.map((s) => s.name) })),
    ...(PROGRAMMES[year].extras ?? []).map((x) => ({ slug: x.slug, uuid: x.uuid })),
  ];
  // Behind deployment protection only: show unpublished talks for review.
  const preview = process.env.GOATMIRE_SHOW_UNPUBLISHED === "1";
  const unmatched: typeof items = [];
  for (const t of items) {
    if (t.uuid && published[t.uuid]) bySlug[t.slug] = published[t.uuid];
    else unmatched.push(t);
  }
  const used = new Set<string>();
  for (const t of unmatched) {
    const names = t.speakers ?? [];
    const hit = names.length ? free.find((v) => !used.has(v.uuid) && credits(v.title, names)) : undefined;
    if (hit) {
      used.add(hit.uuid);
      bySlug[t.slug] = hit;
    } else if (preview && t.uuid) {
      const v = await getUnpublished(t.uuid);
      if (v) bySlug[t.slug] = v;
    }
  }
  return { bySlug, loose: free.filter((v) => !used.has(v.uuid)) };
}

export interface Listed {
  /** URL segment: the talk's slug, or the Bold hashid when the JSON has no talk for it */
  slug: string;
  title: string;
  /** Speaker line */
  by: string;
  talk: TalkEntry | null;
  video: VideoSummary;
}

/** Everything out for a year in Bold's publish-date order, first published first. */
export async function getListing(year: Year, withScheduled = false): Promise<Listed[]> {
  const { bySlug, loose } = await resolve(year, withScheduled);
  const out: Listed[] = [];
  for (const t of talks(year)) {
    const video = bySlug[t.slug];
    if (video) out.push({ slug: t.slug, title: t.title, by: speakerLine(t), talk: t, video });
  }
  for (const x of PROGRAMMES[year].extras ?? []) {
    const video = bySlug[x.slug];
    if (video) out.push({ slug: x.slug, title: x.title, by: "", talk: null, video });
  }
  for (const video of loose) out.push({ slug: video.id, ...splitTitle(video.title), talk: null, video });
  // No date only happens for unpublished talks in preview; they go last.
  const at = (l: Listed) => l.video.publishedAt ?? "9999";
  return out.sort((a, b) => at(a).localeCompare(at(b)));
}

/** An address that exists but has nothing to play yet. */
export interface Pending {
  slug: string;
  title: string;
  by: string;
  talk: TalkEntry | null;
  /** Known when Bold already has the video, scheduled or still private. */
  video: VideoSummary | null;
}

/**
 * What lives at /<year>/<slug>. A video that is out plays. One that is
 * scheduled, or a talk whose recording is not public yet, gets a "Not
 * published yet" page with its title and thumbnail, so the link can be checked
 * and shared ahead of time. Anything else does not exist.
 */
export async function findPage(
  year: Year,
  slug: string
): Promise<
  | { out: Listed; pending?: undefined; moved?: undefined }
  | { out?: undefined; pending: Pending; moved?: undefined }
  | { out?: undefined; pending?: undefined; moved: string }
  | null
> {
  const out = (await getListing(year)).find((l) => l.slug === slug);
  if (out) return { out };
  const known = await getListing(year, true);
  const scheduled = known.find((l) => l.slug === slug);
  if (scheduled) return { pending: scheduled };
  const moved = alias(year, slug, known);
  if (moved) return { moved };
  const talk = talks(year).find((t) => t.slug === slug);
  if (talk) {
    const video = talk.uuid ? await getUnpublished(talk.uuid) : null;
    return { pending: { slug, title: talk.title, by: speakerLine(talk), talk, video } };
  }
  const extra = PROGRAMMES[year].extras?.find((x) => x.slug === slug);
  if (extra) return { pending: { slug, title: extra.title, by: "", talk: null, video: await getUnpublished(extra.uuid) } };
  return null;
}

function words(text: string): string[] {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ł/g, "l").split(/[^a-z0-9]+/).filter(Boolean);
}

/**
 * Bold names a video "title-speaker" in its own links, and that is the form
 * people copy. Both names for a talk work: Bold's leads to the page here.
 * - Any video Bold lists is found by Bold's slug or id.
 * - A recording that is still private is not listed, so its Bold slug is
 *   worked out from the talk: its title and speakers as Bold would write
 *   them ("Nerves 2.0 - Frank Hunleth" → nerves-20-frank-hunleth), or the
 *   slug here followed by the speakers' names. A trailing "-2" that Bold adds
 *   to a replaced recording is ignored.
 */
function alias(year: Year, slug: string, known: Listed[]): string | null {
  const listed = known.find((l) => l.video.boldSlug === slug || l.video.id === slug || l.video.uuid === slug);
  if (listed) return listed.slug;
  const asked = slug.replace(/-\d+$/, "");
  const squash = (text: string) => words(text).join("");
  for (const t of talks(year)) {
    const credits = [speakerLine(t), ...t.speakers.map((s) => s.name), t.speakers.map((s) => s.name).join(" ")];
    if (credits.some((c) => squash(`${t.title} ${c}`) === squash(asked))) return t.slug;
    if (!asked.startsWith(`${t.slug}-`)) continue;
    const names = new Set(t.speakers.flatMap((s) => words(s.name)));
    const rest = asked.slice(t.slug.length + 1).split("-").filter(Boolean);
    if (rest.length > 0 && rest.every((w) => names.has(w))) return t.slug;
  }
  return null;
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}
