// Anunță Bing, Yandex și restul motoarelor IndexNow că URL-urile din sitemap s-au
// schimbat. Rulează după un deploy: `pnpm seo:indexnow`. Cheia e fișierul
// public/<cheie>.txt; protocolul verifică că e servit pe domeniu.
const SITE = "https://blghub.md";
const KEY = "9c57bf1f4c4abbe1d9add83fa427e9d1";

async function main() {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!urlList.length) throw new Error("sitemap gol");

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
  });
  console.log(`IndexNow: ${res.status} pentru ${urlList.length} URL-uri`);
  if (!res.ok && res.status !== 202) process.exit(1);
}

main();
