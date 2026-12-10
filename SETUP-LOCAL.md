# Eleventy + Sveltia CMS locally on Windows: step by step

The Beckmann site on Eleventy. It builds **every page as a real HTML file with a real URL** from the existing `content/*.json` files, German and English (`/en/…`), with title, description, canonical and hreflang, and opens **Sveltia CMS** at `/admin/` against your local folder. Tested with Eleventy 3.1.8 and Node 22. The old /#/ preview stays unchanged in `D:\Kiran\GIT\beckmann-elektronik`; this repository is separate.

Repository: `D:\Kiran\GIT\beckmann-elektronik-site`

## 1. Install the prerequisites (once)

Run these in PowerShell:

```powershell
winget install OpenJS.NodeJS.LTS     # Node.js 22 LTS incl. npm
node -v                              # should show v22.x (open a new window after installing)
git --version                        # Git is already installed
```

You also need Chrome or Edge. Local CMS mode does not work in Firefox or Safari.

If PowerShell refuses `npm` with "running scripts is disabled", run this once:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## 2. Create the Git repository (once)

```powershell
cd D:\Kiran\GIT\beckmann-elektronik-site
git init -b main
```

## 3. Files in the repository

These sit in the **root** of the repository, next to `content\` and `assets\`:

```
package.json
eleventy.config.js
src\      (page builder, page list, sitemap, robots.txt)
admin\    (Sveltia CMS: index.html + config.yml)
```

Then add the build folder to `.gitignore` (`node_modules/` is already in there):

```powershell
Add-Content .gitignore "`n# Eleventy build output`n_site/"
```

## 4. Install and start

```powershell
npm install          # installs Eleventy into node_modules\ (once)
npm start            # builds and starts http://localhost:8080 with live reload
```

Check these in the browser:

| URL | What you should see |
|---|---|
| http://localhost:8080/ | Home page with the animated hero, same design as the old preview |
| http://localhost:8080/contacts/ | Contact page (same URL as the old site); `?artikel=…` or `?thema=…` pre-fills the message |
| http://localhost:8080/our-products/?q=varistor | Products page, part-number search filtered |
| http://localhost:8080/produkt/jvr10s561k87pu5/#contact-form | A product page with its enquiry form (temporary template until the product import in M2) |
| http://localhost:8080/job/mitarbeiterin-vertriebsinnendienst-mwd/ | A job page under a **real URL** |
| http://localhost:8080/en/ | English home; English pages are `/en` + the old English path without `?lang=en` (`/en/contacts/`, `/en/suppliers/`, `/en/terms-and-conditions/` …) |
| http://localhost:8080/sitemap.xml | Sitemap with hreflang alternates, generated automatically |
| http://localhost:8080/gibt-es-nicht/ | 404 page |

**Ctrl+U** (view source) on any page shows the whole text, title, canonical and hreflang in the HTML. That's exactly what Google needs, and what the /#/ preview could not provide.

## 5. Open the CMS and edit locally

1. Leave `npm start` running and open **http://localhost:8080/admin/** in Chrome or Edge.
2. Click **"Work with Local Repository"** and select `D:\Kiran\GIT\beckmann-elektronik-site`. It must be the folder that contains `.git`.
3. Allow the browser to view and save files in that folder.
4. Open **Karriere → Stellenanzeigen (Deutsch)**, change a title, then click **Save**.
5. Sveltia writes the change directly to `content\jobs.json`. Eleventy notices it and rebuilds, so reloading http://localhost:8080/karriere/ shows the new title.

Locally, the CMS does **not** make Git commits; that's your job:

```powershell
git diff content\jobs.json            # see what the CMS changed
git checkout -- content\jobs.json     # undo it, if it was only a test
```

After changing `admin\config.yml`, reload the CMS page in the browser.

## 6. Commit and push

```powershell
git add package.json package-lock.json eleventy.config.js src admin assets content README.md SETUP-LOCAL.md .gitignore
git commit -m "Switch to Eleventy with real URLs (M1)"
git remote add origin <URL of the new GitHub repository>
git push -u origin main
```

`node_modules\` and `_site\` are **not** committed.

## 7. Production build

```powershell
npm run build        # writes the finished site to _site\
```

The `_site\` folder is exactly what will later be copied to Hetzner (by GitHub Actions).

## How the pieces fit together

```
content\*.json  ──►  src\ templates (Eleventy)  ──►  _site\ real HTML pages
      ▲
      └── Sveltia CMS (/admin/) saves here
```

| File | Purpose |
|---|---|
| `eleventy.config.js` | Input `src\`, output `_site\`; copies `assets\`  and `admin\`; watches `content\` |
| `src\_lib\render.js` | The section types from the old `app.js`, now run at build time: page frame (title, description, canonical, hreflang, menu, footer) and every section; also maps `#/kontakt`-style links in the JSON to real URLs |
| `src\_data\seiten.js` | List of all pages in both languages: pages from `site.json` → `seiten`, blog posts, jobs, products from `katalog.json`, 404 |
| `src\seiten.11ty.js` | Writes one HTML file per entry of that list |
| `src\sitemap.11ty.js`, `src\robots.11ty.js` | `sitemap.xml` (with hreflang) and `robots.txt` |
| `assets\site.js` | Browser helpers only: step navigator, FAQ filter, part-number filter, contact form, logo band pause, starts the animations |
| `content\site.json` → `seiten` | `pfad` (internal name used in `#/…` links) and `url` (the page's address); English URLs in `content\en\site.json` |
| `admin\config.yml` | Which files and fields the CMS shows (careers DE/EN, blog) |

## Common problems

| Problem | Fix |
|---|---|
| Port 8080 is in use | `npx eleventy --serve --port 8081` |
| "Work with Local Repository" is missing | Use Chrome or Edge; in Brave, enable `brave://flags/#file-system-access-api` |
| The CMS says the folder is not a repository | Select the folder that contains `.git` (the repository root) |
| A change in the CMS doesn't show up | Check that `npm start` is still running, then reload the page |
| The CMS page stays blank | The CMS script loads from unpkg.com, so you need an internet connection |

## What the starter doesn't include yet (next steps from the plan)

- **M1 (done in this version):** all pages from `assets/app.js` built by Eleventy, same design, German + English.
- **M2:** product pages from the product export (`/produkt/<teilenummer>/`); today's product pages come from the 40-item sample in `katalog.json` with a slug made from the part number. Part-number search over the full catalogue via Pagefind.
- **M4:** redirects (`.htaccess`), noindex rules, split sitemap.
- **M5:** extend the CMS to manufacturers, PDFs, page texts and redirects. For logging in online (not local), add a GitHub login: either the Sveltia auth helper or a small script on Hetzner.
- **Deploy:** GitHub Actions builds `_site\` and copies it to Hetzner. Until then, the existing `.github` workflow of the old preview stays unchanged.
