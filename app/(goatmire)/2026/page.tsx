import Link from "next/link";
import { getListing, formatDuration, talkHref } from "@/lib/goatmire";
import { Header26, Temperature } from "@/components/goatmire/chrome";
import { Watched } from "@/components/goatmire/watched";

export const revalidate = 60;
export const metadata = {
  title: "2026",
  description: "Goatmire 2026, September 28th to October 3rd, Varberg.",
  alternates: { canonical: "/2026" },
  openGraph: { title: "Goatmire 2026", description: "Goatmire 2026, September 28th to October 3rd, Varberg.", url: "/2026", siteName: "Goatmire", type: "website" },
};

export default async function Index2026() {
  // Whatever Lars has published in Bold, in publish-date order. No running order.
  const listing = await getListing(2026);

  return (
    <div className="y26 page26">
      <Temperature />
      <Header26 />
      <div className="gallery26">
        <div className="intro26">
          <p className="when">September 28th to October 3rd, 2026 · Varberg, Sweden</p>
        </div>
        {listing.length === 0 && <p className="none26">No talks published yet.</p>}
        <div className="grid26">
          {listing.map(({ slug, title, by, video: v }) => (
            <Link className="c26" key={slug} href={talkHref(2026, { slug })}>
              <span className="thumb">
                {v.thumbnail ? <img src={v.thumbnail} alt="" loading="lazy" /> : null}
                {v.duration > 0 && <span className="dur">{formatDuration(v.duration)}</span>}
                <Watched videoId={v.id} />
              </span>
              <span className="t">{title}</span>
              {by && <span className="who">{by}</span>}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
