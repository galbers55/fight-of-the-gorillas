FIGHT OF THE GORILLAS
A game that runs in a web browser, on a computer or in a Quest headset.
It has to be served from a web address (https). Double-clicking index.html will not work.
Easy numbers to change (health, damage, score, time, arm power): js/config.js
The gun sounds are real, free-to-use (CC0) recordings, listed in tex/CREDITS.txt. The other sounds and the apes, guns and buildings are made by the game's own code. The photo textures in tex/ are free public-domain (CC0) pictures, listed in tex/CREDITS.txt. The only outside code is three.js and Trystero (both MIT licence, in lib/).

Monk Money, shop and locker (js/shop.js): earned only by playing, never with real money. Rewards are under "money" in js/config.js; items and prices are in ITEMS in js/shop.js. The bank and everything bought are saved in the browser of each device.

Orangutan base behind the town (js/base.js): walls, walkway, flag, house, parked trucks and the places where the tanks, helicopters and jets stand. Its position numbers are under BASE in js/town.js.

Map voting (js/maps.js): four maps: D-Day: Omaha Beach (beach, town and Orangutan base), Atlantis, Arena (js/pit.js says how high the ground is and where soldiers fight, js/arena.js builds it) and Arctic (js/icy.js says how high the snow is and where soldiers fight, js/arctic.js and js/northland.js build it the first time somebody goes there). In a room the host's map counts. New maps are added in MAPS there. Fairness inside the base is "townAim" in js/config.js. Menu pictures are tex/map_*.jpg.
Atlantis map: js/sea.js (how deep the sea is, where soldiers fight), js/ocean.js (builds it the first time somebody goes there), js/scuba.js (air tanks, masks, plastic gun covers), js/shark.js (the megalodon; numbers under "shark" in js/config.js). Boat, jet ski, submarine, seaplane and water helicopter are in js/vehicles.js with their numbers under "vehicles" in js/config.js.

Tanks, helicopters and jets you can drive (js/vehicles.js): speed, damage, shooting speed and armor are under "vehicles" in js/config.js.

Makers (js/maker.js, whoPlays in js/main.js): the makers of the game own everything in the shop, have a gold DEVELOPER sign and have the mod menu. A device becomes a maker's device when the secret maker code is typed in Settings > Secret code; the code itself is not in these files. In a room the other device checks it with a signature. Inside Claude the owner of the page is a maker without the code.

Playing with a friend (js/net.js): one player makes a room and gets a 6-character code, the other types it. Two players at most, on the same team or against each other. The two devices talk directly to each other and the link is encrypted; free public Nostr relays only introduce them, so there is no account, no server of our own and no cost. Because the link is direct, the two devices can see each other's internet address. Some Wi-Fi networks block direct links. Voice is off until a player turns the microphone on, and nothing is recorded. Players pick a made-up name from a list and cannot type messages. "duelScore" in js/config.js is the score to win against each other. Rooms need the game's own web address; they do not work inside Claude.

Mod menu (Q on the keyboard, B in the headset), only for the makers: be small, normal or big, and spawn things (js/spawn.js): tank, helicopter, jet, jeep, truck, barricade, sandbags, crate, barrel, any weapon. In the headset the menu sits on the right hand and the left hand points at it. At most 6 vehicles and 14 other things per player; the oldest goes away first. The sizes are under "sizes" in js/config.js. In a room, the player who made it can turn mods off.

Anti-cheat (fair in js/net.js): in a room, each device checks what the other one claims: no hits without shots, no hits stronger than the strongest weapon, no impossibly fast shooting, no jumping across the map. It stops simple cheats, not every cheat; only a game server of our own could do that.

Crashes: a helicopter or jet explodes when it hits something fast. The speeds are under "crash" in js/config.js.
Locks: the minigun needs level 25 (level in js/config.js). The laser gun (only: true) works for the makers and for a device where the laser code was typed in Settings > Secret code; only a fingerprint of that code is in js/maker.js. Everyone else does not see the laser gun anywhere (sees in js/main.js); in a room they see normal bullets instead of the beam.
Solid world: js/shape.js reads the real shapes when the game starts and makes every top and side solid that has no box yet.
Day and night (js/daylight.js): one full day takes "dayMinutes" in js/config.js. Settings > Day and night can keep it day or night.
Jeep and truck (js/vehicles.js): the truck has 10 seats. Its horn calls your team, and they ride along. A friend can ride too.
Blowing up vehicles: "health", "boomTimes", "bulletOnTank" and "botBullet" under "vehicles" in js/config.js. In a team room you cannot shoot up the car your friend drives.
Spawned vehicles open only for the makers and for a device where the laser code was typed (mayEnter in js/main.js).
The outer lands (js/lands.js says where, js/wilds.js builds them): harbor, fishing village, airfield, jungle and two hills around the old map. Computer soldiers go where the players go.
Blood (js/fx.js, js/soldiers.js): splashes on the ground, walls and objects fade in "spotSeconds"; hit apes carry up to four bullet marks until they are back in the battle. Settings > Blood turns all of it off.
In a room the friend sees your real skin, armor, gun, gun wrap and bullet trail (worn in js/net.js, dress in js/main.js).
Lobby (js/lobby.js, js/places.js): the hall where you start and pick a map from the wall. It stands far away from the battle map in the same world.
Christmas outfits (js/outfits.js): hats, coats and prices are in OUTFIT and in ITEMS in js/shop.js.
Computer soldiers' aim and damage: enemyAim, enemyWild, enemyLearn, enemyLead, enemyDamage and enemyHeadshot in js/config.js.
Moving with your arms: only the hands and the chest touch the floor (player.low in js/main.js).
World War 1 and 2 guns and the M16 (js/oldguns.js): shapes there, numbers in js/config.js, wall pages in SETS.
RC car and drone (js/gadgets.js): speed, battery and boom are under rc and drone in js/config.js.
Lightning wrap and the makers-only giant face: js/shop.js (storm, face) and js/outfits.js.
Real-life look (js/look.js): colors, haze, camera exposure, grass and stones near you. Film grain and dark edges are in the lens shader in js/main.js, switch: Settings > Body camera look.
Open wounds on fallen apes: js/soldiers.js (leaveBody). Settings > Blood turns them off.
Secret toys (js/toys.js, only for the makers): banana gun, kick hammer, ban hammer and the squeaky chicken. The chicken calls the nuke (js/nuke.js): 30 seconds, then everyone who is not on that team is knocked out, unless they stand in a nuke bunker (BUNKERS in js/places.js). Numbers: "nuke" in js/config.js. In a room these only work for a player who proved that they are a maker.
