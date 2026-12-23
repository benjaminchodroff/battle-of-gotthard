# Browser tests

These scripts drive the game in headless Chrome with Playwright and print what they check. Read the output: a line that looks wrong is a failure. Nothing runs automatically before a deploy.

## Setup (once)

```
pip install playwright
playwright install chromium
npm install --prefix relay        # for the local multiplayer relay
```

## Run

In one terminal, serve the game:

```
python3 -m http.server 8765
```

In another, start a local relay (needed by the multiplayer tests):

```
cd relay && npx wrangler dev --port 8787 --ip 127.0.0.1
```

Then run any test, for example:

```
python3 tests/test_studies_houses_hospital.py
for t in tests/test_*.py; do echo "== $t"; python3 "$t"; done
```

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `SITE` | `http://localhost:8765` | where the game is served |
| `RELAY` | `ws://127.0.0.1:8787` | the multiplayer relay (use the live one with care: tests create real games) |
| `CHROME` | Playwright's Chromium | path to a Chrome to use instead |
| `OUT` | `/tmp/gotthard-tests` | where screenshots are saved |

## What each test covers

| Test | Checks |
|---|---|
| `test_multiplayer_lobby.py` | hosting, game list, lobby chat, quick join, ready check, start handshake, host drop and return, closing |
| `test_multiplayer_data.py` | data sent to a guest per second, fog-filtered updates, guest orders |
| `test_multiplayer_resume.py` | host autosave, phone restart, Resume online game, players rejoin |
| `test_mid_game_bots.py` | adding a computer tribe mid-game, computer takeover and hand-back |
| `test_idle_purge.py` | games unused for 60 minutes are closed for everyone |
| `test_studies_houses_hospital.py` | 3 studies per age, Temple studies, house room and upgrades, hospital healing |
| `test_fences_and_extras.py` | straight and L fences, all-or-nothing fences, storehouse/hospital studies, carry limits |
| `test_monuments.py` | Burial rites, priest-only building, monument health area, looks per age |
| `test_relic_lightning.py` | relic discovery, temple magic, defensive lightning and its cooldown |
| `test_teleport_pads.py` | Teleport only onto your own pads |
| `test_villager_love.py` | kiss between tribes, free baby when there is room, cooldown |
| `test_lands.py` | every land at every size: start distances, ruins, seas, shoals, colours |
| `test_multiplayer_land.py` | a multiplayer Egypt game: listing, settings, identical map and colours on both phones |
| `test_ai_and_tribute.py` | 30-minute Easy and Hard games: computer pace, relic search, tribute demands and refusals |

The game code is split across `js/core.js` (rules and simulation), `js/path.js` (pathfinding), `js/world.js` (new maps and fair starts) and `js/ai.js` (computer players). Keep each file under 64 KB.
