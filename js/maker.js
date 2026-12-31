// Who made this game? Only somebody who knows the secret maker code. The code itself is not in here: LOCK holds a key that only the right code can open.
// In a room the other device sends a random question, and only a real maker's key can sign the answer, so changing your own copy of the game does not fool your friend's game.
const LOCK = {
  salt: 'eK8nO3YLMpZw/6dcassA6A==',
  iv: 'dqDYAEmirdFkFm4f',
  box: 'D0B3hbUhvLmZsBpNPBgiX+2qBGawWUEsWrdUntkqu/WNH3vfgES1Kak9mSiFY086v9K2uURrdoA8Dyl4bDn+8ASvLpn3Iqq+wcZWchychFh1oS1r/nXv6gkO3D2LvfS/R+d7/JJ5cdd9A2/4JbBfvNMpnQa2es1WVRo5JxHKcXJHjY7SceVke43Zh32j7V0B6g3bNWPkdTtMPQ==',
  pub: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEdS5wugExNf8lAKu9vsoC00Rm4m1VVtLqTm/iZGPKs4X6IwPISHSvNZuvCRD5NLO/ya41wVJz/6fPOzeByZlaEw=='
};
const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), txt = s => new TextEncoder().encode(s), S = globalThis.crypto?.subtle, EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
let key = null; const load = async raw => { key = await S.importKey('pkcs8', raw, EC, false, ['sign']); };
// The laser gun has its own secret code. Only a scrambled fingerprint of that code is in here.
const LASER = { salt: 'VkmTlxBHB51IRKKDEcr4qg==', print: 'oZ2QwsbEf53N4wqoG6PnhxXMAlXrU6UCuB5N09ZoPPY=' }, okLaser = async bits => b64(await S.digest('SHA-256', bits)) === LASER.print;
export const laserKey = { async open(code) { try { const bits = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un(LASER.salt), iterations: 400000 }, await S.importKey('raw', txt(code), 'PBKDF2', false, ['deriveBits']), 256); return await okLaser(bits) ? b64(bits) : null; } catch { return null; } }, async restore(saved) { try { return !!saved && await okLaser(un(saved)); } catch { return false; } } };
export const maker = { len: 10, get on() { return !!key; },
  async open(code) { try { const k = await S.importKey('raw', txt(code), 'PBKDF2', false, ['deriveKey']), aes = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un(LOCK.salt), iterations: 400000 }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']), raw = await S.decrypt({ name: 'AES-GCM', iv: un(LOCK.iv) }, aes, un(LOCK.box)); await load(raw); return b64(raw); } catch { return null; } },
  async restore(saved) { try { if (!saved) return false; await load(un(saved)); const m = 'check'; if (await maker.verify(m, await maker.sign(m))) return true; } catch {} key = null; return false; },
  question: () => b64(crypto.getRandomValues(new Uint8Array(18))), sign: async m => key ? b64(await S.sign(SIG, key, txt(m))) : '',
  async verify(m, sig) { try { return await S.verify(SIG, await S.importKey('spki', un(LOCK.pub), EC, false, ['verify']), un(sig), txt(m)); } catch { return false; } } };
