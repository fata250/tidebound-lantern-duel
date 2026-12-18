// The Keeper: a readable opponent. It announces its plan, plays its biggest affordable
// cards, removes your strongest threat when it can, and trades only when the trade favours it.
import { byId } from "./cards.js";
import { atkOf, guardsOf, playBlock } from "./state.js";

export function keeperPlan(g) {
  const foe = g.foe;
  const playable = foe.hand.map((id, i) => ({ id, i, card: byId(id) }))
    .filter((x) => !playBlock(g, "foe", x.i))
    .sort((a, b) => b.card.cost - a.card.cost);
  if (!playable.length) return "The Keeper waits, lantern dim…";
  const names = playable.slice(0, 2).map((x) => x.card.name).join(" + ");
  return `The Keeper plans: ${names}`;
}

// One step at a time so the UI can animate each: returns an action or null when done.
// action = {do:"play", index} | {do:"attack", uid, target}
export function keeperStep(g) {
  const foe = g.foe, you = g.you;
  // 1) Play cards: creatures first (biggest), then useful spells.
  const options = foe.hand.map((id, i) => ({ i, card: byId(id) }))
    .filter((x) => !playBlock(g, "foe", x.i));
  const creature = options.filter((x) => x.card.kind === "creature")
    .sort((a, b) => b.card.cost - a.card.cost)[0];
  if (creature) return { do: "play", index: creature.i };
  const spell = options.find((x) => x.card.kind === "spell" && spellWorthIt(g, x.card));
  if (spell) return { do: "play", index: spell.i };

  // 2) Attack with each ready creature.
  const ready = foe.board.filter((c) => c.ready && atkOf(g, "foe", c) > 0);
  if (!ready.length) return null;
  const a = ready.sort((x, y) => atkOf(g, "foe", y) - atkOf(g, "foe", x))[0];
  const power = atkOf(g, "foe", a);
  const guards = guardsOf(g, "you");
  const pool = guards.length ? guards : you.board;
  // Lethal? Take the lantern.
  if (!guards.length && power >= you.life) return { do: "attack", uid: a.uid, target: "face" };
  // Favourable trade: kill something at least as strong without dying, or kill a guard.
  const trade = pool.filter((d) => d.hp <= power && (atkOf(g, "you", d) < a.hp || d.kw.includes("guard")))
    .sort((x, y) => atkOf(g, "you", y) - atkOf(g, "you", x))[0];
  if (trade) return { do: "attack", uid: a.uid, target: trade.uid };
  if (guards.length) {
    const weakest = [...guards].sort((x, y) => x.hp - y.hp)[0];
    return { do: "attack", uid: a.uid, target: weakest.uid };
  }
  // Otherwise pressure the lantern — unless you are far ahead on board, then chump-block value.
  return { do: "attack", uid: a.uid, target: "face" };
}

function spellWorthIt(g, card) {
  if (card.fx === "damage" || card.fx === "wave") return g.you.board.length > 0 || card.fx === "damage";
  if (card.fx === "heal") return g.foe.life <= 14;
  if (card.fx === "buff") return g.foe.board.some((c) => c.ready);
  return true; // draw / energy always fine
}
