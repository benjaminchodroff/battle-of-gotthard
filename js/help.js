'use strict';
/* "How to play": a short guide, opened from the home screen and the gear menu. Nothing pops up during play. */
const HELP=[
  ['Getting started',`Tap a unit to select it, or press and hold, then drag, to box-select several. Tap the ground to move, a resource to gather, an enemy to attack. Pinch to zoom and drag to pan. The bottom panel shows what the selection can do.`],
  ['Lands',`Pick a land before a game: Europe (the Swiss Alps), Egypt, India, China or Mexico. Each has its own rivers, sea or lake, trees and old ruins. Ruins can't be built on, but units walk past them. Every tribe, yours included, starts at a random spot with a random colour.`],
  ['Gathering',`Villagers gather food (berry bushes, farms), wood (trees) and gold (mines), then carry it to a Town Center or Storehouse. Fishing boats fish the shoals at sea. New berries and gold appear over time, and forests grow back unless they are cut down completely. Walking through a forest is slower.`],
  ['Houses and population',`Your Town Center houses 10. Build houses for more room: Hut, then Cottage, Townhouse, Apartment block and Arcology as the ages pass. Select an old house to upgrade it. A full village can't train anyone until there is room.`],
  ['Ages and studies',`Each age has 3 studies, at the School or Temple. Finish all 3, then study the next age at the School. There are 11 ages, from Stone to Interstellar, and each gives your buildings, boats and aircraft a new look. Storehouses, docks, hospitals and temples also have optional studies.`],
  ['Healing',`Units only heal once you have a Hospital (from the Bronze Age). Near a hospital they heal twice as fast.`],
  ['Building',`Select villagers, pick a building, drag its outline into place and tap Build here. Fences: drag to draw the line (it snaps to straight lines or L shapes), check it, then tap Build fence, or drag again to redraw. If any piece shows red, the whole fence is refused. Tap one of your fences to select it: Open gate lets anyone through until you tap Close gate. To repair a damaged building or fence, select it and tap Repair (the nearest villagers come), or select villagers and tap it. Repairs use a little wood.`],
  ['Defending',`Watchtowers shoot nearby enemies, and select one to see its range. When your Town Center is attacked, villagers rush back to repair it, more of them the worse it gets, and they return to work afterwards. From the Steam Age, a Town Center can raise a reflective shield.`],
  ['Priests',`Priests chant to convert enemy units, and several priests together convert faster. Temple studies make them stronger. After Burial rites, priests can build monuments that give nearby soldiers and buildings more health.`],
  ['Diplomacy',`Open Tribes at the top to see each rival. You can declare war, ask for peace, demand 50 gold in tribute, or send a 50-gold gift. Gifts during a war add up until the rival agrees to peace. Computer tribes demand tribute too, and more as you grow richer. Refusing is a gamble: they may declare war, or they may let it go.`],
  ['Late ages',`Flight brings airports, passenger planes that airlift villagers, and bombers. Space brings fighter jets. Interstellar brings a satellite with a light beam, and teleporter pads: tap Teleport, then one of your pads.`],
  ['Multiplayer',`Host a game, or join one from the list, by code or by invite link. Everyone taps Ready, then the host starts. The host can add computer tribes, or let a computer play for someone who left. Games nobody uses for 60 minutes are closed.`],
  ['Tips',`Your game saves itself: Save & exit from the gear menu, and Resume battle later. Saved games on the home screen keeps every single-player game, and you can delete old ones there. Game music in the gear menu turns the land music on or off. The game pauses when you leave the app. Villagers from different tribes who meet may fall in love.`]
];
function showHelp(back){
  overlay(`<h1 style="font-size:28px">How to play</h1>
  <div id="help" style="text-align:left;max-height:58vh;overflow:auto;-webkit-overflow-scrolling:touch;margin:6px 0 12px">${HELP.map(([t,b],i)=>`<details${i===0?' open':''} style="border-bottom:1px solid rgba(255,255,255,.08);padding:8px 2px"><summary style="font-weight:800;cursor:pointer">${t}</summary><p style="margin:8px 0 2px;font-size:14px;line-height:1.45;opacity:.92">${b}</p></details>`).join('')}</div>
  <button class="big" id="hb">Back</button>`,true);
  $('hb').onclick=back;
}
