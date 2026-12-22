# Battle of Gotthard

An isometric real-time strategy game for phones: gather resources, grow a village, advance through the ages and lead your tribe to victory.
Gather food, wood and gold, build farms, storehouses, barracks, temples and docks, train soldiers,
chanting priests and ships, and outlast up to three rival tribes across rivers and an inland sea.

**Play:** https://benjaminchodroff.github.io/battle-of-gotthard/

## Install for offline play (iPhone)
1. Open the link above in **Safari** while you have internet.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it once from the Home Screen. After that it works with no internet.

## Features
- Small, medium and large maps; 1–3 computer tribes; Easy, Normal and Hard
- Eleven ages from Stone to Interstellar, with a School to advance
- Peace and war diplomacy, tribute, gifts and covert priest conversions
- Inland sea with fishing boats, trade cogs and war galleys
- Aircraft, satellites and teleporters in the later ages
- Fog of war, watchtower radar, growing forests and new resources over time
- Autosave and resume
- Multiplayer: online games through a small relay server, or nearby phone-to-phone play paired by QR code

See `SPEC.md` for the full game design.

## Project layout
- `index.html` – page, styles and UI
- `js/core.js` – game rules, simulation, computer players
- `js/ui.js` – touch input and the command panel
- `js/art.js` – terrain drawing, menus, saving
- `js/sprites.js`, `js/air.js` – buildings, ships and aircraft
- `js/fog.js`, `js/relic.js` – fog of war; relics and temple magic
- `js/net.js` – multiplayer; `relay/` – the Cloudflare Worker relay
- `sw.js` + `manifest.webmanifest` – offline install
- `icons/icon.svg` – app icon (the deploy workflow renders the PNG sizes)
