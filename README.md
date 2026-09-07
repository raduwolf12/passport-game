# Passport Game

## What it does
Turns your trips into a travel collection game — entirely from data you already have in TREK. There is no way to add or remove a stamp by hand, and the plugin never talks to Atlas. Everything is derived from your trips and the places on them:

- **Countries are detected from each place's own coordinates** — not from a "country" field that may or may not be set. Every place with a latitude/longitude is checked against a set of approximate country and territory boundaries, so a stamp reflects where you actually pinned a place, not metadata you'd have to fill in yourself. If a place has no coordinates at all, the plugin falls back to whatever country code TREK happened to record for it.
- **Niche sub-national territories are detected the same way.** A handful of curated regions with no ISO country code of their own — Gagauzia, Transnistria, Kaliningrad, Scotland, Catalonia, Crimea, Easter Island, Zanzibar, the Kurdistan Region — get their own flavor badge if a place lands inside them, on top of counting normally toward their actual sovereign country.
- **Dependent territories with their own ISO code** (Greenland, the Faroe Islands, Svalbard, Hong Kong, Macau, Puerto Rico, Gibraltar) are tracked as distinct from the country they belong to — visiting Greenland isn't the same as visiting Denmark.
- **Click "Scan trips"** to walk every trip you have and turn newly-discovered countries into permanent stamps. That's the only way stamps get created. Re-scanning is safe — already-earned stamps are never touched or re-derived.
- **Click "Re-verify"** to check your existing stamps against the current classification logic — useful after a border/boundary fix ships. It never changes anything by itself: it shows you a diff (countries that would be added or removed) and only applies it if you confirm.
- **Scanning tells you what you just won.** Every badge that unlocks for the first time shows up as a small celebration right after the scan that earned it — scanning again never re-announces a badge you already have.

Because the classification is coordinate-based rather than a survey-grade GIS lookup, it's approximate — a place right on a shared border can occasionally resolve to the neighbouring country. That's a deliberate trade-off for a fun travel game, not a legal record.

### Badges
103 achievement badges, grouped into six categories:
- **Milestones** — 1, 5, 10, 25, 50, 100, 150, 193 countries, plus dependent-territory milestones (1, 3, all 7)
- **Continents** — one badge per continent, plus "Six Continents" for all inhabited ones
- **Collections** — 35 regional/thematic groups, from the well-trodden (Schengen, EU, G7, G20, Nordic) to the pointedly niche: Micro States, Disputed & Unrecognised territories, the Hard-to-Reach Club (North Korea, Turkmenistan, Nauru, Tuvalu, Kiribati, Bhutan, Chad, CAR, South Sudan, Yemen), every Landlocked country, Territories & Dependencies, Island Nations — and a run of purely-for-fun ones: the Wine Route, the Beer Belt, the Coffee Belt, the Tea Route, Dollar Diplomacy (countries that officially use the US dollar), Wrong Side Of The Road (left-hand traffic), More Than One Capital, the Holy Trinity (three Caribbean nations named after saints), Himalayan Giants, the "‑land" Club (yes, Switzerland and Thailand count), and Landlocked² (the only two countries in the world landlocked by countries that are themselves landlocked)
- **Trip Feats** — first trip, 10/25 trips, 3 continents in one trip, 5 countries in one trip, returning to the same country 3+ times, and going to the same one country on 5+ separate trips
- **Niche Territories** — badges for curated sub-national regions (Gagauzia, Transnistria, Kaliningrad, Scotland, Catalonia, Crimea, Easter Island, Zanzibar, the Kurdistan Region) spotted purely from place coordinates, plus an Arctic Circle badge and an Island Hopper milestone (10+ island nations)
- **Trivia** — one true, hopefully-fun fact per country, unlocked just by visiting it — 29 countries and counting (Nepal's non-rectangular flag, the Vatican's size, Monaco's density, Iceland's lack of mosquitoes, Istanbul straddling two continents, Yellowstone as the world's first national park, and more)

Every badge also carries a difficulty tier — **Explorer, Adventurer, Legend, Mythical** — shown as a small chip on the badge card, from "visit your first country" (Explorer) up to "visit all 193 UN member states" or "visit Antarctica" (Mythical). Tap a badge for its detail view: a progress ring, exactly which of your visited countries count toward it, and its category/difficulty.

### Trips tab
The heart of the plugin. Every trip with country data, showing which countries were visited and marking with ★ any country visited there for the first time.

## Screenshots
![Passport Game — light and dark](docs/screenshot.png)

## Permissions
- `db:read:trips` — read your trips and their places (including coordinates) to detect countries and territories
- `db:own` — local stamp database (survives uninstall unless you delete data)
- `hook:trip-card-provider` — country count badge on dashboard trip cards

That's it. No Atlas access, no write access to anything outside the plugin's own database.

## Setup
1. Install and activate the plugin, approving the three permissions above.
2. Open **Passport Game** from the navigation.
3. Click **Scan trips** to earn your first stamps from your existing trips.
4. Add coordinates to a place (or just add places normally — TREK typically sets these when you search for a location) and re-scan any time to pick up new countries.

No configuration, no API keys, no external accounts.
