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
  spotSeconds: 10,        // splashes of blood on the ground dry and fade away in this time (Settings > Blood turns blood off)
  bodySeconds: 90, // how long knocked-out apes stay on the ground
  // --- Monk Money (earned by playing, never bought) ---
  money: {
    gift: 100,            // what a new player starts with
    perKill: 10,
    streak: 5, streakBonus: 100,      // every 5 knockouts in a row without being hit out
    milestone: 50, milestoneBonus: 500, // every 50 knockouts in total
    win: 200,             // your team wins the battle
    coin: 10, coinBack: 120,          // each coin you find, and how many seconds until it comes back
  },
  // --- levels: you go up by knocking out Orangutans. Bigger = slower. .6 means level 5 = 10 knockouts, level 10 = 49, level 20 = 217, level 25 = 346 ---
  levelCurve: .6,
  // --- day and night: how many minutes one whole day and night takes ---
  dayMinutes: 10,
  // --- moving with your arms ---
  armPower: 1.1,          // bigger = every push throws you further
  armTopSpeed: 6.5,       // metres per second
  armMinSpeed: .4,        // slower pushes than this don't throw you
  armMemory: .09,         // seconds of arm movement that count for your jump
  armReach: 1.5,          // how far your arms can reach, in metres
  armSwim: 3.4,           // how hard you pull through the water
  gravity: 9.8,
  // --- moving with the thumbstick or keyboard ---
  walkSpeed: 3.6,         // metres per second
  sprintSpeed: 6.0,
  swimSpeed: 2.6,
  // --- computer soldiers ---
  baseRush: 4,            // Orangutans start in their base and run this many times faster until they are near the fight
  enemyAim: 1.6,          // bigger = enemies miss you more, smaller = deadlier
  enemyWild: 1.5,         // how much wider their first shots at you go...
  enemyLearn: 2.5,        // ...and how many seconds until they have found their aim
  enemyLead: .35,         // how well they aim ahead of you when you run (0 = not at all, 1 = perfectly)
  enemyDamage: .7,        // how much of a computer soldier's bullet hurts you (1 = all of it)
  enemyHeadshot: 25,      // and what one of their headshots takes
  // computer soldiers against each other [gorillas, orangutans]: keeps the score moving and the match close
  botVsBotDamage: [60, 15], // bigger = more hurt per hit
  vehicles: { // things you can drive. speed = metres a second, turn = how quickly it turns, rate = shots a second, blast = size of the boom, armor = how much of each hit gets through to you
    tank: { health: 1000, speed: 8,  turn: 1.1, turret: 1.7, rate: .6, damage: 100, shell: 100, blast: 5.5, armor: .2 },
    jeep: { health: 350, speed: 14, turn: 1.9, turret: 6, rate: 10, damage: 15, shell: 170, blast: 0, armor: .6 },
    truck: { health: 600, speed: 10, turn: 1.2, turret: 6, rate: 1, damage: 0, shell: 1, blast: 0, armor: .5, call: 45 }, // call = how far away your team hears the horn and comes running
    heli: { health: 400, speed: 17, turn: 1.6, climb: 7,    rate: 11, damage: 15,  shell: 150, blast: 0,   armor: .4, top: 80 },
    jet:  { health: 400, speed: 42, turn: 1.2, climb: 9,    push: 14, rate: 1.6, damage: 100, shell: 130, blast: 5, armor: .4, top: 80 },
    crash: { heli: 7, jet: 11, back: 12 }, // fly into something faster than this (metres a second) and it explodes; back = seconds until a new one stands at the base
    boomTimes: 4, bulletOnTank: .15, botBullet: .35, // rockets and shells hurt a vehicle 4 times as much as a soldier; bullets do little to a tank; computer soldiers do less
    homeAfter: 60, // seconds until one that you left far away is back at the base
  },
  townAim: { base: [1.1, .6], wild: [1, .8] }, // the same inside the Orangutan base: [Gorillas, Orangutans]; a new map gets its own line here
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
    knife:    { name: 'Knife',          mag: Infinity, rate: 2.4, auto: false, damage: 50, speed: 0, spread: 0, kick: 0, reload: 0, reach: 1.7, about: 'Swing it! Two hits win. Never runs out.' },
    mg:       { name: 'Machine gun',    mag: Infinity, rate: 12, auto: true, damage: 15, speed: 240, spread: 0.007, kick: 0.004, reload: 0 },
  },
};
