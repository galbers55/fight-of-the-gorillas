// Small pictures of the monsters for the menu (tex/monster_*.jpg), loaded the first time the page opens.
const pics = {};
export function toCanvas(k, done) { if (pics[k]) return pics[k]; const c = pics[k] = document.createElement('canvas'); c.width = 400; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#3c4034'; x.fillRect(0, 0, 400, 150); const i = new Image(); i.onload = () => { x.drawImage(i, 0, 0, 400, 150); done(); }; i.src = `./tex/monster_${k}.jpg`; return c; }
