import { canonicalUrl } from "../../shared/news";

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

// Require the rights statement in the same caption as the chosen photograph.
// An RSS thumbnail or an Open Graph tag alone does not license an image.
export function photo(source: string, body: unknown) {
  if (typeof body !== "string") return;
  const nasa = source === "NASA";
  if (!nasa && source !== "Global Voices") return;
  const block = nasa
    ? body.match(
        /<figure\b[^>]*>([\s\S]*?<\/figure>\s*(?:<figcaption\b[^>]*>[\s\S]*?<\/figcaption>)?)/i,
      )?.[1]
    : body.match(
        /<div\b[^>]*class="[^"]*wp-caption\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i,
      )?.[1];
  if (!block) return;
  const url = canonicalUrl(
    block
      .match(/<img\b[^>]*\ssrc="([^"]+)"/i)?.[1]
      .replace(/&amp;|&#038;/g, "&"),
  );
  if (
    !url ||
    !url.startsWith(
      nasa
        ? "https://www.nasa.gov/wp-content/uploads/"
        : "https://globalvoices.org/wp-content/uploads/",
    )
  )
    return;
  if (nasa) {
    const credit = text(
      block.match(/class="hds-credits">([^<]+)</)?.[1] || "",
    ).replace(/^Credit: /, "");
    if (/^NASA(?:\/[\w .-]+)?$/.test(credit)) return { url, credit };
    return;
  }
  const caption =
    block.match(/<p[^>]*class="wp-caption-text"[^>]*>([\s\S]*?)<\/p>/)?.[1] ||
    "";
  const license = caption.match(
    /https?:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?|publicdomain\/(?:zero|mark))\/\d\.\d\//i,
  )?.[0];
  const credit = text(caption);
  if (
    license &&
    credit &&
    credit.length <= 420 &&
    !/permission|fair use|copyright|all rights reserved/i.test(credit)
  )
    return { url, credit, license: license.replace("http:", "https:") };
}
