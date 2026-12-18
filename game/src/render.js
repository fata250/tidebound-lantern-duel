// Rendering: builds the table as DOM so cards stay crisp at any size and in screenshots.
// Card art is original inline SVG silhouettes, one per creature, drawn from shapes.
import { SUITS, byId } from "./cards.js";
import { atkOf } from "./state.js";

const ART = {
  imp:    '<circle cx="50" cy="42" r="17"/><path d="M36 32 L26 14 L44 26 Z"/><path d="M64 32 L74 14 L56 26 Z"/><circle cx="43" cy="42" r="3" fill="#141021"/><circle cx="57" cy="42" r="3" fill="#141021"/><path d="M40 54 Q50 62 60 54" stroke="#141021" stroke-width="3" fill="none"/>',
  fox:    '<path d="M28 78 L36 34 L50 52 L64 34 L72 78 Q50 90 28 78Z"/><path d="M36 34 L30 16 L46 28Z"/><path d="M64 34 L70 16 L54 28Z"/><circle cx="42" cy="58" r="3" fill="#141021"/><circle cx="58" cy="58" r="3" fill="#141021"/><path d="M46 70 L54 70 L50 76Z" fill="#141021"/>',
  turtle: '<ellipse cx="50" cy="58" rx="30" ry="20"/><path d="M28 52 Q50 30 72 52 Q50 44 28 52Z" fill="#141021" opacity=".35"/><circle cx="84" cy="52" r="8"/><path d="M32 76 L26 86 M68 76 L74 86" stroke-width="6" stroke-linecap="round"/>',
  drake:  '<path d="M30 82 Q26 46 52 34 L78 22 L70 40 Q88 48 80 70 Q60 88 30 82Z"/><path d="M44 44 L18 26 L30 54Z"/><circle cx="66" cy="38" r="3.5" fill="#141021"/><path d="M74 30 L86 34 L74 40Z" fill="#ffd166"/>',
  sprite: '<circle cx="50" cy="40" r="14"/><path d="M38 52 Q50 88 62 52 Q50 62 38 52Z"/><path d="M36 38 Q14 26 20 48 Q30 52 38 46Z" opacity=".7"/><path d="M64 38 Q86 26 80 48 Q70 52 62 46Z" opacity=".7"/><circle cx="45" cy="40" r="2.6" fill="#141021"/><circle cx="55" cy="40" r="2.6" fill="#141021"/>',
  knight: '<path d="M34 84 L34 40 Q50 22 66 40 L66 84Z"/><path d="M34 52 L66 52" stroke="#141021" stroke-width="4"/><circle cx="50" cy="40" r="5" fill="#141021"/><path d="M74 30 L80 30 L80 66 L74 66Z"/><path d="M24 44 L30 44 L30 78 Q24 70 24 44Z"/>',
  eel:    '<path d="M16 66 Q36 30 56 56 Q72 76 88 40" stroke-width="11" fill="none" stroke-linecap="round"/><circle cx="86" cy="38" r="8"/><path d="M50 30 L42 14 L60 22 L54 8 L68 24" fill="#ffd166"/>',
  whale:  '<path d="M14 58 Q30 34 62 38 Q86 42 88 56 Q70 78 40 74 Q18 70 14 58Z"/><path d="M84 50 L96 34 L94 58Z"/><circle cx="30" cy="54" r="3" fill="#141021"/><path d="M44 74 Q50 84 60 74Z"/>',
  sprout: '<path d="M50 86 L50 54" stroke-width="7" stroke-linecap="round"/><path d="M50 56 Q26 58 22 34 Q46 32 50 56Z"/><path d="M50 50 Q74 52 78 28 Q54 26 50 50Z" opacity=".75"/><ellipse cx="50" cy="88" rx="20" ry="5" opacity=".5"/>',
  stag:   '<ellipse cx="48" cy="64" rx="24" ry="15"/><circle cx="74" cy="46" r="10"/><path d="M70 38 L58 16 M70 38 L80 14 M62 28 L50 24 M76 26 L88 20" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M34 76 L32 90 M62 76 L64 90" stroke-width="6" stroke-linecap="round"/>',
  oak:    '<path d="M44 90 L47 58 L53 58 L56 90Z"/><circle cx="50" cy="38" r="24"/><circle cx="30" cy="50" r="14" opacity=".8"/><circle cx="70" cy="50" r="14" opacity=".8"/><circle cx="43" cy="40" r="2.6" fill="#141021"/><circle cx="57" cy="40" r="2.6" fill="#141021"/>',
  bat:    '<circle cx="50" cy="50" r="13"/><path d="M38 46 Q12 30 10 56 Q22 52 24 64 Q34 58 40 60Z"/><path d="M62 46 Q88 30 90 56 Q78 52 76 64 Q66 58 60 60Z"/><path d="M42 40 L38 28 L48 36Z"/><path d="M58 40 L62 28 L52 36Z"/><circle cx="45" cy="50" r="2.6" fill="#141021"/><circle cx="55" cy="50" r="2.6" fill="#141021"/>',
  witch:  '<path d="M50 12 L66 48 L34 48Z"/><ellipse cx="50" cy="50" rx="26" ry="6"/><circle cx="50" cy="62" r="11"/><path d="M36 88 Q50 70 64 88Z"/><circle cx="46" cy="62" r="2.4" fill="#141021"/><circle cx="54" cy="62" r="2.4" fill="#141021"/>',
  reaper: '<path d="M34 88 Q30 40 50 26 Q70 40 66 88 Q58 80 50 88 Q42 80 34 88Z"/><circle cx="50" cy="46" r="11" fill="#141021"/><circle cx="45" cy="46" r="2.6" fill="#b78bff"/><circle cx="55" cy="46" r="2.6" fill="#b78bff"/><path d="M72 20 Q88 34 84 54" stroke-width="5" fill="none" stroke-linecap="round"/>',
  flare:  '<path d="M50 10 L58 40 L88 34 L62 52 L78 80 L50 62 L24 82 L38 52 L12 36 L42 40Z"/>',
  wind:   '<path d="M14 40 Q50 22 78 40 Q88 50 76 58 Q64 64 60 52" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M10 66 Q44 52 72 64" stroke-width="8" fill="none" stroke-linecap="round" opacity=".65"/>',
  current:'<path d="M12 34 Q32 20 50 34 Q68 48 88 34" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M12 58 Q32 44 50 58 Q68 72 88 58" stroke-width="8" fill="none" stroke-linecap="round" opacity=".65"/><path d="M12 80 Q32 68 50 80 Q68 90 88 80" stroke-width="8" fill="none" stroke-linecap="round" opacity=".4"/>',
  surge:  '<path d="M62 14 A34 34 0 1 0 62 86 A27 27 0 1 1 62 14Z"/>',
  kindle: '<path d="M50 12 Q72 40 64 62 Q58 80 50 84 Q42 80 36 62 Q28 40 50 12Z"/><path d="M50 44 Q60 58 54 70 Q50 76 46 70 Q40 58 50 44Z" fill="#ffd166"/>',
  wave:   '<path d="M8 78 Q20 40 52 34 Q84 30 88 54 Q80 46 70 54 Q84 62 78 78Z"/><path d="M8 86 Q30 78 50 86 Q70 92 92 86" stroke-width="6" fill="none" stroke-linecap="round"/>',
};
export const artSvg = (card) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${SUITS[card.suit].color}" stroke="${SUITS[card.suit].color}">${ART[card.art] || ART.flare}</g></svg>`;

const el = (tag, cls, html = "") => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
export const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function cardEl(card, opts = {}) {
  const suit = SUITS[card.suit];
  const e = el("button", `card suit-${card.suit} ${opts.cls || ""}`);
  e.style.setProperty("--suit", suit.color); e.style.setProperty("--deep", suit.deep);
  e.disabled = !!opts.disabled;
  e.setAttribute("aria-label", `${card.name}, cost ${card.cost}, ${card.text}`);
  const stats = card.kind === "creature"
    ? `<span class="stat atk" title="Attack">⚔ ${opts.atk ?? card.atk}</span><span class="stat hp ${opts.hurt ? "hurt" : ""}" title="Health">♥ ${opts.hp ?? card.hp}</span>`
    : `<span class="stat spell">✦ SPELL</span>`;
  e.innerHTML = `
    <span class="cost" title="Lantern cost">${card.cost}</span>
    <span class="suit-glyph" title="${suit.name}">${suit.glyph}</span>
    <span class="art">${artSvg(card)}</span>
    <span class="cname">${esc(card.name)}</span>
    <span class="ctext">${esc(card.text)}</span>
    <span class="stats">${stats}</span>
    ${opts.badge ? `<span class="badge">${opts.badge}</span>` : ""}`;
  if (opts.onClick) e.addEventListener("click", opts.onClick);
  return e;
}

export function creatureEl(g, who, c, opts = {}) {
  const card = byId(c.id);
  const e = cardEl(card, { ...opts, atk: atkOf(g, who, c), hp: c.hp, hurt: c.hp < c.maxHp,
    badge: c.kw.includes("guard") ? "🛡 GUARD" : c.kw.includes("swift") ? "⚡ SWIFT" : c.kw.includes("drain") ? "🩸 DRAIN" : "" });
  e.classList.add("creature");
  if (who === "you" && c.ready && g.phase === "play") e.classList.add("ready");
  if (who === "you" && !c.ready) e.classList.add("spent");
  e.dataset.uid = c.uid;
  return e;
}

export function lanterns(s) {
  let pips = "";
  for (let i = 0; i < Math.max(s.maxLanterns, s.lanterns); i++)
    pips += `<span class="pip ${i < s.lanterns ? "lit" : ""}">🏮</span>`;
  return `<span class="lanterns" title="Lanterns (energy)">${pips || '<span class="pip dim">🏮</span>'}<b>${s.lanterns}/${s.maxLanterns}</b></span>`;
}

export function heroEl(g, who, opts = {}) {
  const s = g[who];
  const e = el("div", `hero ${who} ${opts.targetable ? "targetable" : ""} ${opts.cls || ""}`);
  e.innerHTML = `
    <span class="hero-face">${who === "foe" ? "🦉" : "🧭"}</span>
    <span class="hero-meta"><b>${esc(s.name)}</b>
      <span class="life" title="Lantern life">♥ ${s.life}<small>/${s.maxLife}</small></span>
      <span class="deck" title="Cards left">🂠 ${s.deck.length}</span></span>
    ${lanterns(s)}`;
  if (opts.onClick) { e.addEventListener("click", opts.onClick); e.setAttribute("role", "button"); }
  return e;
}
