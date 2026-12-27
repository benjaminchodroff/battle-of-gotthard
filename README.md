# Battle of Gotthard

An isometric real-time strategy game for phones: gather resources, grow a village, advance through the ages and lead your tribe to victory.
Gather food, wood and gold, build farms, storehouses, barracks, temples and docks, train soldiers,
chanting priests and ships, and outlast up to three rival tribes across rivers and an inland sea.

**Play:** https://battle.benchodroff.com (also at https://benjaminchodroff.github.io/battle-of-gotthard/)

## Install for offline play (iPhone)
1. Open the link above in **Safari** while you have internet.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it once from the Home Screen. After that it works with no internet.

## Features
- Small, medium and large maps; 1–3 computer tribes; Easy, Normal and Hard
- Peace and war diplomacy, covert priest conversions
- Inland sea with fishing boats, trade cogs and fire galleys
- Multiplayer (in progress): phone-to-phone play over a shared Wi-Fi or hotspot, paired by QR code

## Project layout
- `index.html` – page, styles and UI
- `js/core.js` – game rules, simulation, computer players, input
- `js/art.js` – terrain and sprite drawing, menus
- `sw.js` + `manifest.webmanifest` – offline install
- `icons/icon.svg` – app icon (the deploy workflow renders the PNG sizes)
