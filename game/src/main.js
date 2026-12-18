// Bonsai Barons boot + controller. Screens: title, play, won (graft draft),
// lost. The campaign climbs five rivals; your deck and Heartwood carry over,
// healing a little after each win. ?seed=N fixes the shuffle; ?shot=NAME
// stages a real position for screenshots and sets window.__shotReady.
import { createMatch, playCard, prune, mulligan, rivalTurn, clash, draftChoices, say } from './world.js';
import { STARTER_DECK, byId } from './cards.js';
import { createRenderer, handRects, draftRects, GROVE_X, GROVE_W, GROVE_Y, GROVE_H, BUTTONS, START_BTN, RETRY_BTN } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const baseSeed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

const st = {
  screen: 'title', match: null, campaign: null, draft: null, sample: [],
  selected: -1, hover: -1, pruneMode: false, help: false, muted: false,
  time: 0, banner: null, bannerUntil: 0, floaters: [], busy: false,
};

function announce(s) { status.textContent = s; }

function newCampaign() {
  st.campaign = { rivalIndex: 0, deck: STARTER_DECK.slice(), champion: false, life: 24 };
  startMatch();
}

function startMatch() {
  const c = st.campaign;
  st.match = createMatch({
    seed: baseSeed + c.rivalIndex * 7919 + Math.floor(Math.random() * 0),
    rivalIndex: c.rivalIndex, playerDeck: c.deck, playerLife: c.life,
  });
  st.screen = 'play'; st.selected = -1; st.pruneMode = false; st.draft = null; st.busy = false;
  announce(`Match ${c.rivalIndex + 1}: ${st.match.rival.name}. Your move.`);
}

function banner(text, seconds = 1.5) {
  st.banner = text;
  st.bannerUntil = st.time + seconds;
}

function floater(text, x, y, color) {
  st.floaters.push({ text, x, y, color, age: 0 });
}

function drainEvents() {
  const m = st.match;
  for (const e of m.events.splice(0)) {
    if (e.t === 'damage' && e.n > 0) {
      floater(`-${e.n} ♥`, e.who === 'you' ? 120 : 120, e.who === 'you' ? 430 : 210, e.who === 'you' ? '#c8432b' : '#2e7d5b');
      if (e.who === 'you') sfx.hurt();
    }
    if (e.t === 'heal') floater(`+${e.n} ♥`, e.who === 'you' ? 120 : 120, e.who === 'you' ? 430 : 210, '#2e7d5b');
    if (e.t === 'shield') floater(`+${e.n} shield`, 120, e.who === 'you' ? 452 : 232, '#2456a6');
  }
}

function tryPlay(handIndex, grove) {
  const m = st.match;
  if (st.busy || st.screen !== 'play') return;
  const card = m.you.hand[handIndex];
  if (!card) return;
  if (card.cost > m.you.sap) { announce(`Not enough Sap for ${card.name}. Prune a card or end the turn.`); return; }
  if (playCard(m, 'you', handIndex, grove)) {
    sfx.play(card.suit);
    say(m, `You plant ${card.name} in grove ${grove + 1}.`);
    st.selected = -1;
    drainEvents();
    announce(`${card.name} planted. Sap left ${m.you.sap}.`);
  }
}

function endTurn() {
  const m = st.match;
  if (st.busy || st.screen !== 'play') return;
  st.busy = true; st.selected = -1; st.pruneMode = false;
  banner(`${m.rival.name} answers...`, 1.1);
  announce(`${m.rival.name} is playing.`);
  setTimeout(() => {
    const plays = rivalTurn(m);
    plays.forEach((p, i) => setTimeout(() => sfx.play('wind'), i * 160));
    drainEvents();
    banner('SEASON CLASH!', 1.2);
    setTimeout(() => {
      const rows = clash(m);
      const wonGroves = rows.filter(r => r.you > r.foe).length;
      sfx.clash(wonGroves >= 2);
      drainEvents();
      st.busy = false;
      if (m.phase === 'over') finishMatch();
      else {
        banner(`Round ${m.round} - your move`, 1.1);
        announce(`Round ${m.round}. Heartwood you ${m.you.life}, ${m.rival.name} ${m.foe.life}. Glory ${m.glory}.`);
      }
    }, 650);
  }, 750);
}

function finishMatch() {
  const m = st.match, c = st.campaign;
  if (m.winner === 'you') {
    sfx.win();
    c.life = Math.min(28, Math.max(14, m.you.life) + 6);
    if (c.rivalIndex >= 4) {
      c.champion = true; st.draft = null; st.screen = 'won';
      announce('Vermilion Champion! You beat the whole Pruning League.');
    } else {
      st.draft = draftChoices(m); st.screen = 'won';
      announce(`Match won. Draft a graft card. Glory ${m.glory}.`);
    }
  } else {
    sfx.lose();
    st.screen = 'lost';
    announce(`Match lost to ${m.rival.name}. Press Enter to retry.`);
  }
}

function pickDraft(i) {
  const card = st.draft && st.draft[i];
  if (!card) return;
  st.campaign.deck.push(card.id);
  st.campaign.rivalIndex++;
  sfx.play(card.suit);
  announce(`${card.name} grafted into your deck. Next rival.`);
  startMatch();
}

function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

canvas.addEventListener('pointermove', ev => {
  const p = renderer.toLogical(ev.clientX, ev.clientY);
  st.hover = -1;
  if (st.screen === 'play' && st.match) {
    handRects(st.match.you.hand.length).forEach((r, i) => { if (inRect(p, r)) st.hover = i; });
  } else if (st.screen === 'won' && st.draft) {
    draftRects().forEach((r, i) => { if (inRect(p, r)) st.hover = i; });
  }
});

canvas.addEventListener('pointerdown', ev => {
  const p = renderer.toLogical(ev.clientX, ev.clientY);
  sfx.click();
  if (st.help) { st.help = false; return; }
  if (st.screen === 'title') { if (inRect(p, START_BTN)) newCampaign(); return; }
  if (st.screen === 'won') {
    if (st.draft) { const i = draftRects().findIndex(r => inRect(p, r)); if (i >= 0) pickDraft(i); }
    else if (inRect(p, RETRY_BTN)) newCampaign();
    return;
  }
  if (st.screen === 'lost') { if (inRect(p, RETRY_BTN)) startMatch(); return; }
  if (st.screen !== 'play' || st.busy) return;
  const m = st.match;
  if (inRect(p, BUTTONS.end)) return endTurn();
  if (inRect(p, BUTTONS.prune)) { st.pruneMode = !st.pruneMode; st.selected = -1; return; }
  if (inRect(p, BUTTONS.mulligan)) { if (mulligan(m)) { sfx.prune(); announce('Opening hand redrawn.'); } return; }
  if (inRect(p, BUTTONS.help)) { st.help = true; return; }
  if (inRect(p, BUTTONS.mute)) { st.muted = sfx.toggleMute(); return; }
  const handIndex = handRects(m.you.hand.length).findIndex(r => inRect(p, { ...r, y: r.y - 30, h: r.h + 30 }));
  if (handIndex >= 0) {
    if (st.pruneMode) {
      if (prune(m, handIndex)) { sfx.prune(); st.pruneMode = false; announce(`Pruned. Sap ${m.you.sap}.`); }
      else announce('You already pruned this round.');
      return;
    }
    st.selected = st.selected === handIndex ? -1 : handIndex;
    return;
  }
  if (st.selected >= 0) {
    for (let g = 0; g < 3; g++) {
      if (inRect(p, { x: GROVE_X[g], y: GROVE_Y, w: GROVE_W, h: GROVE_H })) return tryPlay(st.selected, g);
    }
  }
});

window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'h') { st.help = !st.help; return; }
  if (k === 'm') { st.muted = sfx.toggleMute(); return; }
  if (k === 'escape') { st.help = false; st.selected = -1; st.pruneMode = false; return; }
  if (st.help) return;
  if (st.screen === 'title' && (k === 'enter' || k === ' ')) { ev.preventDefault(); newCampaign(); return; }
  if (st.screen === 'won') {
    if (st.draft && ['1', '2', '3'].includes(k)) pickDraft(Number(k) - 1);
    else if (!st.draft && k === 'enter') newCampaign();
    return;
  }
  if (st.screen === 'lost' && k === 'enter') { startMatch(); return; }
  if (st.screen !== 'play' || st.busy) return;
  const m = st.match;
  if (k === ' ' || k === 'enter' && st.selected < 0) { ev.preventDefault(); endTurn(); return; }
  if (k === 'd') { st.pruneMode = !st.pruneMode; st.selected = -1; return; }
  if (k === 'r') { if (mulligan(m)) sfx.prune(); return; }
  if (/^[1-7]$/.test(k)) {
    const i = Number(k) - 1;
    if (i < m.you.hand.length) {
      if (st.pruneMode) { if (prune(m, i)) { sfx.prune(); st.pruneMode = false; } }
      else st.selected = st.selected === i ? -1 : i;
    }
    return;
  }
  const grove = { q: 0, w: 1, e: 2 }[k];
  if (grove !== undefined && st.selected >= 0) tryPlay(st.selected, grove);
});

// --- boot -------------------------------------------------------------------
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, baseSeed);
  Object.assign(st, staged);
  st.time = 3.25; // a fixed, lively petal moment
  let painted = 0;
  const paint = () => {
    renderer.draw(st);
    if (++painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  st.campaign = { rivalIndex: 0, deck: STARTER_DECK.slice(), champion: false, life: 24 };
  st.match = createMatch({ seed: baseSeed, rivalIndex: 0 });
  st.sample = ['solar-crown', 'bee-envoy', 'old-tortoise-pine'].map(id => ({ ...byId[id] }));
  announce('Bonsai Barons. Press Enter or click Enter the League to play.');
  let last = performance.now();
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    st.time += dt;
    if (st.banner && st.time > st.bannerUntil) st.banner = null;
    for (const f of st.floaters) f.age += dt;
    st.floaters = st.floaters.filter(f => f.age < 1.6);
    renderer.draw(st);
  };
  requestAnimationFrame(frame);
}
