// Anunță Bing, Yandex și restul motoarelor IndexNow (inclusiv Bing Copilot / AI search)
// că URL-urile din sitemap + fișierele /llms.txt și /feed.xml s-au schimbat.
// Rulează după un deploy: `pnpm seo:indexnow`. Cheia e fișierul public/<cheie>.txt.
const SITE = "https://blghub.md";
const KEY = "9c57bf1f4c4abbe1d9add83fa427e9d1";

async function main() {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  const pageUrls = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const fallback = pageUrls.length
    ? pageUrls
    : [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(SITE));
  if (!fallback.length) throw new Error("sitemap gol");

  const urlList = [...new Set([...fallback, `${SITE}/llms.txt`, `${SITE}/llms-full.txt`, `${SITE}/feed.xml`])];

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
  });
  console.log(`IndexNow: ${res.status} pentru ${urlList.length} URL-uri`);
  if (!res.ok && res.status !== 202) process.exit(1);
}

main();
