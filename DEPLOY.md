# Deploying the Beckmann website

This page explains how the website gets from the files in this repository to a page that people can open in their browser. It covers three ways:

1. **Local:** on your own PC, to look at changes before anyone else sees them
2. **Git (preview):** push to GitHub and Cloudflare builds a protected test site
3. **Web server (live):** the real site on Hetzner at beckmann-elektronik.de

## The big picture

The website has no database and no server program. All texts and products sit in JSON files in `content/`. A tool called **Eleventy** reads these files and writes one ready-made HTML page per address into the folder `_site/`. A web server then only has to hand out those files.

```mermaid
flowchart LR
    A["✏️ 1. Edit<br/>Change a text in the CMS<br/>or a JSON file"] --> B["💾 2. Save<br/>The change is stored<br/>in Git (on GitHub)"]
    B --> C["🏗️ 3. Build<br/>Eleventy turns the JSON files<br/>into ~8,000 HTML pages"]
    C --> D["🚚 4. Upload<br/>The finished pages are copied<br/>to the web server"]
    D --> E["🌐 5. Online<br/>Visitors open the pages<br/>in their browser"]
```

In everyday words: you change the **recipe** (the JSON files), Eleventy **cooks** the pages, and the web server **serves** them.

| Step | What happens | Where |
|---|---|---|
| Edit | Someone changes a text, a job ad or a supplier in the CMS (`/admin/`) or in a JSON file | Browser or editor |
| Save | The change becomes a Git commit, so every version is kept and can be undone | GitHub (`musudik/beckmann-elektronik-site`) |
| Build | `npm run build` runs Eleventy, which writes `_site/` with all pages, the sitemap, `robots.txt` and the catalogue search index | Your PC, Cloudflare or GitHub Actions |
| Upload | The contents of `_site/` are copied to the server; nothing else is needed there | Cloudflare (preview) or Hetzner (live) |
| Online | The server sends the files to visitors; there is nothing to start or keep running | Web server |

---

## 1. Local: on your own PC

Use this to check changes before you push them. Nobody else can see it.

```mermaid
flowchart LR
    A["📥 Get the code<br/>git pull"] --> B["📦 Install tools<br/>npm install<br/>(only once)"]
    B --> C["▶️ Start<br/>npm start"]
    C --> D["👀 Look<br/>open localhost:8080"]
    D --> E["✏️ Change a file<br/>the page reloads<br/>by itself"]
    E --> D
```

**One-time setup** (details and Windows tips in `SETUP-LOCAL.md`): install Node.js 22 and Git, then in the repository folder:

```powershell
npm install
```

This downloads Eleventy into `node_modules/` (not stored in Git).

**Every time:**

```powershell
git pull        # get the latest changes from GitHub (e.g. CMS edits)
npm start       # build the site and start a local server
```

What happens:
1. Eleventy reads `content/*.json` and builds all pages into `_site/`. With the full catalogue that takes about 30 seconds.
2. A small local server starts at **http://localhost:8080**.
3. When you save a JSON file, Eleventy rebuilds and the browser reloads on its own.
4. The CMS works locally too: open http://localhost:8080/admin/ in Chrome or Edge and choose **Work with Local Repository**.

**Faster local builds:** the full catalogue has 53,000 products. To test with only a few, start with a limit:

```powershell
$env:KATALOG_MAX=500; npm start      # PowerShell
KATALOG_MAX=500 npm start            # Git Bash / macOS / Linux
```

**Only build, no server:** `npm run build` writes `_site/` and stops. That folder is exactly what goes onto a web server.

Stop the server with `Ctrl + C`.

---

## 2. Git: the preview on Cloudflare

Every push to the `main` branch updates the protected test site:
https://beckmann-elektronik-site.powersolutionsmunich-1c0.workers.dev/

```mermaid
flowchart LR
    A["💾 Commit<br/>git commit<br/>(or Save in the CMS)"] --> B["☁️ Push<br/>git push<br/>to GitHub"]
    B --> C["🔔 Cloudflare notices<br/>the new version"]
    C --> D["🏗️ Cloudflare builds<br/>npx @11ty/eleventy<br/>(preview mode)"]
    D --> E["🔒 Preview online<br/>behind a login<br/>(Cloudflare Access)"]
```

**From your PC:**

```powershell
git add -A
git commit -m "Describe the change"
git push
```

**From the CMS:** open `/admin/` on the preview, sign in with your GitHub token, edit, and click **Save**. The CMS makes the commit and push for you.

What happens:
1. GitHub stores the new version.
2. Cloudflare Workers is connected to the repository and starts a build within a few seconds. You can follow it in the Cloudflare dashboard under **Workers & Pages → beckmann-elektronik-site → Deployments**.
3. The build runs in **preview mode** (Cloudflare sets `WORKERS_CI=1`):
    - every page gets `noindex, nofollow` and `robots.txt` blocks everything, so Google does not list the test site;
    - the full catalogue is built (~8,000 files, under the 20,000-file limit of Cloudflare's free plan); the contact form sends nothing there (no PHP).
4. Cloudflare serves `_site/` as set in `wrangler.jsonc`, with its own 404 page and `/path` → `/path/`.
5. **Cloudflare Access** asks every visitor to log in with an allowed email address (policy `beckmann`). Add the customer's addresses there when they should see it.

About a minute after the push, the preview shows the change.

---

## 3. Web server: the live site on Hetzner

The live site will run on **Hetzner Webhosting** (decided in the briefing). This is set up in milestone **M6**. Until then the old WordPress site stays live.

```mermaid
flowchart LR
    A["☁️ Push to main<br/>(or a release tag)"] --> B["🤖 GitHub Actions<br/>starts automatically"]
    B --> C["🏗️ Build<br/>npm ci + npm run build<br/>all 53,000 products"]
    C --> D["✅ Check<br/>links and files OK?"]
    D --> E["🚚 Upload<br/>rsync over SSH<br/>to Hetzner"]
    E --> F["🌐 Live<br/>beckmann-elektronik.de"]
```

What happens (planned setup for M6):
1. A push to `main` starts a **GitHub Actions** workflow (a small robot on GitHub's servers).
2. It installs Node.js and Eleventy (`npm ci`) and runs `npm run build` **without** preview mode, so all ~8,000 pages are built, Google may index them, and the sitemap lists them.
3. It checks the result (for example that `_site/index.html` and the sitemap exist).
4. It copies `_site/` to the Hetzner webspace with **rsync over SSH**. rsync only sends files that changed, so later uploads are quick even though the whole site is about 1.1 GB.
5. The build writes an `.htaccess` file (from `src/htaccess.11ty.js` + `data/redirects.csv`) that handles the **301 redirects** from old addresses (every `?lang=en` address, old product categories) and sets HTTPS, caching and compression. Old product addresses `/produkt/<slug>/` go through `weiterleitung.php` to the product's series page. The contact form posts to `kontakt.php` (PHP `mail()` to info@, nothing stored). Both PHP scripts come from `server/`.
6. The SSH key and server address are stored as **GitHub secrets**, never in the repository.

**Manual upload (fallback, or before the workflow exists):**

```powershell
npm run build
```

Then copy the **contents** of `_site/` (not the folder itself) into the web root on the server, for example with WinSCP or FileZilla over SFTP, or with rsync:

```bash
rsync -az --delete _site/ USER@SERVER:/path/to/webroot/
```

`--delete` removes files on the server that no longer exist in `_site/`. Check the target path twice before you use it.

**Do not** set `VORSCHAU=1`, `WORKERS_CI` or `KATALOG_MAX` for the live build. Otherwise the live site would be hidden from Google or miss products.

---

## Quick reference

| I want to … | Do this | Result |
|---|---|---|
| look at a change on my PC | `npm start`, open localhost:8080 | Only on my PC |
| show a change to the team or customer | commit + push (or Save in the CMS) | Preview updates in ~1 minute, login required |
| put the site live | push to `main` once M6 is set up; until then upload `_site/` by hand | beckmann-elektronik.de |
| undo a change | `git revert <commit>` and push | Preview (and later live) goes back |
| update the product catalogue | `python3 tools/serien_import.py tools/export/produktliste.xlsx`, then commit + push | New `content/katalog.json` + `content/serien.json`, see README |

## Settings that change the build

| Setting | Effect | Set by |
|---|---|---|
| `WORKERS_CI=1`, `CF_PAGES=1`, `NETLIFY=true` or `VORSCHAU=1` | Preview mode: `noindex`, `robots.txt` blocks all, contact form disabled | Cloudflare sets `WORKERS_CI` itself |
| `KATALOG_MAX=<n>` | Build only part of the series (`0` = all) | You, for fast local tests |
