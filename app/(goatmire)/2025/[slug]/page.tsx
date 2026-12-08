import Link from "next/link";
import { notFound } from "next/navigation";
import { getListing, formatDuration, talkHref } from "@/lib/goatmire";
import { loadWatchVideo } from "@/lib/goatmire-video";
import { Header25 } from "@/components/goatmire/chrome";
import { Watch } from "@/components/goatmire/watch";
import { Watched } from "@/components/goatmire/watched";

export const revalidate = 60;

function summary(text?: string | null): string | undefined {
  if (!text) return undefined;
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 200 ? `${t.slice(0, 197).replace(/\s+\S*$/, "")}…` : t;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const mine = (await getListing(2025)).find((l) => l.slug === slug);
  if (!mine) return { title: "2025" };
  const title = mine.by ? `${mine.title}, ${mine.by}` : mine.title;
  const description = summary(mine.talk?.description) ?? "Goatmire Elixir 2025, Varbergs Teater.";
  // Lars designed a card for every 2025 talk; that is the share image.
  const thumb = mine.video.thumbnail;
  const images = thumb ? [{ url: thumb, width: 1280, height: 720, alt: title }] : undefined;
  return {
    title,
    description,
    openGraph: { title, description, type: "video.other", images },
    twitter: { card: "summary_large_image", title, description, images: thumb ? [thumb] : undefined },
  };
}

export default async function Watch2025({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t } = await searchParams;
  const listing = await getListing(2025);
  const mine = listing.find((l) => l.slug === slug);
  if (!mine) notFound(); // nothing out in Bold for this address
  const video = await loadWatchVideo(mine.video.uuid);
  const description = video.description || mine.talk?.description;

  const meta = (
    <div className="wmeta25">
      <h1>{mine.title}</h1>
      {mine.by && <div className="who big">{mine.by}</div>}
      {description && <p className="desc">{description}</p>}
    </div>
  );

  const aside = (
    <div>
      <div className="sidehd">All talks</div>
      {listing.map((l) => {
        const cur = l.slug === slug;
        const v = l.video;
        return (
          <Link key={l.slug} href={talkHref(2025, l)} className={`up${cur ? " cur" : ""}`} aria-current={cur ? "page" : undefined}>
            <span className="tw">
              {v.thumbnail ? <img src={v.thumbnail} alt="" loading="lazy" /> : <span className="noimg" />}
              {cur && <span className="eq" aria-hidden><i /><i /><i /></span>}
              {!cur && <Watched videoId={v.id} />}
            </span>
            <span>
              <span className="ut">{l.title}</span>
              <span className="who">{l.by && `${l.by} · `}{formatDuration(v.duration)}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="y25 page25">
      <Header25 />
      <Watch
        video={video}
        startTime={t ? Number(t) : undefined}
        dialect="y25"
        meta={meta}
        aside={aside}
        pendingText="No transcript for this one yet."
      />
    </div>
  );
}
