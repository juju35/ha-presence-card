# ha-presence-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-presence-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-presence-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-presence-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-presence-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-presence-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-presence-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-presence-card)](https://github.com/juju35/ha-presence-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-presence-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/icon.svg" alt="Presence Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-presence-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

Lovelace cards for Home Assistant showing the people of the house and where they are: at home, in a zone or away, since when, how far from home and their phone battery.

The cards read the [`person`](https://www.home-assistant.io/integrations/person/) entities: no integration to install, every person is **found automatically**.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-presence-card&category=plugin)

| Presence Card | Presence Mini Card |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/card.png" alt="presence-card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/mini-card.png" alt="presence-mini-card" width="400"> |

## Features

- Two cards: a full **Presence Card** and a compact **Presence Mini Card**
- Animated illustrated header (90 px, both cards): the house with a window for everyone (up to six people), always the same one — lit with them at it when they are home (they breathe gently), dark with its curtains drawn otherwise, with the place's icon in a zone, a green arrow on the way home (Proximity), the shadow of the person with a question mark when unknown, or a crossed-out signal when unavailable, nothing when away; the lantern of the front door lights up for whoever is on their way, the cat wags its tail beside the house — and, when nobody is home, sleeps in front of it; a round home icon colored by status (green someone home, blue someone in a zone, orange unknown, grey nobody); night picture in a dark theme (a light theme keeps the day picture after sunset), or forced with `illustration_theme`; `illustration: false` keeps the classic header
- Mini card: the illustrated header with the round avatars under it (name and place on hover); with `illustration: false`, a single row like the Alarm mini card: logo, title, summary in color and avatars, which go under the title as soon as the title and summary would no longer fit in full next to them
- Zoom button at the top right of the mini card: it switches to the full card and back; a click anywhere outside the card brings the compact view back
- All `person` entities by default, or a chosen list, with an optional name or picture per person
- Person picture, or colored initials when the person has none
- Badge and color per state: home (green), zone (blue, with the zone name), away (grey), unknown (orange), unavailable (blue grey)
- How long each person has been there ("for 3 h 12 min"), refreshed every minute
- Distance from home for people away, in km or miles following the Home Assistant unit system
- Direction of travel (arriving, leaving, stationary) for people away, from the core [Proximity](https://www.home-assistant.io/integrations/proximity/) integration's sensors, found automatically
- Travel time home for people away, from a travel time sensor you give each person (Waze, Google Maps)
- Phone battery, found automatically (the phone first when a person has several trackers) or set per person: battery sensor of the tracker's device (Companion app) or the tracker's battery attribute; orange at 40 %, red at 20 %
- Header summary: the count at home in the pill ("2/4", "2 of 4 at home" on hover) and who is away in the subtitle ("Away: Sam, Charlie", "Everyone is home", "Nobody home"); people whose presence is unknown or unavailable are told apart from the people away ("Unknown: Charlie · Away: Sam", "Presence unknown" and "?/2" when it is for everyone)
- People at home first, by name, or as listed
- **Last 24 hours**: a folded section under the people with their movements of the day — arrivals home, departures, arrivals in and departures from a zone, with the time — read from the history when unfolded; it folds back on a click elsewhere
- Click a person or a battery to open its more-info dialog
- Visual editor in the dashboard UI for both cards (no YAML needed)
- Light and dark mode, English, French, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek
- Single file, no external dependency

## Supported integrations

The cards sit on top of core Home Assistant integrations — nothing to install:

| Integration | What the cards use |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/home_assistant.png" alt="" width="16"> [Person](https://www.home-assistant.io/integrations/person/) | Every `person` entity: its state (home, zone, away), picture and last change |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/home_assistant.png" alt="" width="16"> [Zone](https://www.home-assistant.io/integrations/zone/) | `zone.home`, for the distance from home |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/home_assistant.png" alt="" width="16"> [Proximity](https://www.home-assistant.io/integrations/proximity/) | Its direction of travel and distance sensors, found automatically in the entity registry |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/home_assistant.png" alt="" width="16"> [Mobile App](https://www.home-assistant.io/integrations/mobile_app/) (Companion app) | The battery sensor of the person's tracker device (any tracker with a `battery_level` attribute works too) |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/waze_travel_time.png" alt="" width="16"> [Waze Travel Time](https://www.home-assistant.io/integrations/waze_travel_time/), <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/google.png" alt="" width="16"> [Google Maps Travel Time](https://www.home-assistant.io/integrations/google_travel_time/) | A travel time sensor home, given per person (`travel_time`) |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/images/home_assistant.png" alt="" width="16"> [History](https://www.home-assistant.io/integrations/history/) | The **Last 24 hours** movements, read when the section is unfolded |

## Prerequisites

Home Assistant 2024.8 or later, with people set up in **Settings → People** (each with a device tracker for the location).

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-presence-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to. The resource is `/local/community/ha-presence-card/presence-card.js`.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-presence-card` — Type: **Dashboard**
3. Open **Presence Card** and click **Install**
4. Clear your browser cache and refresh

### Manual

1. Download `presence-card.js` and the `presence-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-presence-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/presence-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Edit a dashboard, click **Add card** and search for **Presence Card** or **Presence Mini Card**. Every person is shown by default; pick some in the list to restrict it, set an optional title, the order, what to display and the language. Options left at their default are kept out of the generated YAML.

### Minimal

```yaml
type: custom:presence-card
```

```yaml
type: custom:presence-mini-card
```

### Full options

```yaml
type: custom:presence-card
entities:
  - person.alex
  - entity: person.sam
    name: Sam
    picture: /local/sam.jpg
    proximity_direction: sensor.home_sam_direction_of_travel
    proximity_distance: sensor.home_sam_distance
    travel_time: sensor.sam_to_home
    battery: sensor.sam_phone_battery_level
    figure: woman
title: Family
illustration: true
illustration_theme: auto
sort: presence
show_since: true
show_distance: true
show_direction: true
show_travel: true
show_battery: true
show_away: true
language: fr
```

```yaml
type: custom:presence-mini-card
entities:
  - person.alex
  - person.sam
title: Family
sort: presence
show_away: true
zoom: true
language: fr
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `entities` | both | All people | People to show: `person` entity ids, or objects with `entity` and an optional `name`, `picture`, `proximity_direction` and `proximity_distance` (the person's Proximity sensors, when not found automatically), `travel_time` (a travel time sensor home, such as [Waze Travel Time](https://www.home-assistant.io/integrations/waze_travel_time/)), `tracker` (the reference `device_tracker` of the person, see [Position to check](#position-to-check)), `position_max_age`, `position_grace` and `battery` (the battery sensor or tracker to show, see [How it works](#how-it-works)), `figure` (who is at their window in the illustrated header: `man`, `woman`, `boy`, `girl`, `grandfather` or `grandmother`; otherwise in that order along the list) |
| `title` | both | Presence | Card title |
| `illustration` | both | `true` | Animated illustrated header (the house with a window for everyone, the cat, the garden); `false` keeps the classic header |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | Picture of the illustration: `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `show_title` | both | `true` | Show the title in the header (e.g. `false` under a section heading of your own) |
| `show_subtitle` | both | `true` | Show the subtitle under the title |
| `sort` | both | `presence` | Order: `presence` (at home, then in a zone, then away), `name`, or `config` (as listed) |
| `show_since` | both | `true` | How long each person has been in their current state |
| `show_distance` | both | `true` | Distance from home for people away |
| `show_direction` | both | `true` | Direction of travel (arriving, leaving, stationary) for people away, from the Proximity sensors |
| `show_travel` | both | `true` | Travel time home of the people away, from their `travel_time` sensor (in any unit: s, min, h) |
| `show_battery` | both | `true` | Phone battery |
| `show_away` | both | `true` | Show the people away (`false` keeps only people at home or in a zone) |
| `show_moves` | both | `true` | Folded **Last 24 hours** section with the arrivals and departures from the history (`false` removes it) |
| `position_max_age` | both | — (no limit) | Age past which a position is *to check*, in seconds or as `HH:MM:SS`, for everyone; a person of `entities` can have their own |
| `position_grace` | both | `900` | How long the reference `tracker` must disagree with Home Assistant before it is said, in seconds or as `HH:MM:SS`; `0`: at once |
| `zone_edge` | both | `false` | Says *At the edge of a zone* when the GPS accuracy leaves a doubt (see [Position to check](#position-to-check)) |
| `confirm_absence` | both | `false` | Says *Absence to confirm*, with who and why, instead of *Nobody home* when someone counted as out has a position to check (see [Position to check](#position-to-check)) |
| `zoom` | mini | `true` | Zoom button at the top right: switches to the full card and back (`false` removes it) |
| `language` | both | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` (auto-detects from HA settings; `pt-BR` uses `pt`) |

`show_since`, `show_distance`, `show_direction`, `show_battery` and `show_moves` apply to the mini card once zoomed in; the mini card also adds the direction of travel to each avatar's tooltip.

#### Position to check

A person can be home for Home Assistant while their last position is hours old, or while the tracker you trust says otherwise. The card can tell, and never changes the state nor what your automations read:

```yaml
type: custom:presence-card
position_max_age: 7200          # older than 2 h: to check
entities:
  - entity: person.alex
    tracker: device_tracker.alex_phone   # the reference of this person
  - person.sam
```

*Position to check* then stands under the name; a tap unfolds the reason: the age of the last position, its GPS accuracy and what the reference says. When all is well, a small button beside the battery shows the same. The age is the one of the reading, not of the state: someone home for days with recent positions is fine. It is the tracker's `last_reported` when the dashboard has it, else its last update, so leave `position_max_age` unset for a tracker that only reports a change. A reference that only knows home or not (a router, Bluetooth) is not said to disagree with a zone.

With `zone_edge: true`, *At the edge of a zone* stands there when the circle of the GPS accuracy crosses the edge of the zone the person is in, or of any zone when they are away: 110 m from the centre of a 100 m zone, at ± 25 m. Only with a known accuracy and a recent position (`position_max_age`, one hour without it); the state is never changed.

With `confirm_absence: true`, the summary of the header takes it into account too: when nobody is known to be home and at least one person counted as out (away or in a zone) has a position too old, or a `tracker` that says home, it says *Absence to confirm: Sam (old position)*, in orange, instead of *Nobody home*. It needs a `position_max_age` or a `tracker`; the edge of a zone alone is not a doubt, nor is a tracker that says another place out. Someone home is shown as usual, even when the position of another person is to check.

```yaml
type: custom:presence-card
position_max_age: 7200
confirm_absence: true
```

Note for the sections view: Lovelace sizes the cell when the dashboard loads and offers no way for a card to ask for a resize afterwards, so the zoomed-in mini card keeps the compact card's cell and simply grows taller inside it.

## Screenshots

### Animated captures

The header of the full card in its states, in a loop of 6 seconds (with `prefers-reduced-motion`, everything stays still).

Somebody home: a lit window for everyone at home, a dark one for each one away, the cat wags its tail:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-home.gif" alt="somebody home animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-home-dark.gif" alt="somebody home animation, dark theme" width="400"> |

Nobody home: every window is dark, the cat asleep in front of the house:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-away.gif" alt="nobody home animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-away-dark.gif" alt="nobody home animation, dark theme" width="400"> |

Presence unknown: a shadow at the window, with a question mark when unknown, a crossed-out signal when unavailable:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-unknown.gif" alt="unknown presence animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-unknown-dark.gif" alt="unknown presence animation, dark theme" width="400"> |

Night picture: the stars twinkle in the window, the lamp lights the room:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-night.gif" alt="night animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/anim-night-dark.gif" alt="night animation, dark theme" width="400"> |

### Stills

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/card.png" alt="card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/card-dark.png" alt="card dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/mini-card.png" alt="mini card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/mini-card-dark.png" alt="mini card dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/mini-card-zoom.png" alt="mini card zoomed in" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card zoomed in dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/card-moves.png" alt="card with the last 24 hours unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/card-moves-dark.png" alt="card with the last 24 hours unfolded, dark" width="400"> |

With a position to check, unfolded:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/card-position.png" alt="a position to check, its reason unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-presence-card/main/screenshots/card-position-dark.png" alt="a position to check, its reason unfolded, dark theme" width="400"> |

## How it works

- **State**: `home` is at home, `not_home` is away, `unknown` is unknown and `unavailable` is unavailable (both counted as unknown in the header), any other state is the name of the zone the person is in.
- **Since**: the `last_changed` time of the person entity.
- **Distance**: the person's Proximity distance sensor when there is one, else the great-circle distance between the person's `latitude` / `longitude` and `zone.home`.
- **Direction of travel**: the [Proximity](https://www.home-assistant.io/integrations/proximity/) integration creates, for each person it tracks, a direction of travel sensor and a distance sensor (`sensor.<proximity>_<person>_direction_of_travel` and `sensor.<proximity>_<person>_distance` in English). The card finds them in the entity registry (platform `proximity`, whatever the language of their names), matching the person's id or name in their entity id; `proximity_direction` / `proximity_distance` on a person set them by hand. `towards` shows as arriving, `away_from` as leaving, `stationary` as stationary; `arrived` and `unknown` show nothing. With several proximities for one person, the first one found is used: set the sensors by hand to choose.
- **Battery**: the `battery` entity set for the person when there is one (a battery sensor, or a tracker with a `battery_level` / `battery` attribute). Otherwise the trackers of the person are read phones first (a device whose model or name says *phone*, such as an iPhone), then the devices it can't tell (a Pixel, a Galaxy phone), then tablets, computers and watches (iPad, Galaxy Tab, MacBook…) — so a tablet or a laptop that sent the last location does not hide the phone's battery. Within each, the tracker in use first, then the person's order. For each tracker: the battery sensor of the same device (`sensor.*_battery_level` or `sensor.*_battery`, as created by the Companion app), else the tracker's `battery_level` / `battery` attribute.

## Development

```bash
npm install
npm run build        # bundles src/presence-card.js into dist/presence-card.js
npm run check        # builds and checks the card (run in CI)
npm test             # unit and browser tests
npm run screenshots  # renders the cards with mock data (scripts/mock-states.mjs) into screenshots/, and the animated GIFs (needs ffmpeg)
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built file to the release, which is where the Marketplace installs it from.

### Releasing

1. Bump `version` in `package.json`
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-presence-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog section as notes, and attaches `presence-card.js`

## Translations

The cards auto-detect the language from your Home Assistant settings. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-presence-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
