# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

A [Bridgetown 2.1](https://www.bridgetownrb.com/) static site that publishes multiple Bible studies. Content is organized in three layers — **study → section → week → day** — with all reader data (progress, journal, settings) stored in `localStorage` only; nothing is sent to a server.

This repo extends the single-study template into a multi-study site. The landing page (`src/index.erb`) loops over entries in `src/_data/studies.yml` and renders a card for each study.

## Writing Style

When writing, editing, or reviewing essay/blog content (`src/blog/*.md`), follow [`STYLE.md`](STYLE.md) — the authoritative guide for voice, tone, sentence structure, Scripture formatting, footnote conventions, and essay structure. Consult it before drafting or revising any prose in this repo.

## Commands

```sh
bin/bridgetown start       # dev server at http://localhost:4000
bin/bridgetown deploy      # production build → output/
bin/bridgetown console     # interactive console with site loaded
npm run esbuild            # build frontend assets (minified)
npm run esbuild-dev        # build frontend assets in watch mode
rake clean                 # remove build artifacts
```

> `config/initializers.rb` is **not** auto-reloaded. Restart the server after editing it.

## Architecture

### Multi-study data layout

Each study has its own data directory that mirrors the top-level data files:

```
src/_data/
  studies.yml          # registry — one entry per study (slug, title, tagline, image, description)
  journal_prompts.yml  # journal prompt groups, shared by the Journaling document and the entry menu
  study_config.yml     # fallback/global config (used by sample content)
  study_titles.json    # fallback
  week_phases.yml      # fallback
  study_01/
    study_config.yml   # sections, total_weeks, storage_prefix for study-01
    study_titles.json  # week/day titles and readings for study-01
    week_phases.yml    # week number → section slug map for study-01
  study_02/
    …
```

### Content structure

```
src/
  {study-slug}/                    # e.g. study-01/
    index.md
    memory-verses.erb
    reading-plan.erb
    journal.erb
    group-settings.erb
    documents/                     # study-specific document overrides
    {section-slug}/                # e.g. section-01/
      index.md
      week-NN/                     # zero-padded, e.g. week-01/
        overview.md
        day-1.md … day-5.md
        discussion.md
        memory-verse.md
  documents/                       # global shared documents (how-to-use, journaling, about)
```

### Document resolution (`plugins/builders/document_resolver.rb`)

The `DocumentResolver` builder runs at `post_read` and merges global documents under `src/documents/` with per-study overrides under `src/{study-slug}/documents/`. The merged list is stored in `site.data[:resolved_documents]` keyed by study slug and `"global"`. Preferred display order is `choose-jesus → how-to-use → journaling → about`.

### Languages

Bridgetown's built-in i18n (`config/initializers.rb`: `available_locales [:en, :es]`, `default_locale :en`, `prefix_default_locale false`). English keeps its unprefixed URLs; Spanish is served under `/es/`.

- A Spanish essay is a sibling file, `src/blog/slug.es.md`, and comes out at `/es/blog/slug/`. Bridgetown pairs the two by slug (`resource.all_locales`), which is what the header's language switcher and the `hreflang` links in `_head.erb` use to find a page's other version.
- Pages that are all template and no prose render once per language with `locale: multi` in their front matter: `src/blog/index.erb` (`/blog/` and `/es/blog/`), `src/settings.erb` (`/settings/` and `/es/settings/`), `src/downloads.erb` (`/downloads/` and `/es/downloads/`), `src/tips/index.erb` (`/tips/` and `/es/tips/`), `src/index.erb` (`/` and `/es/`), `src/contact.erb` (`/contact/` and `/es/contact/`) and `src/search-index.json` (`/search-index.json` and `/es/search-index.json`). Per-language front matter (title, permalink) goes in `locale_overrides:`. Inside such a template, build the locale prefix from `data.locale` and select only that language's essays; the blog_post layout does the same for prev/next.
- Interface strings (menu labels, footer, essay index, bylines) live in `src/_locales/en.yml` and `es.yml`, read with `t("nav.home")`. Dates go through `l(date.to_date, format: :long)` (or `:card`), which the same files define; Spanish supplies its own month names because Bridgetown ships English only. Essay prose never goes through these files.
- Localized data in `src/_data/*.yml` uses sibling keys: `title_es` / `description_es` beside `title` / `description` in `blog_collections.yml` and `downloads.yml`, with English as the fallback. A download item may also carry `file_es`; `/es/downloads/` offers that file when present and the English one otherwise, in which case its `description_es` says «En inglés.».
- The study PDFs have Spanish editions, built by the same `scripts/book/` pipeline with `BOOK_LANG=es` (`ruby scripts/book/build_handout.rb ntc1y` then `build_pdf.rb ntc1y handout`; `build_draft.rb` → `build_docx.rb` → `build_pdf.rb` for the book; `build_reference.rb <slug> handout` once per language, since the handout's running header names the study). Outputs carry `.es` before the extension (`build/<slug>/<slug>.es.pdf`, `<slug>-handout.es.pdf`) and are copied by hand into `src/downloads/`. A study's Spanish sources stay under `translations/es/<slug>/` (`index.md`, `section-NN/index.md`, `week-NN/overview.md`, `week-NN/memory-verse.md`), deliberately outside `src/` so a half-translated study is never published as pages, until the translation is finished; then they move into `src/<slug>/` beside the English as `*.es.md` (ntc1y, the characters and the locations have; ot1y has not). `Study#published?` (true when `src/<slug>/index.es.md` exists) and `Study#source_name` send the book scripts to whichever place holds them; the weekly reading references always come from the English overview, so a translation cannot drift from the plan, and a stub body (`<!-- untranslated … -->`) aborts the book build. Words the scripts write themselves (Semana, Sección, Versículo para memorizar, Índice, the readings-table header) are in `Study::STRINGS` in `study.rb`; per-study Spanish title page and heading aliases live in the `es:` block of `scripts/book/studies/<slug>.yml`; NBLA book names and short forms (Gn, Éx … Mt, Mr, Lc, Jn, Hch, Ro … Ap) are in `bible_names_es.rb`, and `nbla_link.rb` links the Spanish handout to Bible Gateway's NBLA where the English links to ESV.org. Memory verse text in `memory-verse.md` is the NBLA, read from the e-Sword module (`~/Library/Containers/net.e-sword.e-Sword-X/Data/Library/Application Support/spanishnbla.bbli`, table `Bible(Book, Chapter, Verse, Scripture)`, canonical book numbers); a `verse_text` may hold newlines, which the draft renders as hard breaks for poetry.
- Translation conventions for the study books (also in `notes/spanish_project/`): NBLA wording for quoted Scripture, NBLA's capitalized divine pronouns (Él, Su, Sus; object pronouns lo/le stay lowercase), «SEÑOR» for LORD, the reader addressed as «tú» as in the essays, sentence-case headings, the apostle James as «Jacobo» and the Lord's brother as «Santiago» (the epistle's name), English-style double quotes with the period outside, and the source's own dash convention mirrored file by file.
- The language switcher ("English | Español") lives in `Shared::Navbar`. The current language is plain text; the other is a link to the page's other version, or, when there is none, to that language's home page if it exists, else its essay index, else `/`. `LANGUAGE_NAMES` in `navbar.rb` gives each language's name in itself; add a line there when adding a locale. Menu links go through `localized_url`, which prefixes `/es` only when that page exists in Spanish, so a Spanish reader's "Ensayos" goes to `/es/blog/` while "Ajustes" still goes to the English settings page. Templates outside the navbar get the same rule from the `localized_path` helper (`plugins/builders/localized_path.rb`): every study link in `page.erb`, `_section_nav.erb`, `_breadcrumb.erb` and `_character_locations.erb` goes through it, so a Spanish study page links to Spanish pages and falls back to English only where no Spanish page exists (journal, quiz, timeline). Anything that lists pages by searching `site.resources` must also keep to the page's own language (`r.data[:locale].to_s == site.locale.to_s`), since a translated page carries the same `study_slug`, `type` and `week` as its English original; the memory-verse indexes and the locations index do.
- The choice is remembered as `language` in `bst_settings`, written by `bstSetLanguage` in the FOUC script in `_head.erb` (inline, so it works before the bundle loads). On every page load that script redirects to the page's version in the chosen language when the `hreflang` links say one exists; pages that exist in one language only are left alone, so it cannot loop. `settings.js` passes `language` through untouched. There is no default: a reader who never clicked is never redirected.
- JavaScript strings: `src/_locales` reaches ERB only, so a page whose script shows text injects the strings it needs as JSON. The lookup is shared: `frontend/javascript/messages.js` exports `loadMessages(id)`, which returns `{ msg, msgCount }` over the JSON island with that id (`settings_js` → `#settings-messages`, `contact_js` → `#contact-messages`, `landing_js` → `#landing-messages`). The settings page is the pattern: `settings.erb` emits `<script id="settings-messages" type="application/json"><%== t("settings_js").to_json %></script>`, and `settings.js` reads it through `msg(key, vars)` and `msgCount(key, n, vars)` (`%{name}` placeholders; `_one` / `_other` pairs chosen by count). The script keeps no English of its own: a new message is added to `en.yml` and `es.yml` first, under `settings_js`, and the two files' key sets must stay identical. The essay search works the same way: `blog/index.erb` emits `#search-messages` from `search_js`, and `search.js` reads it.
- Documents translate the same way as essays: `src/documents/about.es.md` renders at `/es/documents/about/`, pairs with the English page by slug, and the Spanish menu's About link finds it through `localized_url`. The document resolver matches only `/documents/...` and `/{study}/documents/...`, so an `/es/` copy never collides with the English entry.
- Tips translate like essays: `src/tips/NN_slug.es.md` beside `NN_slug.md`, served at `/es/tips/NN_slug/`. `src/tips/index.erb` is `locale: multi` (`/tips/` and `/es/tips/`). `TipsResolver` builds one ordered list per language in `site.data.tips_by_locale` (`"en"`, `"es"`); a language with no tips falls back to English, and `site.data.tips_ordered` remains the English list. The tip layout and index read their own language's list, so prev/next and Random Tip never cross languages. A tip screenshot may have a Spanish version beside it, `src/images/tips/<name>.es.png`, which the Spanish tip links and describes in its own alt text; the five pictures of English-only study screens (journal-print, memory-verse-listen, discussions-section, memory-verses-index, quiz-reveal) have none, and the Spanish alt text for those ends «(La captura muestra la interfaz en inglés.)». A tip screenshot may have a Spanish version beside it, `src/images/tips/<name>.es.png`, which the Spanish tip links and describes in its own alt text; the five pictures of English-only study screens (journal-print, memory-verse-listen, discussions-section, memory-verses-index, quiz-reveal) have none, and the Spanish alt text for those ends «(La captura muestra la interfaz en inglés.)».
- Spanish day pages link their chapter audio to Bible Gateway's LBLA recording (`https://www.biblegateway.com/audio/montoya/lbla/John.1`, New Testament only), labeled «Escucha (LBLA):»; English pages use the ESV (`/audio/mclean/esv/`, «Listen to:»). Bible Gateway has no NBLA audio, and the LBLA is its Lockman predecessor. A study that reads the Old Testament in Spanish would need the NVI (`/audio/single/nvi/`) instead.
- The two banners at the top of every page (new-essay announcement, tip of the week) follow the **reader's chosen language**, not the page's, so a reader who picked Spanish gets Spanish banners even on an English-only page. `AnnouncementResolver` finds one announcement per language (`site.data.announcements_by_locale`; latest essay or `src/blog/announcement.md` / `announcement.es.md`, whichever is newer); an essay entry carries the essay's own title plus `"essay" => true`, and the "New Essay: …" wording comes from `banner.new_essay` in the locale files. `_partials/_banner_data.erb` injects all languages at once as three JSON islands (`#announcement-data`, `#tips-data`, `#banner-messages`, each keyed by locale), and `frontend/javascript/reader-language.js` picks the entry: `language` from `bst_settings` when set, else `<html lang>`. The scripts set `lang` on a banner whose language differs from the page, so screen readers pronounce it correctly. `tip-nav.js` reads the same `#tips-data` but always in the page's language.
- The home page's study and devotional cards read `title_es` / `tagline_es` / `description_es` from `studies.yml` and `description_es` from `devotionals.yml`, English as the fallback. `featured: N` is set on the English essay only; `/es/` shows the same essays through their `/es/blog/<slug>/` versions. A study card links through `localized_path`, so on `/es/` it goes to the study's Spanish pages when they exist, and its `data-locale-prefix` makes `landing.js` send the progress link there too. `home.study_note_html` is an optional note above the cards (empty in both languages now; fill it in a language whose studies are not yet translated).
- The privacy policy translates like a document: `src/privacy_policy.es.md` → `/es/privacy_policy/`. The footer's Contact and Privacy links, and the essay byline's contact link, stay in the page's language when that page exists there.
- There is one 404 page for both languages, because a static host serves `/404.html` for every missing address. `src/404.erb` renders its whole message once per locale (`[data-lang-block]`, wording under `not_found` in the locale files, the steps as a list), English visible by default; `not-found.js` shows the block for the language of the missing address (`/es/...`) or, failing that, the reader's chosen language. The menu and footer around it stay English.
- The two "Draft — not yet published" notices (future-dated essay in `blog_post.erb`, hidden study in `default.erb`) read `draft.*` from the locale files.
- All three global documents have Spanish versions (`about.es.md`, `how-to-use.es.md`, `journaling.es.md`). `journal_prompts.yml` carries `name_es` and `prompts_es` beside each group's `name` and `prompts` (same order, same length); `journaling.es.md` lists those, and the Spanish journal's "Pregunta al azar" draws from `prompts_es`. The ntc1y study pages and journal are Spanish, so the Spanish documents name their on-screen labels in Spanish, mentioning the English label only where a still-English study shows it; method steps stay the English word plus translation (the names are English acronyms).
- Topic (tag) pages are generated, not written: `ruby scripts/tags.rb src/blog` rebuilds `src/blog/tags/` in every language at once (`grace.md` and `grace.es.md`, `index.md` and `index.es.md`), each listing only its own language's essays. Tags are never translated in front matter (a Spanish essay carries the same `tags:` as the English), so both languages share one slug per tag; the name a Spanish reader sees comes from `src/_data/tag_names.yml` (`es: { grace: gracia }`, NBLA book names), read by the generator and by `_partials/_topic_tags.erb`. A new tag needs a line there and a rerun of the script; a tag with no entry shows as written. The words the script writes itself are in `TagPagesGenerator::STRINGS`. A study directory with no `.es.md` pages gets English tag pages only.
- The essay feed is `locale: multi` too: `src/feed.xml.erb` renders `/feed.xml` (English essays) and `/es/feed.xml` (Spanish essays), and `_head.erb` links each page to the feed in its own language. `site_metadata.yml` carries `description_es` beside `description`; it is the Spanish feed's subtitle and the meta description of any Spanish page that has none of its own.
- The breadcrumb (`_partials/_breadcrumb.erb`) takes its words from `breadcrumb.*` and `nav.home` in the locale files, its Home link goes to the page's own language's home page, and study names use `title_es` from `studies.yml`. It renders only on pages with a `study_slug`: the study pages (English, so it reads as before) and the essay topic pages, whose `study_slug: blog` is shown as the menu's word for essays ("Essays" / «Ensayos»). Section titles come from each study's `study_config.yml`, `title_es` beside `title` (ntc1y has them), English as the fallback.
- `_partials/_translation_notice.erb` (rendered at the top of `<main>` by `default.erb`) can show a one-line notice on every page of a language, from `translation.notice_html` in the locale files, linking to the contact page with the page's own address in `?about=`. It is empty in both languages: the Spanish "not yet reviewed by a native speaker" notice was removed on 2026-12-06. Filling the string brings the notice back; it is hidden in print and marked `data-nospeak`, and never shows on the contact page itself.
- The words the study layouts write around a page's own text (page headings, week bar, section navigation, memory-verse box, quiz and timeline lines, comments heading, Key Locations, the map's default spoken description) are `study.*` in the locale files; the week bar reuses `breadcrumb.*`. `progress.js` and `page-speak.js` read `progress_js` and `speak_js` from the `#progress-messages` and `#speak-messages` islands, which `default.erb` injects on every page. Read-aloud (`page-speak.js`, `memory-verse-audio.js`) sets the utterance's language from `<html lang>` so a Spanish page gets a Spanish voice, and the giscus widget takes the same language.
- The ntc1y journal, journal print page and quiz are `locale: multi` (`/es/ntc1y/journal/`, `/es/ntc1y/journal/print/`, `/es/ntc1y/quiz/`); their words are `journal.*`, `journal_js`, `journal_print_js`, `quiz.*` and `quiz_js` in the locale files, injected for the scripts as `#journal-messages`, `#journal-print-messages` and `#quiz-messages`. On a Spanish page `default.erb` builds the study titles data with `localized_study_titles` (`plugins/builders/localized_study_titles.rb`), which lays each Spanish page's own title and reading over `study_titles.json`, so the journal heads entries in Spanish. The timeline's Spanish page is its own file, `src/ntc1y/timeline.es.erb`, with its own prose; both timeline pages list events through `_partials/_timeline_list.erb`.
- The ntc1y reading plan and memory-verses index are `locale: multi` too (`/es/ntc1y/reading-plan/`, `/es/ntc1y/memory-verses/`), with words under `reading_plan.*`, `memory_verses.*`, `breadcrumb.*` and `study.mv_*`. The reading plan takes Spanish section titles from the Spanish section pages (`section_number`), since `study_config.yml` holds English only; the memory-verses table leaves off its own quotation marks for an NBLA verse that already opens with «.
- The location maps' drawn labels (regions, Rome and Jerusalem, "to Egypt" / "to Sinai" / "to Spain") and the scale bar are `map.*` in the locale files; the scale's unit and lengths are there too (`scale_unit`, `scale_holy_land`, `scale_mediterranean`), so English maps measure in miles and Spanish ones in kilometers. The Mediterranean name follows the NBLA, «El mar Grande» (Numbers 34:6).
- The Key Characters and Key Locations indexes (`src/characters/index.erb`, `src/locations/index.erb`) and the ntc1y Study Settings page (`src/ntc1y/group-settings.erb`) are `locale: multi`, with words under `characters_index.*`, `locations_index.*` and `settings.study_*`. The share button's email (`group-share.js`) reads `share_js` from the `#share-messages` island in `default.erb`, and sends a reader with no group to the settings page in their page's language. The ntc1y topic pages exist in Spanish (`ruby scripts/tags.rb src/ntc1y`); every ntc1y tag has its Spanish name in `tag_names.yml`, so a new tag on a day page needs a line there too.
- Still English-only: the hidden studies' web pages (ot1y, sotm and the samples), the ot1y book PDF, and the ot1y study documents. Nothing a reader can reach from the menus is English-only, apart from the titles of English-language sources and external sites, which say «(en inglés)».

### Layouts and partials

- `default.erb` — base shell; injects study config JSON for JavaScript consumption
- `page.erb` — weekly/daily pages with prev/next nav and memory verse callout
- `memory_verse.erb` — verse display with audio widget
- `home.erb` — landing page
- `_partials/_head.erb` — meta, CSS, FOUC-prevention script; contains two `bst_settings` literals that must be updated if `storage_prefix` changes
- `_partials/_journal_form.erb` — the journal page body (day form, week tabs, week picker); also injects the prompt library as JSON

### Frontend (esbuild + PostCSS)

Entry point: `frontend/javascript/index.js`. Each feature is its own module:

| File | Responsibility |
|------|---------------|
| `progress.js` | Day/week/section completion tracking in localStorage |
| `journal.js` | Journal entry CRUD, and the prompt menu above each entry |
| `journal-prompt.js` | Prompt methods, the prompt library, and the reader's chosen prompt |
| `settings.js` | Theme, font size, feature toggles |
| `memory-verse-audio.js` | TTS for memory verse pages |
| `page-speak.js` | Read-aloud for any page |
| `discussions.js` | Giscus (GitHub Discussions) widget |
| `group-share.js` | Email export of journal entries |
| `quiz.js` | The warm-up quiz: draws questions from the study's pool, checks answers, builds the print worksheet |
| `storage-keys.js` | The two global localStorage keys, shared by every module |
| `journal-entry.js` | The entry shape: text, timestamp, and week/day ordering helpers |
| `journal-print.js` | Renders the whole journal onto the print page |

### Journal

One page per study at `/{study-slug}/journal/`, plus a study-less fallback at `/journal/`, all rendered from `_partials/_journal_form.erb`. Three views, selected by query string:

| URL | View |
|-----|------|
| `?week=N&day=N` | that day's entry |
| `?week=N` | the week's five days as tabs |
| no params | week picker |

Each entry is a single autosizing textarea. There is no fixed structure: readers use it for study notes, prayer, questions, or anything else.

Every entry carries a timestamp in its `updated` field, shown in the entry header as a `<time class="journal-timestamp">` — in the page header for a day view, under the reading in each week-view tab. It shows the entry's own saved time; an entry not yet written shows the current date and time. Writing repaints it from storage, so the header and the stored value can never disagree.

Above every entry box is a menu that inserts either a method's questions (H.E.A.R., S.O.A.P., O.I.A., A.C.T.S., all defined in `journal-prompt.js`) or one random question from `src/_data/journal_prompts.yml`. An empty entry is replaced; an entry that already holds the reader's writing is appended to, so insertion can never destroy anything.

The ghost text in an empty box comes from the reader's own setting (`journalPromptMethod` and `journalPlaceholder` inside `bst_settings`), chosen on the settings page under **Journal Data**.

## Key Invariants

- **`storage_prefix`** in each `study_config.yml` must be unique across studies. It scopes the per-study keys only — `<prefix>_journal` and `<prefix>_progress`.
- Settings (`bst_settings`) and the study group (`bst_group`) are **global**, not per-study: one settings object and one group list for the whole site. Both names live in `frontend/javascript/storage-keys.js` and every module imports them from there. The single exception is the FOUC-prevention script in `src/_partials/_head.erb`, which runs before the bundle and repeats `"bst_settings"` by hand.
- Journal entries live in `localStorage` under `<storage_prefix>_journal`, keyed `w{week}-d{day}`, shaped `{ text, reading, title, updated }`. The older `<storage_prefix>_hear` key and its `h`/`e`/`a`/`r` fields are no longer read by anything; that data is orphaned rather than deleted.
- An entry with no text in it is not stored: emptying the box deletes the entry. The text field is the whole entry, so a blank one is nothing — counts, exports and imports never include them.
- `updated` is the entry's timestamp. `saveEntry` in `journal.js` stamps it on every save and it travels with the entry through export and import; nothing else should write it.
- Anything that reads an entry — its text, its timestamp, its place in week/day order — goes through `frontend/javascript/journal-entry.js`. Three modules had grown their own `entryText`; do not add a fourth.
- JSON is the journal's only file format, and the only thing Import reads. A readable copy comes from the print page instead — the browser's own Print / Save as PDF.
- Every study has a print page at `/{study-slug}/journal/print/` (plus a study-less `/journal/print/`), rendered from `src/_partials/_journal_print.erb` by `journal-print.js`. The pages are generated one per entry in `src/_data/studies.yml`; adding a study means adding `src/{slug}/journal-print.erb` alongside its `journal.erb`. `print_heading` in the front matter is the on-page `<h1>`; `title` becomes the `<title>`, which is what browsers use to name the saved PDF.
- Entry text goes into the print page with `textContent`, never `innerHTML`, and `.journal-print-text` uses `white-space: pre-wrap`. The reader's line breaks survive and their angle brackets stay literal.
- Journal prompts belong in `src/_data/journal_prompts.yml` and nowhere else. A new prompt needs its Spanish in `prompts_es` at the same position. `src/documents/journaling.md` renders its lists from that file and `_journal_form.erb` injects the same data for the entry menu, so adding a prompt in one place is enough.
- Prompt method wording and the default placeholder live only in `frontend/javascript/journal-prompt.js`, each step with its Spanish under `es:` (worded as `journaling.es.md` lists it) and the default in `DEFAULT_PLACEHOLDERS`; the page's `<html lang>` picks. Do not repeat either in ERB or CSS.
- Inject JSON into a page with `<%==`, never `<%=`. ERB escapes quotes to `&quot;`, and `JSON.parse` then fails at runtime with no build error.
- **`base_path`** in `config/initializers.rb` and `publicPath` in `esbuild.config.js` are both derived automatically from `File.basename(Dir.pwd)` / `import.meta.url` — they always equal the repo directory name and require no manual editing.
- Week directory names are always zero-padded two digits (`week-01`, not `week-1`). File names within a week are fixed (`overview.md`, `day-1.md`–`day-5.md`, `discussion.md`, `memory-verse.md`).
- When adding a new section or week, update both `study_config.yml` and `week_phases.yml` for that study; no other configuration is needed.
- Adding a new study requires: a directory under `src/`, a data directory under `src/_data/`, and an entry in `src/_data/studies.yml`.
- Set `hidden: true` on a studies.yml entry to omit it from the landing page, the navbar Studies menu, the breadcrumb study dropdown, and the settings page's study lists (use while a study is under construction). The landing page and breadcrumb filter hidden studies only in production builds — the dev server (`bin/bridgetown start`) shows them in both, the landing-page card carrying a 🚧 in-development marker (`.study-card-dev-badge`) on both sides of its title — an emoji rather than colored text so it stays visible in both themes; the leading one carries `aria-label="In development"` and the trailing one is `aria-hidden` so screen readers say it once — and even in production the breadcrumb still lists a hidden study on its own pages, so their navigation stays coherent. The navbar and settings lists filter hidden studies in every environment. Omitting the key or setting it to `false` shows the study. Hidden studies' pages are still built and reachable by direct URL — hidden means unlinked, not unpublished. Note that only the deploy workflow (`.github/workflows/deploy.yml`) sets `BRIDGETOWN_ENV=production`; a local `bin/bridgetown deploy` builds in development unless you set it yourself.
- The warm-up quiz is per-study: `src/{slug}/quiz.erb` (page at `/{slug}/quiz/`) renders `_partials/_quiz.erb`, and `quiz.js` builds the views from `src/_data/{slug}/quiz.yml` — a `weeks:` map of question pools, filed under the week each question's reading belongs to. `?week=N` quizzes on the weeks just before N; no params offers a quiz on the weeks just read (from progress) plus a week picker. Two reader settings in `bst_settings` shape every draw — `quizLength` (5–20 questions, default 10) and `quizLookback` (1–6 weeks before the week being started, default 4) — clamped in both `settings.js` and `quiz.js`, edited in the Settings page's Warm-Up Quiz section, which carries `data-feature="quiz"` and so hides with the toggle. The "Remember?" line on weekly overviews (rendered by `page.erb`, like the timeline's "When am I?" line) appears only when an earlier week has questions in that study's `quiz.yml`, and carries `data-feature="quiz"` so the global quiz toggle in settings controls it (opt-in, default off, like group and discussions — note the `!== true` FOUC pattern in `_head.erb`; the toggle hides the link, never the page). Scores are never graded or stored — the result exists only on screen, for the moment; every reveal names the answer in words (never color alone) and links back to the day page it came from. Printing a running quiz yields a worksheet: `quiz.js` builds the whole draw (numbered questions, checkbox choices, same shuffled order as on screen) into `#quiz-print`, followed by an Answer Key that always starts on its own page (answer, reference, week, and day per question), and the print stylesheet swaps it all in for the one-at-a-time view, keeping each question whole on a page; the week picker still prints as itself. The sheet is a one-column table because that is the repetition mechanism browsers support in print: its thead ("Warm-Up Quiz · Starting week N…") and tfoot (site name · print date) repeat as a running header and footer on every printed page, one tbody row per question carries the keep-together rule, and the on-page h1 is hidden in print so page 1 isn't double-headed. Only ntc1y has a `quiz.yml` so far.
- The timeline is per-study: `src/{slug}/timeline.erb` (page at `/{slug}/timeline/`) renders `_partials/_timeline.erb` from `src/_data/{slug}/timeline.yml`. The "When am I?" line on weekly overviews (rendered by `page.erb`) appears only for studies whose data directory contains `timeline.yml`; its `weeks:` map drives the hidden `#week-NN` "you are here" markers that CSS `:target` reveals — no JavaScript involved. Only ntc1y has one so far; an ot1y timeline needs a different, non-linear treatment (see `timeline.md`).
- `page-speak.js` hides `svg` elements (and anything marked `data-nospeak`) while taking its `innerText` snapshot, so inline SVG labels — the maps, the timeline — are never read aloud; figcaptions and the timeline's text listing still are. Elements marked `data-speak-pause` (the quiz's answer choices, progress line, and reference line) get a period appended for the snapshot unless they already end in punctuation, so each is spoken as its own sentence instead of running together.

- `<html lang>` is `site.locale`, set per page by Bridgetown from the resource's locale. `search.js` and the language redirect in `_head.erb` both key off it; keep it on the `<html>` element.
- Inject JSON with `<%==`; translated strings with `<%= t(...) %>`. Keys ending in `_html` come back HTML-safe with their interpolated values escaped, so markup belongs in the locale file under an `_html` key, never in the template around a plain key.
