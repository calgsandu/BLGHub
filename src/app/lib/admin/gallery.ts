import type { GalleryItem } from "../db/schema";

// Parses the admin textarea (one image per line: "URL | caption", caption optional)
// into structured gallery items. Blank lines and lines without a URL are dropped.
export function parseGallery(text: string | null | undefined): GalleryItem[] {
  if (!text) return [];
  const items: GalleryItem[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const sep = line.indexOf("|");
    const url = (sep === -1 ? line : line.slice(0, sep)).trim();
    const caption = sep === -1 ? "" : line.slice(sep + 1).trim();
    if (!url) continue;
    items.push(caption ? { url, caption } : { url });
  }
  return items;
}

// Serializes gallery items back into the textarea format for editing.
export function galleryToText(items: GalleryItem[] | null | undefined): string {
  if (!items) return "";
  return items.map((g) => (g.caption ? `${g.url} | ${g.caption}` : g.url)).join("\n");
}
