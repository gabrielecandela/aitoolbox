import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  buildQuery,
  buildShareUrl,
  canonicalTag,
  categoryHue,
  countByCategory,
  deriveCategories,
  filterTools,
  formatAdded,
  parseQuery,
  resolveCategory,
  siteLabel,
  sortTools,
} from "../js/archive.js";
import { STRINGS } from "../js/i18n.js";

const data = JSON.parse(readFileSync(new URL("../data/tools.json", import.meta.url), "utf8"));

test("verified v1 entries stay exact", () => {
  assert.equal(data.schemaVersion, 1);
  assert.deepEqual(
    data.tools.map((tool) => tool.id),
    [
      "vega",
      "usaciv",
      "stijn-feijen",
      "sailscan",
      "live-sail-die-events",
      "lichtfeld-studio",
      "oldmapsonline",
      "4dv-ai",
      "caniswimhere",
      "freesewing",
      "project-nomad",
      "mint",
      "zperiod",
      "geopogo",
      "mirai",
      "mapped-earth",
      "city-of-sound",
    ],
  );

  const vega = data.tools[0];
  assert.equal(vega.name, "VEGA");
  assert.equal(vega.maker, "Niantic Spatial");
  assert.equal(vega.url, "https://www.nianticspatial.com/vega");
  assert.equal(vega.category, "spatial-ai");
  assert.deepEqual(vega.tags, [
    "3D reconstruction",
    "Gaussian splatting",
    "spatial AI",
    "physical AI",
    "robotics",
    "visual localization",
  ]);
  assert.equal(
    vega.description.en,
    "Multimodal spatial foundation model by Niantic Spatial that turns phone, 360°, drone, and subsea imagery into metric-scale 3D/4D reconstructions (Gaussian splats + USDZ meshes) and centimeter-accurate visual positioning maps. Available via custom integrations; general availability planned for January 2027.",
  );
  assert.equal(
    vega.description.it,
    "Modello spaziale multimodale di Niantic Spatial che trasforma immagini da smartphone, camere 360°, droni e telecamere subacquee in ricostruzioni 3D/4D in scala metrica (Gaussian splat + mesh USDZ) e mappe di posizionamento visivo con precisione centimetrica. Disponibile tramite integrazioni personalizzate; rilascio generale previsto per gennaio 2027.",
  );

  const usaciv = data.tools[1];
  assert.equal(usaciv.name, "usaciv");
  assert.equal(usaciv.maker, "Andrej Karpathy");
  assert.equal(usaciv.url, "https://karpathy.ai/usaciv/");
  assert.equal(usaciv.category, "data-viz-maps");
  assert.equal(usaciv.description.en.includes("19 lenses\u2014mapping"), true);

  const stijn = data.tools[2];
  assert.equal(stijn.name, "Stijn Feijen (@spwfeijen)");
  assert.equal(stijn.maker, "X Creator \u00b7 MakeUGC");
  assert.equal(stijn.url, "https://x.com/spwfeijen");
  assert.equal(stijn.category, "ai-video-creators");

  const sailscan = data.tools[3];
  assert.equal(sailscan.name, "SailScan");
  assert.equal(sailscan.maker, "Alex Higby \u00b7 Seamaphore");
  assert.equal(sailscan.url, "https://sailscanapp.com/");
  assert.equal(sailscan.category, "sailing");
  assert.equal(sailscan.description.it.includes("per l'analisi della forma delle vele"), true);

  const calendar = data.tools[4];
  assert.equal(calendar.name, "Live Sail Die Events");
  assert.equal(calendar.maker, "Live Sail Die");
  assert.equal(calendar.url, "https://www.livesaildie.com/events");
  assert.equal(calendar.category, "sailing");
  assert.equal(calendar.description.it.includes("38\u00aa America's Cup"), true);

  const lichtfeld = data.tools[5];
  assert.equal(lichtfeld.name, "LichtFeld Studio");
  assert.equal(lichtfeld.maker, "Open-Source \u00b7 GPLv3");
  assert.equal(lichtfeld.url, "https://lichtfeld.io/");
  assert.equal(lichtfeld.category, "spatial-ai");
  assert.deepEqual(lichtfeld.tags, [
    "3D Gaussian Splatting",
    "open source",
    "3D reconstruction",
    "splat editing",
    "Python",
    "MCP",
    "CUDA",
  ]);
  assert.equal(
    lichtfeld.description.en,
    "Open-source (GPLv3) end-to-end 3D Gaussian Splatting desktop app for Windows and Linux. Train, inspect, edit (brush/lasso/floater cleanup), and render photorealistic 3D scenes locally on an NVIDIA GPU, with Python plugins, MCP automation, and broad export formats (PLY, SOG, SPZ, GLB, USD, standalone HTML viewer).",
  );
  assert.equal(
    lichtfeld.description.it,
    "Applicazione desktop open source (GPLv3) per Windows e Linux dedicata al 3D Gaussian Splatting end-to-end. Consente di addestrare, ispezionare, modificare (pennello, lazo, pulizia floater) e renderizzare scene 3D fotorealistiche in locale su GPU NVIDIA, con plugin Python, automazione MCP ed export in PLY, SOG, SPZ, GLB, USD e viewer HTML.",
  );

  const oldMaps = data.tools[6];
  assert.equal(oldMaps.name, "OldMapsOnline");
  assert.equal(oldMaps.maker, "Klokan Technologies & University of Portsmouth");
  assert.equal(oldMaps.url, "https://www.oldmapsonline.org/en");
  assert.equal(oldMaps.category, "data-viz-maps");
  assert.deepEqual(oldMaps.tags, [
    "historical maps",
    "cartography",
    "interactive map",
    "timeline",
    "map overlay",
    "open archive",
  ]);
  assert.equal(
    oldMaps.description.en,
    "Global search portal indexing over 1 million high-resolution historical maps from 70+ libraries and archives worldwide. Search geographically on an interactive world map, filter by era with a timeline slider, and overlay historical cartography onto modern maps (including 3D/AR comparison).",
  );
  assert.equal(
    oldMaps.description.it,
    "Portale globale che indicizza oltre 1 milione di mappe storiche ad alta risoluzione provenienti da più di 70 biblioteche e archivi nel mondo. Permette di cercare per area geografica su una mappa interattiva, filtrare per epoca con una timeline e sovrapporre le carte storiche alle mappe moderne (anche in 3D/AR).",
  );

  const fourDv = data.tools[7];
  assert.equal(fourDv.name, "4DV.ai");
  assert.equal(fourDv.maker, "4DV.ai");
  assert.equal(fourDv.url, "https://www.4dv.ai/");
  assert.equal(fourDv.category, "spatial-ai");
  assert.deepEqual(fourDv.tags, [
    "4D Gaussian Splatting",
    "volumetric video",
    "spatial AI",
    "3D",
    "XR",
  ]);
  assert.equal(
    fourDv.description.en,
    "End-to-end 4D volumetric video creation, playback, and editing platform powered by continuous 4D Gaussian Splatting, turning multi-camera capture into compact, explorable free-viewpoint scenes.",
  );
  assert.equal(
    fourDv.description.it,
    "Piattaforma end-to-end per creare, riprodurre e modificare video volumetrici 4D con 4D Gaussian Splatting continuo, trasformando riprese multi-camera in scene esplorabili e compatte a punto di vista libero.",
  );

  const swim = data.tools[8];
  assert.equal(swim.name, "CanISwimHere.com");
  assert.equal(swim.maker, "CanISwimHere");
  assert.equal(swim.url, "https://www.caniswimhere.com/");
  assert.equal(swim.category, "sailing");
  assert.deepEqual(swim.tags, ["ocean", "beaches", "swimming", "weather", "waves"]);
  assert.equal(
    swim.description.en,
    "Instant live beach and ocean swimming conditions worldwide, with a 0\u2013100 swim score alongside water temperature, air temperature, wind speed, and wave height.",
  );
  assert.equal(
    swim.description.it,
    "Condizioni mare e balneazione in tempo reale per spiagge di tutto il mondo, con punteggio 0\u2013100 insieme a temperatura dell'acqua e dell'aria, vento e altezza delle onde.",
  );

  const sewing = data.tools[9];
  assert.equal(sewing.name, "FreeSewing");
  assert.equal(sewing.maker, "Joost De Cock \u00b7 Open Source");
  assert.equal(sewing.url, "https://freesewing.eu/");
  assert.equal(sewing.category, "design-making");
  assert.deepEqual(sewing.tags, ["open source", "sewing", "patterns", "parametric", "DIY"]);
  assert.equal(
    sewing.description.en,
    "Open-source parametric sewing pattern generator that creates made-to-measure garment patterns from your exact measurements\u2014free, ad-free, and community-driven.",
  );
  assert.equal(
    sewing.description.it,
    "Software open source per generare cartamodelli sartoriali parametrici su misura a partire dalle proprie misure, gratuito, senza pubblicità e guidato dalla community.",
  );

  const nomad = data.tools[10];
  assert.equal(nomad.name, "Project NOMAD");
  assert.equal(nomad.maker, "Crosstalk Solutions \u00b7 Open Source");
  assert.equal(nomad.url, "https://www.projectnomad.us/");
  assert.equal(nomad.category, "local-ai-self-hosting");
  assert.deepEqual(nomad.tags, ["open source", "offline", "local AI", "self-hosted", "maps", "knowledge"]);
  assert.equal(
    nomad.description.en,
    "Free, open-source offline knowledge and local AI server bundling Kiwix (Wikipedia & guides), Ollama (private LLMs), OpenStreetMap offline maps, and Kolibri education on your own hardware.",
  );
  assert.equal(
    nomad.description.it,
    "Server open source e gratuito per conoscenza offline e AI locale: integra Kiwix (Wikipedia e guide), Ollama (LLM privati), mappe offline OpenStreetMap e corsi Kolibri sul proprio hardware.",
  );

  const mint = data.tools[11];
  assert.equal(mint.name, "Mint");
  assert.equal(mint.maker, "Mint.gg");
  assert.equal(mint.url, "https://mint.gg/");
  assert.equal(mint.category, "spatial-ai");
  assert.deepEqual(mint.tags, ["3D", "AI", "GLB", "MCP", "API", "CC0"]);
  assert.equal(
    mint.description.en,
    "AI 3D model generator with clean topology, true-to-scale dimensions, separate named parts and PBR materials, GLB export, a free CC0 model library, REST API, and an MCP server for AI agents.",
  );
  assert.equal(
    mint.description.it,
    "Generatore AI di modelli 3D pronti per la produzione con topologia pulita, scala reale, parti e materiali PBR separati, export GLB, libreria gratuita CC0, API REST e server MCP per agenti AI.",
  );

  const zperiod = data.tools[12];
  assert.equal(zperiod.name, "Zperiod");
  assert.equal(zperiod.maker, "Philip Zhao");
  assert.equal(zperiod.url, "https://zperiod.app/");
  assert.equal(zperiod.category, "science-learning");
  assert.deepEqual(zperiod.tags, ["chemistry", "periodic table", "3D", "education", "science", "free"]);
  assert.equal(
    zperiod.description.en,
    "Free interactive periodic table of all 118 elements with 3D atom models, SPDF orbitals, molecular geometry, equation balancer, molar mass calculator, virtual lab, and printable worksheets.",
  );
  assert.equal(
    zperiod.description.it,
    "Tavola periodica interattiva gratuita con tutti i 118 elementi, modelli atomici 3D, orbitali SPDF, geometria molecolare, bilanciatore di equazioni, calcolo massa molare, laboratorio virtuale e schede stampabili.",
  );

  const geopogo = data.tools[13];
  assert.equal(geopogo.name, "Geopogo");
  assert.equal(geopogo.maker, "Geopogo");
  assert.equal(geopogo.url, "https://geopogo.ai/");
  assert.equal(geopogo.category, "aec-bim");
  assert.deepEqual(geopogo.tags, ["Revit", "BIM", "AEC", "AI", "Claude", "ChatGPT", "CAD"]);
  assert.equal(
    geopogo.description.en,
    "AI plugin connecting Claude and ChatGPT directly to Autodesk Revit (2024\u20132027) to create and edit native BIM models, tag elements, and annotate drawings using plain-language instructions.",
  );
  assert.equal(
    geopogo.description.it,
    "Plugin AI che collega Claude e ChatGPT direttamente ad Autodesk Revit (2024\u20132027) per creare e modificare modelli BIM nativi, etichettare elementi e annotare tavole con istruzioni in linguaggio naturale.",
  );

  const mirai = data.tools[14];
  assert.equal(mirai.name, "Mirai");
  assert.equal(mirai.maker, "Mirai Tech");
  assert.equal(mirai.url, "https://miraitech.ai/");
  assert.equal(mirai.category, "sailing");
  assert.deepEqual(mirai.tags, ["maritime", "Physical AI", "autonomous vessels", "robotics", "ocean"]);
  assert.equal(
    mirai.description.en,
    "Maritime Physical AI company building software-defined autonomous surface vehicles and AI-driven maritime intelligence platforms with dock-to-dock autonomy for continuous offshore operations.",
  );
  assert.equal(
    mirai.description.it,
    "Azienda di Physical AI marittima che sviluppa imbarcazioni autonome software-defined e piattaforme di intelligence navale con autonomia dock-to-dock per operazioni offshore continue.",
  );

  const mapped = data.tools[15];
  assert.equal(mapped.name, "mapped.earth");
  assert.equal(mapped.maker, "Aaron J. Becker");
  assert.equal(mapped.url, "https://mapped.earth/");
  assert.equal(mapped.category, "data-viz-maps");
  assert.deepEqual(mapped.tags, ["maps", "data visualization", "3D", "earth", "weather", "climate"]);
  assert.equal(
    mapped.description.en,
    "Interactive planetary data visualizations and a real-time 3D living globe\u2014live GFS/ECMWF winds and ocean currents, ERA5 climate time machine, coastal lighthouses, river basins, bird migrations, and map projection tools.",
  );
  assert.equal(
    mapped.description.it,
    "Visualizzazioni interattive di dati planetari e globo 3D in tempo reale: venti e correnti GFS/ECMWF, macchina del tempo climatica ERA5, fari costieri, bacini fluviali, migrazioni e proiezioni cartografiche.",
  );

  const cityOfSound = data.tools[16];
  assert.equal(cityOfSound.name, "City of Sound");
  assert.equal(cityOfSound.maker, "The Neighborhoods");
  assert.equal(cityOfSound.url, "https://cityofsound.nyc/");
  assert.equal(cityOfSound.category, "data-viz-maps");
  assert.deepEqual(cityOfSound.tags, ["maps", "sound", "audio", "binaural", "NYC", "field recordings"]);
  assert.equal(
    cityOfSound.description.en,
    "Interactive binaural sound map of New York City neighborhoods\u2014click any neighborhood to listen to real field recordings captured with binaural microphones (CC BY-NC 4.0).",
  );
  assert.equal(
    cityOfSound.description.it,
    "Mappa sonora interattiva dei quartieri di New York City con registrazioni binaurali sul campo: clicca un quartiere per ascoltarne i suoni reali in cuffia (CC BY-NC 4.0).",
  );

  for (const tool of data.tools) {
    assert.equal(tool.added, "2026-12-11");
    assert.ok(tool.description.en);
    assert.ok(tool.description.it);
    assert.ok(data.categories[tool.category].en);
    assert.ok(data.categories[tool.category].it);
    assert.equal(new URL(tool.url).protocol, "https:");
  }

  assert.equal(data.categories.sailing.en, "Sea & Sailing");
  assert.equal(data.categories.sailing.it, "Mare e Vela");
  assert.equal(data.categories["spatial-ai"].it, "AI Spaziale e Ricostruzione 3D");
  assert.equal(data.categories["ai-video-creators"].en, "AI Video, Avatars & Creators");
  assert.equal(data.categories["design-making"].en, "Design & Making");
  assert.equal(data.categories["design-making"].it, "Design e Fai-da-te");
  assert.equal(data.categories["local-ai-self-hosting"].en, "Local AI & Self-Hosting");
  assert.equal(data.categories["local-ai-self-hosting"].it, "AI Locale e Self-Hosting");
  assert.equal(data.categories["science-learning"].en, "Science & Learning");
  assert.equal(data.categories["science-learning"].it, "Scienza e Apprendimento");
  assert.equal(data.categories["aec-bim"].en, "Architecture, Engineering & BIM");
  assert.equal(data.categories["aec-bim"].it, "Architettura, Ingegneria e BIM");
});

test("categories come from tools, with optional labels", () => {
  const categories = deriveCategories(data);
  assert.deepEqual(
    categories.map((category) => category.slug),
    ["spatial-ai", "data-viz-maps", "ai-video-creators", "sailing", "design-making", "local-ai-self-hosting", "science-learning", "aec-bim"],
  );
  assert.equal(categories.at(-1).label.en, "Architecture, Engineering & BIM");
  assert.equal(categories.at(-1).label.it, "Architettura, Ingegneria e BIM");

  const derived = deriveCategories({
    categories: { unused: { en: "Unused", it: "Inutile" }, "new-slug": {} },
    tools: [{ category: "new-slug" }, { category: "new-slug" }, { category: "sailing" }],
  });
  assert.deepEqual(
    derived.map((category) => category.slug),
    ["new-slug", "sailing"],
  );
  assert.equal(derived[0].label.en, "New Slug");
  assert.equal(derived[1].label.en, "Sailing");
});

test("filters combine category, tag, and bilingual search", () => {
  const categories = deriveCategories(data);
  const tools = sortTools(data.tools);
  const sailing = filterTools(tools, { category: "sailing", categories });
  assert.deepEqual(
    sailing.map((tool) => tool.name),
    ["SailScan", "Live Sail Die Events", "CanISwimHere.com", "Mirai"],
  );

  const ios = filterTools(tools, { category: "sailing", tag: "iOS", categories });
  assert.deepEqual(
    ios.map((tool) => tool.id),
    ["sailscan"],
  );

  assert.deepEqual(
    filterTools(tools, { tag: "SailGP", categories }).map((tool) => tool.id),
    ["live-sail-die-events"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "fiocco", categories }).map((tool) => tool.id),
    ["sailscan"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "esagoni karpathy", categories }).map((tool) => tool.id),
    ["usaciv"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "spwfeijen", categories }).map((tool) => tool.id),
    ["stijn-feijen"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "livesaildie.com", categories }).map((tool) => tool.id),
    ["live-sail-die-events"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "subacquee", categories }).map((tool) => tool.id),
    ["vega"],
  );
  assert.equal(filterTools(tools, { category: "spatial-ai", tag: "sailing", categories }).length, 0);
  assert.deepEqual(
    filterTools(tools, { category: "spatial-ai", categories }).map((tool) => tool.id),
    ["vega", "lichtfeld-studio", "4dv-ai", "mint"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "topologia", categories }).map((tool) => tool.id),
    ["mint"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "CC0", categories }).map((tool) => tool.id),
    ["mint"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "punto di vista libero", categories }).map((tool) => tool.id),
    ["4dv-ai"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "volumetric video", categories }).map((tool) => tool.id),
    ["4dv-ai"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "pennello", categories }).map((tool) => tool.id),
    ["lichtfeld-studio"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "CUDA", categories }).map((tool) => tool.id),
    ["lichtfeld-studio"],
  );
  assert.deepEqual(
    filterTools(tools, { category: "data-viz-maps", categories }).map((tool) => tool.id),
    ["usaciv", "oldmapsonline", "mapped-earth", "city-of-sound"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "sovrapporre", categories }).map((tool) => tool.id),
    ["oldmapsonline"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "historical maps", categories }).map((tool) => tool.id),
    ["oldmapsonline"],
  );

  const counts = countByCategory(tools, { query: "", tag: "" }, categories);
  assert.deepEqual(
    filterTools(tools, { query: "balneazione", categories }).map((tool) => tool.id),
    ["caniswimhere"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "waves", categories }).map((tool) => tool.id),
    ["caniswimhere"],
  );

  assert.deepEqual(
    filterTools(tools, { category: "design-making", categories }).map((tool) => tool.id),
    ["freesewing"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "cartamodelli", categories }).map((tool) => tool.id),
    ["freesewing"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "sewing", categories }).map((tool) => tool.id),
    ["freesewing"],
  );

  assert.deepEqual(
    filterTools(tools, { category: "local-ai-self-hosting", categories }).map((tool) => tool.id),
    ["project-nomad"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "Kolibri", categories }).map((tool) => tool.id),
    ["project-nomad"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "self-hosted", categories }).map((tool) => tool.id),
    ["project-nomad"],
  );

  assert.deepEqual(
    filterTools(tools, { category: "science-learning", categories }).map((tool) => tool.id),
    ["zperiod"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "molare", categories }).map((tool) => tool.id),
    ["zperiod"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "periodic table", categories }).map((tool) => tool.id),
    ["zperiod"],
  );

  assert.deepEqual(
    filterTools(tools, { category: "aec-bim", categories }).map((tool) => tool.id),
    ["geopogo"],
  );
  assert.deepEqual(
    filterTools(tools, { query: "etichettare", categories }).map((tool) => tool.id),
    ["geopogo"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "Revit", categories }).map((tool) => tool.id),
    ["geopogo"],
  );

  assert.deepEqual(
    filterTools(tools, { query: "imbarcazioni", categories }).map((tool) => tool.id),
    ["mirai"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "autonomous vessels", categories }).map((tool) => tool.id),
    ["mirai"],
  );

  assert.deepEqual(
    filterTools(tools, { query: "ERA5", categories }).map((tool) => tool.id),
    ["mapped-earth"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "climate", categories }).map((tool) => tool.id),
    ["mapped-earth"],
  );

  assert.deepEqual(
    filterTools(tools, { query: "binaurali", categories }).map((tool) => tool.id),
    ["city-of-sound"],
  );
  assert.deepEqual(
    filterTools(tools, { tag: "field recordings", categories }).map((tool) => tool.id),
    ["city-of-sound"],
  );

  assert.equal(counts.total, 17);
  assert.equal(counts.counts.get("sailing"), 4);
  assert.equal(counts.counts.get("design-making"), 1);
  assert.equal(counts.counts.get("local-ai-self-hosting"), 1);
  assert.equal(counts.counts.get("science-learning"), 1);
  assert.equal(counts.counts.get("aec-bim"), 1);
  assert.equal(counts.counts.get("spatial-ai"), 4);
  assert.equal(counts.counts.get("data-viz-maps"), 4);
});

test("share URLs round-trip and keep the GitHub Pages subpath", () => {
  const filters = {
    lang: "it",
    category: "sailing",
    query: "ocean race",
    tag: "America's Cup",
  };
  const parsed = parseQuery(buildQuery(filters));
  assert.equal(parsed.lang, "it");
  assert.equal(parsed.category, "sailing");
  assert.equal(parsed.query, "ocean race");
  assert.equal(parsed.tag, "America's Cup");

  const share = buildShareUrl("https://gabrielecandela.github.io/aitoolbox/index.html?unused=1#top", {
    lang: "en",
    category: "all",
    query: "",
    tag: "",
  });
  assert.equal(share, "https://gabrielecandela.github.io/aitoolbox/?lang=en");

  const tagged = new URL(
    buildShareUrl("http://127.0.0.1:8080/aitoolbox/", {
      lang: "en",
      category: "sailing",
      query: "sail",
      tag: "sail trim",
    }),
  );
  assert.equal(tagged.pathname, "/aitoolbox/");
  assert.equal(tagged.searchParams.get("cat"), "sailing");
  assert.equal(tagged.searchParams.get("tag"), "sail trim");

  assert.equal(resolveCategory(deriveCategories(data), "Sailing"), "sailing");
  assert.equal(canonicalTag(data.tools, "sailgp"), "SailGP");
  assert.equal(siteLabel("https://www.livesaildie.com/events"), "livesaildie.com/events");
  assert.equal(siteLabel("https://www.nianticspatial.com/vega"), "nianticspatial.com/vega");
  assert.match(formatAdded("2026-12-11", "en"), /Dec/);
  assert.match(formatAdded("2026-12-11", "it"), /2026/);
  assert.match(formatAdded("2026-12-11", "it"), /11/);
});

test("category hues stay distinct for the current slugs", () => {
  const hues = deriveCategories(data).map((category) => categoryHue(category.slug));
  assert.equal(new Set(hues).size, hues.length);
});

test("every interface string exists in English and Italian", () => {
  const enKeys = Object.keys(STRINGS.en).sort();
  const itKeys = Object.keys(STRINGS.it).sort();
  assert.deepEqual(enKeys, itKeys);
  for (const key of enKeys) {
    assert.equal(typeof STRINGS.en[key], typeof STRINGS.it[key]);
    if (typeof STRINGS.en[key] === "string") {
      assert.ok(STRINGS.en[key].trim());
      assert.ok(STRINGS.it[key].trim());
    }
  }
});

test("pages assets are relative, not domain-root paths", () => {
  const files = ["index.html", "css/styles.css", "js/app.js", "js/archive.js", "js/i18n.js"];
  for (const file of files) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /(?:href|src)\s*=\s*["']\/(?!\/)/, file);
    assert.doesNotMatch(text, /url\(\s*["']?\/(?!\/)/, file);
  }
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(app, /\.\.\/data\/tools\.json/);
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /data-action="clear-search"/);
  assert.match(html, /data-action="clear-filters"/);
});
