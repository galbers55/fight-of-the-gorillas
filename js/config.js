// EASY SETTINGS: change these numbers to change how the game feels.
export const CONFIG = {
  // --- the match ---
  scoreToWin: 500,        // first team to this score wins...
  sizes: { Small: .45, Normal: 1, Big: 2.5 }, // the mod menu (Q on the keyboard, B in the headset)
  duelScore: 15,          // two friends against each other: first to this many knockouts wins
  minutes: 35,            // ...or whoever is ahead when time runs out
  pointsPerDeath: 1,      // every knockout = 1 point for the other team
  teamSize: 14,           // computer soldiers on each side (more = slower on old headsets)
  // --- you ---
  health: 100,
  headshotDamage: 50,     // any gun: 2 headshots and you're out
  healAfterSeconds: 7,    // stay safe this long and your health slowly comes back
  respawnSeconds: 3,      // respawns are unlimited
  spotSeconds: 16,        // splashes of blood on the ground dry and fade away in this time (Settings > Blood turns blood off)
  punch: { damage: 15, rate: 3, speed: 2.2, reach: 1.5, bleedAfter: 4 }, // fists: damage, punches a second, how fast your hand must move (m/s), reach on the computer, and after how many hits it bleeds
  bodySeconds: 90, // how long knocked-out apes stay on the ground
  // --- Monk Money (earned by playing, never bought) ---
  money: {
    gift: 0,              // what a new player starts with: nothing, you earn it with knockouts
    perKill: 10,
    streak: 5, streakBonus: 100,      // every 5 knockouts in a row without being hit out
    milestone: 50, milestoneBonus: 500, // every 50 knockouts in total
  },
  // --- levels: you go up by knocking out Capuchins. Bigger = slower. .6 means level 5 = 10 knockouts, level 10 = 49, level 20 = 217, level 25 = 346 ---
  levelCurve: .6,
  // --- the makers' secret skins: the banana's bite and the duck's quack (metres, seconds) ---
  forms: { bite: { reach: 2.6, again: 3 }, quack: { reach: 10, push: 6, again: 6, dizzy: 1.8 } },
  // --- Infection Tag ---
  tag: { seconds: 180, apes: { tagwoods: 20, tagmetro: 16, tagrooms: 12 }, // how long a round is, and how many monkeys play on each map (you count too)
    youChance: .2, headStart: 5, turnSeconds: 2, endSeconds: 2.5, // how often the first lava monkey is you, seconds before the lava can touch anybody, seconds before a new lava monkey can touch
    run: 4.6, stroll: 1.5, hunt: 4.4, hotter: .2, hottest: 1.1, scare: 8, // metres a second: running away, walking around, lava. The lava gets hotter: this much faster every 30 seconds, and this much at most
    reach: .72, clickReach: 1.7, touchRest: .5, winCoins: 100 },
  // --- game modes (the boards on the right wall of the lobby) ---
  modes: {
    // the tablet in the dark vents: look = seconds you can look at it, recharge = seconds until an empty one is full again
    // the office vents: inside = seconds until the hot steam comes, wait = seconds until you can go in again, burn = health a second that the steam takes
    // (Infection Tag has its own numbers, under `tag` below)
    monster: { hit: { speed: 1.8, chance: .5, rest: 1.9 }, // one hit with the monster's right hand catches somebody: how fast the hand must move (metres per second), how often the computer's robot rat does that and not a finisher, and how long it stands still afterwards (its hit is two seconds shorter, so rounds stay fair)
      kinds: { // the monsters, best first. price = XP you need and coins it costs, speed and health = times the robot rat's, again = seconds between two uses of its item
      diver: { price: [5000, 10000], speed: 1.22, health: 1.85, again: 8 }, arcade: { price: [4000, 8000], speed: 1.18, health: 1.65, again: 8 }, scare: { price: [3000, 6000], speed: 1.15, health: 1.5, again: 18 }, yeti: { price: [2000, 4000], speed: 1.12, health: 1.45, again: 9 },
      spider: { price: [1500, 3000], speed: 1.1, health: 1.25, again: 9 }, mage: { price: [1000, 2000], speed: 1.07, health: 1.2, again: 9 }, jack: { price: [750, 1500], speed: 1.05, health: 1.1, again: 7 }, crow: { price: [250, 500], speed: 1.02, health: 1.05, again: 9 },
      rat: { speed: 1, health: 1 }, banana: { speed: 1, health: 1 }, duck: { speed: 1, health: 1 } }, ratChance: .3, // ratChance = how often a computer monster is the plain robot rat
      punch: { push: 3.4, dizzy: 1.6 }, tablet: { look: 10, recharge: 20 }, ping: { every: 30, show: 3 }, vent: { inside: 20, wait: 30, burn: 12 }, seconds: 240, apes: 24, size: 1.5, run: 5.3, faster: 1.25, walk: 1.5, youChance: .35, headStart: 10, health: 260, stunSeconds: 10, reach: 1.55, scare: 15, area: 44, start: { beach: [0, -150], arctic: [1300, 74], trench: [2700, 2], swamp: [3192, -4], suburbs: [3700, 12], arena: [760, 8], ocean: [2100, 30], rooms: [5200, 6, 0], mansion: [5600, 9, .3], office: [6000, 5, 0], vents: [6400, 0, 0] } }, // Monster Mode: one random player is the robot rat. faster = how much faster the rat is, youChance = how often it is you when you play alone, headStart = seconds before it wakes up, health = how much it takes before it breaks down for stunSeconds. run = how fast scared apes are, scare = how close you get before they run, area = how far they go
    ladder: ['tommy', 'mp40', 'ak47', 'trench', 'garand', 'mg42', 'sniper', 'luger', 'rocket', 'colt', 'knife'], perGun: 2, // Gun Game: the weapons in order, and how many knockouts you need with each
    shotHurt: 3,          // One Shot: hits on you are this many times stronger
  },
  // --- the monster room: Watch the Monster, Infection, Lights Out, Shapeshifter ---
  den: { door: [9.9, 6.3, 3.6], // where you stand in the main lobby when you come out (x and z from its middle, and where you look)
    fps: 14, fpsVR: 9,     // how many pictures a second the big screen gets on a computer and in the headset
    apes: 13, pack: 6, slower: .88, // Infection: how many computer apes play, how many of them can turn into monsters at the same time, how fast those are next to the first monster
    ghosts: true,          // true: a caught player walks on as a ghost and may choose to watch. false: caught players go straight to the big screen
    glow: .035, sniff: 7,  // Lights Out: how much light is left, and from how close the monster finds you when your flashlight is off
    pounce: 4.5, show: 9 }, // Shapeshifter: how close it comes before it changes, and how many seconds it stays a monster
  // --- the trading post and your storage in the lobby ---
  trade: {
    bag: 10, bigBag: 25, bagPrice: 800, box: 100, // how many things fit in your backpack, the big one, and your storage
    picks: { // hits = how often you hit a rock until it breaks, gets = how many pieces you get
      pick1: { name: 'Pickaxe', price: 150, hits: 5, gets: 1, color: 0x9a9c9e, text: 'Breaks shiny rocks in 5 hits. You get 1 piece.' },
      pick2: { name: 'Strong pickaxe', price: 750, hits: 3, gets: 2, color: 0x5d7fa8, text: 'Breaks rocks in 3 hits. You get 2 pieces.' },
      pick3: { name: 'Gold pickaxe', price: 3000, hits: 2, gets: 3, color: 0xe0a62c, text: 'Breaks rocks in 2 hits. You get 3 pieces.' },
    },
    ores: { iron: { name: 'Iron', price: 8, often: 40, color: 0xc08a6a }, silver: { name: 'Silver', price: 15, often: 28, color: 0xd6e2ec }, gold: { name: 'Gold', price: 30, often: 18, color: 0xffc22e }, ruby: { name: 'Ruby', price: 70, often: 10, color: 0xff3350 }, diamond: { name: 'Diamond', price: 160, often: 4, color: 0x7df0ff } }, // often = bigger is more common
    xp: .5,                    // the machine in the mine also gives XP: this much for every coin an ore is worth
    back: 90, swing: 1.8,      // seconds until a broken rock is back, and how fast you must swing in the headset
    spots: { dday: [[8, -36, 36, -14, 48], [3, -34, 34, -60, -38], [7, -34, 34, -192, -112], [5, -40, 40, -285, -222], [5, 105, 181, 32, 79]], trench: [[12, 2630, 2770, -30, 30], [8, 2630, 2770, 62, 92]], swamp: [[16, 3132, 3268, -70, 76]], suburb: [[16, 3620, 3780, -76, 84]], arctic: [[10, 1262, 1338, 30, 125], [12, 1180, 1420, -130, 130]], arena: [[10, 728, 792, -42, 42]], ocean: [[18, 2040, 2160, -95, 95]] }, // how many rocks, and where (x from, x to, z from, z to)
  },
  // --- day and night: how many minutes one whole day and night takes ---
  dayMinutes: 10,
  // --- moving with your arms ---
  armPower: 1.5, armUp: 1.15, // bigger = every push throws you further; armUp is the same for jumping up
  armTopSpeed: 14,        // metres per second
  armSpeeds: { Normal: .75, 'A little fast': .875, Fast: 1, 'Super fast': 1.3 }, armLengths: { Normal: 1, Long: 1.3, 'Very long': 1.55 }, // the two settings in the headset: both numbers above times this, and how far your hands reach
  armFrom: [.18, .48],    // closer to your chest than the first number your hands stay where they are, from the second number on they have their full length (metres)
  armMinSpeed: .4,        // slower pushes than this don't throw you
  armMemory: .09,         // seconds of arm movement that count for your jump
  armGlide: 2.2,          // how fast you slow down when you slide over the ground on your chest (0 = like ice)
  armGlideHand: 6,        // the same while a hand rests on the floor
  armGrab: .45, armGlideFrom: 1.2, // a hand that moves slower than this (metres per second) brakes you softly when you are faster than the second number, below that it holds you still
  armLand: .08, armKeep: .25, armBoost: 9, // running: for so many seconds a hand that just landed does not brake, how fast you lose speed while your hands swing along, and how fast a strong swing makes you faster
  // the setting Sliding. None: a hand grips exactly where it lands, also while you run, and your body stops as soon as it touches the floor without a hand. still = hands slower than this (metres per second) don't throw you,
  // stop = how fast your body stops on the ground, hop = a push while you run lifts you a little (this times your speed, never more than hopMax metres per second), so that you fly to the next push instead of gliding on your chest. A little = the numbers above
  armSlides: { None: { still: .9, stop: 45, hop: .22, hopMax: 1.35, hopFrom: 1.2 }, 'A little': null },
  armGrip: 1,             // how well a resting hand holds on to the ground (0 = not at all, 2 = sticky)
  armHold: .003,          // a hand this close to a wall still holds (metres)
  armWall: .05,           // how far a hand may drift off a wall while you climb (metres)
  armSlide: .03,          // how much both hands slip when they pull against each other
  armSlip: .3, armLetGo: .6, // a hand that stays this far behind you slips along, and lets go when it is really stuck (metres)
  armReach: 1.5,          // how far your arms can reach, in metres
  armSwim: 3.4,           // how hard you pull through the water
  gravity: 9.8,
  // --- moving with the thumbstick or keyboard ---
  walkSpeed: 3.6,         // metres per second
  sprintSpeed: 6.0,
  swimSpeed: 2.6,
  // --- computer soldiers ---
  baseRush: 4,            // Capuchins start in their base and run this many times faster until they are near the fight
  enemyAim: 1.6,          // bigger = enemies miss you more, smaller = deadlier
  enemyWild: 1.5,         // how much wider their first shots at you go...
  enemyLearn: 2.5,        // ...and how many seconds until they have found their aim
  enemyLead: .35,         // how well they aim ahead of you when you run (0 = not at all, 1 = perfectly)
  enemyDamage: .7,        // how much of a computer soldier's bullet hurts you (1 = all of it)
  enemyHeadshot: 25,      // and what one of their headshots takes
  // computer soldiers against each other [gorillas, capuchins]: keeps the score moving and the match close
  botVsBotDamage: [60, 15], // bigger = more hurt per hit
  vehicles: { // things you can drive. speed = metres a second, turn = how quickly it turns, rate = shots a second, blast = size of the boom, armor = how much of each hit gets through to you
    tank: { health: 1000, speed: 8,  turn: 1.1, turret: 1.7, rate: .6, damage: 100, shell: 100, blast: 5.5, armor: .2 },
    jeep: { health: 350, speed: 14, turn: 1.9, turret: 6, rate: 10, damage: 15, shell: 170, blast: 0, armor: .6 },
    truck: { health: 600, speed: 10, turn: 1.2, turret: 6, rate: 1, damage: 0, shell: 1, blast: 0, armor: .5, call: 45 }, // call = how far away your team hears the horn and comes running
    heli: { health: 400, speed: 17, turn: 1.6, climb: 7,    rate: 11, damage: 15,  shell: 150, blast: 0,   armor: .4, top: 80 },
    jet:  { health: 400, speed: 42, turn: 1.2, climb: 9,    push: 14, rate: 1.6, damage: 100, shell: 130, blast: 5, armor: .4, top: 80 },
    boat: { health: 350, speed: 17, turn: 1.7, turret: 6, rate: 10, damage: 15, shell: 170, blast: 0, armor: .6 }, // Atlantis
    ski: { health: 200, speed: 21, turn: 2.4, turret: 6, rate: 7, damage: 10, shell: 170, blast: 0, armor: .8 },
    sub: { health: 700, speed: 11, turn: 1.1, climb: 4, rate: .8, damage: 100, shell: 40, blast: 5.5, armor: .3 },
    plane: { health: 350, speed: 32, turn: 1.3, climb: 8, push: 11, rate: 11, damage: 15, shell: 170, blast: 0, armor: .5, top: 80 },
    whirl: { health: 400, speed: 17, turn: 1.6, climb: 7, rate: 11, damage: 15, shell: 150, blast: 0, armor: .4, top: 80 },
    crash: { heli: 7, jet: 11, back: 12 }, // fly into something faster than this (metres a second) and it explodes; back = seconds until a new one stands at the base
    boomTimes: 4, bulletOnTank: .15, botBullet: .35, // rockets and shells hurt a vehicle 4 times as much as a soldier; bullets do little to a tank; computer soldiers do less
    homeAfter: 60, // seconds until one that you left far away is back at the base
  },
  shark: { streak: 50, seconds: 40 }, // the megalodon of Atlantis: how many in a row, how long it hunts
  nuke: { seconds: 30, again: 300, high: 310 }, // countdown, seconds until the chicken works again, how high the cloud gets (metres)
  townAim: { base: [1.1, .6], wild: [1, .8], arena: [1.15, .62], trench: [1, .8], swamp: [1, .8], suburb: [1, .8] }, // the same inside the Capuchin base: [Gorillas, Capuchins]; a new map gets its own line here
  botVsBotAim: [0.62, 1],   // smaller = straighter shooting
  botBulletSpeed: 110,    // slow enough that you can see them coming
  botGuns: { rifle: 10, smg: 5, mg: 15 },   // damage per body hit
  bulletDrop: 14,         // how hard gravity pulls bullets down (0 = perfectly straight)
  trailSeconds: 0.2,      // how long the yellow trail behind a bullet is
  // --- your guns (damage is per body hit) ---
  guns: {
    tommy:    { name: 'Tommy gun',      mag: 30, rate: 11.5, auto: true,  damage: 5,  speed: 190, spread: 0.010, kick: 0.016, reload: 1.9, about: 'Fast. 30 bullets. Best up close.' },
    smg:      { name: 'SMG',            mag: 32, rate: 15,   auto: true,  damage: 5,  speed: 180, spread: 0.014, kick: 0.011, reload: 1.6, about: 'Tiny and super fast. 32 bullets.' },
    ak47:     { name: 'AK-47',          mag: 30, rate: 10,   auto: true,  damage: 10, speed: 260, spread: 0.007, kick: 0.026, reload: 2.1, about: 'Hits twice as hard, and kicks.' },
    lmg:      { name: 'LMG',            mag: 100, rate: 11,  auto: true,  damage: 15, speed: 240, spread: 0.02,  kick: 0.02,  reload: 4.2, about: '100 bullets. Shaky with one hand.' }, // use two hands!
    marksman: { name: 'Marksman rifle', mag: 8,  rate: 3.2,  auto: false, damage: 35, speed: 300, spread: 0.0008, kick: 0.05, reload: 2.3, about: 'Real scope. 8 quick shots.' },
    sniper:   { name: 'Sniper rifle',   mag: 5,  rate: 0.9,  auto: false, damage: 70, speed: 420, spread: 0.0003, kick: 0.09, reload: 2.8, about: 'Giant zoom. Slow, but two hits win.' },
    rocket:   { name: 'Rocket launcher', mag: 1, rate: 1,    auto: false, damage: 100, speed: 48, spread: 0.002, kick: 0.08, reload: 2.8, blast: 4.5, noCock: true, about: 'Big boom. One rocket at a time.' }, // blast = how many metres the boom reaches
    laser:    { name: 'Laser gun',      only: true, mag: 60, rate: 10,   auto: true,  damage: 25, speed: 0,   spread: 0.001, kick: 0.001, reload: 2.2, beam: true, noCock: true, about: 'The strongest gun! Shoots perfectly straight.' },
    minigun:  { name: 'Minigun',        mag: 200, rate: 25,  auto: true,  damage: 10, speed: 240, spread: 0.02,  kick: 0.005, reload: 3.6, spin: .7, level: 25, noCock: true, about: '200 bullets! Hold to spin it up.' }, // spin = seconds until the barrels are fast enough, level = the level you need
    // secret toys: dev = only the makers can see and use them
    banana:   { name: 'Banana gun',     dev: true, mag: 60, rate: 9, auto: true, damage: 50, speed: 260, spread: 0.004, kick: 0.012, reload: 1.8, clip: 'banana', about: '60 bullets, 50 damage. Do not eat it.' },
    kick:     { name: 'Kick hammer',    dev: true, mag: Infinity, rate: 2, auto: false, damage: 300, speed: 0, spread: 0, kick: 0, reload: 0, reach: 2.6, hammer: 1, about: 'One hit and they fly. Kicks a friend out of your room.' },
    ban:      { name: 'Ban hammer',     dev: true, mag: Infinity, rate: 2, auto: false, damage: 300, speed: 0, spread: 0, kick: 0, reload: 0, reach: 2.6, hammer: 2, about: 'They are gone. A friend can not come back into this room.' },
    chicken:  { name: 'Squeaky chicken', dev: true, mag: Infinity, rate: 5, auto: false, damage: 0, speed: 0, spread: 0, kick: 0, reload: 0, squeak: true, about: 'Squeeze it... and a nuke comes in 30 seconds.' },
    // World War 2 and World War 1 guns, and the M16 (era = the small word on the menu)
    m16:      { name: 'M16',            mag: 30, rate: 12.5, auto: true,  damage: 9,  speed: 320, spread: 0.005, kick: 0.015, reload: 2.0, about: 'Fast, straight and easy to hold.' },
    garand:   { name: 'M1 Garand',      mag: 8,  rate: 4,    auto: false, damage: 30, speed: 290, spread: 0.002, kick: 0.045, reload: 1.8, clip: 'clip', about: 'World War 2. 8 strong shots, as fast as you click.' },
    mp40:     { name: 'MP 40',          mag: 32, rate: 8.5,  auto: true,  damage: 6,  speed: 190, spread: 0.007, kick: 0.009, reload: 1.8, about: 'World War 2. Slow, calm and easy to aim.' },
    ppsh:     { name: 'PPSh-41',        mag: 71, rate: 16.5, auto: true,  damage: 5,  speed: 200, spread: 0.018, kick: 0.011, reload: 2.8, clip: 'drum', about: 'World War 2. 71 bullets, sprays like crazy.' },
    stg44:    { name: 'StG 44',         mag: 30, rate: 8.5,  auto: true,  damage: 11, speed: 240, spread: 0.007, kick: 0.02,  reload: 2.2, about: 'World War 2. The first assault rifle ever.' },
    bar:      { name: 'BAR',            mag: 20, rate: 8.5,  auto: true,  damage: 16, speed: 270, spread: 0.009, kick: 0.028, reload: 2.4, about: 'World War 2. Big bullets, only 20 of them.' },
    mg42:     { name: 'MG 42',          mag: 75, rate: 20,   auto: true,  damage: 8,  speed: 260, spread: 0.022, kick: 0.015, reload: 4.4, clip: 'ammo drum', about: 'World War 2. 20 bullets a second. Hold it with two hands!' },
    colt:     { name: 'Colt 1911',      mag: 7,  rate: 5,    auto: false, damage: 17, speed: 170, spread: 0.006, kick: 0.03,  reload: 1.3, about: 'Pistol from both World Wars. Hits hard.' },
    lee:      { name: 'Lee-Enfield',    mag: 10, rate: 1.4,  auto: false, damage: 55, speed: 340, spread: 0.0008, kick: 0.07, reload: 2.6, clip: 'clip', about: 'World War 1. Two hits win, no scope.' },
    trench:   { name: 'Trench shotgun', mag: 6,  rate: 1.4,  auto: false, damage: 12, speed: 170, spread: 0.045, kick: 0.09,  reload: 2.6, pellets: 9, clip: 'pack of shells', about: 'World War 1. 9 little balls at once. Super strong up close.' }, // pellets = balls in one shot
    lewis:    { name: 'Lewis gun',      mag: 47, rate: 9,    auto: true,  damage: 13, speed: 250, spread: 0.014, kick: 0.018, reload: 3.4, clip: 'round pan', about: 'World War 1. The round pan on top holds 47.' },
    luger:    { name: 'Luger pistol',   mag: 8,  rate: 6,    auto: false, damage: 14, speed: 190, spread: 0.004, kick: 0.022, reload: 1.3, about: 'World War 1. Small, quick and very exact.' },
    // throw it, then YOU are it. fly = how fast (metres a second), battery = seconds, wait = seconds until you get a new one
    rc:       { name: 'RC car',         mag: Infinity, rate: 1, auto: false, damage: 100, speed: 0, spread: 0, kick: 0, reload: 0, blast: 5.5, fly: 11, battery: 40, wait: 4, noCock: true, about: 'Throw it, then drive it! It blows up when it hits something.' },
    drone:    { name: 'Drone',          mag: Infinity, rate: 1, auto: false, damage: 100, speed: 0, spread: 0, kick: 0, reload: 0, blast: 5,   fly: 13, battery: 40, wait: 4, noCock: true, about: 'Throw it, then fly it! It blows up when it hits something.' },
    knife:    { name: 'Knife',          mag: Infinity, rate: 2.4, auto: false, damage: 50, speed: 0, spread: 0, kick: 0, reload: 0, reach: 1.7, about: 'Swing it! Two hits win. Never runs out.' },
    mg:       { name: 'Machine gun',    mag: Infinity, rate: 12, auto: true, damage: 15, speed: 240, spread: 0.007, kick: 0.004, reload: 0 },
  },
};
