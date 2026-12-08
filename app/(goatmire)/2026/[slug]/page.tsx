import { notFound } from "next/navigation";
import { getListing } from "@/lib/goatmire";
import { loadWatchVideo } from "@/lib/goatmire-video";
import { Header26, Temperature } from "@/components/goatmire/chrome";
import { Watch } from "@/components/goatmire/watch";

export const revalidate = 60;

function summary(text?: string | null): string | undefined {
  if (!text) return undefined;
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 200 ? `${t.slice(0, 197).replace(/\s+\S*$/, "")}…` : t;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const mine = (await getListing(2026)).find((l) => l.slug === slug);
  if (!mine) return { title: "2026" };
  const title = mine.by ? `${mine.title}, ${mine.by}` : mine.title;
  const description = summary(mine.talk?.description) ?? "Goatmire 2026, Varbergs Teater.";
  // Lars's own thumbnail is the share image.
  const thumb = mine.video.thumbnail;
  const images = thumb ? [{ url: thumb, width: 1280, height: 720, alt: title }] : undefined;
  return {
    title,
    description,
    openGraph: { title, description, type: "video.other", images },
    twitter: { card: "summary_large_image", title, description, images: thumb ? [thumb] : undefined },
  };
}

export default async function Watch2026({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t } = await searchParams;
  const listing = await getListing(2026);
  const mine = listing.find((l) => l.slug === slug);
  if (!mine) notFound(); // nothing out in Bold for this address
  const video = await loadWatchVideo(mine.video.uuid);
  const { talk } = mine;
  const roles = talk?.speakers.map((s) => s.role).filter(Boolean) ?? [];
  const description = talk?.description ?? video.description;

  const meta = (
    <div className="wmeta26">
      <div className="wmeta">Varbergs Teater</div>
      <h1>{mine.title}</h1>
      {mine.by && (
        <div className="byl">
          by {mine.by}
          {roles.length > 0 && <span>{roles.join(" · ")}</span>}
        </div>
      )}
      {description && <p className="desc26">{description}</p>}
    </div>
  );

  return (
    <div className="y26 page26 watch26">
      <Temperature />
      <Header26 />
      <div className="col wide">
        <Watch
          video={video}
          startTime={t ? Number(t) : undefined}
          dialect="y26"
          meta={meta}
          pendingText="No transcript yet."
          poster={mine.video.thumbnail ?? undefined}
        />
      </div>
    </div>
  );
}
