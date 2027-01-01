// Remembers what the game was doing when something went wrong, and which version this is. Everything stays on this device: nothing is ever sent.
const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').slice(0, n), two = n => String(n).padStart(2, '0');
export function makeBox(store, where, canvas, loop) { // where() = { map, mode, rat, skin, xr, friend, paused, page, geo, tex, prog }; loop() = start the picture again
  const V = window.GAME?.v || 0, ua = navigator.userAgent, set = /Quest (3S|Pro|\d)/.exec(ua), device = set ? 'Quest ' + set[1] : /OculusBrowser/.test(ua) ? 'Quest' : 'Computer', w = () => { try { return where(); } catch { return {}; } };
  const was = store.get('box', null); let last = store.get('oops', null), count = 0, beat = performance.now(), frames = 0, stuck = false, lost = false, redraw = () => {};
  const keep = (kind, msg, n = 0) => { const o = { kind, msg: clip(msg, 300), t: Date.now(), v: V, device, n, ...w() }; last = o; store.set('oops', o); };
  // no goodbye last time: the browser closed by itself, or somebody took the headset's browser away
  if (was?.open && Date.now() - was.t < 6048e5 && !(last && last.t > was.t - 8000)) { last = { ...was, kind: 'gone', msg: '' }; store.set('oops', last); }
  const S = { version: V, device, newer: false, get last() { return last; },
    err(e) { if (lost || count++ > 30 || last && last.kind === 'error' && Date.now() - last.t < 9000) return; /* the first mistake tells the most */ const at = /([\w-]+\.js)[^:)]*:(\d+)(?::(\d+))?/.exec(String(e?.stack || '').split('\n').slice(1).join('\n') || ''); keep('error', (e?.message || e) + (at ? ' (' + at[1] + ' ' + at[2] + (at[3] ? ':' + at[3] : '') + ')' : ''), count); },
    frame() { beat = performance.now(); frames++; }, onNew(f) { redraw = f; },
    // for the page in Settings
    rows() { const o = last; if (!o) return [['Nothing went wrong', '']]; const d = new Date(o.t), m = o.msg || 'No message was left'; return [['What', { error: 'A mistake in the game', stuck: 'The picture stood still', memory: 'Out of picture memory', gone: 'It closed by itself' }[o.kind] || o.kind], ['When', `${d.getMonth() + 1}/${d.getDate()} at ${d.getHours()}:${two(d.getMinutes())}`], ['Where', clip([o.map, o.mode, o.rat && 'I was the monster', o.friend && 'with a friend', o.paused && 'menu open' + (o.page ? ' (' + o.page + ')' : '')].filter(Boolean).join(', '), 60)], ['Skin', o.skin || 'plain ape'], ['On', o.device + (o.xr ? ', headset on' : ', no headset')], ['Version', String(o.v || '?')], ['Memory', `${o.geo ?? '?'} / ${o.tex ?? '?'} / ${o.prog ?? '?'}`], ...m.match(/.{1,30}(\s|$)|.{1,30}/g).slice(0, 7).map((s, i) => [i ? '' : 'Message', s.trim()])]; },
    clear() { last = null; store.set('oops', null); } };
  const ce = console.error; console.error = (...a) => { ce.apply(console, a); if (a[0] instanceof Error) S.err(a[0]); };
  addEventListener('error', e => { if (e.message) S.err(e.error || e.message); }); addEventListener('unhandledrejection', e => S.err(e.reason));
  const live = open => store.set('box', { open, t: Date.now(), v: V, device, ...w() }); addEventListener('pagehide', () => live(false)); addEventListener('pageshow', () => live(true)); document.addEventListener('visibilitychange', () => live(document.visibilityState === 'visible'));
  canvas.addEventListener('webglcontextlost', () => { lost = true; keep('memory', 'The graphics chip stopped (context lost)'); const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;text-align:center;background:#14170f;color:#ffd36a;font:600 26px/1.5 Saira,Arial,sans-serif;padding:24px'; d.textContent = 'The game ran out of memory. Please reload the page.'; const b = document.createElement('button'); b.textContent = 'Reload'; b.style.cssText = 'display:block;margin:20px auto 0;font:inherit;padding:10px 28px'; b.onclick = () => location.reload(); const k = document.createElement('div'); k.append(...d.childNodes, b); d.append(k); document.body.append(d); });
  setInterval(() => { const on = document.visibilityState === 'visible'; if (on) live(true);
    // no new picture for 5 seconds while the headset is on: write it down and start the picture again
    const x = w(); if (x.xr && x.seen && frames && performance.now() - beat > 5000) { if (!stuck) { stuck = true; if (!last || Date.now() - last.t > 9000) keep('stuck', 'No new picture for 5 seconds'); } try { loop(); } catch {} } else if (performance.now() - beat < 1000) stuck = false; }, 3000);
  // is there a newer game than the one that is running? (a page that stays open never gets new files by itself)
  const look = () => fetch('version.json?' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => { if (d?.v && V && d.v > V && !S.newer) { S.newer = true; redraw(); } }).catch(() => {}); if (V) { setInterval(look, 120000); addEventListener('focus', look); }
  return S;
}
