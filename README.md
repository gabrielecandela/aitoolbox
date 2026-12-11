# Ai toolbox

A curated, bilingual archive of useful websites and AI, tech, and professional tools collected by [Gabriele Candela](https://github.com/gabrielecandela). The point is to close the extra browser tabs and still have one link to send to friends, colleagues, and followers.

English and Italian. Light and dark. Search, categories, and tags all run in the browser.

**Live site:** https://gabrielecandela.github.io/aitoolbox/

## Run it locally

From the repository root:

```bash
python3 -m http.server 8080
```

Open http://localhost:8080/

GitHub Pages serves this project from `/aitoolbox/`. Asset and data paths are relative, so the same files work at the domain root locally and under that subpath in production. To preview the subpath:

```bash
mkdir -p /tmp/aitoolbox-preview
ln -s "$PWD" /tmp/aitoolbox-preview/aitoolbox
python3 -m http.server 8080 --directory /tmp/aitoolbox-preview
```

Open http://localhost:8080/aitoolbox/

There is no build step.

## Publish on GitHub Pages

The site deploys with GitHub Actions. Workflow: [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Merge to `main`. The workflow checks the archive, then publishes with `actions/configure-pages`, `actions/upload-pages-artifact`, and `actions/deploy-pages`.
4. You can also run it by hand from the Actions tab (`workflow_dispatch`).

The first deploy needs that Pages source set to GitHub Actions. Pushing the workflow file does not flip the setting by itself.

The published URL is https://gabrielecandela.github.io/aitoolbox/

## Add a tool

Edit [`data/tools.json`](data/tools.json). Categories are derived from the tools, so a new `category` slug shows up on its own. Add a bilingual label when you know what it should be called; if you skip the label, the site humanizes the slug.

Tools added on the same day keep the order they appear in the file. A newer `added` date moves a tool to the top.

### Shape

```json
{
  "schemaVersion": 1,
  "categories": {
    "example": {
      "en": "Example category",
      "it": "Categoria di esempio"
    }
  },
  "tools": [
    {
      "id": "example",
      "name": "Example",
      "maker": "Optional subtitle",
      "url": "https://example.com",
      "category": "example",
      "tags": ["example"],
      "description": {
        "en": "What it is, in English.",
        "it": "Che cos'è, in italiano."
      },
      "added": "2026-12-11"
    }
  ]
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `id` | recommended | Unique, URL-safe. Used as a stable key. |
| `name` | yes | Shown as the card title. |
| `maker` | no | Subtitle under the name. |
| `url` | yes | `http` or `https`. This is what **Copy link** copies. |
| `category` | yes | Slug shared by every tool in that filter. |
| `categories[slug].en` / `.it` | recommended | Bilingual pill label. Optional: a missing label falls back to the slug. |
| `tags` | no | Clickable filters. One shared list, not translated per language. |
| `description.en` / `.it` | yes | Both languages. The card shows the active one and search checks both. |
| `added` | yes | `YYYY-MM-DD`. Newest first. |

Several tools can share one category. `sailing` is the example: SailScan, Live Sail Die Events, and CanISwimHere.com are one filter with a count of three. The slug stays `sailing`; the labels are Sea & Sailing and Mare e Vela.

Search looks through the name, maker, both descriptions, the category slug and both labels, tags, and the URL (including the domain).

## Shareable links

The address bar keeps the current view:

| Param | Meaning |
| --- | --- |
| `lang` | `en` or `it` |
| `cat` | Category slug |
| `q` | Search text |
| `tag` | One tag |

**Copy view** copies that URL. **Copy link** on a card copies the tool's own URL.

Language and theme are remembered in `localStorage` (`aitoolbox-lang`, `aitoolbox-theme`). A `?lang=` link wins for that visit and does not overwrite the saved language until someone uses the EN / IT switch. `/` focuses search. Escape clears it.

## Checks

```bash
node --test
```

The same check runs in GitHub Actions before a deploy.

## Stack

Static HTML, CSS, and JavaScript. No framework and no build. Type is Fraunces, Outfit, and IBM Plex Mono, bundled under the SIL Open Font License (`assets/fonts/OFL-*.txt`).

## In breve

Per aggiungere uno strumento, modifica `data/tools.json`: nome, URL, categoria, tag, data `added` e una descrizione in inglese e in italiano. Se la categoria è nuova, aggiungi le etichette `en` e `it` in `categories`. Per pubblicare: **Settings → Pages → Source: GitHub Actions**, poi un push su `main`.
