// Game state and rules: pure logic, no DOM. The renderer reads this; the AI drives the foe.
import { byId, buildDeck } from "./cards.js";

let uid = 1;
export const mulberry = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const side = (name, rng) => ({
  name, life: 20, maxLife: 20, lanterns: 0, maxLanterns: 0,
  deck: buildDeck(rng), hand: [], board: [], fatigue: 0,
});

export function newGame(seed = Date.now() % 2147483647) {
  const rng = mulberry(seed);
  const g = {
    rng, turn: 1, phase: "title", // title | play | foe | over
    you: side("You", rng), foe: side("The Keeper", rng),
    log: [], winner: null, surge: { you: 0, foe: 0 },
  };
  draw(g, "you", 4); draw(g, "foe", 4);
  return g;
}

export function log(g, msg) { g.log.unshift(msg); g.log = g.log.slice(0, 6); }

export function draw(g, who, n) {
  const s = g[who];
  for (let i = 0; i < n; i++) {
    if (!s.deck.length) { s.fatigue++; hurt(g, who, s.fatigue); log(g, `${s.name} is out of cards — fatigue ${s.fatigue}!`); continue; }
    if (s.hand.length < 8) s.hand.push(s.deck.pop());
  }
}

export function hurt(g, who, n) {
  const s = g[who]; s.life -= n;
  if (s.life <= 0 && !g.winner) { g.winner = who === "you" ? "foe" : "you"; g.phase = "over"; }
}

export function startTurn(g, who) {
  const s = g[who];
  s.maxLanterns = Math.min(8, s.maxLanterns + 1);
  s.lanterns = s.maxLanterns;
  g.surge[who] = 0;
  for (const c of s.board) { c.ready = true; c.buff = 0; }
  draw(g, who, 1);
}

export const atkOf = (g, who, c) => c.atk + (c.buff || 0) + g.surge[who];
export const guardsOf = (g, who) => g[who].board.filter((c) => c.kw.includes("guard"));

// Can `who` legally play hand[index] right now? Returns a reason string or null.
export function playBlock(g, who, index) {
  const s = g[who], card = byId(s.hand[index]);
  if (!card) return "no card";
  if (card.cost > s.lanterns) return `needs ${card.cost} lanterns`;
  if (card.kind === "creature" && s.board.length >= 5) return "board is full (5)";
  return null;
}

// Plays a card. Targeted effects (spark/damage) pick the strongest enemy creature,
// else the enemy lantern — the UI lets the player aim first via pendingTarget.
export function playCard(g, who, index, targetUid = null) {
  const s = g[who], foe = who === "you" ? "foe" : "you", card = byId(s.hand[index]);
  if (playBlock(g, who, index)) return null;
  s.hand.splice(index, 1); s.lanterns -= card.cost;
  const events = [{ type: "play", who, card: card.id }];
  if (card.kind === "creature") {
    const c = { uid: uid++, id: card.id, atk: card.atk, hp: card.hp, maxHp: card.hp,
                kw: card.kw, ready: card.kw.includes("swift"), buff: 0, born: g.turn };
    s.board.push(c); events.push({ type: "summon", who, uid: c.uid });
    if (card.kw.includes("spark")) events.push(...strike(g, foe, 2, targetUid));
    log(g, `${s.name} played ${card.name}.`);
  } else {
    log(g, `${s.name} cast ${card.name}.`);
    if (card.fx === "damage") events.push(...strike(g, foe, card.n, targetUid));
    if (card.fx === "heal") { s.life = Math.min(s.maxLife, s.life + card.n); events.push({ type: "heal", who, n: card.n }); }
    if (card.fx === "draw") draw(g, who, card.n);
    if (card.fx === "buff") { g.surge[who] += card.n; events.push({ type: "surge", who }); }
    if (card.fx === "energy") s.lanterns += card.n;
    if (card.fx === "wave") for (const c of [...g[foe].board]) events.push(...damageCreature(g, foe, c.uid, card.n));
  }
  return events;
}

// Damage aimed at `who`'s side: a chosen creature, else strongest creature, else face.
export function strike(g, who, n, targetUid = null) {
  const s = g[who];
  const target = s.board.find((c) => c.uid === targetUid)
    || [...s.board].sort((a, b) => b.atk - a.atk)[0];
  if (target) return damageCreature(g, who, target.uid, n);
  hurt(g, who, n);
  return [{ type: "face", who, n }];
}

export function damageCreature(g, who, uidTarget, n) {
  const s = g[who], c = s.board.find((x) => x.uid === uidTarget);
  if (!c) return [];
  c.hp -= n;
  const ev = [{ type: "hit", who, uid: c.uid, n }];
  if (c.hp <= 0) { s.board = s.board.filter((x) => x.uid !== c.uid); ev.push({ type: "death", who, uid: c.uid, id: c.id }); log(g, `${byId(c.id).name} shattered.`); }
  return ev;
}

// Attacker (on `who`) hits a creature uid or "face". Guard rule enforced here.
export function attack(g, who, attackerUid, targetUid) {
  const foe = who === "you" ? "foe" : "you";
  const a = g[who].board.find((c) => c.uid === attackerUid);
  if (!a || !a.ready || g.winner) return null;
  const guards = guardsOf(g, foe);
  if (guards.length && !guards.some((c) => c.uid === targetUid)) return null;
  a.ready = false;
  const power = atkOf(g, who, a), events = [{ type: "attack", who, uid: a.uid, target: targetUid }];
  if (targetUid === "face") {
    hurt(g, foe, power); events.push({ type: "face", who: foe, n: power });
    log(g, `${byId(a.id).name} struck the ${foe === "foe" ? "Keeper's" : "your"} lantern for ${power}.`);
  } else {
    const d = g[foe].board.find((c) => c.uid === targetUid);
    if (!d) return null;
    events.push(...damageCreature(g, foe, d.uid, power));
    events.push(...damageCreature(g, who, a.uid, atkOf(g, foe, d)));
    log(g, `${byId(a.id).name} clashed with ${byId(d.id).name}.`);
  }
  if (a.kw.includes("drain") && power > 0) {
    g[who].life = Math.min(g[who].maxLife, g[who].life + power);
    events.push({ type: "heal", who, n: power });
  }
  return events;
}
