import { findPage } from "@/lib/goatmire";
import { talkShareImage } from "@/lib/goatmire-og";
import editionCard from "../../opengraph-image";

export const runtime = "nodejs";

/** The talk's share image (Lars's thumbnail), from this host. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await findPage(2025, slug);
  const mine = page?.out ?? page?.pending;
  return talkShareImage(mine?.video?.thumbnail, editionCard);
}
