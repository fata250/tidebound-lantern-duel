// Controller: wires rules (state.js), the Keeper (ai.js) and rendering (render.js).
// Mouse: click a hand card to play it, click a ready creature then a target to attack.
// Keyboard: 1-8 play a card, Enter/Space ends the turn, Esc cancels, M mutes.
import { byId } from "./cards.js";
import { newGame, startTurn, playCard, attack, playBlock, guardsOf, log } from "./state.js";
import { keeperPlan, keeperStep } from "./ai.js";
import { cardEl, creatureEl, heroEl, esc } from "./render.js";
import { sfx, toggleMute, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let g = newGame(params.has("seed") ? Number(params.get("seed")) : undefined);
let selected = null;      // uid of your creature chosen to attack
let aiming = null;        // hand index of a targeted card waiting for a target
let banner = "";

function fx(events) {
  for (const e of events || []) {
    if (e.type === "play") sfx.play();
    if (e.type === "summon") sfx.summon();
    if (e.type === "hit") sfx.hit();
    if (e.type === "face") sfx.face();
    if (e.type === "death") sfx.death();
    if (e.type === "heal") sfx.heal();
    const node = e.uid && document.querySelector(`[data-uid="${e.uid}"]`);
    if (node && (e.type === "hit" || e.type === "death")) node.classList.add("shake");
  }
  if (g.winner === "you") sfx.win();
  if (g.winner === "foe") sfx.lose();
}

function render() {
  $("turn").textContent = g.phase === "over" ? "Duel over"
    : `Turn ${g.turn} — ${g.phase === "play" ? "your move" : "the Keeper moves"}`;
  $("banner").textContent = banner;
  $("log").innerHTML = g.log.map((m) => `<div>${esc(m)}</div>`).join("");
  $("mute").textContent = isMuted() ? "🔇" : "🔊";

  const foeGuards = guardsOf(g, "foe");
  const canTargetFace = selected !== null && foeGuards.length === 0;
  $("foe-hero").replaceChildren(heroEl(g, "foe", {
    targetable: canTargetFace || aiming !== null,
    onClick: () => { if (aiming !== null) castAimed(null); else if (canTargetFace) doAttack("face"); },
  }));
  $("you-hero").replaceChildren(heroEl(g, "you"));

  $("foe-hand").replaceChildren(...g.foe.hand.map(() => {
    const b = document.createElement("span"); b.className = "cardback"; b.textContent = "🏮"; return b;
  }));

  $("foe-board").replaceChildren(...g.foe.board.map((c) => creatureEl(g, "foe", c, {
    cls: (selected !== null || aiming !== null) ? "targetable" : "",
    onClick: () => { if (aiming !== null) castAimed(c.uid); else if (selected !== null) doAttack(c.uid); },
  })));
  if (!g.foe.board.length) $("foe-board").innerHTML = '<span class="empty">— no creatures —</span>';

  $("you-board").replaceChildren(...g.you.board.map((c) => creatureEl(g, "you", c, {
    cls: selected === c.uid ? "selected" : "",
    onClick: () => {
      if (g.phase !== "play") return;
      selected = selected === c.uid ? null : (c.ready ? c.uid : selected);
      banner = c.ready ? `${byId(c.id).name} ready — pick a target${foeGuards.length ? " (a Guard blocks the lantern!)" : " or the Keeper's lantern"}.`
                       : `${byId(c.id).name} has already acted this turn.`;
      render();
    },
  })));
  if (!g.you.board.length) $("you-board").innerHTML = '<span class="empty">— play a creature from your hand —</span>';

  $("hand").replaceChildren(...g.you.hand.map((id, i) => {
    const card = byId(id), block = g.phase === "play" ? playBlock(g, "you", i) : "wait";
    return cardEl(card, {
      cls: `hand-card ${aiming === i ? "selected" : ""} ${block ? "unplayable" : "playable"}`,
      badge: `${i + 1}`,
      onClick: () => tryPlay(i),
    });
  }));

  $("end").disabled = g.phase !== "play";
  $("overlay").className = g.phase === "title" ? "show title" : g.phase === "over" ? "show over" : "";
  if (g.phase === "over") {
    document.title = g.winner === "you" ? "🏆 Tidebound — Victory!" : "🌑 Tidebound — Defeat";
    $("over-title").textContent = g.winner === "you" ? "🏆 VICTORY — the harbour lights are yours!" : "🌑 DEFEAT — your lantern goes dark…";
    $("over-sub").textContent = g.winner === "you"
      ? `The Keeper bows. You finished with ♥ ${g.you.life} on turn ${g.turn}.`
      : `The Keeper keeps the shore. It finished with ♥ ${g.foe.life} on turn ${g.turn}.`;
  }
}

function needsAim(card) {
  return (card.kind === "spell" && card.fx === "damage") || card.kw?.includes("spark");
}
function tryPlay(i) {
  if (g.phase !== "play") return;
  const card = byId(g.you.hand[i]), block = playBlock(g, "you", i);
  if (block) { banner = `${card.name} ${block}.`; render(); return; }
  if (needsAim(card) && g.foe.board.length) {
    aiming = aiming === i ? null : i; selected = null;
    banner = aiming === null ? "" : `${card.name}: click an enemy creature, or the Keeper's lantern.`;
    render(); return;
  }
  fx(playCard(g, "you", i)); banner = ""; render();
}
function castAimed(uid) { const i = aiming; aiming = null; fx(playCard(g, "you", i, uid)); banner = ""; render(); }
function doAttack(target) {
  const ev = attack(g, "you", selected, target);
  if (!ev) { banner = "A Guard must be faced first! 🛡"; render(); return; }
  selected = null; banner = ""; fx(ev); render();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function endTurn() {
  if (g.phase !== "play") return;
  selected = aiming = null; g.phase = "foe"; sfx.turn();
  banner = keeperPlan(g); render();
  await sleep(750);
  startTurn(g, "foe"); banner = keeperPlan(g); render();
  for (let step = keeperStep(g); step && !g.winner; step = keeperStep(g)) {
    await sleep(620);
    fx(step.do === "play" ? playCard(g, "foe", step.index) : attack(g, "foe", step.uid, step.target));
    render();
  }
  if (g.winner) { render(); return; }
  await sleep(450);
  g.turn++; g.phase = "play"; startTurn(g, "you"); sfx.draw();
  banner = `Turn ${g.turn}: +1 lantern, draw a card. ${keeperPlan(g)}`;
  render();
}

function start() {
  g = newGame(); g.phase = "play"; selected = aiming = null;
  startTurn(g, "you"); log(g, "The duel begins. Light every lantern!");
  banner = "Click a glowing card to play it. Creatures attack from next turn (Swift: now).";
  render();
}

// Screenshot setups (?shot=title|play|win|loss&seed=1): real game states, posed for the camera.
function pose(shot) {
  g = newGame(7); g.phase = "play"; startTurn(g, "you");
  const put = (who, id, hp) => { const c = byId(id);
    g[who].board.push({ uid: 900 + g[who].board.length + (who === "foe" ? 50 : 0), id, atk: c.atk, hp: hp ?? c.hp, maxHp: c.hp, kw: c.kw, ready: who === "you", buff: 0 }); };
  if (shot === "title") { g.phase = "title"; }
  if (shot === "play" || shot === "win" || shot === "loss") {
    g.turn = 6; g.you.life = 14; g.foe.life = 11;
    g.you.maxLanterns = 6; g.you.lanterns = 4; g.foe.maxLanterns = 6; g.foe.lanterns = 1;
    put("foe", "reef-knight"); put("foe", "gloom-bat", 1); put("foe", "moon-witch");
    put("you", "lantern-fox"); put("you", "forge-turtle", 3); put("you", "storm-eel");
    g.you.hand = ["ember-drake", "flare", "tide-sprite", "moonlit-surge", "abyss-whale"];
    g.foe.hand = ["night-reaper", "kindle", "thorn-stag"];
    log(g, "Storm Eel clashed with Gloom Bat."); log(g, "The Keeper played Moon Witch.");
    banner = "Your move: Ember Drake (5🏮) burns a foe on arrival — or Flare the Moon Witch!";
  }
  if (shot === "win") { g.phase = "over"; g.winner = "you"; g.foe.life = 0; g.you.life = 9; }
  if (shot === "loss") { g.phase = "over"; g.winner = "foe"; g.you.life = 0; g.foe.life = 6; }
  render();
}

$("start").addEventListener("click", start);
$("again").addEventListener("click", start);
$("end").addEventListener("click", endTurn);
$("mute").addEventListener("click", () => { toggleMute(); render(); });
document.addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "8") tryPlay(Number(e.key) - 1);
  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (g.phase === "title" || g.phase === "over") start(); else endTurn(); }
  else if (e.key === "Escape") { selected = aiming = null; banner = ""; render(); }
  else if (e.key.toLowerCase() === "m") { toggleMute(); render(); }
});

if (params.has("shot")) pose(params.get("shot")); else render();
