// Screenshot staging behind ?shot=cover|title|victory|defeat. Every frame is
// a real position: cards are planted through playCard, the rival answers
// through rivalTurn, and clashes resolve through clash - the same code a
// player drives. Fixed seeds make each frame reproducible.
import { createMatch, playCard, rivalTurn, clash, draftChoices, canopy } from './world.js';
import { byId, STARTER_DECK } from './cards.js';

// A small honest autopilot for the staged cover: plant the best affordable
// card where it flips or widens a grove, like a decent player would.
function autopilotRound(m, maxPlays = 8) {
  let guard = 0;
  while (guard++ < maxPlays) {
    let best = null;
    m.you.hand.forEach((card, hi) => {
      if (card.cost > m.you.sap) return;
      for (let g = 0; g < 3; g++) {
        const mine = canopy(m.groves[g]).total, theirs = canopy(m.foeGroves[g]).total;
        let score = card.power * 2 - card.cost + (card.fx.draw || 0) * 2 + (card.fx.heal || 0);
        if (mine <= theirs && mine + card.power > theirs) score += 6;
        if (!best || score > best.score) best = { hi, g, score };
      }
    });
    if (!best) break;
    playCard(m, 'you', best.hi, best.g);
  }
}

function playRounds(m, rounds) {
  for (let r = 0; r < rounds && m.phase !== 'over'; r++) {
    autopilotRound(m);
    rivalTurn(m);
    clash(m);
  }
}

export function stageShot(name, seed) {
  const campaign = { rivalIndex: 2, deck: STARTER_DECK.slice(), champion: false };
  if (name === 'title') {
    return { screen: 'title', match: createMatch({ seed, rivalIndex: 0 }), campaign, draft: null,
      sample: ['solar-crown', 'bee-envoy', 'old-tortoise-pine'].map(id => ({ ...byId[id] })) };
  }
  if (name === 'victory') {
    // A real won match against Madame Monsoon, fast-forwarded by the
    // autopilot with a grown deck, ending on the graft draft.
    const deck = [...STARTER_DECK, 'phoenix-graft', 'ironwood-shogun', 'glasshouse-orchid', 'hundred-petal'];
    let m = createMatch({ seed, rivalIndex: 2, playerDeck: deck, playerLife: 26 });
    for (let tries = 0; m.winner !== 'you' && tries < 12; tries++) {
      m = createMatch({ seed: seed + tries * 101, rivalIndex: 2, playerDeck: deck, playerLife: 26 });
      playRounds(m, 14);
    }
    return { screen: 'won', match: m, campaign, draft: draftChoices(m), sample: [] };
  }
  if (name === 'defeat') {
    // A real lost match: the Vermilion Shogun, played passively.
    let m = createMatch({ seed, rivalIndex: 4 });
    for (let r = 0; r < 16 && m.phase !== 'over'; r++) {
      // Plant only the cheapest card, in the grove already lost: a rout.
      const cheap = m.you.hand.findIndex(c => c.cost <= 1);
      if (cheap >= 0) playCard(m, 'you', cheap, 0);
      rivalTurn(m);
      clash(m);
    }
    campaign.rivalIndex = 4;
    return { screen: 'lost', match: m, campaign, draft: null, sample: [] };
  }
  // cover: mid-match against Madame Monsoon, two clashes in, your move with
  // a card selected so the groves glow and both hands are on the table.
  const deck = [...STARTER_DECK, 'grafting-ribbon', 'rooted-juniper'];
  // Search nearby seeds for a contested table: both sides planted, a full
  // hand, and Sap left with a card selected so the groves glow.
  let best = null;
  for (let tries = 0; tries < 240; tries++) {
    const m = createMatch({ seed: seed + tries * 37, rivalIndex: 2, playerDeck: deck, playerLife: 24 });
    playRounds(m, 2);
    autopilotRound(m, 2);
    rivalTurn(m); // rival answers visibly, so both canopies are contested
    const mine = m.groves.flat().length, theirs = m.foeGroves.flat().length;
    const selected = m.you.hand.findIndex(c => c.cost <= m.you.sap);
    const score = mine + theirs + (selected >= 0 ? 4 : 0) + Math.min(6, m.you.hand.length) * 1.5 + Math.min(5, m.foe.hand.length);
    if (!best || score > best.score) best = { m, selected, score };
    if (mine >= 2 && theirs >= 2 && mine + theirs >= 5 && selected >= 0 && m.you.hand.length >= 4) break;
  }
  return { screen: 'play', match: best.m, campaign, draft: null, sample: [], selected: best.selected };
}
