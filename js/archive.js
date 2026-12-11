/** Pure archive helpers. No DOM, so the same module runs in the browser and in node:test. */

export function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    return "";
  }
  return "";
}

export function siteLabel(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./i, "");
    const path = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");
    return `${host}${path}`;
  } catch {
    return "";
  }
}

const CATEGORY_HUES = [8, 22, 36, 50, 64, 78, 92, 106, 120, 134, 148, 162, 176, 190, 204, 218, 232, 246, 260, 274, 288, 302, 316, 330];

export function categoryHue(slug) {
  let hash = 5;
  for (const char of String(slug)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return CATEGORY_HUES[(hash >>> 0) % CATEGORY_HUES.length];
}

function humanize(slug) {
  return String(slug)
    .replace(/[-_]+/g, " ")
    .replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());
}

export function deriveCategories(data) {
  const tools = Array.isArray(data?.tools) ? data.tools : [];
  const labels = data?.categories && typeof data.categories === "object" ? data.categories : {};
  const slugs = [];
  for (const tool of tools) {
    const slug = String(tool?.category || "").trim();
    if (!slug || slugs.includes(slug)) continue;
    slugs.push(slug);
  }
  return slugs.map((slug) => {
    const entry = labels[slug] || {};
    const en = entry.en || humanize(slug);
    const it = entry.it || en;
    return { slug, label: { en, it } };
  });
}

export function sortTools(tools) {
  return tools
    .map((tool, index) => ({ tool, index }))
    .sort((a, b) => {
      const byDate = String(b.tool.added || "").localeCompare(String(a.tool.added || ""));
      if (byDate) return byDate;
      return a.index - b.index;
    })
    .map((item) => item.tool);
}

function haystack(tool, categories) {
  const category = categories.find((item) => item.slug === tool.category);
  return [
    tool.name,
    tool.maker,
    tool.url,
    siteLabel(tool.url),
    tool.category,
    category?.label?.en,
    category?.label?.it,
    tool.description?.en,
    tool.description?.it,
    ...(Array.isArray(tool.tags) ? tool.tags : []),
  ]
    .map((part) => normalize(part))
    .join("\n");
}

export function filterTools(tools, { query = "", category = "all", tag = "", categories = [] } = {}) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  const tagNorm = normalize(tag).trim();
  const cat = category && category !== "all" ? category : "";
  return tools.filter((tool) => {
    if (cat && tool.category !== cat) return false;
    if (tagNorm) {
      const tags = (Array.isArray(tool.tags) ? tool.tags : []).map((item) => normalize(item));
      if (!tags.includes(tagNorm)) return false;
    }
    if (tokens.length === 0) return true;
    const hay = haystack(tool, categories);
    return tokens.every((token) => hay.includes(token));
  });
}

export function countByCategory(tools, filters, categories) {
  const matched = filterTools(tools, { ...filters, category: "all", categories });
  const counts = new Map();
  for (const tool of matched) counts.set(tool.category, (counts.get(tool.category) || 0) + 1);
  return { total: matched.length, counts };
}

export function canonicalTag(tools, tag) {
  const wanted = normalize(tag).trim();
  if (!wanted) return "";
  for (const tool of tools) {
    for (const item of tool.tags || []) {
      if (normalize(item) === wanted) return item;
    }
  }
  return String(tag || "").trim();
}

export function resolveCategory(categories, slug) {
  const wanted = normalize(slug).trim();
  if (!wanted || wanted === "all") return "all";
  const found = categories.find((category) => normalize(category.slug) === wanted);
  return found ? found.slug : String(slug || "").trim();
}

export function buildQuery({ lang, category, query, tag } = {}) {
  const params = new URLSearchParams();
  if (lang === "en" || lang === "it") params.set("lang", lang);
  if (category && category !== "all") params.set("cat", category);
  const q = String(query || "").trim();
  if (q) params.set("q", q);
  if (tag) params.set("tag", tag);
  const search = params.toString();
  return search ? `?${search}` : "";
}

export function parseQuery(search) {
  const params = new URLSearchParams(String(search || "").replace(/^\?/, ""));
  const lang = params.get("lang");
  return {
    lang: lang === "en" || lang === "it" ? lang : "",
    category: params.get("cat") || "",
    query: params.get("q") || "",
    tag: params.get("tag") || "",
  };
}

export function buildShareUrl(href, filters) {
  const url = new URL(href);
  url.hash = "";
  if (url.pathname.endsWith("/index.html")) {
    url.pathname = url.pathname.slice(0, -"index.html".length);
  }
  url.search = buildQuery(filters);
  return url.toString();
}

export function formatAdded(iso, lang) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return iso || "";
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "it" ? "it-IT" : "en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
