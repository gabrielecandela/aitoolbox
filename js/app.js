import {
  buildShareUrl,
  canonicalTag,
  categoryHue,
  countByCategory,
  deriveCategories,
  filterTools,
  formatAdded,
  normalize,
  resolveCategory,
  safeHttpUrl,
  siteLabel,
  sortTools,
} from "./archive.js";
import { t } from "./i18n.js";

const LANG_KEY = "aitoolbox-lang";
const THEME_KEY = "aitoolbox-theme";

const state = {
  lang: "en",
  query: "",
  category: "all",
  tag: "",
  tools: [],
  categories: [],
  ready: false,
  error: false,
};

const $ = (id) => document.getElementById(id);

function storageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Private mode and blocked storage should not break the page. */
  }
}

function initialLang() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (fromUrl === "en" || fromUrl === "it") return fromUrl;
  const stored = storageGet(LANG_KEY);
  if (stored === "en" || stored === "it") return stored;
  return (navigator.language || "").toLowerCase().startsWith("it") ? "it" : "en";
}

function setTheme(theme, persist) {
  document.documentElement.dataset.theme = theme;
  const color = theme === "dark" ? "#111311" : "#f3efe6";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  if (persist) storageSet(THEME_KEY, theme);
}

function initTheme() {
  const stored = storageGet(THEME_KEY);
  const theme =
    stored === "light" || stored === "dark"
      ? stored
      : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  setTheme(theme, false);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    if (!storageGet(THEME_KEY)) setTheme(event.matches ? "dark" : "light", false);
  });
}

function el(tag, options = {}) {
  const node = document.createElement(tag);
  if (options.class) node.className = options.class;
  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      if (value != null) node.setAttribute(key, String(value));
    }
  }
  if (options.text != null) node.textContent = String(options.text);
  return node;
}

function readUrl() {
  const params = new URLSearchParams(location.search);
  const lang = params.get("lang");
  if (lang === "en" || lang === "it") state.lang = lang;
  state.query = params.get("q") || "";
  state.tag = canonicalTag(state.tools, params.get("tag") || "");
  state.category = resolveCategory(state.categories, params.get("cat") || "all");
}

function currentFilters() {
  return {
    lang: state.lang,
    category: state.category,
    query: state.query,
    tag: state.tag,
  };
}

function queryFromState() {
  const share = buildShareUrl(location.href, currentFilters());
  const url = new URL(share);
  return `${url.pathname}${url.search}`;
}

function syncUrl(push) {
  const next = queryFromState();
  const current = `${location.pathname}${location.search}`;
  if (next === current) return;
  const data = { lang: state.lang };
  if (push) history.pushState(data, "", next);
  else history.replaceState(data, "", next);
}

function filtersActive() {
  return Boolean(state.query.trim() || state.tag || (state.category && state.category !== "all"));
}

function domainNode(label) {
  const node = el("span", { class: "btn-host" });
  for (const part of String(label || "").split(/([./])/)) {
    node.append(part);
    if (part === "." || part === "/") node.append(document.createElement("wbr"));
  }
  return node;
}

function categoryLabel(slug, lang) {
  const found = state.categories.find((category) => category.slug === slug);
  if (!found) return slug;
  return found.label[lang] || found.label.en || slug;
}

function applyStaticText() {
  const lang = state.lang;
  document.documentElement.lang = lang;
  document.title = t(lang, "metaTitle");
  const description = t(lang, "metaDescription");
  document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
  document.querySelector('meta[property="og:locale"]')?.setAttribute("content", lang === "it" ? "it_IT" : "en_US");

  const text = {
    "skip-link": "skip",
    kicker: "kicker",
    headline: "h1",
    lede: "lede",
    "search-label": "searchLabel",
    "copy-view-label": "copyView",
    "clear-filters": "clearFilters",
    "empty-title": "noResultsTitle",
    "empty-body": "noResultsBody",
    "empty-clear": "clearFilters",
    "footer-note": "footer",
    "footer-source": "source",
  };
  for (const [id, key] of Object.entries(text)) {
    const node = $(id);
    if (node) node.textContent = t(lang, key);
  }

  const search = $("search");
  search.placeholder = t(lang, "searchPlaceholder");
  $("lang-switch").setAttribute("aria-label", t(lang, "langGroup"));
  $("categories").setAttribute("aria-label", t(lang, "categories"));
  $("catalog").setAttribute("aria-label", t(lang, "resultsLabel"));
  $("copy-view").setAttribute("aria-label", t(lang, "copyViewLabel"));
  $("clear-search").setAttribute("aria-label", t(lang, "clearSearch"));
  for (const button of document.querySelectorAll("[data-set-lang]")) {
    button.setAttribute("aria-pressed", String(button.dataset.setLang === lang));
  }
  const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  $("theme-toggle").setAttribute("aria-label", t(lang, theme === "dark" ? "themeToLight" : "themeToDark"));
}

function renderPills(counts) {
  const lang = state.lang;
  const items = [{ slug: "all", label: t(lang, "all"), count: counts.total }];
  for (const category of state.categories) {
    const count = counts.counts.get(category.slug) || 0;
    if (count === 0 && state.category !== category.slug) continue;
    items.push({
      slug: category.slug,
      label: category.label[lang] || category.label.en,
      count,
    });
  }
  if (state.category !== "all" && !items.some((item) => item.slug === state.category)) {
    items.push({ slug: state.category, label: state.category, count: 0 });
  }

  $("categories").replaceChildren(
    ...items.map((item) => {
      const button = el("button", {
        class: "pill",
        attrs: {
          type: "button",
          "data-cat": item.slug,
          "data-focus-key": `pill:${item.slug}`,
          "aria-pressed": String(state.category === item.slug),
        },
      });
      button.append(el("span", { text: item.label }), el("span", { class: "count", text: String(item.count) }));
      return button;
    }),
  );
}

function renderActiveTag() {
  const host = $("active-filters");
  host.replaceChildren();
  if (!state.tag) {
    host.hidden = true;
    return;
  }
  host.hidden = false;
  const button = el("button", {
    class: "chip",
    attrs: { type: "button", "data-action": "clear-tag" },
  });
  button.append(
    el("span", { class: "chip-kicker", text: t(state.lang, "tagFilter") }),
    el("span", { text: state.tag }),
    el("span", { class: "chip-x", attrs: { "aria-hidden": "true" }, text: "×" }),
  );
  button.setAttribute("aria-label", `${t(state.lang, "removeTag")}: ${state.tag}`);
  host.append(button);
}

function renderCard(tool) {
  const lang = state.lang;
  const article = el("article", { class: "card" });
  article.style.setProperty("--hue", `${categoryHue(tool.category || "tool")}deg`);
  if (tool.category) article.dataset.category = tool.category;

  const top = el("div", { class: "card-top" });
  const label = categoryLabel(tool.category, lang);
  const catButton = el("button", {
    class: "card-cat",
    text: label,
    attrs: {
      type: "button",
      "data-cat": tool.category || "",
      "data-focus-key": `cardcat:${tool.id || tool.name}`,
    },
  });
  catButton.setAttribute("aria-label", t(lang, "filterCategory", { label }));
  const time = el("time", {
    text: formatAdded(tool.added, lang),
    attrs: { datetime: tool.added || "" },
  });
  time.prepend(el("span", { class: "sr-only", text: `${t(lang, "added")} ` }));
  top.append(catButton, time);

  const title = el("h2", { class: "card-title", text: tool.name || "" });
  title.setAttribute("translate", "no");
  const parts = [top, title];

  if (tool.maker) {
    const maker = el("p", { class: "card-maker", text: tool.maker });
    maker.setAttribute("translate", "no");
    parts.push(maker);
  }

  const description = tool.description?.[lang] || tool.description?.en || tool.description?.it || "";
  parts.push(el("p", { class: "card-desc", text: description }));

  if (Array.isArray(tool.tags) && tool.tags.length) {
    const list = el("ul", { class: "tags" });
    for (const tag of tool.tags) {
      const pressed = state.tag !== "" && normalize(state.tag) === normalize(tag);
      const button = el("button", {
        class: "tag",
        text: tag,
        attrs: {
          type: "button",
          "data-tag": tag,
          "data-focus-key": `tag:${tool.id || tool.name}:${tag}`,
          "aria-pressed": String(pressed),
        },
      });
      button.setAttribute("aria-label", t(lang, "filterTag", { tag }));
      const item = el("li");
      item.append(button);
      list.append(item);
    }
    parts.push(list);
  }

  const actions = el("div", { class: "card-actions" });
  const href = safeHttpUrl(tool.url);
  const host = siteLabel(tool.url);
  if (href) {
    const link = el("a", {
      class: "btn btn-primary",
      attrs: { href, target: "_blank", rel: "noopener noreferrer" },
    });
    link.setAttribute("aria-label", t(lang, "openTool", { name: tool.name || host, host }));
    link.append(el("span", { text: t(lang, "open") }), domainNode(host));
    actions.append(link);
  }
  const copy = el("button", {
    class: "btn",
    text: t(lang, "copyLink"),
    attrs: { type: "button", "data-copy": "tool", "data-url": tool.url || "" },
  });
  copy.setAttribute("aria-label", t(lang, "copyTool", { name: tool.name || "" }));
  actions.append(copy);
  parts.push(actions);

  article.append(...parts);
  return article;
}

function render() {
  const focusKey = document.activeElement?.getAttribute?.("data-focus-key") || "";
  applyStaticText();

  const search = $("search");
  if (search.value !== state.query) {
    const focused = document.activeElement === search;
    const start = search.selectionStart;
    const end = search.selectionEnd;
    search.value = state.query;
    if (focused && start != null) search.setSelectionRange(start, end);
  }
  const disabled = !state.ready;
  if (search.disabled !== disabled) search.disabled = disabled;
  $("search-form").classList.toggle("is-filled", state.query.length > 0);
  $("clear-search").hidden = state.query.length === 0;

  const counts = countByCategory(
    state.tools,
    { query: state.query, tag: state.tag },
    state.categories,
  );
  const visible = filterTools(state.tools, {
    query: state.query,
    tag: state.tag,
    category: state.category,
    categories: state.categories,
  });

  const cats = $("categories");
  if (!state.ready) {
    cats.hidden = true;
    cats.replaceChildren();
  } else {
    cats.hidden = false;
    renderPills(counts);
  }
  renderActiveTag();

  $("results-row").hidden = !state.ready;
  $("result-count").textContent = state.ready ? t(state.lang, "toolCount", { count: visible.length }) : "";
  $("clear-filters").hidden = !filtersActive();
  $("catalog").setAttribute("aria-busy", state.ready ? "false" : "true");

  const grid = $("grid");
  const empty = $("empty");
  const status = $("status");

  if (!state.ready) {
    grid.hidden = true;
    empty.hidden = true;
    status.hidden = false;
    status.replaceChildren();
    if (state.error) {
      status.append(
        el("h2", { class: "status-title", text: t(state.lang, "loadErrorTitle") }),
        el("p", { text: t(state.lang, "loadErrorBody") }),
        el("button", {
          class: "btn btn-primary",
          text: t(state.lang, "retry"),
          attrs: { type: "button", "data-action": "reload" },
        }),
      );
    } else {
      status.textContent = t(state.lang, "loading");
    }
  } else if (visible.length === 0) {
    grid.hidden = true;
    status.hidden = true;
    empty.hidden = false;
    const noTools = state.tools.length === 0;
    $("empty-title").textContent = t(state.lang, noTools ? "emptyTitle" : "noResultsTitle");
    $("empty-body").textContent = t(state.lang, noTools ? "emptyBody" : "noResultsBody");
    $("empty-clear").hidden = noTools || !filtersActive();
  } else {
    empty.hidden = true;
    status.hidden = true;
    grid.hidden = false;
    grid.replaceChildren(...visible.map((tool) => renderCard(tool)));
  }

  if (focusKey) {
    const escaped = window.CSS?.escape ? CSS.escape(focusKey) : focusKey.replace(/"/g, "");
    document.querySelector(`[data-focus-key="${escaped}"]`)?.focus({ preventScroll: true });
  }
}

let toastTimer = 0;
function toast(message) {
  const node = $("toast");
  node.textContent = message;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    node.textContent = "";
  }, 2400);
}

async function copyText(value) {
  const text = String(value || "");
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function viewLink() {
  return buildShareUrl(location.href, currentFilters());
}

async function load() {
  state.lang = initialLang();
  render();
  try {
    const response = await fetch(new URL("../data/tools.json", import.meta.url), { cache: "no-cache" });
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    state.categories = deriveCategories(data);
    state.tools = sortTools(Array.isArray(data.tools) ? data.tools : []);
    state.ready = true;
    state.error = false;
    readUrl();
    history.replaceState({ lang: state.lang }, "", queryFromState());
    render();
  } catch {
    state.error = true;
    state.ready = false;
    render();
  }
}

function bind() {
  $("search").addEventListener("input", () => {
    state.query = $("search").value;
    history.replaceState({ lang: state.lang }, "", queryFromState());
    render();
  });
  $("search-form").addEventListener("submit", (event) => event.preventDefault());

  $("brand").addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    state.query = "";
    state.category = "all";
    state.tag = "";
    syncUrl(true);
    render();
  });

  document.body.addEventListener("click", async (event) => {
    const langButton = event.target.closest("[data-set-lang]");
    if (langButton) {
      const lang = langButton.dataset.setLang;
      if ((lang !== "en" && lang !== "it") || lang === state.lang) return;
      state.lang = lang;
      storageSet(LANG_KEY, lang);
      syncUrl(true);
      render();
      return;
    }

    if (event.target.closest("#theme-toggle")) {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      setTheme(next, true);
      render();
      return;
    }

    if (event.target.closest("#copy-view")) {
      const ok = await copyText(viewLink());
      toast(t(state.lang, ok ? "viewCopied" : "copyFailed"));
      return;
    }

    const copy = event.target.closest("[data-copy='tool']");
    if (copy) {
      const ok = await copyText(copy.getAttribute("data-url") || "");
      toast(t(state.lang, ok ? "copied" : "copyFailed"));
      return;
    }

    if (event.target.closest("[data-action='clear-filters']")) {
      state.query = "";
      state.category = "all";
      state.tag = "";
      syncUrl(true);
      render();
      return;
    }

    if (event.target.closest("[data-action='clear-tag']")) {
      state.tag = "";
      syncUrl(true);
      render();
      return;
    }

    if (event.target.closest("[data-action='clear-search']")) {
      state.query = "";
      history.replaceState({ lang: state.lang }, "", queryFromState());
      render();
      $("search").focus();
      return;
    }

    if (event.target.closest("[data-action='reload']")) {
      location.reload();
      return;
    }

    const cat = event.target.closest("[data-cat]");
    if (cat) {
      const slug = cat.getAttribute("data-cat") || "all";
      state.category = state.category === slug && slug !== "all" ? "all" : slug || "all";
      syncUrl(true);
      render();
      return;
    }

    const tag = event.target.closest("[data-tag]");
    if (tag) {
      const value = tag.getAttribute("data-tag") || "";
      state.tag = normalize(state.tag) === normalize(value) ? "" : value;
      syncUrl(true);
      render();
    }
  });

  window.addEventListener("popstate", () => {
    readUrl();
    render();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const tagName = document.activeElement?.tagName;
      if (tagName === "INPUT" || tagName === "TEXTAREA" || document.activeElement?.isContentEditable) return;
      event.preventDefault();
      $("search").focus();
    }
    if (event.key === "Escape" && document.activeElement === $("search") && state.query) {
      state.query = "";
      history.replaceState({ lang: state.lang }, "", queryFromState());
      render();
      $("search").focus();
    }
  });
}

initTheme();
bind();
load();
