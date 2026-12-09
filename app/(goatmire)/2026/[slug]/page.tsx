import { notFound, redirect } from "next/navigation";
import { SHARE_SIZE } from "@/lib/goatmire-og";
import { findPage } from "@/lib/goatmire";
import { loadWatchVideo } from "@/lib/goatmire-video";
import { Header26, Temperature } from "@/components/goatmire/chrome";
import { Watch } from "@/components/goatmire/watch";
import { NotYet } from "@/components/goatmire/not-yet";

export const revalidate = 60;

function summary(text?: string | null): string | undefined {
  if (!text) return undefined;
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 200 ? `${t.slice(0, 197).replace(/\s+\S*$/, "")}…` : t;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await findPage(2026, slug);
  if (!page || page.moved !== undefined) return { title: "2026" };
  const mine = page.out ?? page.pending;
  const title = mine.by ? `${mine.title}, ${mine.by}` : mine.title;
  const description = summary(mine.talk?.description) ?? "Goatmire 2026, Varbergs Teater.";
  const url = `/2026/${slug}`;
  // Lars's own thumbnail is the share image, served from this host so a
  // scraper never has to reach a second one (see share.jpg/route.ts).
  const images = [{ url: `${url}/share.jpg`, alt: title, ...SHARE_SIZE, type: "image/jpeg" }];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "Goatmire", type: "video.other", images },
    twitter: { card: "summary_large_image", title, description, images },
    // A page that only says "Not published yet" stays out of search results.
    robots: page.pending ? { index: false } : undefined,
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
  const page = await findPage(2026, slug);
  if (!page) notFound();
  // Bold's own form of the address leads to the talk's page here.
  if (page.moved !== undefined) redirect(`/2026/${page.moved}${t ? `?t=${encodeURIComponent(t)}` : ""}`);
  const mine = page.out ?? page.pending;
  // Only a talk that is out has a video to load.
  const video = page.out ? await loadWatchVideo(page.out.video.uuid) : null;
  const { talk } = mine;
  const roles = talk?.speakers.map((s) => s.role).filter(Boolean) ?? [];
  const description = talk?.description ?? video?.description;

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

  if (!video) {
    return (
      <div className="y26 page26 watch26">
        <Temperature />
        <Header26 />
        <div className="col wide">
          <NotYet dialect="y26" thumbnail={mine.video?.thumbnail} meta={meta} />
        </div>
      </div>
    );
  }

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
          poster={mine.video?.thumbnail ?? undefined}
        />
      </div>
    </div>
  );
}
