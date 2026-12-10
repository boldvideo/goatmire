import Link from "next/link";
import { getListing } from "@/lib/goatmire";
import { Logo26 } from "@/components/goatmire/chrome";

export const revalidate = 60;
export const metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    siteName: "Goatmire",
    type: "website",
    title: "Goatmire videos",
    description: "Talks from Goatmire, recorded at Varbergs Teater, Varberg.",
    url: "/",
  },
};

export default async function Threshold() {
  const [listed25, listed26] = await Promise.all([getListing(2025), getListing(2026)]);
  // The 2025 summary is a video, not a talk.
  const n25 = listed25.filter((l) => l.talk).length;
  const n26 = listed26.length;

  return (
    <main className="th">
      <Link href="/2025" className="half h25" aria-label="Goatmire Elixir 2025">
        <span className="bg curtain" />
        <span className="bg spot" />
        <span className="bg neon" />
        <span className="inner">
          <span className="date">10–12 September 2025</span>
          <img src="/goatmire/logo25.png" alt="Goatmire Elixir" className="logo" />
          <span className="sub">Goatmire Elixir &amp; NervesConf EU<br />{n25} talks</span>
        </span>
      </Link>
      <span className="seam" aria-hidden />
      <Link href="/2026" className="half h26" aria-label="Goatmire 2026">
        <span className="bg teal" />
        <span className="bg fire" />
        <span className="inner">
          <span className="date">September 28th to October 3rd, 2026</span>
          <Logo26 className="logo" />
          {n26 > 0 && <span className="sub">{n26} {n26 === 1 ? "talk" : "talks"}</span>}
        </span>
      </Link>
      <p className="top">Varbergs Teater, Varberg, Sweden</p>
    </main>
  );
}
