import { buildLlmsFullTxt } from "../lib/llms";
import { loadLlmsSnapshot } from "../llms.txt/route";

export const revalidate = 3600;

export async function GET() {
  const snap = await loadLlmsSnapshot();
  return new Response(buildLlmsFullTxt(snap), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "all",
    },
  });
}
