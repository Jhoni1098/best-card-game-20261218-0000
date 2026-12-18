// Bonsai Barons rules engine: pure state, no DOM. The renderer and the
// screenshot staging both drive this same code, so a staged frame is a real
// position reached by real plays.
//
// A match: both gardeners have Heartwood (life) and Shield. Each round you
// spend Sap to plant cards into three groves, then the rival answers, then
// the Season Clash compares each grove: the higher canopy deals the
// difference (capped) to the other gardener. Combos add canopy before the
// clash: a Suit Chain (3+ of one suit, +4), a Ladder (3 consecutive costs,
// +4) and Harmony (all four suits present, +3). Rooted cards survive the
// clash at half power; everything else is composted. Prune (discard) once a
// round for +1 Sap. First to fell the other's Heartwood wins the match;
// win and you draft a graft card into your deck and climb the league.

import { POOL, STARTER_DECK, RIVALS, byId } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let uid = 1;
function instance(id) {
  const base = byId[id];
  return { ...base, fx: { ...base.fx }, uid: uid++, power: base.power, rooted: !!base.fx.rooted };
}

function shuffled(ids, rng) {
  const a = ids.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function gardener(life, deckIds, rng) {
  return {
    life, maxLife: life, shield: 0, sap: 0, maxSap: 3,
    deck: shuffled(deckIds, rng).map(instance),
    hand: [], discard: [], pruned: false,
  };
}

export function createMatch({ seed = 1, rivalIndex = 0, playerDeck = STARTER_DECK, playerLife = 24 } = {}) {
  const rng = makeRng(seed);
  const rival = RIVALS[rivalIndex];
  // The rival's deck leans into their favoured suit as the ladder climbs.
  const rivalDeck = STARTER_DECK.slice();
  const favored = POOL.filter(c => c.suit === rival.favor && c.rare < 2).map(c => c.id);
  for (let i = 0; i < rivalIndex * 2 && favored.length; i++) {
    rivalDeck.push(favored[Math.floor(rng() * favored.length)]);
  }
  const m = {
    rng, rivalIndex, rival,
    you: gardener(playerLife, playerDeck, rng),
    foe: gardener(rival.life, rivalDeck, rng),
    groves: [[], [], []],       // your cards per grove
    foeGroves: [[], [], []],    // rival cards per grove
    round: 1, phase: 'play',    // play | foe | clash | over
    glory: 0, log: [], events: [],
    winner: null, lastClash: null, mulliganed: false, playsThisRound: 0,
  };
  draw(m, 'you', 5); draw(m, 'foe', 5);
  // The rival sees your plantings before answering, so you open with a
  // little extra Sap and a bark shield to balance the second-move edge.
  m.you.sap = m.you.maxSap + 1; m.foe.sap = m.foe.maxSap; m.you.shield = 2;
  say(m, `${rival.name} sets down a watering can. "${rival.taunt}"`);
  say(m, 'Plant cards in the groves, then end your turn.');
  return m;
}

export function say(m, text) {
  m.log.push(text);
  if (m.log.length > 30) m.log.shift();
}

export function draw(m, who, n) {
  const g = m[who];
  for (let i = 0; i < n; i++) {
    if (g.hand.length >= 7) return;
    if (!g.deck.length) {
      if (!g.discard.length) return;
      g.deck = shuffled(g.discard.map(c => c.id), m.rng).map(instance);
      g.discard = [];
      say(m, who === 'you' ? 'You reshuffle the compost into a fresh deck.' : `${m.rival.name} reshuffles.`);
    }
    g.hand.push(g.deck.pop());
  }
}

// Canopy of one side of a grove, combos included. Returns {total, combos[]}.
export function canopy(cards) {
  let total = cards.reduce((s, c) => s + c.power, 0);
  const combos = [];
  if (cards.length >= 3) {
    const suits = {};
    for (const c of cards) suits[c.suit] = (suits[c.suit] || 0) + 1;
    for (const [suit, n] of Object.entries(suits)) {
      if (n >= 3) { total += 4; combos.push({ name: `${suit[0].toUpperCase() + suit.slice(1)} Chain`, bonus: 4 }); }
    }
    if (Object.keys(suits).length === 4) { total += 3; combos.push({ name: 'Harmony', bonus: 3 }); }
    const costs = [...new Set(cards.map(c => c.cost))].sort((a, b) => a - b);
    for (let i = 0; i + 2 < costs.length; i++) {
      if (costs[i + 1] === costs[i] + 1 && costs[i + 2] === costs[i] + 2) {
        total += 4; combos.push({ name: 'Ladder', bonus: 4 }); break;
      }
    }
  }
  return { total, combos };
}

export function groveTotals(m, i) {
  return { you: canopy(m.groves[i]), foe: canopy(m.foeGroves[i]) };
}

function applyFx(m, who, card, grove) {
  const g = m[who];
  const mine = who === 'you' ? m.groves[grove] : m.foeGroves[grove];
  const theirs = who === 'you' ? m.foeGroves[grove] : m.groves[grove];
  const fx = card.fx;
  if (fx.heal) { g.life = Math.min(g.maxLife, g.life + fx.heal); m.events.push({ t: 'heal', who, n: fx.heal }); }
  if (fx.shield) { g.shield += fx.shield; m.events.push({ t: 'shield', who, n: fx.shield }); }
  if (fx.sap) g.sap += fx.sap;
  if (fx.draw) draw(m, who, fx.draw);
  if (fx.glory && who === 'you') m.glory += fx.glory;
  if (fx.cut && theirs.length) {
    const target = theirs.reduce((a, b) => (b.power > a.power ? b : a));
    target.power = Math.max(0, target.power - fx.cut);
    say(m, `${card.name} shears ${target.name} down to ${target.power}.`);
  }
  if (fx.copy) {
    const others = mine.filter(c => c !== card);
    if (others.length) card.power = Math.max(...others.map(c => c.power)) + 1;
  }
  if (fx.graft && mine.length >= 3) card.power += fx.graft; // itself + 2 already there
  if (fx.compost) {
    const others = mine.filter(c => c !== card);
    if (others.length) {
      const weak = others.reduce((a, b) => (b.power < a.power ? b : a));
      mine.splice(mine.indexOf(weak), 1);
      g.discard.push(weak);
      g.life = Math.min(g.maxLife, g.life + 4);
      say(m, `${weak.name} is composted under the moon. +4 Heartwood.`);
    }
  }
}

// Play hand[handIndex] into a grove. Returns true if legal.
export function playCard(m, who, handIndex, grove) {
  const g = m[who];
  const card = g.hand[handIndex];
  if (!card || grove < 0 || grove > 2 || card.cost > g.sap || m.phase === 'over') return false;
  g.sap -= card.cost;
  g.hand.splice(handIndex, 1);
  (who === 'you' ? m.groves : m.foeGroves)[grove].push(card);
  applyFx(m, who, card, grove);
  m.events.push({ t: 'play', who, grove, uid: card.uid, name: card.name });
  if (who === 'you') m.playsThisRound++;
  return true;
}

// Prune: discard a card for +1 Sap, once per round.
export function prune(m, handIndex) {
  const g = m.you;
  if (g.pruned || !g.hand[handIndex] || m.phase !== 'play') return false;
  const [card] = g.hand.splice(handIndex, 1);
  g.discard.push(card);
  g.sap += 1; g.pruned = true;
  say(m, `You prune ${card.name} for +1 Sap.`);
  m.events.push({ t: 'prune', uid: card.uid });
  return true;
}

export function mulligan(m) {
  if (m.mulliganed || m.round !== 1 || m.playsThisRound > 0) return false;
  m.you.deck.push(...m.you.hand);
  m.you.hand = [];
  m.you.deck = shuffled(m.you.deck.map(c => c.id), m.rng).map(instance);
  draw(m, 'you', 5);
  m.mulliganed = true;
  say(m, 'You send the hand back to the nursery and draw five fresh.');
  return true;
}

function damage(m, who, n, source) {
  const g = m[who];
  const absorbed = Math.min(g.shield, n);
  g.shield -= absorbed;
  const through = n - absorbed;
  g.life -= through;
  m.events.push({ t: 'damage', who, n: through, absorbed, source });
  return through;
}

// The Season Clash, then the next round (or the end of the match).
export function clash(m) {
  const rows = [];
  for (let i = 0; i < 3; i++) {
    const { you, foe } = groveTotals(m, i);
    const diff = you.total - foe.total;
    let dealt = 0;
    if (diff > 0) {
      dealt = damage(m, 'foe', Math.min(6, diff), i);
      m.glory += 3 + you.combos.length * 2;
      say(m, `Grove ${i + 1}: your canopy ${you.total} beats ${foe.total}. ${m.rival.name} takes ${dealt}.`);
    } else if (diff < 0) {
      dealt = damage(m, 'you', Math.min(6, -diff), i);
      say(m, `Grove ${i + 1}: their canopy ${foe.total} beats ${you.total}. You take ${dealt}.`);
    } else if (you.total > 0) {
      m.glory += 1;
      say(m, `Grove ${i + 1}: canopies tie at ${you.total}. Nobody blinks.`);
    }
    for (const c of you.combos) say(m, `  Your ${c.name} combo (+${c.bonus}).`);
    for (const c of foe.combos) say(m, `  Their ${c.name} combo (+${c.bonus}).`);
    rows.push({ grove: i, you: you.total, foe: foe.total, dealt, youCombos: you.combos, foeCombos: foe.combos });
  }
  m.lastClash = rows;
  // Compost everything except Rooted cards, which stay at half power.
  for (const [groves, g] of [[m.groves, m.you], [m.foeGroves, m.foe]]) {
    for (let i = 0; i < 3; i++) {
      groves[i] = groves[i].filter(c => {
        if (c.rooted && c.power > 1) { c.power = Math.ceil(c.power / 2); c.rooted = false; return true; }
        g.discard.push(c); return false;
      });
    }
  }
  if (m.foe.life <= 0 || m.you.life <= 0) {
    m.phase = 'over';
    m.winner = m.foe.life <= 0 && m.you.life > 0 ? 'you' : m.you.life <= 0 && m.foe.life > 0 ? 'foe' : (m.you.life >= m.foe.life ? 'you' : 'foe');
    if (m.winner === 'you') m.glory += 25;
    say(m, m.winner === 'you' ? `${m.rival.name}'s last tree topples. You win the match!` : 'Your last tree topples. The league keeps your shears.');
    return rows;
  }
  m.round++;
  for (const g of [m.you, m.foe]) {
    g.maxSap = Math.min(7, g.maxSap + 1);
    g.sap = g.maxSap;
    g.pruned = false;
  }
  draw(m, 'you', 1); draw(m, 'foe', 1);
  if (m.you.hand.length < 3) draw(m, 'you', 1);
  if (m.foe.hand.length < 3) draw(m, 'foe', 1);
  m.playsThisRound = 0;
  m.phase = 'play';
  return rows;
}

// --- Rival AI -------------------------------------------------------------
// Scores every (card, grove) by the clash swing it creates, combo bonuses,
// lethal pressure and self-preservation, then plays greedily while Sap
// lasts. Low-skill rivals sometimes pick a merely decent play instead.
function aiScore(m, card, grove) {
  const foeCards = m.foeGroves[grove];
  const before = canopy(foeCards).total;
  const after = canopy([...foeCards, { ...card, power: card.power + (card.fx.graft && foeCards.length >= 2 ? 3 : 0) }]).total;
  const yours = canopy(m.groves[grove]).total;
  let score = (after - before) * 2 - card.cost * 0.6;
  if (after > yours && before <= yours) score += 5;               // flipping a grove
  if (after - yours >= m.you.life + m.you.shield) score += 30;    // lethal
  if (card.fx.heal) score += m.foe.life < 10 ? card.fx.heal * 1.6 : card.fx.heal * 0.5;
  if (card.fx.shield) score += card.fx.shield * (m.foe.life < 12 ? 1.2 : 0.6);
  if (card.fx.draw) score += card.fx.draw * 1.4;
  if (card.fx.sap) score += 1.6;
  if (card.fx.cut && m.groves[grove].length) score += Math.min(3, Math.max(...m.groves[grove].map(c => c.power))) * 1.5;
  if (card.fx.rooted) score += 1.5;
  return score;
}

export function rivalTurn(m) {
  const g = m.foe;
  const plays = [];
  let guard = 0;
  while (guard++ < 8) {
    const options = [];
    g.hand.forEach((card, hi) => {
      if (card.cost > g.sap) return;
      for (let grove = 0; grove < 3; grove++) options.push({ hi, grove, score: aiScore(m, card, grove), name: card.name });
    });
    if (!options.length) break;
    options.sort((a, b) => b.score - a.score);
    let pick = options[0];
    if (pick.score <= 0.5) break;
    // Weaker rivals blunder: sometimes take the 2nd/3rd best line.
    if (m.rng() > m.rival.skill + 0.15 && options.length > 2) {
      pick = options[Math.min(options.length - 1, 1 + Math.floor(m.rng() * 2))];
    }
    const name = g.hand[pick.hi].name;
    if (!playCard(m, 'foe', pick.hi, pick.grove)) break;
    plays.push({ name, grove: pick.grove });
    say(m, `${m.rival.name} plants ${name} in grove ${pick.grove + 1}.`);
  }
  // A rival holding nothing playable prunes for sap, like you.
  if (!plays.length && g.hand.length && !g.pruned) {
    const worst = g.hand.reduce((a, b, i) => (b.power / (b.cost + 1) < g.hand[a].power / (g.hand[a].cost + 1) ? i : a), 0);
    g.discard.push(g.hand.splice(worst, 1)[0]);
    g.sap += 1; g.pruned = true;
    say(m, `${m.rival.name} prunes a card and waits.`);
  }
  return plays;
}

// Draft choices after a win: three grafts, weighted toward the rare shelf.
export function draftChoices(m) {
  const shelf = POOL.filter(c => c.rare >= 1);
  const picks = [];
  const seen = new Set();
  while (picks.length < 3) {
    const c = shelf[Math.floor(m.rng() * shelf.length)];
    if (seen.has(c.id)) continue;
    seen.add(c.id); picks.push(c);
  }
  return picks;
}
