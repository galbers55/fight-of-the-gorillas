// Buying monsters with mine XP and Monk Money, and picking the one you play as. WHO becomes the monster stays random; this only decides which monster you are when it is you.
import { BEASTS } from './beasts.js';
import { ORDER } from './monsters.js';
import { FINISH } from './finish.js';
import { KIND } from './powers.js';
import { toCanvas } from './monsterpics.js';
const num = n => n.toLocaleString('en-US'), FORMKEY = { banana: 'nana', duck: 'quack' }; // the makers' two skins have other names inside the game
export const ROW = [...ORDER, 'rat']; // best to worst
export function makeGrind({ shop, C, maker, audio, save = () => {}, redraw = () => {}, finish }) { // maker() = is this one of the two makers? finish(key) = a new finisher for a show
  const B = shop.bank, K = C.modes.monster.kinds; B.monsters = Array.isArray(B.monsters) ? B.monsters.filter(k => K[k]) : []; if (!(B.mineXp >= 0)) B.mineXp = 0; let sel = null, note = '';
  const S = { row: ROW, title: k => k === 'rat' ? 'Robot Rat' : BEASTS[k]?.name || k,
    price: k => K[k]?.price ? [...K[k].price] : [0, 0], does: k => KIND[k]?.does || '',
    all: () => maker() || !!shop.dev || !!shop.allMonsters, // the makers and the friend with their code own every monster
    owned: () => ['rat', ...(S.all() ? ORDER : B.monsters), ...(maker() ? ['banana', 'duck'] : [])], owns: k => S.owned().includes(k),
    get xp() { return B.mineXp || 0; }, get picked() { return S.owns(B.monster) ? B.monster : 'rat'; },
    // what still is missing: { xp, coins }, or null when you can buy it now
    missing(k) { const [x, c] = S.price(k), m = { xp: Math.max(0, x - S.xp), coins: Math.max(0, c - B.money) }; return m.xp || m.coins ? m : null; },
    pick(k) { if (!S.owns(k)) return false; B.monster = k; shop.keep(); audio.click(700, 0, .4); redraw(); return true; },
    buy(k) { if (S.owns(k) || !K[k]?.price || S.missing(k)) return false; B.money -= S.price(k)[1]; B.monsters.push(k); B.monster = k; shop.keep(); audio.coin(3); audio.levelUp(true); redraw(); return true; }, // XP is a level you have to reach, only the coins are spent
    form: () => FORMKEY[S.picked] || S.picked, finisher: k => finish(FORMKEY[k] || k),
    // the page in the menu
    page(back) { const k = sel && (S.owns(sel) || K[sel]) ? sel : S.picked, own = S.owns(k), m = S.missing(k), p = S.price(k), go = f => () => { note = ''; f(); redraw(); }; return { title: 'Monsters', sub: S.all() ? `Every monster is yours! ${S.title(k)}: ${S.does(k) || 'its own way of catching'}` : `${num(S.xp)} XP from the mine and ${num(B.money)} Monk Money. ${S.title(k)}: ${S.does(k) || 'saws and cheese'}`, rows: [{ tiles: [...ROW, ...(maker() ? ['banana', 'duck'] : [])].map(q => ({ t: S.title(q), pic: toCanvas(q, redraw), note: S.picked === q ? 'You play as this' : S.owns(q) ? 'Yours' : `${num(S.price(q)[1])} + ${num(S.price(q)[0])} XP`, coin: !S.owns(q), on: k === q, f: go(() => { sel = q; }) })) },
      own ? { t: S.picked === k ? `You play as the ${S.title(k)}` : `Play as the ${S.title(k)}`, big: true, dim: S.picked === k, f: () => S.pick(k) } : m ? { t: m.xp ? `Mine ${num(m.xp)} more XP first` : `You need ${num(m.coins)} more Monk Money`, big: true, dim: true, f: () => audio.click(400) } : { t: `Buy the ${S.title(k)} for ${num(p[1])}`, big: true, f: () => S.buy(k) }, { t: 'Back', f: () => { sel = null; back(); } }] }; } };
  return S;
}
