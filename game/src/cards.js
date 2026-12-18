// The card pool: four suits (tides), told apart by colour AND shape, never text alone.
// Ember = triangle/red, Tide = droplet/blue, Grove = leaf/green, Gloom = moon/violet.
export const SUITS = {
  ember: { name: "Ember", glyph: "▲", color: "#ff6b4a", deep: "#7a2413" },
  tide:  { name: "Tide",  glyph: "◆", color: "#3ec6e0", deep: "#0d4a5e" },
  grove: { name: "Grove", glyph: "●", color: "#7ed957", deep: "#2c5e1e" },
  gloom: { name: "Gloom", glyph: "☾", color: "#b78bff", deep: "#3d2470" },
};

// kind: creature (atk/hp) or spell. Keywords: guard, swift, drain, spark (damage on play).
export const CARDS = [
  { id:"cinder-imp",    name:"Cinder Imp",    suit:"ember", cost:1, kind:"creature", atk:2, hp:1, kw:["swift"],        art:"imp",    text:"Swift. Strikes the turn it lands." },
  { id:"lantern-fox",   name:"Lantern Fox",   suit:"ember", cost:2, kind:"creature", atk:3, hp:2, kw:[],               art:"fox",    text:"Its tail lights the way home." },
  { id:"forge-turtle",  name:"Forge Turtle",  suit:"ember", cost:3, kind:"creature", atk:2, hp:5, kw:["guard"],        art:"turtle", text:"Guard. Enemies must face it first." },
  { id:"ember-drake",   name:"Ember Drake",   suit:"ember", cost:5, kind:"creature", atk:6, hp:5, kw:["spark"],        art:"drake",  text:"Spark 2: burns any foe for 2 on arrival." },
  { id:"tide-sprite",   name:"Tide Sprite",   suit:"tide",  cost:1, kind:"creature", atk:1, hp:2, kw:["drain"],        art:"sprite", text:"Drain. Its bite mends you." },
  { id:"reef-knight",   name:"Reef Knight",   suit:"tide",  cost:3, kind:"creature", atk:3, hp:4, kw:["guard"],        art:"knight", text:"Guard. A wall of living coral." },
  { id:"storm-eel",     name:"Storm Eel",     suit:"tide",  cost:4, kind:"creature", atk:5, hp:3, kw:["swift"],        art:"eel",    text:"Swift. Lightning in a ribbon." },
  { id:"abyss-whale",   name:"Abyss Whale",   suit:"tide",  cost:6, kind:"creature", atk:7, hp:8, kw:[],               art:"whale",  text:"The deep itself, surfacing." },
  { id:"moss-sprout",   name:"Moss Sprout",   suit:"grove", cost:1, kind:"creature", atk:1, hp:3, kw:[],               art:"sprout", text:"Small, patient, inevitable." },
  { id:"thorn-stag",    name:"Thorn Stag",    suit:"grove", cost:4, kind:"creature", atk:4, hp:5, kw:["drain"],        art:"stag",   text:"Drain. Antlers drink the dawn." },
  { id:"elder-oak",     name:"Elder Oak",     suit:"grove", cost:6, kind:"creature", atk:4, hp:10,kw:["guard"],        art:"oak",    text:"Guard. Older than the harbour." },
  { id:"gloom-bat",     name:"Gloom Bat",     suit:"gloom", cost:2, kind:"creature", atk:3, hp:2, kw:["swift","drain"],art:"bat",    text:"Swift + Drain. A sip of night." },
  { id:"moon-witch",    name:"Moon Witch",    suit:"gloom", cost:4, kind:"creature", atk:4, hp:4, kw:["spark"],        art:"witch",  text:"Spark 2: hexes any foe for 2 on arrival." },
  { id:"night-reaper",  name:"Night Reaper",  suit:"gloom", cost:5, kind:"creature", atk:6, hp:4, kw:["drain"],        art:"reaper", text:"Drain. It harvests lamplight." },
  { id:"flare",         name:"Flare Shot",    suit:"ember", cost:2, kind:"spell", fx:"damage", n:3, art:"flare",  text:"Deal 3 damage to any foe." },
  { id:"second-wind",   name:"Second Wind",   suit:"grove", cost:2, kind:"spell", fx:"heal",   n:5, art:"wind",   text:"Restore 5 life to your lantern." },
  { id:"deep-current",  name:"Deep Current",  suit:"tide",  cost:3, kind:"spell", fx:"draw",   n:2, art:"current",text:"Draw 2 cards from the tide." },
  { id:"moonlit-surge", name:"Moonlit Surge", suit:"gloom", cost:3, kind:"spell", fx:"buff",   n:2, art:"surge",  text:"Your creatures gain +2 attack this turn." },
  { id:"kindle",        name:"Kindle",        suit:"ember", cost:1, kind:"spell", fx:"energy", n:2, art:"kindle", text:"Gain 2 lanterns this turn only." },
  { id:"tidal-wave",    name:"Tidal Wave",    suit:"tide",  cost:5, kind:"spell", fx:"wave",   n:2, art:"wave",   text:"Deal 2 damage to every enemy creature." },
];

export const byId = (id) => CARDS.find((c) => c.id === id);

// A 26-card deck: every card once, plus a second copy of the cheap, lively ones.
export function buildDeck(rng) {
  const ids = CARDS.map((c) => c.id);
  const extra = CARDS.filter((c) => c.cost <= 3).map((c) => c.id).slice(0, 6);
  const deck = [...ids, ...extra];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
