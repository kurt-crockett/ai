# Center Line Sports

**Live site:** https://centerlinesports.app
**Repository:** `kurt-crockett/ai` (GitHub Pages, `main` branch, repo root)

Center Line Sports is a free, static website that links to a set of web apps for sports:

| App | Path | What it does |
|---|---|---|
| Hockey Practice Planner | [`/hockey/`](https://centerlinesports.app/hockey/) | Draw, save, and animate drills on an NHL rink |
| Soccer Practice Planner | [`/soccer/`](https://centerlinesports.app/soccer/) | Draw, save, and animate drills on a soccer field |
| Mahjong Hand Finder (MJ Finder) | [`/mahjong/`](https://centerlinesports.app/mahjong/) | Tap in tiles and rank the hands on the card |

The site also has a **[blog](https://centerlinesports.app/blog/)** (`/blog/`) for news, app updates, and tips.

The site's pages (homepage, About, FAQ, Contact, blog, 404) cover only the sports apps. The Mahjong Hand Finder is still live at `/mahjong/` by direct link, but no site page links to it, and its blog post is unlisted (see section 7).

Coming soon (listed on the homepage, not built yet): Football, Baseball, Basketball, Lacrosse, Golf, Volleyball.

There are no servers, databases, or accounts. Everything is static files served by GitHub Pages, and each app keeps its data in the visitor's own browser.

---

## 1. System overview

```mermaid
flowchart LR
    V["Visitor<br/>iPhone · iPad · Mac"]

    subgraph GD["GoDaddy (domain registrar and DNS)"]
        DNS["DNS zone<br/>centerlinesports.app"]
    end

    subgraph GH["GitHub"]
        REPO["Repo kurt-crockett/ai<br/>branch main"]
        PAGES["GitHub Pages<br/>static hosting"]
        LE["Let's Encrypt certificate<br/>(issued by GitHub)"]
        ACT["GitHub Actions<br/>tests and publish retry"]
    end

    subgraph IM["ImprovMX (free plan)"]
        FWD["Email forwarding<br/>hello@centerlinesports.app"]
    end

    INBOX["Owner's Gmail inbox"]

    V -- "1. Look up name" --> DNS
    DNS -- "A records → GitHub" --> PAGES
    DNS -- "MX records → ImprovMX" --> FWD
    V -- "2. HTTPS request" --> PAGES
    LE -. "certificate" .-> PAGES
    REPO -- "push to main publishes" --> PAGES
    REPO --> ACT
    V -- "Email us / Notify me<br/>(visitor's mail app)" --> FWD
    FWD -- "forwards" --> INBOX
```

| Layer | Provider | Role |
|---|---|---|
| Domain | GoDaddy | Owns `centerlinesports.app` and hosts its DNS zone |
| Website hosting | GitHub Pages | Serves the files in this repo |
| HTTPS | GitHub Pages (Let's Encrypt) | Free certificate, renewed automatically |
| Email | ImprovMX (free plan) | Forwards `hello@centerlinesports.app` to the owner's Gmail |
| Automation | GitHub Actions | App smoke tests; retries a stalled Pages publish |

---

## 2. Domain and DNS (GoDaddy)

The domain is registered at GoDaddy, and its DNS records are managed there (GoDaddy → My Products → the domain → **DNS**).

### Required records

| Type | Name | Value | Priority | Purpose |
|---|---|---|---|---|
| A | `@` | `185.199.108.153` | | Website (GitHub Pages) |
| A | `@` | `185.199.109.153` | | Website (GitHub Pages) |
| A | `@` | `185.199.110.153` | | Website (GitHub Pages) |
| A | `@` | `185.199.111.153` | | Website (GitHub Pages) |
| CNAME | `www` | `kurt-crockett.github.io` | | `www.centerlinesports.app` → site |
| MX | `@` | `mx1.improvmx.com` | 10 | Email (ImprovMX) |
| MX | `@` | `mx2.improvmx.com` | 20 | Email (ImprovMX, backup) |
| TXT | `@` | `v=spf1 include:spf.improvmx.com ~all` | | SPF for forwarded mail |

### Rules

- **No other A records for `@`.** GoDaddy sometimes adds a "Parked" A record or turns on **Forwarding**. Either one sends some visitors to a GoDaddy server that has no certificate for this domain, which shows "This Connection Is Not Private" (see [Troubleshooting](#10-troubleshooting)).
- **No other MX records.** Old GoDaddy mail records (for example `*.secureserver.net`) must be removed, or some mail goes there.
- **Only one SPF (`v=spf1`) TXT record.** If another service needs SPF, merge its `include:` into this one line.
- **CAA records**, if any, must allow `letsencrypt.org`, or GitHub can't issue the certificate.
- Website records (A, CNAME) and email records (MX, TXT) are independent. Changing one doesn't affect the other.

---

## 3. Web hosting (GitHub Pages)

| Setting | Value |
|---|---|
| Source | Deploy from branch `main`, folder `/` (root) |
| Custom domain | `centerlinesports.app` (stored in the [`CNAME`](CNAME) file) |
| Enforce HTTPS | On |

- **Publishing:** every push to `main` triggers GitHub's "pages build and deployment" workflow. Changes are usually live in 1–2 minutes.
- **`CNAME` file:** holds the custom domain. Don't delete it. Clearing and re-saving the custom domain in Settings → Pages removes and re-creates it.
- **Old address:** `https://kurt-crockett.github.io/ai/...` redirects to `https://centerlinesports.app/...`.
- **[`.github/workflows/pages-retry.yml`](.github/workflows/pages-retry.yml):** GitHub's own publish step sometimes stalls and fails. This workflow re-runs a failed publish automatically, up to 2 more times.

### HTTPS and the `.app` domain

Every `.app` domain is on the browsers' HSTS preload list, so Safari, Chrome, and others **only** connect over HTTPS. The site doesn't work at all without a valid certificate.

GitHub issues the certificate (Let's Encrypt) after its DNS check passes, then renews it automatically. If the check fails (usually because of a stray DNS record), no certificate is issued, and **Enforce HTTPS** shows "certificate has not yet been issued". To fix it, see [Troubleshooting](#10-troubleshooting).

---

## 4. Email (ImprovMX)

```mermaid
sequenceDiagram
    participant S as Sender (visitor)
    participant DNS as GoDaddy DNS
    participant IM as ImprovMX
    participant G as Owner's Gmail
    S->>DNS: Where does mail for centerlinesports.app go?
    DNS-->>S: MX → mx1 / mx2.improvmx.com
    S->>IM: Message to hello@centerlinesports.app
    IM->>G: Forward to the owner's Gmail
    Note over G: Replies come from the Gmail address<br/>(sending as hello@ needs a paid plan)
```

| Item | Detail |
|---|---|
| Address | `hello@centerlinesports.app` |
| Plan | ImprovMX Free: 1 domain, up to 25 aliases, 500 forwarded emails per day, 7-day logs |
| Destination | The owner's Gmail inbox (set in the ImprovMX dashboard) |
| Sending as `hello@` | Not on the free plan. Replies go out from the Gmail address. Sending as `hello@` needs a paid ImprovMX plan (SMTP) and Gmail's "Send mail as". |
| Dashboard check | ImprovMX → domain → **Check again** shows a green check when MX and SPF are correct |

**Testing tip:** send the test from a *different* account than the Gmail it forwards to. Gmail often files a message you sent to yourself only under Sent, so the forwarding looks broken when it isn't. Check Spam the first time.

### Contact form (Web3Forms)

The contact form lives on its own page, [`/contact/`](https://centerlinesports.app/contact/) (Name, Email, Topic, Message), instead of a visible email address. **`hello@centerlinesports.app` doesn't appear anywhere in the site's code.**

```mermaid
flowchart LR
    F["Contact form<br/>centerlinesports.app/contact/"] -- "POST (fetch)" --> W["Web3Forms<br/>api.web3forms.com/submit"]
    W -- "email" --> IM["ImprovMX<br/>hello@centerlinesports.app"]
    IM -- "forward" --> G["Owner's Gmail<br/>(filtered into labels)"]
```

| Item | Detail |
|---|---|
| Service | [Web3Forms](https://web3forms.com), free plan: 250 submissions per month |
| Endpoint | `https://api.web3forms.com/submit` |
| Access key | `a616cab1-9cc7-42c4-a488-7f4672434845`, in a hidden `access_key` field. The key is public by design: it only routes messages to the inbox it was created for and doesn't reveal the address. |
| Sending | The page's script posts with `fetch`, so visitors stay on the page and see "Thanks! Your message was sent." It gives up after 20 seconds with "Couldn't send just now." If the script can't run, the form posts normally and `redirect` returns to `/contact/?sent=1`. |
| Spam | Hidden honeypot checkbox `botcheck` |
| Email | `subject` (set from the topic), `from_name` "Center Line Sports website"; replies go to the visitor's `email` |
| Checks | Name, a valid email, a topic, and a message are required; errors appear under each field |
| Privacy line | "Any contact info you submit is used only to reply to you. It's never sold and never shared. Messages are delivered by our form service, Web3Forms." |

**Why not FormSubmit:** FormSubmit was tried first, but its activation for the live domain kept timing out, and its replies took over a minute. Web3Forms needs no per-site activation: the key is emailed when you create it on web3forms.com.

**Topic → email values.** The dropdown shows the full name, but the email's **Topic** row shows the option's short *value*, and the subject starts with a tag:

| Dropdown shows | Topic row in the email (value) | Subject |
|---|---|---|
| Hockey Practice Planner | `Hockey` | `[CLS Hockey] New message from centerlinesports.app` |
| Soccer Practice Planner | `Soccer` | `[CLS Soccer] New message from centerlinesports.app` |
| Coming soon: notify me or suggest a sport | `Coming soon` | `[CLS Coming Soon] …`, or `[CLS Coming Soon] Notify me: <Sport>` from a card |
| Website or something else | `General` | `[CLS General] New message from centerlinesports.app` |

The values and tags are set in `index.html` on each `<option>` (`value` and `data-tag`).

**Gmail filters (recommended setup).** Filter on the **subject tag**, not the Topic value. The tag is always at the start of the subject, while a plain word like "Hockey" could also appear in the body of an unrelated message.

| Gmail filter: Subject | Apply label |
|---|---|
| `"CLS Hockey"` | Hockey |
| `"CLS Soccer"` | Soccer |
| `"CLS Coming Soon"` | Coming Soon |
| `"CLS General"` | General |

To create each one: Gmail search bar → filter icon → put the text (with quotes) in **Subject** → **Create filter** → **Apply the label** (and optionally **Also apply filter to matching conversations**) → **Create filter**.

**Notify me:** each coming-soon card links to `/contact/?topic=Coming%20soon&sport=<Sport>`. The Contact page reads those values, picks the "Coming soon" topic, and fills in the message. This works without any script on the homepage. The page also accepts `?topic=Hockey` (or Soccer, General) to preselect a topic. The Mahjong topic was removed; an old `?topic=Mahjong` link just leaves the dropdown unselected.

**Contact list from Gmail:** [`tools/gmail-contact-list/`](tools/gmail-contact-list/) holds a Google Apps Script that searches Gmail for the `[CLS …]` form messages and builds a private Google Sheet of everyone who wrote (with a "Notify me" list per sport). The list itself lives only in Google Sheets. Never commit names or email addresses to this public repo.

---

## 5. Repository layout

```
/
├── index.html            Homepage (centerlinesports.app)
├── 404.html              "Offside: That page isn't here" page
├── about/index.html      About page (story, at-a-glance facts, values)
├── faq/index.html        FAQ page (tap-to-open questions)
├── contact/index.html    Contact page with the Web3Forms form
├── blog/                 Blog (centerlinesports.app/blog/), see section 7
│   ├── index.html        Blog home: "From the bench" with a card per post
│   ├── blog.css          Shared styles for the blog, About, FAQ, and Contact pages (linked as blog.css?v=N; raise N whenever it changes so browsers fetch the new copy)
│   ├── feed.xml          RSS feed
│   └── <slug>/index.html One folder per post (welcome, practice-planners; mahjong-hand-finder is unlisted)
├── CNAME                 Custom domain for GitHub Pages
├── README.md             This file
├── assets/
│   ├── center-line-sports-logo.png   Logo used on the homepage and 404
│   ├── favicon.svg, favicon-32.png   Browser tab icon
│   ├── apple-touch-icon.png          iPhone/iPad Home Screen icon (180×180)
│   ├── share.png                     Link-preview image (1200×630): "Free practice planners for coaches · Hockey · Soccer"
│   └── hockey-/soccer-/mahjong-preview.jpg   "See the apps" screenshots (mahjong's is no longer used on the homepage)
├── hockey/               Hockey Practice Planner (live)
├── soccer/               Soccer Practice Planner (live)
├── mahjong/              Mahjong Hand Finder (live)
├── hockey-preview/       Test copy of the hockey app for a pull request (separate data)
├── soccer-preview/       Test copy of the soccer app for a pull request (separate data)
├── boltforge/            BoltForge: macOS STL fastener generator (+ web version)
├── centerlineice/        Center Line Ice brand files (logo, business card, letterhead)
├── spotify/              Song-clip player page
├── flag/                 Flag mounting ring design notes
├── tools/gmail-contact-list/  Google Apps Script: build a private contact list from the form emails in Gmail
└── .github/workflows/    hockey-, soccer-, mahjong-tests.yml; pages-retry.yml
```

Everything in the repo is public and reachable at `centerlinesports.app/<path>`, including the folders that aren't linked from the homepage.

---

## 6. Homepage design (`index.html`)

One self-contained HTML file with inline CSS and a small inline script. No frameworks, no build step.

| Section | Notes |
|---|---|
| Header | Wordmark plus a menu: Sports · Apps · Blog · About · FAQ · Contact (Sports and Apps scroll on the page; the rest open their own pages) |
| Hero | Logo, "Play at Center Line.", one-line intro |
| Sports | Hockey and Soccer cards (with "Practice Planner" tags), then 6 coming-soon cards |
| See the apps | Hockey and Soccer screenshots (two columns); each opens its app. |
| Help strip | Two cards: **Read the FAQ** → `/faq/` and **Send us a message** → `/contact/` |
| Footer | © year (filled in automatically), Blog, About, FAQ, and Contact links |

- **Brand colors:** navy `#0b1f3a`, red `#c8102e`, ice blue `#4fa8d8`, ink `#172536`, muted `#627184`, paper `#f4f7fa`.
- **Sport icons** are inline SVG in the page, with no image files, so they stay sharp at any size.
- **Responsive:** one breakpoint at 760px. Below it, cards stack, coming-soon cards show two per row, and the contact panel stacks.
- **`<head>`:** description, favicon and Home Screen icon, `theme-color`, Open Graph and Twitter tags (link previews use `assets/share.png`).
- **Script (end of page):** sets the footer year, labels the coming-soon cards, and redirects old `/#faq` and `/#contact` links to the new pages.

---

## 7. Blog, About, FAQ, and Contact pages

These pages share one look (`blog/blog.css`): the same header menu, a navy hero with the red center-line stripe, and the same footer (Home · Blog · RSS · About · FAQ · Contact).

| Page | Path | Contents |
|---|---|---|
| About | [`/about/`](https://centerlinesports.app/about/) | The story (retired software engineer, 10 years coaching hockey), at-a-glance facts, values, contact panel |
| FAQ | [`/faq/`](https://centerlinesports.app/faq/) | Six tap-to-open questions, then "Didn't find your answer?" linking to Contact |
| Contact | [`/contact/`](https://centerlinesports.app/contact/) | Helpful links (FAQ, blog) and the contact form (section 4) |

### Blog (`/blog/`)

Plain HTML pages, like the rest of the site, with no blog engine and no build step.

| Page | Path |
|---|---|
| Blog home ("From the bench") | [`/blog/`](https://centerlinesports.app/blog/) |
| Welcome to Center Line Sports | [`/blog/welcome/`](https://centerlinesports.app/blog/welcome/) |
| Mahjong Hand Finder is live (unlisted: not on the blog home, in the feed, or linked from other posts) | [`/blog/mahjong-hand-finder/`](https://centerlinesports.app/blog/mahjong-hand-finder/) |
| Hockey and Soccer Practice Planners are live | [`/blog/practice-planners/`](https://centerlinesports.app/blog/practice-planners/) |
| RSS feed | [`/blog/feed.xml`](https://centerlinesports.app/blog/feed.xml) |

### Design

- **Blog home:** a navy hero with the red center-line stripe, then a grid of post cards (image, date, title, summary, "Read post →"). Cards fill two or three columns depending on screen width.
- **Post page:** "← All posts", the date, title, and summary in the hero, then the article (about 760px wide) with screenshots and captions, a navy call-to-action box with buttons to the app, and links to the other posts.
- **Shared header and footer:** the same menu as the homepage (its links point to `/#sports`, `/#faq`, and so on), with Blog highlighted on the blog home. The footer has Home, Blog, RSS, and Contact links.
- **Styles:** everything lives in `blog/blog.css`, with the same brand colors as the homepage.
- **Each page's `<head>`:** title, description, canonical URL, site icons, a link to the RSS feed, and link-preview tags using the post's image.

### Blog name (under consideration)

The blog's headline is currently **"From the bench"**. These alternatives are being considered:

| Option | Why it fits |
|---|---|
| Center Ice | Plays on the Center Line name and hockey's center line; reads as the heart of the site |
| The Huddle | Works for every sport; feels like news shared with the team |
| Notes from the Line | Direct nod to Center Line, and less tied to one sport than "the bench" |
| Chalk Talk | The coaching term for drawing plays on a board, which is what the planners do |
| Game Notes | Simple and neutral; fits every sport equally |
| Between Plays | Casual; suggests tips and updates in the moments between games |

Top picks so far: **Notes from the Line** (ties to the brand) and **Chalk Talk** (suits the practice planners).

To change it, update the `<h1>` in `blog/index.html`. Optionally also update the blog home's `<title>` and the feed `<title>` in `blog/feed.xml`.

### Adding a post

1. Pick a short slug, such as `drill-of-the-week-1`, and create `blog/<slug>/index.html`. Copy an existing post as a starting point.
2. In the new file, update the `<title>`, description, canonical URL, and `og:` tags; the date in the hero (`<time datetime="YYYY-MM-DD">`); the title and summary; the article text; and the call-to-action buttons.
3. Put any images in `/assets/` (or in the post's folder) and reference them with full paths like `/assets/my-image.jpg`.
4. Add a card for the post at the **top** of the grid in `blog/index.html` (newest first).
5. Add an `<item>` at the top of `blog/feed.xml` with the title, link, guid, `pubDate`, and summary.
6. Optional: add the new post to the "More posts" links at the bottom of the other posts.
7. Commit and push. The post is live in about 1–2 minutes.

Writing tips: lead with what the reader gets, use short sections with headings, include a screenshot, and end with a link to the app.

---

## 8. App architecture (summary)

Each app is a static single-page web app. Details are in each folder's own README and docs.

| | Hockey / Soccer planners | Mahjong Hand Finder |
|---|---|---|
| Code | ES modules in `src/`, joined into one `hockey.html` / `soccer.html` by `build.mjs` (Node, no dependencies) | `mahjong.html` plus JSON card files |
| Data | IndexedDB in the visitor's browser; settings in localStorage. Nothing is sent to a server. | The card file is encrypted (AES-GCM, key from the card password via PBKDF2). Players need the card password once per session. |
| Moving data | Export/Import JSON files; drill links pack the drill into the URL after `#drill=` (never sent to a server) | Admin publishes card updates to GitHub from inside the app |
| Offline | `sw.js` service worker keeps a copy; shows a Reload banner when a new version is posted | `sw.js` service worker; updates itself when a new version or card is published |
| Home Screen | `manifest.webmanifest` (`start_url` = the app page, `display: standalone`) | Add to Home Screen from Safari |
| Tests | Playwright smoke tests in `tests/`, run by GitHub Actions | Playwright smoke tests with a made-up practice card |
| Docs | `README.md`, `HOW-TO-USE.md` | `README.md`, `ARCHITECTURE.md`, `mahjong.md`, help videos |

---

## 9. Making changes

1. Edit files locally (the owner keeps a copy in `~/Documents/ai`), or edit on GitHub.
2. Commit and push to `main`, or use **Add file → Upload files** on GitHub.
3. GitHub Pages publishes in about 1–2 minutes. Hard-refresh the page to see the change (Cmd+Shift+R on Mac).
4. For the planners, edit `src/`, run `node hockey/build.mjs` (or `soccer/build.mjs`), and commit both the source and the built HTML.

**Adding a coming-soon sport as a live app:** add its folder (for example `/football/`), then in `index.html` replace its `soon-card` with a full `sport` card linking to it, and add a screenshot under "See the apps".

**Keep the local copy in sync.** After changes are pushed from elsewhere, download the updated files so an old local copy doesn't overwrite them.

---

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "This Connection Is Not Private" on some devices, while the Mac works | A stray GoDaddy A record or Forwarding sends some lookups to GoDaddy; no valid certificate | Keep only the four GitHub A records, turn off Forwarding, then fix HTTPS below |
| Settings → Pages: "certificate has not yet been issued" | GitHub's DNS check failed | Fix DNS, wait 10–15 min, clear the custom domain and Save, re-enter `centerlinesports.app` and Save, wait for the green check, then tick **Enforce HTTPS** |
| Email to `hello@` doesn't arrive | MX/SPF records wrong, an old MX record remains, or Gmail's self-send quirk | ImprovMX → **Check again**; test from a different account; check Spam |
| Contact form says "Couldn't send just now" | Web3Forms is down, the monthly limit was reached, or the access key changed | Try again later; check the Web3Forms dashboard and email; check ImprovMX logs |
| A change isn't showing | Publish still running or stalled, or the browser cache | Check the repo's Actions tab (the retry workflow re-runs a stalled publish); hard-refresh |
| A Home Screen icon opens partway down the page | The icon saved an address with `#section`, or iOS resumed the last scroll position | Delete the icon, open the page at the top in Safari, then Add to Home Screen again |
| New icon or link preview not showing | Browsers and messaging apps cache them | Usually clears within a day |

---

## 11. Planned / optional

- **GoatCounter** (privacy-friendly visit counts, free for non-commercial sites): sign up, pick a site code, and add its one-line script to `index.html`.
- **Pages for the coming-soon sports and games**, as they're built, each with a launch post on the blog.
- **A "Latest from the blog" strip** on the homepage showing the newest 2–3 posts.

---

## Costs

| Item | Cost |
|---|---|
| `centerlinesports.app` domain | GoDaddy annual renewal |
| GitHub Pages hosting and HTTPS | Free |
| ImprovMX forwarding | Free plan |
| Web3Forms contact form | Free plan (250 submissions per month) |
