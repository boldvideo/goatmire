import Link from "next/link";
import { getListing, formatDuration, talkHref } from "@/lib/goatmire";
import { Header25 } from "@/components/goatmire/chrome";
import { Watched } from "@/components/goatmire/watched";

export const revalidate = 60;
export const metadata = {
  title: "2025",
  description: "Goatmire Elixir & NervesConf EU, 10–12 September 2025, Varbergs Teater. Every talk.",
  alternates: { canonical: "/2025" },
  openGraph: { title: "Goatmire Elixir & NervesConf EU 2025", description: "10–12 September 2025, Varbergs Teater. Every talk.", url: "/2025", siteName: "Goatmire", type: "website" },
};

export default async function Index2025() {
  // Whatever Lars has published in Bold, in publish-date order. No running order.
  const listing = await getListing(2025);

  return (
    <div className="y25 page25">
      <div className="curtainwash" aria-hidden />
      <Header25 />
      <section className="day">
        <div className="grid25">
          {listing.map(({ slug, title, by, video: v }) => (
            <Link className="c25" key={slug} href={talkHref(2025, { slug })}>
              <span className="thumb">
                {v.thumbnail ? <img src={v.thumbnail} alt="" loading="lazy" /> : <span className="noimg" />}
                {v.duration > 0 && <span className="dur">{formatDuration(v.duration)}</span>}
                <Watched videoId={v.id} />
              </span>
              <span className="t">{title}</span>
              <span className="who">{by || "Goatmire Elixir 2025"}</span>
            </Link>
          ))}
        </div>
      </section>
      <footer className="f25">
        <span>Goatmire Elixir &amp; NervesConf EU, 10–12 September 2025, Varbergs Teater</span>
      </footer>
    </div>
  );
}
