const ENTITY_MAP = {
  amp: "&",
  quot: '"',
  "#39": "'",
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

export function decodeEntities(str = "") {
  return str.replace(/&(#?\w+);/g, (match, entity) => ENTITY_MAP[entity] ?? match);
}

function getAttr(tag, name) {
  const re = new RegExp(`${name}\\s*=\\s*(["'])(.*?)\\1`, "i");
  const match = tag.match(re);
  return match ? match[2] : null;
}

/**
 * Extracts Open Graph tags, falling back to <title>/meta description, from
 * raw HTML using lightweight regex parsing (no DOM/cheerio dependency
 * needed for this first-pass metadata-only import flow).
 */
export function extractMeta(html) {
  const meta = {};

  const metaTagRegex = /<meta\b[^>]*>/gi;
  let match;
  while ((match = metaTagRegex.exec(html))) {
    const tag = match[0];
    const key = getAttr(tag, "property") || getAttr(tag, "name");
    const content = getAttr(tag, "content");
    if (!key || content == null) continue;

    switch (key.toLowerCase()) {
      case "og:title":
        meta.ogTitle = content;
        break;
      case "og:image":
      case "og:image:url":
        if (!meta.ogImage) meta.ogImage = content;
        break;
      case "og:description":
        meta.ogDescription = content;
        break;
      case "og:url":
        meta.ogUrl = content;
        break;
      case "description":
        meta.metaDescription = content;
        break;
      default:
        break;
    }
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) {
    meta.title = decodeEntities(titleMatch[1].trim());
  }

  if (meta.ogTitle) meta.ogTitle = decodeEntities(meta.ogTitle);
  if (meta.ogDescription) meta.ogDescription = decodeEntities(meta.ogDescription);
  if (meta.metaDescription) meta.metaDescription = decodeEntities(meta.metaDescription);
  if (meta.ogImage) meta.ogImage = decodeEntities(meta.ogImage);
  if (meta.ogUrl) meta.ogUrl = decodeEntities(meta.ogUrl);

  return meta;
}
