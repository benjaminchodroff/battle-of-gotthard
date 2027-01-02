# Battle of Gotthard: Game Specification

This document describes how the game works. It covers design, rules, numbers, multiplayer and the hidden secrets. Where it gives a number, that number is the value in the code at the time of writing (December 2026).

**Spoiler warning:** the "Secrets" section gives away the Easter egg and the hidden relics.

---

## 1. Overview

Battle of Gotthard is a real-time strategy game for phones, with an isometric view, built for portrait play on an iPhone. Each player leads a tribe. The tribe gathers food, wood and gold, builds a village and moves through eleven ages, from Stone to Interstellar. It wins by defeating up to three rival tribes, through war, diplomacy or conversion.

- **Platform:** a Progressive Web App (PWA), written in vanilla JavaScript and drawn on a canvas. It has no build step. Once installed it works offline.
- **Live:** https://battle.benchodroff.com
- **Hosting:** GitHub Pages builds the site on every push. The Cloudflare Worker that runs multiplayer also serves it at battle.benchodroff.com (a Worker custom domain), fetching from the Pages build.
- **Orientation:** portrait only. In landscape a "rotate your phone" cover appears.
- **Install:**
  - On Android, the game shows its own install button, using the browser's install prompt.
  - On iOS, it detects Safari and shows illustrated steps for Share → Add to Home Screen.
  - The Home Screen name is "Battle of Gotthard".

## 2. Game flow

1. **Home screen.** It shows only **Single player** and **Multiplayer**, plus **Resume battle** when an autosave exists. No resources are shown here, and the theme music starts on the first touch.
2. **Single player setup:** map size, difficulty and number of rival tribes (1–3).
3. **Play.** The top bar shows food, wood, gold and population, plus the Tribes button and the gear button. Below it are the map, a minimap and the command panel.
4. **Gear menu.** It pauses the game and offers:
   - change difficulty mid-game;
   - mute;
   - Save & exit;
   - report an error.

   In multiplayer, the gear sends everyone back to the waiting room chat.
5. **End.** A tribe is defeated when its last Town Center falls (see Conquering a tribe). The game ends in victory or defeat. A player can also choose **Play on**: a defeated rival returns with a new tribe, but it always starts at least one age behind the player.

### Help
**How to play** on the home screen and in the gear menu opens a short guide with a section for each topic. Nothing pops up during play.

### Saving
- Autosave is stored in `localStorage` under `bog-save-v1`, together with the camera, the selection and the fog of war.
- "Save & exit" saves and returns to the home screen, where **Resume battle** continues the game.
- The game pauses itself and mutes the music when the app loses focus (backgrounded, tab switched, or the phone locked).
- **Saved games:** every single-player game saves itself. **Saved games** on the home screen lists them all (land, age, minutes played, difficulty, map size, date), each with **Play** and a **delete** button (tap twice to confirm). They're kept in the phone's IndexedDB storage, which has plenty of room; the game you're playing also keeps a quick crash-safe copy.
- **Hosted online games** are saved on the host's phone every 20 seconds and when the app is left. If the phone restarts or the app is closed, **Resume online game** on the home screen reopens the same room, paused. Players rejoin their own tribes from their phones (through Your games), and computers play their tribes until they do. Leaving a game on purpose, the game ending, or the game being closed for disuse deletes the save. Saves older than 7 days are ignored.

## 3. Map

### Lands
Every game is played in one of five lands, picked in single-player setup or by the multiplayer host (default Europe). The game list shows each game's land.

| Land | Water | Ground and trees | Ruins and plants |
|---|---|---|---|
| Europe (the Swiss Alps) | rivers and a round inland sea | green meadows, pines and broadleaf trees | castle ruins, alpine chapels, standing stones, haystacks; edelweiss and gentians |
| Egypt | the Nile running north to south, the Red Sea along the east, and the Canal of the Pharaohs joining them in the north (with one ford) | sand, with green banks along the Nile; date palms crowd the river, acacias in the desert | pyramids (often in groups), a sphinx, fallen obelisks; papyrus |
| India (Varanasi) | the Ganges in a wide crescent, a bay to the south | lush green with red earth; banyan and mango trees | stone temple ruins (shikhara), pavilions (chhatri), stepped ghats on the river bank; marigolds, tulsi, lotus pads |
| China | a winding river, the coast along the north | deep green; pines and bamboo | pagoda ruins, broken wall sections, rice terraces; bamboo clumps, tea bushes |
| Mexico | a lake in the valley with a river through it | dry hills with patches of jungle; ceiba trees and palms | step pyramids, colossal stone heads, carved stelae; cacti, agave, prickly pear |

- Ruins can't be built on, but units walk past them. Plants are only drawn on the ground.
- Europe and Mexico have their sea or lake on medium and large maps. Egypt, India and China always have theirs.
- Boats only head for water they can actually reach: fishing boats pick shoals and docks on the same body of water, trade cogs sail to a map edge on their own water, and warships only chase targets they can sail to. In every land the rivers and the sea join up, so boats can go anywhere on the water.
- Everything is made from the game's seed, so every phone in a multiplayer game sees the same map.

### Starting spots and colours
Every tribe, the player included, starts at a random spot on open land, away from water and the map edge. Tribes start far apart: at least half the map width with 2 tribes, about 42% with 3 and 36% with 4, relaxed only if there's no room. Each tribe gets one of the four classic colours (blue, red, purple, orange) at random, so you aren't always blue, and its name follows the colour. A tribe added mid-game also gets a random free spot and a free colour.

Starts are fair. Home berries and gold that would land on water or a ruin are moved aside rather than dropped. Then every start is topped up towards the richest one: berries and gold within 200 px to at least 85% of the richest start (minimum 1,500 food and 1,200 gold), and wood within 230 px to at least 85% of the richest (minimum 2,500, counting at most 9,000). Nothing is ever taken away from a rich start.


- **Sizes** (in tiles of 10 px): Small 128, Medium 160, Large 192. The old "large" is now the smallest.
- **Terrain:** grass, forests, rivers with fords, and an inland sea on Medium and Large maps. It also includes shoals, which are endless fishing spots.
- **Starting resources per tribe:** berry bushes, gold mines, nearby forests, 3 villagers, 1 soldier and a Town Center.
- **Living world:**
  - Trees spread into nearby open ground every few seconds, up to about 108% of the starting tree count, so a forest that isn't fully cut grows back.
  - New berry patches and gold mines appear at random spots every 50–120 seconds.
  - Forests slow walking units to 55% speed, and pathfinding avoids them where it can.
- **Fog of war:**
  - Unexplored ground is black.
  - Explored ground that no unit or building currently watches is greyed out.
  - Enemy units show only inside current sight.

### Sight ranges
| Seer | Sight (px) |
|---|---|
| Villager, other units | 65 |
| Soldier | 80 |
| Ship | 100 |
| Town Center | 130 |
| Aircraft | 150 |
| Watchtower | 230 (400 with radar from the Flight Age) |
| Satellite | the whole map, all the time |

## 4. Units

Attack grows by ×1.12 for each age reached. That multiplier also scales the health of existing buildings at each advance.

| Unit | HP | Attack | Range | Cost | Trained at | Notes |
|---|---|---|---|---|---|---|
| Villager | 25 | 3 | melee | 50 food | Town Center | Gathers, builds, repairs |
| Soldier | 60 | 7 | melee | 60 food, 20 gold | Barracks | |
| Priest | 25 | – | 45 | 90 gold | Temple | Converts enemy units |
| Fishing boat | 60 | – | – | 60 wood | Dock | Fishes shoals and unloads at docks |
| Trade cog | 80 | – | – | 100 wood | Dock | Earns gold sailing between docks |
| War galley | 120 | 6 | 55 | 120 wood, 40 gold | Dock | Strong against buildings (×1.6) |
| Passenger plane | 120 | – | – | 150 wood, 60 gold | Airport (Flight) | Carries 8 villagers and drops them by parachute |
| Bomber | 160 | 55 (area) | – | 220 wood, 150 gold | Airport (Flight) | Bombs visible targets automatically |
| Fighter jet | 180 | 12 | 50 | 200 wood, 250 gold | Airport (Space) | Shoots aircraft; one strong bomb per sortie |
| Satellite | – | beam | map | 500 food, 800 gold | Airport (Interstellar) | One per tribe; the beam recharges every 90 s |

### Healing
Villagers, soldiers and priests only heal once their tribe has a finished **hospital** (from the Bronze Age). Then, after 6 seconds without taking damage, a unit recovers to full health in about a minute, anywhere on the map. Within 130 px of a hospital it heals twice as fast, and the Medicine study doubles both rates.

### Villagers
Villagers are a random mix of women and men. Which one each villager is comes from its id, so every phone in a multiplayer game shows the same.

### Love between tribes
When a woman and a man from different tribes meet (within 14 px), they kiss and a heart floats up. If the mother's tribe has room in its houses, it gains a free villager beside her; if not, nothing happens. Each villager can do this once every 2 minutes.

### Selection and commands
- Tap a unit to select it, or drag a box around several.
- Panel buttons:
  - **Army** selects soldiers only.
  - **Priests** selects all priests.
  - **Idle** selects every idle villager.
  - **Clear** deselects.
  - **Delete** destroys the selection after a confirmation.
  - **Patrol** (soldiers): they walk from watchtower to watchtower around your finished towers, in order. With one tower they walk between it and the Town Center; with none, the button says to build one.
  - **Hold** (soldiers): they stand still and only strike enemies already within reach; they never chase.
- Guarding: a soldier, warship or priest that is idle, attack-moving or on patrol attacks any enemy it sees. A unit busy with another order, or holding, does not go after distant enemies.
- Each such unit remembers its post: where it last finished a move (or where it was trained). After the fight it walks back there. A patrolling unit goes back to its patrol instead.
- A villager given a build order counts as busy and is deselected.
- New units appear in front of the building that trained them, so they stay easy to see.

## 5. Buildings

| Building | HP | Cost | Purpose |
|---|---|---|---|
| Town Center | 600 | – | Trains villagers; drop-off point |
| Farm | 100 | 60 wood | Endless food; units can walk over it |
| Storehouse | 200 | 80 wood | Drop-off point |
| Barracks | 300 | 120 wood | Soldiers |
| Temple | 250 | 150 wood | Priests (see temple magic in Secrets) |
| Dock | 250 | 100 wood | Ships; must be on the coast |
| Watchtower | 350 | 100 wood, 25 gold | Shoots arrows (range 85); becomes anti-air radar from the Flight Age |
| Fence | 160 | 5 wood per tile | Blocks everyone, including your own units; select a fence and tap Open gate / Close gate |
| School | 300 | 160 wood | Studies and the next age |
| Hospital | 320 | 150 wood, 50 gold | Bronze Age; units heal (see Healing) |
| House | see Housing | see Housing | Room for your population |
| Monument | 500 | 300 wood, 150 gold in the Copper Age, 25% more for each later age | Copper Age, after Burial rites; built only by priests, up to 3 (see Monuments) |
| Airport | 500 | 250 wood, 100 gold | Flight Age; aircraft and the satellite |
| Teleporter | 300 | 150 wood, 150 gold | Interstellar; units step between pads |

### Housing
The Town Center houses 10. Each finished house adds room, up to the overall maximum in section 7. The build menu offers the best house your age allows, and an older house can be upgraded in place (12 s) for the new type's cost.

| House | From age | Room | Cost | HP |
|---|---|---|---|---|
| Hut | Stone | 5 | 30 wood | 150 |
| Cottage | Bronze | 8 | 50 wood | 220 |
| Townhouse | Writing | 12 | 80 wood, 10 gold | 300 |
| Apartment block | Industrial | 20 | 120 wood, 40 gold | 420 |
| Arcology | Space | 40 | 200 wood, 120 gold | 600 |

### Monuments
Studying **Burial rites** at the Temple (Copper Age) lets priests build monuments. Select priests and choose Monument; only priests can build one, and villagers can't help. A tribe can have up to 3.
- Soldiers and buildings within 140 px of a finished monument get +15% max health. Embalming adds 10% more, and Ancestor worship makes the area 40% wider.
- Its look follows the age: standing stones (Copper and Bronze), a ziggurat (Iron and Writing), an obelisk (Enlightenment and Industrial), a statue (Steam and Flight) and a memorial spire of light (Space and Interstellar).
- Computer tribes build them too.

### Town Center shield
From the Steam Age, a Town Center can raise a **reflective shield** (200 wood, 300 gold, 30 s) from its panel. Satellite beams bounce off a shielded Town Center, and bombs do half damage to it. Temples always take half damage from beams and bombs.

### Placement
- Choosing a building shows its outline straight away at a suggested spot in front of the village.
- Drag the outline to move it, then tap **Build here**.
- Fences can run all the way to the edge of the map.
- A fence line snaps to the map grid: a straight row, or one straight run plus a single corner (an L). Every piece touches the next along a side, so there are no diagonal gaps.
- A fence is all or nothing: if any piece shows red (blocked) or there isn't wood for the whole line, nothing is built.
- Drawing a fence doesn't build it straight away: the line stays on the map and Build fence (with its wood cost) confirms it. Dragging again redraws it, and Cancel drops it. Other buildings work the same way: drag the outline, then Build here.
- Tapping a fence selects it like any building, with Open gate / Close gate and Repair. With villagers selected, tapping a damaged fence sends them to repair it.
- No building can cover a relic.

### Construction
- Buildings show scaffolding until they are finished. The airport shows it too.
- Selecting a watchtower, soldier, galley, bomber or jet shows its range ring:
  - gold ring: attack range;
  - dashed blue ring: sight;
  - dotted orange ring: how far bombers and jets go hunting on their own.

## 6. Ages

The eleven ages are: Stone, Copper, Bronze, Iron, Writing, Enlightenment, Industrial, Steam, Flight, Space, Interstellar.

- **How to advance:** first finish all **3 studies** of your current age, then study the next age at the **School**. The cost of age *a* is about 250 × 1.35^(a−1) food and 120 × 1.35^(a−1) gold, and research takes 20 + 6a seconds.
- **Studies:** each costs about a third of the next age's cost and takes about half its time. A building studies one thing at a time. Most studies are at the School; the priest studies are at the Temple. Tribes that skip ahead (the Easter egg, a newly settled tribe) get the studies of the ages they skipped.

| Age | Studies (where, bonus) |
|---|---|
| Stone | Discover fire (+15% food from berries) · Flint tools (+15% wood and gold) · Hunting spears (soldiers +2 attack) |
| Copper | Copper casting (+15% gold) · Pottery (farms +20%) · Mysticism (Temple: priests reach 25% further) |
| Bronze | Bronze armour (soldiers +20% health) · Masonry (buildings +20% health) · Music (Temple: convert 20% faster) |
| Iron | Iron forging (soldiers +15% attack) · Iron plough (farms +20%) · Siege warfare (soldiers 1.5× damage to buildings) |
| Writing | Alphabet (studies 15% faster) · Mathematics (towers +15% range) · Sacred texts (Temple: priests rest half as long) |
| Enlightenment | Medicine (healing ×2) · Art (Temple: converted units heal fully and fight 10% better) · Philosophy (Temple: convert 25% faster) |
| Industrial | Gunpowder (soldiers and towers +20% attack) · Factories (units train 25% faster) · Railways (land units +15% speed) |
| Steam | Steam engine (ships +25% speed) · Electricity (towers +25% attack) · Telegraph (towers see 25% further) |
| Flight | Aerodynamics (aircraft +20% speed) · Radio (bombers hunt 30% further) · Parachutes (airlifted villagers land in 0.6 s instead of 2.5 s) |
| Space | Rocketry (jets +20% speed and range) · Computers (studies 20% faster) · Orbital mechanics (beam recharges 20% faster) |
| Interstellar | Fusion power (+25% gathering) · Energy shields (buildings +25% health) · Warp theory (Teleport recharges twice as fast) |

- **What changes:**
  - Each age gives every building its own look.
  - Boats and aircraft also have a unique design in every age, from reed boats and prop airliners up to spaceplanes and hex gunships.
- **Unlocks:**
  - **Flight (8):**
    - airport, passenger planes and bombers;
    - towers can hit aircraft and gain radar sight.
  - **Space (9):**
    - fighter jets, each carrying one strong bomb per sortie;
    - all planes fly 40% faster.
  - **Interstellar (10):**
    - the satellite: a light beam that destroys any target, recharging every 90 s, and shows the whole map. Exceptions: an unshielded Town Center or a temple loses half its health, and a shielded Town Center reflects the beam;
    - teleporter pads and a Teleport button with a 60 s recharge. Teleport sends the selected units only onto one of your own finished pads: tap the pad you want. The button is greyed out until you have a pad, and tapping open ground keeps it waiting for a pad.

### Optional studies
These don't count toward the 3 per age. Each building studies one thing at a time, from the study's age onward.

| Where | Studies (age, bonus) |
|---|---|
| Temple | Burial rites (Copper: monuments) · Embalming (Bronze: monuments +10% health) · Ancestor worship (Writing: monuments reach 40% further) |
| Hospital | Herbal remedies (Bronze: hospitals reach 30% further) · Surgery (Iron: heal 25% faster) · Quarantine (Writing: villagers resist conversion 25% longer) · Vaccines (Industrial: villagers +20% health) · Antibiotics (Steam: soldiers +15% health) · Nanomedicine (Space: heal anywhere twice as fast) |
| Storehouse | Animal husbandry (Stone: farms +10%) · Pickling (Copper: carry 3 more food) · Milling (Bronze: farms +15%) · Irrigation (Iron: farms +15%) · Crop rotation (Writing: farms +15%) · Selective breeding (Enlightenment: farmers 20% faster) · Canning (Industrial: carry 5 more food) · Tractors (Steam: farmers 30% faster) · Crop dusting (Flight: farms +20%) · Greenhouses (Space: farms +25%) · Synthetic food (Interstellar: all food +25%) |
| Dock | Fishing nets (Copper: catch 20% faster) · Fish farming (Writing: boats carry 5 more) · Trawlers (Steam: catch 30% faster) · Sonar (Space: catch 25% faster) |

### Air rules
- Only jets can hit aircraft, plus watchtowers from the Flight Age on.
- Aircraft attack only enemies their tribe can currently see.
- Villagers sent far across the map can automatically use a passenger plane or a teleporter if one is faster.

## 7. Economy

- **Resources:** food (from berries, farms and fish), wood (trees) and gold (mines and trade).
- **Fishing boats:**
  - They pick shoals on their own. At most 2 boats share one shoal, so later boats look for spots further away.
  - They unload at the best nearby dock, weighing distance against crowding.
- **Population:** limited by your houses (see Housing), up to a maximum of 360 with one rival, 240 with two, 180 with three.

### Town Center alarm
When a Town Center is attacked, villagers are called home automatically to repair it, closest first. The call grows as its health falls:

| Town Center health below | Villagers called |
|---|---|
| 95% | 5% |
| 85% | 10% |
| 70% | 20% |
| 55% | 50% |
| 40% | 75% |
| 25% | 100% |

At least one villager is always called. Repairs cost wood as usual. Once the Town Center is back above 97% and nothing has hit it for 8 seconds, every helper returns to the task it had before the alarm. A helper whose old target has gone finds a new resource of the same kind.

## 8. Diplomacy

- Every pair of tribes is at peace or at war. The **Tribes** screen shows each rival with buttons to declare war or ask for peace.
- **Tribute and gifts:** always 50 gold.
  - **Demand 50:** ask a rival for tribute.
  - **Gift 50:** send gold to a rival.
  - Gifts sent during a war add up. The rival may accept a gift and keep fighting until the total is enough, then peace follows.
- **Covert conversion:** on Normal and Hard, computer priests may try to convert your units even in peacetime. If caught, they cause trouble.

## 9. Conversion

- A priest chants at an enemy unit. When the chanting adds up to 4 seconds, the unit joins the priest's tribe.
- Several priests chanting at the same target add to one shared total, so conversion is faster.
- After a conversion, the priest rests for 9 seconds (4.5 with Sacred texts).
- Temple studies make priests reach further and convert faster (see Ages).
- Temple magic doubles conversion speed (see Secrets).

## 10. Computer tribes

Computer tribes play by the same rules as you, with no hidden bonuses. They act like a player tapping a phone: one order at a time, from a small budget that refills every 3 s on Easy, 1.5 s on Normal and 0.7 s on Hard. An order is training a unit, starting a study, placing a building, sending an idle villager to work, or moving a group. They only attack enemy buildings they have explored; until they've found one, a soldier scouts unexplored land.

They also manage their economy like a careful player. Until they have a School they save wood for it, so they can't get stuck in the Stone Age. They lean their villagers towards whatever is running short, and every 15 s move a couple of villagers off a stockpile of more than 1,500 to the scarcest resource. When three or more villagers walk more than 110 px to drop off, they build a new storehouse next to that resource, up to 8 in all. At war but not under attack, they keep saving for the next age instead of training soldiers non-stop.

### Tribute demands
While you're at peace, each computer tribe demands tribute from you at a random moment in a window that depends on difficulty: every 10–15 minutes on Easy, 5.5–8 on Normal and 3–4 on Hard. The amount grows with your gold, your army and your age (50 to 300 gold, with a random twist). Refusing is a gamble:

| | Easy | Normal | Hard |
|---|---|---|---|
| War after a first refusal | 20% | 35% | 50% |
| War after a second refusal in a row | 50% | 70% | 85% |

Paying resets the count. If your army grows to more than 1.8 times a rival's strength, that rival may plan a war against you even at peace (checked every 30–60 s: 5% chance on Easy, 12% on Normal, 22% on Hard).


| | Easy | Normal | Hard |
|---|---|---|---|
| Highest age reached | Enlightenment (6) | Flight (8) | Interstellar (10) |
| Time between ages | 420 s | 300 s | 210 s |
| First attack after | ~720 s | ~540 s | ~420 s |
| Priests | 1 | 2 | 3 |
| Covert conversions | no | yes | yes |

Computer tribes:
- build farms, towers, docks, fleets and aircraft;
- launch attack waves;
- respond to tribute and gifts;
- hunt for their own relic with a spare priest, and build a temple next to it.

## 11. Multiplayer

There are two transports. Both are host-authoritative:
- the host's phone runs the simulation and sends state frames;
- guests interpolate those frames and send their orders to the host.

### 11.1 Online (through the relay)
- **Relay:** a Cloudflare Worker named `battle-of-gotthard` with Durable Objects.
  - **Room:** one per game. Holds the host and guest sockets, rejoin by device, and the host-away timer.
  - **Lobby:** a single object. Holds the public game list, lobby chat and room names.
- **Client setting:** `js/config.js` holds `RELAY_URL`. Online play appears once it is set. A `?relay=` URL parameter overrides it for testing.

#### Multiplayer screen
- Your name.
- **Host a game**, **Quick join**, and **Join with code** (4-letter room code).
- A live list of games: **Your games**, which you can rejoin, then **Open games**.
- Lobby chat: 140 characters, one message every 3 seconds, a bad-word filter, and the last 50 messages kept.
- **Nearby, no internet**: QR pairing.

#### Player names
Players don't type their names. Each player gets the name of a famous leader: a general, pharaoh, emperor or ruler from Greek, Roman, Egyptian, Chinese, Japanese, Indian, European and other history. Examples include Leonidas, Scipio, Ramesses, Zhuge Liang, Tokugawa, Ashoka, Charlemagne and Hannibal; the full list has 121 names.

- **Unique online.** The relay keeps every name unique. If a name is taken, the next player gets it with a Roman numeral, such as Hannibal II or Hannibal III.
- **Kept.** A phone keeps its name between visits. A name is held for 14 days after it was last used.
- **New name.** The **New name** button rotates to the next leader in the list.
- **Locked after acting.** For 10 minutes after a player chats, hosts or joins, the name can't be changed, so nobody can say something and then hide under a new name. The game says how many minutes are left.
- **Offline.** In nearby play, names are picked on the phone itself.

#### Game names
Game names are random ancient kingdom names, such as Mycenae, Lagash, Punt or Champa, never typed by players. They are unique, and the host can tap **Reroll**.

#### Listing
Each listing shows:
- name and host;
- players joined of wanted, and computer tribes;
- map size and difficulty;
- Waiting, or Playing with minutes played and the leading age;
- region;
- a lock icon if locked.

The format leaves room for extra fields later.

#### Host settings
- Public or Private. Private games are joinable only by code or link.
- Players wanted: 2–4.
- Computer tribes: 0 up to 4 minus players wanted, so the total is at most 4 tribes.
- Map size and difficulty.
- Lock or unlock.
- Share invite, copy link, and a QR code.

#### Ready check
Every connected guest taps **Ready** before the host can start. The host may start before every seat is filled; empty seats are dropped.

#### Computer tribes during a game
While the game is paused (gear menu or a dropped player), the host can:
- **Add a computer tribe**, while there are fewer than 4 living tribes. It takes a free colour and settles the empty corner farthest from everyone, or resettles a fallen tribe whose player has left. It starts one age behind the most advanced tribe with a matching stockpile, gets its own hidden relic, and is at peace with everyone at first.
- **Let the computer take over** a disconnected player's tribe, with the "Computer takes over" button on that player's row. The game can then resume without them. If the player rejoins from the same phone, they get their tribe back from the computer.

#### Joining rules
- New players can join only in the waiting room.
- After the game starts, only rejoin is possible: the same device reconnects to its own tribe.

#### Host leaves
- Guests move to a chat room with a 10-minute countdown.
- If the host returns, play resumes.
- If not, the game ends for everyone and the name is freed.
- When the host chooses to leave, the game closes at once.

#### Unused games are purged
A multiplayer game that nobody has used for **60 minutes** is closed for everyone, removed from the list, and its name is freed. "Used" means any order given by a player, or any chat. Everyone in the game sees "This game was closed because nobody used it for 60 minutes".

- The host's phone reports how long the game has been unused with every listing update.
- The relay also keeps its own last-use time, from guest messages and those updates, and checks it with a timer. So a game is purged even if the host's phone stops reporting.
- "Your games" on the multiplayer screen only shows games that are still listed, or that you played in the last 60 minutes.

#### Protections
- Rate limits.
- One listed game per device.
- Idle waiting rooms close after 30 minutes.
- Stale listings drop after 2.5 minutes without a heartbeat, or 11 minutes when the host is away.
- An origin allow-list.

### 11.2 Nearby (no internet)
WebRTC DataChannels, paired by scanning QR codes in both directions. This works on the same Wi-Fi or a hotspot, but iOS network restrictions can block it. The online relay is the reliable option.

### 11.3 Keeping data small
The host sends each guest about 8 updates a second. Each guest only gets:
- the units its tribe can currently see, plus its own units, every building it has explored and the map's resources;
- only the entities that changed since its last update;
- only the shared values (wars, studies, relics…) that changed.

Resources, wars and fallen tribes are sent every time. A defeated guest gets everything. In a test at the start of a large game with 2 computer tribes, a guest received about 3 KB a second.

## 12. Audio
- **Land music:** each land has its own soft loop that plays quietly during play and fades out behind menus. Europe: alphorn and accordion. Egypt: oud and frame drum in the Hijaz mode. India: tanpura drone, sitar and tabla. China: guzheng and bamboo flute on the pentatonic scale. Mexico: marimba, guitar strums and shaker. Each loop is composed in the browser the first time it's needed and then cached. **Game music** in the gear menu turns it off, separately from the menu music.
- **Theme:** a modern synthwave track (112 BPM, A minor, 16 bars). It is pre-rendered in the browser with an OfflineAudioContext and cached in Cache Storage, so it never stutters.
- **Sound effects:** arrows, clashes, chanting, building and crashes. Battle sounds are positional.

## 13. Secrets

### 13.1 Easter egg: "2001"
Tap your own **Town Center 5 times quickly** (each tap within 0.9 s of the last). A code prompt appears; enter **2001**. Your tribe jumps straight to the **Space Age**, and the other tribes are told that you leapt ahead. The code only works in single player. In multiplayer games the taps do nothing, and the host ignores the code if it is sent.

### 13.2 Hidden relics and temple magic
- **Where:** every tribe has an ancient relic hidden at a random distance (150–400 px) and direction from its Town Center, on open ground.
- **Who can see it:** no one, at first. Villagers and soldiers walk past it without noticing.
- **The hint:** when a tribe trains its first priest, it is told that legends speak of a relic near its village.
- **Finding it:** a **priest** that comes within 45 px finds the relic for its tribe. Any tribe's priest can find any relic. A golden pillar of light marks the moment, and from then on the relic shows to that tribe as a floating crystal on a stone plinth.
- **Awakening:** build a finished **temple** within 110 px of a relic your tribe has found. Temple magic then awakens **for every temple and priest of that tribe**:
  - priests convert **twice as fast**;
  - priests gain **defensive lightning**. When an enemy unit, ship, tower or aircraft damages a priest, lightning instantly kills the attacker, at any range up to 260 px.
    - Lightning never strikes aircraft.
    - Each priest's lightning reloads every **30 seconds**. A selected priest's panel shows "lightning ready" or the seconds left.
    - It **cannot be used offensively**: it only answers an attack.
- **Losing it:** the magic lasts as long as that temple stands. If the temple is destroyed, the magic fades until another temple is built beside a found relic.
- **Rivals:** other tribes are warned when someone awakens temple magic. Computer tribes have to search for their relic like a player: a spare priest walks to unexplored ground near the village in widening loops (about every 40 s on Easy, 24 s on Normal, 14 s on Hard). The computer only learns where the relic is once one of its priests has found it, then builds a temple beside it.

## 14. Performance and errors
- **Automatic quality:** the game keeps a running average of its frame time. If frames take longer than 27 ms for 2.5 seconds, it draws the map at a lower resolution, in steps of 82%, 68% and 55% of the screen's sharpness. After 12 seconds under 18.5 ms, it steps back up.
- **Error reports:** each new error, up to 8 per session, is sent to the relay. A report holds the error text, the game version (the deploy's commit), the phone type and OS version, the screen size, and the map size and age; it never includes names. Identical reports are counted, and the last 200 are kept. They can be read at `/reports?key=…` on the relay once a `REPORT_KEY` secret is set on the Worker; add `&format=json` for raw data.

## 15. Technical notes

| File | Contents |
|---|---|
| `index.html` | page, styles, install handling |
| `js/core.js` | constants, map generation, simulation, AI |
| `js/ui.js` | touch input (pinch zoom, pan, box select) and the command panel |
| `js/art.js` | terrain, menus, saves, the main loop |
| `js/sprites.js` | buildings and ships for every age |
| `js/air.js` | aircraft, satellite, teleporters |
| `js/fog.js` | fog of war |
| `js/relic.js` | relics and temple magic |
| `js/tech.js` | studies, housing, hospital, Town Center shield, monuments, love between tribes |
| `js/help.js` | How to play guide |
| `tests/` | Playwright browser tests (see `tests/README.md`) |
| `js/audio.js` | music and sound effects |
| `js/net.js` | multiplayer (relay and WebRTC) |
| `js/config.js` | relay address |
| `relay/` | Cloudflare Worker (`relay/src/index.js`) |
| `wrangler.jsonc` (root and `relay/`) | deploy config with Durable Object migrations v1 (Room) and v2 (Lobby) |

- **Projection:** `iso(x,y) = [(x−y)·1.6, (x+y)·0.8]`.
- **Pathfinding:** A* on the tile grid, with forests counted as more costly.
- **Offline:** a service worker caches the game shell (network first). CI stamps a build id on every deploy.
- **Local storage keys:** `bog-save-v1`, `bog-opt`, `bog-name`, `bog-device`, `bog-relay` and `bog-mygames`.
- **Name list:** `js/names.js`, with a copy inside `relay/src/index.js`. Keep the two lists in step.

## Conquering a tribe

- When a tribe's last standing Town Center drops to 10% health, it stops taking damage and the tribe chooses its fate. A Town Center that isn't the tribe's last is simply destroyed.
- The conqueror is the tribe whose unit dealt the last blow; failing that, the strongest tribe at war with the loser.
- A human player gets a prompt with 10 seconds to answer, in single player and multiplayer alike (the choice is the tribe's last action). No answer means fight to the death. A computer tribe decides after 2 seconds: it surrenders 45% of the time, or 65% if the conqueror is more than twice as strong.
- **Fight to the death:** the conqueror seizes all the loser's gold. Everything the loser has is destroyed.
- **Surrender:** government thieves run off with the gold, so nobody gets it. The conqueror gets the Town Center (repaired to at least half health), every finished house and every woman villager, all turned to its own colour. Everything else is destroyed.
- A captured Town Center works as a second base: it trains villagers, takes drop-offs and houses 10 more. A tribe is only defeated when its last Town Center falls.

## Movement around buildings

- Units are kept off a building's footprint, and nothing more, so a one-tile gap between buildings or an open gate is a real passage.
- Units may slip diagonally past the corners where two buildings touch. They never slip past fence corners or water.
- A unit caught on blocked ground is stepped out to the nearest open tile: say a building or dock goes up on top of it, or a gate closes on it.
- Fences can stand in shallow water (fords), so a fence line can be closed against a river. Nothing is built in deep water.
- A fence seals wherever it meets a building, another fence or water, including corner-to-corner. Nobody can walk, or be nudged, through the seam: units are never left on blocked ground if their last spot was open, and no move may cut across the corner of a fence or water tile. A unit shoved by a crowd can't be pushed through a one-tile fence either: any move that passes over blocked ground is undone.
- A unit with no way to reach its target (fenced off, across water) gives up after 3 seconds instead of trying forever. A villager sent to gather tries the nearest few of the same resource it can actually reach. The player sees "Can't get there".

## Population limit

- The limit is set by Town Centers and houses. The top bar shows the people alive now against it.
- Units already paid for in a training queue count toward the limit when deciding whether more can be queued. Studies, house upgrades, the age and the satellite do not count.
- If houses are lost while a unit is training, it waits at the building until there is room ("Build more houses").
- A priest can't convert an enemy unit while the tribe is at its limit ("No room for converts").
- When a tribe surrenders, its Town Center and houses are taken first, then its women only while there is room; the rest run away.
- The count turns red if lost houses leave more people than room.

## What tribes know (fog of war)

- Every tribe, human or computer, knows only the ground it has explored.
- Routes are planned on what's known: unexplored ground is assumed open, so units head straight into the unknown. When they discover water, fences or buildings in the way they re-plan, for example following a river bank until they find a crossing. Nobody uses hidden knowledge of where the fords are.
- Villagers only gather resources on explored ground. With none known, a villager goes looking: it walks out in stretches of about 110 px towards the least explored direction until it spots some, and gives up after 8 stretches.
- Computer tribes' explored maps are kept in saved games too.
- The map edge is a thin grey line everywhere, so the fog never gives away water at the border.
