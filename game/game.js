/* ==========================================================================
   Emberfall Duel — game logic
   An original two-player card duel: you (Ember Knight) vs an AI (Ashen Warden).
   Both heroes have 30 life; each turn your energy cap rises by 1 (max 10) and
   refills, you draw 1 card, creatures attack from the turn after they are
   summoned, and the first hero at 0 life or below loses.

   Sections:
     1. Card pool (18 original cards) and decks
     2. Rules / game state
     3. AI opponent
     4. Rendering (DOM)
     5. Effects and synthesis (WebAudio, no audio files)
     6. Input (mouse + keyboard)
     7. Screenshot modes (?shot=title|table|win|loss)
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   1. Card pool — 18 original cards
   rarity: common = grey frame, rare = blue, epic = violet, legend = gold.
   -------------------------------------------------------------------------- */
const CARDS = [
  // --- Creatures ---
  { id: 'cinder_scout', name: 'Cinder Scout', type: 'creature', cost: 1, atk: 2, hp: 1, rarity: 'common',
    glyph: '\u25B2', art: 'radial-gradient(circle at 30% 25%, #ffb46b, #b23a12)', desc: 'Quick skirmisher.' },
  { id: 'ash_hound', name: 'Ash Hound', type: 'creature', cost: 2, atk: 3, hp: 2, rarity: 'common',
    glyph: '\u25C6', art: 'radial-gradient(circle at 60% 30%, #e8a060, #5b2a12)', desc: 'Loyal, hungry, fast.' },
  { id: 'ember_archer', name: 'Ember Archer', type: 'creature', cost: 1, atk: 0, hp: 2, rarity: 'rare',
    glyph: '\u27A4', art: 'radial-gradient(circle at 50% 20%, #ffd08a, #c0571a)', desc: 'When summoned: 1 damage to the enemy hero.' },
  { id: 'stone_sentinel', name: 'Stone Sentinel', type: 'creature', cost: 2, atk: 0, hp: 5, rarity: 'common',
    glyph: '\u2B1F', art: 'radial-gradient(circle at 40% 30%, #b8b0a4, #4c443a)', desc: 'A sturdy wall of rock.' },
  { id: 'cinder_bat', name: 'Cinder Bat', type: 'creature', cost: 1, atk: 1, hp: 1, rarity: 'common',
    glyph: '\u2726', art: 'radial-gradient(circle at 50% 30%, #d7a46b, #3a2216)', desc: 'When summoned: draw 1 card.' },
  { id: 'sun_priest', name: 'Sun Priest', type: 'creature', cost: 2, atk: 1, hp: 3, rarity: 'rare',
    glyph: '\u271A', art: 'radial-gradient(circle at 50% 20%, #ffe9a8, #a47020)', desc: 'When summoned: heal your hero 3.' },
  { id: 'flame_imp', name: 'Flame Imp', type: 'creature', cost: 3, atk: 4, hp: 3, rarity: 'rare',
    glyph: '\u2727', art: 'radial-gradient(circle at 50% 30%, #ff7a3c, #7a1d0c)', desc: 'Tiny, vicious, burning.' },
  { id: 'magma_brute', name: 'Magma Brute', type: 'creature', cost: 5, atk: 5, hp: 4, rarity: 'epic',
    glyph: '\u2B22', art: 'radial-gradient(circle at 50% 40%, #ff9a4a, #4a120a)', desc: 'Molten muscle and fury.' },
  { id: 'inferno_drake', name: 'Inferno Drake', type: 'creature', cost: 7, atk: 7, hp: 6, rarity: 'legend',
    glyph: '\u265B', art: 'radial-gradient(circle at 50% 25%, #ffb347, #8a1a08)', desc: 'A legend of the burning sky.' },

  // --- Spells ---
  { id: 'spark', name: 'Spark', type: 'spell', cost: 1, rarity: 'common',
    glyph: '\u2737', art: 'radial-gradient(circle at 50% 30%, #fff3b0, #c07a12)', desc: 'Deal 1 damage to any enemy target.' },
  { id: 'ash_bolt', name: 'Ash Bolt', type: 'spell', cost: 3, rarity: 'common',
    glyph: '\u27A4', art: 'radial-gradient(circle at 50% 30%, #c8b0a0, #4a3a30)', desc: 'Deal 3 damage to any enemy target.' },
  { id: 'fireball', name: 'Fireball', type: 'spell', cost: 4, rarity: 'epic',
    glyph: '\u25CF', art: 'radial-gradient(circle at 50% 30%, #ff8a3c, #7a1d0c)', desc: 'Deal 4 damage to any enemy target.' },
  { id: 'healing_light', name: 'Healing Light', type: 'spell', cost: 2, rarity: 'common',
    glyph: '\u271A', art: 'radial-gradient(circle at 50% 30%, #d6ffe0, #2a8a50)', desc: 'Restore 5 health to your hero.' },
  { id: 'fury', name: 'Fury', type: 'spell', cost: 2, rarity: 'rare',
    glyph: '\u2694', art: 'radial-gradient(circle at 50% 30%, #ffb0a0, #a02020)', desc: 'Give a friendly creature +2 attack.' },
  { id: 'shield_ward', name: 'Shield Ward', type: 'spell', cost: 2, rarity: 'rare',
    glyph: '\u2720', art: 'radial-gradient(circle at 50% 30%, #a8d8ff, #1c4a9c)', desc: 'Give a friendly creature +0/+3.' },
  { id: 'ash_veil', name: 'Ash Veil', type: 'spell', cost: 1, rarity: 'common',
    glyph: '\u25C8', art: 'radial-gradient(circle at 50% 30%, #9a8aa0, #2a2030)', desc: 'Give a friendly creature +1/+1.' },
  { id: 'ember_nova', name: 'Ember Nova', type: 'spell', cost: 5, rarity: 'epic',
    glyph: '\u271A', art: 'radial-gradient(circle at 50% 30%, #ffd37a, #b03a10)', desc: 'Deal 2 damage to all enemy creatures.' },
  { id: 'pyre_blast', name: 'Pyre Blast', type: 'spell', cost: 3, rarity: 'rare',
    glyph: '\u2737', art: 'radial-gradient(circle at 50% 30%, #ffc06a, #c04a10)', desc: 'Deal 2 damage to the enemy hero and draw 1 card.' },
];

const CARD_BY_ID = {};
for (const c of CARDS) CARD_BY_ID[c.id] = c;

/** What a spell needs clicked after it is chosen from hand. */
function spellTargetKind(card) {
  switch (card.id) {
    case 'spark': case 'ash_bolt': case 'fireball': return 'enemy';        // enemy creature or enemy hero
    case 'fury': case 'shield_ward': case 'ash_veil': return 'ownCreature'; // friendly creature
    default: return 'none';                                                  // auto / instant
  }
}

const START_HP = 30;
const MAX_ENERGY = 10;
const MAX_BOARD = 5;
const HAND_START = 4;

const RARITY_ORDER = { common: 0, rare: 1, epic: 2, legend: 3 };

/** A 30-card deck: the full pool once, plus twelve copies spread over the key cards. */
function buildDeck() {
  const deck = CARDS.map((c) => c.id);
  const extra = [
    'cinder_scout', 'ash_hound', 'stone_sentinel', 'cinder_bat', 'ember_archer',
    'spark', 'ash_bolt', 'healing_light', 'fury', 'flame_imp', 'sun_priest', 'pyre_blast',
  ];
  deck.push(...extra);
  return deck;
}

function shuffle(arr, rng) {
  const r = rng || Math.random;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* --------------------------------------------------------------------------
   2. Rules / game state
   -------------------------------------------------------------------------- */
function freshPlayer() {
  return { hp: START_HP, energy: 0, maxEnergy: 0, deck: [], hand: [], board: [], fatigue: 0 };
}

function createGameState() {
  return { turn: 'player', turnCount: 1, player: freshPlayer(), enemy: freshPlayer(), winner: null, over: false, log: [] };
}

let state = null;
let selected = null; // { kind: 'hand', index } | { kind: 'creature', index } | null
let aiRunning = false;
let pendingTargetKind = null; // spell target currently being aimed (enemy | ownCreature | none)

// FX hooks are defined in section 5 (hoisted function declarations). playSound maps an engine sound cue to the
// WebAudio synth; under Node nothing plays.
const isBrowser = typeof document !== 'undefined';
function playSound(kind) {
  if (!isBrowser) return;
  // Sound is initialized by the time any card is played (module body has fully evaluated).
  const cue = { play: 'play', spell: 'spell', attack: 'attack' }[kind];
  if (cue && typeof Sound !== 'undefined' && Sound[cue]) Sound[cue]();
}

function drawCards(ps, n) {
  for (let i = 0; i < n; i++) {
    if (ps.deck.length === 0) {
      ps.fatigue += 1;
      ps.hp -= ps.fatigue;
      return;
    }
    ps.hand.push(ps.deck.pop());
  }
}

function beginTurn(side) {
  state.turn = side;
  const ps = state[side];
  ps.maxEnergy = Math.min(MAX_ENERGY, ps.maxEnergy + 1);
  ps.energy = ps.maxEnergy;
  // Every creature owned by the side whose turn starts is ready to attack (including one summoned last turn).
  for (const c of ps.board) { c.summonedThisTurn = false; c.canAttack = c.atk > 0; }
  if (ps.hand.length < 10) drawCards(ps, 1);
}

function setupGame(rng) {
  state = createGameState();
  for (const side of ['player', 'enemy']) {
    const ps = state[side];
    ps.deck = shuffle(buildDeck(), rng);
    ps.hand = [];
    ps.board = [];
    ps.hp = START_HP;
    ps.maxEnergy = 0;
    ps.energy = 0;
  }
  drawCards(state.player, HAND_START);
  drawCards(state.enemy, HAND_START);
  beginTurn('player');
}

function checkWinner() {
  if (state.over) return;
  if (state.player.hp <= 0 && state.enemy.hp <= 0) state.winner = 'player';
  else if (state.enemy.hp <= 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'enemy';
  if (state.winner) state.over = true;
}

function makeCreature(card) {
  return { id: card.id, name: card.name, atk: card.atk, hp: card.hp, maxHp: card.hp, canAttack: false, summonedThisTurn: true, rarity: card.rarity };
}

function canPlayCard(side, handIndex) {
  if (!state || state.over || state.turn !== side) return false;
  const ps = state[side];
  const id = ps.hand[handIndex];
  if (!id) return false;
  const card = CARD_BY_ID[id];
  if (!card || card.cost > ps.energy) return false;
  if (card.type === 'creature') return ps.board.length < MAX_BOARD;

  const enemySide = side === 'player' ? 'enemy' : 'player';
  const enemy = state[enemySide];
  switch (spellTargetKind(card)) {
    case 'enemy':
      return enemy.board.length > 0 || enemy.hp > 0;
    case 'ownCreature':
      return ps.board.length > 0;
    default:
      return true;
  }
}

function damageHero(side, amount, source) {
  state[side].hp -= amount;
  addLog(`${side === 'player' ? 'You' : 'Enemy'} take${side === 'enemy' ? 's' : ''} ${amount} damage from ${source}.`);
  onHeroHitFx(side, amount);
  checkWinner();
}

function healHero(side, amount, source) {
  const ps = state[side];
  const before = ps.hp;
  ps.hp = Math.min(START_HP, ps.hp + amount);
  const gained = ps.hp - before;
  addLog(`${side === 'player' ? 'You' : 'Enemy'} heal ${gained} with ${source}.`);
  if (gained > 0) onHeroHealFx(side, gained);
}

function pruneBoard(side) {
  state[side].board = state[side].board.filter((c) => c.hp > 0);
}

function resolveSpell(side, card, target) {
  const enemySide = side === 'player' ? 'enemy' : 'player';
  const ps = state[side];
  const enemy = state[enemySide];

  switch (card.id) {
    case 'spark':
    case 'ash_bolt':
    case 'fireball': {
      const power = card.id === 'spark' ? 1 : card.id === 'ash_bolt' ? 3 : 4;
      if (target && target.kind === 'creature') {
        const t = enemy.board[target.index];
        if (t) {
          t.hp -= power;
          floatDamageAtCard(enemySide, target.index, power);
          addLog(`${card.name} hits ${t.name} for ${power}.`);
          pruneBoard(enemySide);
        } else {
          damageHero(enemySide, power, card.name);
        }
      } else {
        damageHero(enemySide, power, card.name);
      }
      break;
    }
    case 'healing_light': healHero(side, 5, card.name); break;
    case 'pyre_blast': {
      damageHero(enemySide, 2, card.name);
      drawCards(ps, 1);
      addLog(`${side === 'player' ? 'You draw' : 'Enemy draws'} 1 card.`);
      break;
    }
    case 'ember_nova': {
      for (const c of enemy.board) c.hp -= 2;
      enemy.board.forEach((c, i) => floatDamageAtCard(enemySide, i, 2));
      addLog(`${card.name} scorches all enemy creatures for 2.`);
      pruneBoard(enemySide);
      break;
    }
    case 'fury': {
      const t = target && target.index != null ? ps.board[target.index] : ps.board[0];
      if (t) { t.atk += 2; floatTextAtCard(side, target ? target.index : 0, '+2 ATK', 'buff'); addLog(`${t.name} gains +2 attack.`); }
      break;
    }
    case 'shield_ward': {
      const t = target && target.index != null ? ps.board[target.index] : ps.board[0];
      if (t) { t.hp += 3; t.maxHp += 3; floatTextAtCard(side, target ? target.index : 0, '+3 HP', 'buff'); addLog(`${t.name} gains +0/+3.`); }
      break;
    }
    case 'ash_veil': {
      const t = target && target.index != null ? ps.board[target.index] : ps.board[0];
      if (t) { t.atk += 1; t.hp += 1; t.maxHp += 1; floatTextAtCard(side, target ? target.index : 0, '+1/+1', 'buff'); addLog(`${t.name} gains +1/+1.`); }
      break;
    }
    default: break;
  }
}

function playCard(side, handIndex, target) {
  if (!canPlayCard(side, handIndex)) return false;
  const ps = state[side];
  const id = ps.hand[handIndex];
  const card = CARD_BY_ID[id];

  ps.energy -= card.cost;
  ps.hand.splice(handIndex, 1);

  if (card.type === 'creature') {
    const c = makeCreature(card);
    ps.board.push(c);
    addLog(`${side === 'player' ? 'You summon' : 'Enemy summons'} ${card.name}.`);
    playSound('play');
    onCardPlayedFx(side);
    if (card.id === 'ember_archer') {
      damageHero(side === 'player' ? 'enemy' : 'player', 1, card.name);
    } else if (card.id === 'cinder_bat') {
      drawCards(ps, 1);
      addLog(`${side === 'player' ? 'You draw' : 'Enemy draws'} 1 card.`);
    } else if (card.id === 'sun_priest') {
      healHero(side, 3, card.name);
    }
  } else {
    resolveSpell(side, card, target);
    addLog(`${side === 'player' ? 'You cast' : 'Enemy casts'} ${card.name}.`);
    playSound('spell');
    onSpellCastFx(side);
  }
  checkWinner();
  return true;
}

function attack(side, attackerIndex, target) {
  if (!state || state.over || state.turn !== side) return false;
  const ps = state[side];
  const enemySide = side === 'player' ? 'enemy' : 'player';
  const enemy = state[enemySide];
  const attacker = ps.board[attackerIndex];
  if (!attacker || !attacker.canAttack || attacker.atk <= 0) return false;

  attacker.canAttack = false;
  const attackerName = attacker.name;

  if (target && target.kind === 'creature') {
    const defender = enemy.board[target.index];
    if (!defender) return false;
    const atkDmg = attacker.atk;
    const defDmg = defender.atk;
    defender.hp -= atkDmg;
    attacker.hp -= defDmg;
    addLog(`${attackerName} attacks ${defender.name}.`);
    onAttackFx(side, attackerIndex, enemySide, target.index, atkDmg, defDmg);
    pruneBoard(enemySide);
    pruneBoard(side);
  } else {
    const dmg = attacker.atk;
    enemy.hp -= dmg;
    addLog(`${attackerName} hits the ${side === 'player' ? 'enemy' : 'your'} hero for ${dmg}.`);
    onAttackFx(side, attackerIndex, enemySide, 'hero', dmg, 0);
    checkWinner();
  }
  return true;
}

/* --------------------------------------------------------------------------
   3. AI opponent — greedy, reads the board, holds a step for animation
     -------------------------------------------------------------------------- */
function aiPlayableIndexes() {
  const out = [];
  state.enemy.hand.forEach((id, idx) => { if (canPlayCard('enemy', idx)) out.push(idx); });
  return out;
}

function chooseAiSpellTarget(card) {
  const kind = spellTargetKind(card);
  const mine = state.enemy.board;
  const theirs = state.player.board;

  if (kind === 'ownCreature') {
    if (mine.length === 0) return null;
    let best = 0;
    for (let i = 1; i < mine.length; i++) {
      if (mine[i].canAttack && !mine[best].canAttack) { best = i; break; }
      if (mine[i].atk > mine[best].atk) best = i;
    }
    return { kind: 'creature', index: best };
  }
  if (kind === 'enemy') {
    const power = card.id === 'spark' ? 1 : card.id === 'ash_bolt' ? 3 : 4;
    let killBest = -1;
    for (let i = 0; i < theirs.length; i++) {
      if (theirs[i].hp <= power && (killBest === -1 || theirs[i].atk > theirs[killBest].atk)) killBest = i;
    }
    if (killBest !== -1) return { kind: 'creature', index: killBest };
    // no kill: hit the biggest attacker if the exchange is worth it, else face
    let biggest = -1;
    for (let i = 0; i < theirs.length; i++) {
      if (theirs[i].atk > power && (biggest === -1 || theirs[i].atk > theirs[biggest].atk)) biggest = i;
    }
    if (biggest !== -1 && state.player.hp > 12) return { kind: 'creature', index: biggest };
    return { kind: 'hero' };
  }
  return null;
}

function chooseAiAttackTarget(atk, attackerHp) {
  const theirBoard = state.player.board;
  const ownHp = attackerHp ?? Infinity;

  // 0) lethal: if this attack alone drops the player's hero to 0 or below, always go face.
  if (state.player.hp <= atk) return { kind: 'hero' };

  // 1) Killable creatures first: pick the killable one with the highest attack, preferring a clean
  //    kill (we survive the counterattack); if every killable creature would trade our attacker away,
  //    only take the trade when the target is worth more attack than ours.
  let bestClean = -1;
  let bestTrade = -1;
  for (let i = 0; i < theirBoard.length; i++) {
    const c = theirBoard[i];
    if (c.hp > atk) continue;
    const survives = ownHp > c.atk;
    if (survives) {
      if (bestClean === -1 || c.atk > theirBoard[bestClean].atk) bestClean = i;
    } else if (c.atk > atk) {
      if (bestTrade === -1 || c.atk > theirBoard[bestTrade].atk) bestTrade = i;
    }
  }
  if (bestClean !== -1) return { kind: 'creature', index: bestClean };
  if (bestTrade !== -1) return { kind: 'creature', index: bestTrade };

  // 2) Nothing killable: trade into the biggest attacker only when we can survive it and are not
  //    low enough that the face race matters more.
  if (theirBoard.length > 0 && state.enemy.hp > 8) {
    let taunt = -1;
    for (let i = 0; i < theirBoard.length; i++) {
      const c = theirBoard[i];
      if (c.atk > 0 && c.atk < ownHp && (taunt === -1 || c.atk > theirBoard[taunt].atk)) taunt = i;
    }
    if (taunt !== -1) return { kind: 'creature', index: taunt };
  }
  return { kind: 'hero' };
}

function runAiTurn(done) {
  let guard = 0;
  const step = () => {
    if (!state || state.over) { done(); return; }
    guard++;
    if (guard > 60) { done(); return; }

    // 1) Play cards while affordable — highest cost first, but never empty the whole hand for nothing.
    const plays = aiPlayableIndexes();
    if (plays.length > 0) {
      plays.sort((a, b) => CARD_BY_ID[state.enemy.hand[b]].cost - CARD_BY_ID[state.enemy.hand[a]].cost);
      const idx = plays[0];
      const card = CARD_BY_ID[state.enemy.hand[idx]];
      let target = null;
      const kind = card.type === 'spell' ? spellTargetKind(card) : 'none';
      if (kind === 'ownCreature') target = chooseAiSpellTarget(card);
      if (kind === 'enemy') target = chooseAiSpellTarget(card);
      if (kind === 'none' || target) {
        const ok = playCard('enemy', idx, target);
        render();
        if (ok) { setTimeout(step, 600); return; }
      }
    }

    // 2) Attack with every ready creature, strongest first, so the attack order itself is sensible.
    const board = state.enemy.board;
    let attacker = -1;
    for (let i = 0; i < board.length; i++) {
      const c = board[i];
      if (c.canAttack && c.atk > 0 && (attacker === -1 || c.atk > board[attacker].atk)) attacker = i;
    }
    if (attacker !== -1) {
      const c = board[attacker];
      const tgt = chooseAiAttackTarget(c.atk, c.hp);
      attack('enemy', attacker, tgt);
      render();
      if (state.over) { done(); return; }
      setTimeout(step, 600);
      return;
    }

    // 3) A creature that just came in can't attack this turn; nothing left to do.
    done();
  };
  setTimeout(step, 600);
}

/* --------------------------------------------------------------------------
   4. Rendering (DOM)
   -------------------------------------------------------------------------- */
const byId = (id) => document.getElementById(id);
const ELS = {};
function cacheElements() {
  const ids = [
    'app', 'screen-title', 'screen-table', 'screen-win', 'screen-loss',
    'btn-start', 'btn-help', 'help-panel', 'btn-end-turn', 'btn-win-again', 'btn-loss-again',
    'enemy-hp', 'player-hp', 'enemy-hp-wrap', 'player-hp-wrap',
    'enemy-energy', 'player-energy', 'enemy-row-target',
    'enemy-hand', 'enemy-hand-count', 'enemy-board', 'player-board', 'player-hand', 'log-list',
    'turn-banner', 'hint', 'player-deck-count', 'win-record', 'loss-record', 'fx-layer',
  ];
  for (const id of ids) ELS[id] = byId(id);
  ELS.enemyRow = document.querySelector('.hero-row.enemy-row');
}

function addLog(message) {
  if (!state) return;
  state.log.unshift(message);
  if (state.log.length > 8) state.log.pop();
  renderLog();
}

function renderLog() {
  const ul = ELS['log-list'];
  if (!ul || !state) return;
  ul.innerHTML = '';
  for (const m of state.log) {
    const li = document.createElement('li');
    li.textContent = m;
    ul.appendChild(li);
  }
}

function showScreen(name) {
  for (const id of ['screen-title', 'screen-table', 'screen-win', 'screen-loss']) {
    const el = byId(id);
    if (el) el.classList.toggle('active', id === 'screen-' + name);
  }
  ELS.app.dataset.screen = name;
}

/** Build a card face element. opts: { cls, keyNum, creature } */
function buildCardEl(card, opts = {}) {
  const el = document.createElement('div');
  const cls = ['card', 'r-' + card.rarity];
  if (opts.cls) cls.push(opts.cls);
  el.className = cls.join(' ');
  el.dataset.id = card.id;

  const art = document.createElement('div');
  art.className = 'card-art';
  art.style.background = card.art || 'linear-gradient(160deg, #444, #111)';
  const glyph = document.createElement('span');
  glyph.className = 'art-glyph';
  glyph.textContent = card.glyph || '?';
  art.appendChild(glyph);

  const cost = document.createElement('div');
  cost.className = 'card-cost' + (card.cost >= 4 ? ' high' : '');
  cost.textContent = String(card.cost);

  const name = document.createElement('div');
  name.className = 'card-name';
  name.textContent = card.name;

  const desc = document.createElement('div');
  desc.className = 'card-desc';
  desc.textContent = card.desc || '';

  el.append(art, cost, name, desc);

  const atk = opts.creature ? opts.creature.atk : card.atk;
  const hp = opts.creature ? opts.creature.hp : card.hp;
  if (card.type === 'creature') {
    if (opts.creature) {
      const a = document.createElement('div');
      a.className = 'card-atk' + (atk > card.atk ? ' buffed' : '');
      a.textContent = String(atk);
      const h = document.createElement('div');
      h.className = 'card-hp' + (hp < opts.creature.maxHp || hp < card.hp ? ' damaged' : '');
      h.textContent = String(hp);
      el.append(a, h);
    } else {
      const a = document.createElement('div');
      a.className = 'card-atk';
      a.textContent = String(atk);
      const h = document.createElement('div');
      h.className = 'card-hp';
      h.textContent = String(hp);
      el.append(a, h);
    }
  } else {
    const strip = document.createElement('div');
    strip.className = 'card-type-strip';
    strip.textContent = 'Spell';
    el.appendChild(strip);
  }

  if (opts.keyNum != null) {
    const k = document.createElement('div');
    k.className = 'key-num';
    k.textContent = String(opts.keyNum);
    el.appendChild(k);
  }
  return el;
}

function buildCreatureEl(c, side, index) {
  const card = CARD_BY_ID[c.id] || { id: c.id, name: c.name, type: 'creature', cost: 0, atk: c.atk, hp: c.hp, rarity: c.rarity || 'common', glyph: '?', desc: '', art: '' };
  const el = buildCardEl(card, { creature: c });

  if (side === 'player' && state.turn === 'player' && !state.over && c.canAttack && c.atk > 0) el.classList.add('ready-to-attack');
  if (side === 'player' && selected && selected.kind === 'creature' && selected.side === 'player' && selected.index === index) el.classList.add('selected');

  // who can be clicked right now?
  const targetingEnemy = selected && (
    (selected.kind === 'creature' && selected.side === 'player') ||
    (selected.kind === 'hand' && pendingTargetKind === 'enemy')
  );
  const targetingOwn = selected && selected.kind === 'hand' && pendingTargetKind === 'ownCreature';
  if (side === 'enemy' && targetingEnemy) el.classList.add('targetable');
  if (side === 'player' && targetingOwn) el.classList.add('targetable');

  el.dataset.side = side;
  el.dataset.index = String(index);
  return el;
}

function render() {
  if (!state) return;

  // --- hero vitals ---
  ELS['enemy-hp'].textContent = String(Math.max(0, state.enemy.hp));
  ELS['player-hp'].textContent = String(Math.max(0, state.player.hp));
  ELS['enemy-hp'].classList.toggle('danger', state.enemy.hp <= 10);
  ELS['player-hp'].classList.toggle('danger', state.player.hp <= 10);
  ELS['enemy-energy'].textContent = `${state.enemy.energy}/${state.enemy.maxEnergy}`;
  ELS['player-energy'].textContent = `${state.player.energy}/${state.player.maxEnergy}`;
  ELS['player-energy'].parentElement.classList.toggle('empty', state.player.energy === 0);
  ELS['enemy-energy'].parentElement.classList.toggle('empty', state.enemy.energy === 0);
  ELS['player-deck-count'].textContent = String(state.player.deck.length);

  // --- turn banner + hint ---
  const tb = ELS['turn-banner'];
  tb.textContent = state.over ? (state.winner === 'player' ? 'VICTORY' : 'DEFEAT') : state.turn === 'player' ? 'YOUR TURN' : 'ENEMY TURN';
  tb.classList.toggle('enemy-turn', state.turn === 'enemy' && !state.over);
  ELS.hint.textContent = hintText();

  // --- enemy hand backs ---
  const eh = ELS['enemy-hand'];
  eh.innerHTML = '';
  for (let i = 0; i < state.enemy.hand.length; i++) {
    const back = document.createElement('div');
    back.className = 'card-back';
    eh.appendChild(back);
  }
  ELS['enemy-hand-count'].textContent = String(state.enemy.hand.length);

  // --- enemy board ---
  const eb = ELS['enemy-board'];
  eb.innerHTML = '';
  eb.classList.toggle('board-empty', state.enemy.board.length === 0);
  state.enemy.board.forEach((c, i) => eb.appendChild(buildCreatureEl(c, 'enemy', i)));

  // --- player board ---
  const pb = ELS['player-board'];
  pb.innerHTML = '';
  pb.classList.toggle('board-empty', state.player.board.length === 0);
  state.player.board.forEach((c, i) => pb.appendChild(buildCreatureEl(c, 'player', i)));

  // --- player hand ---
  const ph = ELS['player-hand'];
  ph.innerHTML = '';
  state.player.hand.forEach((id, idx) => {
    const card = CARD_BY_ID[id];
    if (!card) return;
    const playable = !state.over && state.turn === 'player' && !aiRunning && canPlayCard('player', idx);
    let cls = playable ? 'playable' : 'unplayable';
    if (selected && selected.kind === 'hand' && selected.index === idx) cls += ' selected';
    const el = buildCardEl(card, { cls, keyNum: idx < 7 ? idx + 1 : null });
    el.dataset.index = String(idx);
    el.title = playable ? `Play ${card.name}` : `${card.name} (costs ${card.cost})`;
    ph.appendChild(el);
  });

  // --- enemy hero row target highlight ---
  const targetableHero = !state.over && state.turn === 'player' && !!selected && (
    (selected.kind === 'creature' && selected.side === 'player') ||
    (selected.kind === 'hand' && pendingTargetKind === 'enemy')
  );
  if (ELS.enemyRow) ELS.enemyRow.classList.toggle('targetable', targetableHero);

  // --- End Turn button ---
  ELS['btn-end-turn'].disabled = state.over || state.turn !== 'player' || aiRunning;

  renderLog();
}

function hintText() {
  if (state.over) return state.winner === 'player' ? 'You win the duel!' : 'The Warden wins this time.';
  if (state.turn === 'enemy' || aiRunning) return 'Ashen Warden is thinking...';
  if (selected && selected.kind === 'hand') {
    return pendingTargetKind === 'ownCreature' ? 'Click one of your creatures to apply the spell.'
      : pendingTargetKind === 'enemy' ? 'Click an enemy creature or the enemy hero to aim the spell.'
      : 'Choose a target, or click the card again to cancel.';
  }
  if (selected && selected.kind === 'creature') return 'Click an enemy creature or the enemy hero to attack.';
  return 'Select a card to play, or one of your creatures to attack.';
}

/* --------------------------------------------------------------------------
   5. Effects + WebAudio synthesis (no external audio files)
   -------------------------------------------------------------------------- */
// Hooks the rules engine calls with fixed names: declared here (hoisted function declarations) so the engine
// can stay free of DOM checks; each is a no-op under Node where there is no document.
function onHeroHitFx(side, amount) { if (!isBrowser) return; heroHitPresentation(side, amount); }
function onHeroHealFx(side, amount) { if (!isBrowser) return; heroHealPresentation(side, amount); }
function onCardPlayedFx(side) { if (!isBrowser) return; Sound.play(); }
function onSpellCastFx(side) { if (!isBrowser) return; Sound.spell(); }
function onAttackFx(side, attackerIndex, enemySide, targetIndex, atkDmg, defDmg) {
  if (!isBrowser) return;
  attackPresentation(side, attackerIndex, enemySide, targetIndex, atkDmg, defDmg);
}

const Sound = (() => {
  let ctx = null;

  function audioCtx() {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch { ctx = null; } }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch { /* ignore */ } }
    return ctx;
  }

  function tone(freq, dur, type, gain, delay = 0, slideTo = 0) {
    const c = audioCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }

  function noise(dur, gain, delay = 0, cutoff = 1200) {
    const c = audioCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = c.createGain();
    g.gain.setValueAtTime(gain || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(c.destination);
    src.start(t0);
  }

  const api = {
    unlock() { audioCtx(); },
    play() { tone(520, 0.10, 'triangle', 0.12); tone(780, 0.10, 'triangle', 0.10, 0.06); },
    spell() { tone(880, 0.10, 'sine', 0.10); tone(1320, 0.14, 'sine', 0.08, 0.05); noise(0.08, 0.06, 0, 3000); },
    attack() { noise(0.14, 0.22, 0, 1800); tone(180, 0.16, 'sawtooth', 0.16, 0, 70); },
    heroHit() { noise(0.22, 0.28, 0, 900); tone(110, 0.26, 'square', 0.16, 0, 45); },
    heal() { tone(440, 0.12, 'sine', 0.10); tone(660, 0.16, 'sine', 0.10, 0.08); },
    turn() { tone(330, 0.12, 'triangle', 0.09); tone(392, 0.14, 'triangle', 0.08, 0.08); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.14, i * 0.12)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'sine', 0.14, i * 0.14)); },
  };
  return api;
})();

function floatNumber(text, x, y, cls) {
  const layer = ELS['fx-layer'];
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'float-num' + (cls ? ' ' + cls : '');
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  layer.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 950);
}

function elementCenter(el) {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function cardElementOnBoard(side, index) {
  const root = side === 'player' ? ELS['player-board'] : ELS['enemy-board'];
  if (!root) return null;
  return root.querySelector(`.card[data-index="${index}"]`);
}

function floatDamageAtCard(side, index, amount, cls) {
  const el = cardElementOnBoard(side, index);
  if (!el) return;
  const c = elementCenter(el);
  floatNumber('-' + amount, c.x, c.y - 6, cls);
  el.classList.remove('being-hit');
  void el.offsetWidth;
  el.classList.add('being-hit');
  setTimeout(() => el.classList.remove('being-hit'), 360);
}

function floatTextAtCard(side, index, text, kind) {
  const el = cardElementOnBoard(side, index);
  if (!el) return;
  const c = elementCenter(el);
  floatNumber(text, c.x, c.y - 6, kind === 'buff' ? 'heal' : '');
}

function pulseHp(el) {
  if (!el) return;
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
  setTimeout(() => el.classList.remove('bump'), 420);
}

function heroHitPresentation(side, amount) {
  const hpEl = side === 'enemy' ? ELS['enemy-hp'] : ELS['player-hp'];
  const c = elementCenter(hpEl);
  floatNumber('-' + amount, c.x, c.y, 'big');
  pulseHp(hpEl);
  Sound.heroHit();
  ELS.app.classList.remove('hero-hit');
  void ELS.app.offsetWidth;
  ELS.app.classList.add('hero-hit');
  setTimeout(() => ELS.app.classList.remove('hero-hit'), 470);
}

function heroHealPresentation(side, amount) {
  const hpEl = side === 'enemy' ? ELS['enemy-hp'] : ELS['player-hp'];
  const c = elementCenter(hpEl);
  floatNumber('+' + amount, c.x, c.y, 'heal');
  pulseHp(hpEl);
  Sound.heal();
}

function attackPresentation(side, attackerIndex, enemySide, targetIndex, atkDmg, defDmg) {
  Sound.attack();
  const attackerEl = cardElementOnBoard(side, attackerIndex);
  if (attackerEl) {
    const from = attackerEl.getBoundingClientRect();
    let targetRect;
    if (targetIndex === 'hero') {
      const heroEl = enemySide === 'enemy' ? ELS['enemy-hp'] : ELS['player-hp'];
      targetRect = heroEl.getBoundingClientRect();
    } else {
      const defEl = cardElementOnBoard(enemySide, targetIndex);
      targetRect = defEl ? defEl.getBoundingClientRect() : from;
    }
    const dx = (targetRect.left + targetRect.width / 2) - (from.left + from.width / 2);
    const dy = (targetRect.top + targetRect.height / 2) - (from.top + from.height / 2);
    attackerEl.style.setProperty('--lunge-x', (dx * 0.56) + 'px');
    attackerEl.style.setProperty('--lunge-y', (dy * 0.56) + 'px');
    attackerEl.classList.remove('attacking');
    void attackerEl.offsetWidth;
    attackerEl.classList.add('attacking');
    setTimeout(() => attackerEl.classList.remove('attacking'), 380);
  }

  if (targetIndex === 'hero') {
    const heroEl = enemySide === 'enemy' ? ELS['enemy-hp'] : ELS['player-hp'];
    const c = elementCenter(heroEl);
    setTimeout(() => {
      floatNumber('-' + atkDmg, c.x, c.y, 'big');
      pulseHp(heroEl);
    }, 150);
  } else {
    const defEl = cardElementOnBoard(enemySide, targetIndex);
    if (defEl) {
      const c = elementCenter(defEl);
      setTimeout(() => {
        floatNumber('-' + atkDmg, c.x - 8, c.y - 8);
        defEl.classList.remove('being-hit');
        void defEl.offsetWidth;
        defEl.classList.add('being-hit');
        setTimeout(() => defEl.classList.remove('being-hit'), 360);
      }, 130);
    }
    if (defDmg > 0) {
      const c = elementCenter(attackerEl);
      setTimeout(() => floatNumber('-' + defDmg, c.x + 8, c.y - 8), 230);
    }
  }
}

/* --------------------------------------------------------------------------
   6. Input — mouse and keyboard
   -------------------------------------------------------------------------- */
function clearSelection() {
  selected = null;
  pendingTargetKind = null;
}

function playerPlayHandCard(index, explicitTarget) {
  const card = CARD_BY_ID[state.player.hand[index]];
  if (!card || !canPlayCard('player', index)) return false;
  const kind = card.type === 'spell' ? spellTargetKind(card) : 'none';
  let target = explicitTarget || null;

  if (kind === 'ownCreature' && !target) {
    // default to the strongest friendly creature when no explicit target was clicked
    if (state.player.board.length > 0) {
      let best = 0;
      for (let i = 1; i < state.player.board.length; i++) if (state.player.board[i].atk > state.player.board[best].atk) best = i;
      target = { kind: 'creature', index: best };
    }
  }
  if (kind === 'enemy' && !target) {
    // aim at the hero unless a creature is clearly better: leave the choice to the click handler
    target = { kind: 'hero' };
  }
  if (kind !== 'none' && kind !== 'ownCreature' && kind !== 'enemy') target = null;

  clearSelection();
  const ok = playCard('player', index, target);
  if (!ok) return false;
  render();
  if (state.over) finishGame();
  return true;
}

function playerAttack(attackerIndex, target) {
  clearSelection();
  const ok = attack('player', attackerIndex, target);
  if (!ok) return;
  render();
  if (state.over) finishGame();
}

function onAppClick(e) {
  Sound.unlock();
  if (!state || state.over || state.turn !== 'player' || aiRunning) return;

  const cardEl = e.target.closest('.card');

  // --- End Turn / UI buttons handled by their own listeners; ignore here ---
  if (e.target.closest('button')) return;

  // --- Enemy hero row clicked ---
  if (e.target.closest('.hero-row.enemy-row') && !cardEl) {
    if (selected && selected.kind === 'creature' && selected.side === 'player') { playerAttack(selected.index, { kind: 'hero' }); return; }
    if (selected && selected.kind === 'hand' && pendingTargetKind === 'enemy') { playerPlayHandCard(selected.index, { kind: 'hero' }); return; }
    return;
  }

  if (!cardEl) return;

  // --- Player hand card clicked ---
  if (cardEl.closest('#player-hand')) {
    const idx = parseInt(cardEl.dataset.index, 10);
    if (Number.isNaN(idx)) return;
    if (!canPlayCard('player', idx)) return;
    const card = CARD_BY_ID[state.player.hand[idx]];
    if (!card) return;

    const kind = card.type === 'spell' ? spellTargetKind(card) : 'none';

    // clicking the same card again deselects
    if (selected && selected.kind === 'hand' && selected.index === idx) {
      clearSelection();
      render();
      return;
    }

    if (card.type === 'creature' || kind === 'none') {
      playerPlayHandCard(idx, null);
      return;
    }
    if (kind === 'ownCreature' && state.player.board.length === 1) {
      // only one legal target: play immediately on it
      playerPlayHandCard(idx, { kind: 'creature', index: 0 });
      return;
    }
    if (kind === 'enemy' && state.enemy.board.length === 0) {
      // nothing but the hero to aim at
      playerPlayHandCard(idx, { kind: 'hero' });
      return;
    }
    // spell needs a target: select it and wait for the click
    selected = { kind: 'hand', index: idx };
    pendingTargetKind = kind;
    render();
    return;
  }

  // --- Player board clicked ---
  if (cardEl.dataset.side === 'player' && cardEl.closest('#player-board')) {
    const bidx = parseInt(cardEl.dataset.index, 10);
    if (Number.isNaN(bidx)) return;

    // aiming an own-creature spell
    if (selected && selected.kind === 'hand' && pendingTargetKind === 'ownCreature') {
      playerPlayHandCard(selected.index, { kind: 'creature', index: bidx });
      return;
    }
    // toggle attack selection
    const cre = state.player.board[bidx];
    if (selected && selected.kind === 'creature' && selected.side === 'player' && selected.index === bidx) {
      clearSelection(); render(); return;
    }
    if (selected && selected.kind === 'hand') {
      const sc = CARD_BY_ID[state.player.hand[selected.index]];
      if (sc && sc.type === 'spell') {
        if (spellTargetKind(sc) === 'ownCreature') { playerPlayHandCard(selected.index, { kind: 'creature', index: bidx }); return; }
        if (spellTargetKind(sc) === 'enemy') return; // not a legal target
      }
    }
    if (cre && cre.canAttack && cre.atk > 0) {
      selected = { kind: 'creature', side: 'player', index: bidx };
      pendingTargetKind = null;
      render();
    }
    return;
  }

  // --- Enemy board clicked ---
  if (cardEl.dataset.side === 'enemy' && cardEl.closest('#enemy-board')) {
    const eidx = parseInt(cardEl.dataset.index, 10);
    if (Number.isNaN(eidx)) return;
    if (selected && selected.kind === 'creature' && selected.side === 'player') {
      playerAttack(selected.index, { kind: 'creature', index: eidx });
      return;
    }
    if (selected && selected.kind === 'hand' && pendingTargetKind === 'enemy') {
      playerPlayHandCard(selected.index, { kind: 'creature', index: eidx });
      return;
    }
  }
}

function onKeyDown(e) {
  if (!state) return;
  if (e.key === 'Escape') {
    if (selected) { clearSelection(); render(); }
    return;
  }
  if (e.key === ' ' || e.code === 'Space') {
    e.preventDefault();
    endPlayerTurn();
    return;
  }
  if (state.over || state.turn !== 'player' || aiRunning) return;
  if (e.key >= '1' && e.key <= '7') {
    const idx = parseInt(e.key, 10) - 1;
    if (idx < 0 || idx >= state.player.hand.length) return;
    if (!canPlayCard('player', idx)) return;
    const card = CARD_BY_ID[state.player.hand[idx]];
    const kind = card.type === 'spell' ? spellTargetKind(card) : 'none';
    if (kind === 'enemy') {
      // keyboard aiming: hit the hero by default, or the strongest enemy creature if one is there
      let target = { kind: 'hero' };
      if (state.enemy.board.length > 0) {
        let best = 0;
        for (let i = 1; i < state.enemy.board.length; i++) if (state.enemy.board[i].hp <= 4 && state.enemy.board[best].hp > 4) best = i;
        target = { kind: 'creature', index: best };
      }
      playerPlayHandCard(idx, target);
    } else if (kind === 'ownCreature') {
      playerPlayHandCard(idx, null);
    } else {
      playerPlayHandCard(idx, null);
    }
  }
}

/* --------------------------------------------------------------------------
   Turn flow + win/loss record
   -------------------------------------------------------------------------- */
let wins = 0;
let losses = 0;

function loadRecord() {
  try {
    const w = parseInt(localStorage.getItem('emberfall-wins') || '0', 10);
    const l = parseInt(localStorage.getItem('emberfall-losses') || '0', 10);
    if (!Number.isNaN(w)) wins = w;
    if (!Number.isNaN(l)) losses = l;
  } catch { /* storage unavailable: keep 0 */ }
}

function saveRecord() {
  try {
    localStorage.setItem('emberfall-wins', String(wins));
    localStorage.setItem('emberfall-losses', String(losses));
  } catch { /* ignore */ }
}

function recordText() {
  return `Wins ${wins} \u00B7 Losses ${losses}`;
}

function finishGame() {
  if (!state || !state.over) return;
  aiRunning = false;
  if (state.winner === 'player') {
    wins += 1;
    saveRecord();
    ELS['win-record'].textContent = recordText();
    showScreen('win');
    Sound.win();
  } else {
    losses += 1;
    saveRecord();
    ELS['loss-record'].textContent = recordText();
    showScreen('loss');
    Sound.lose();
  }
  render();
}

function endPlayerTurn() {
  if (!state || state.over || state.turn !== 'player' || aiRunning) return;
  clearSelection();
  Sound.turn();
  // Hand the turn over, then start the enemy's turn: +1 max energy, refill, draw 1, creatures ready.
  state.turn = 'enemy';
  beginTurn('enemy');
  render();

  aiRunning = true;
  render();
  runAiTurn(() => {
    if (!state) { aiRunning = false; return; }
    if (state.over) { aiRunning = false; finishGame(); return; }
    beginTurn('player');
    aiRunning = false;
    Sound.turn();
    render();
    if (state.over) finishGame();
  });
}

function beginMatch() {
  setupGame();
  clearSelection();
  aiRunning = false;
  render();
  showScreen('table');
  Sound.turn();
}

/* --------------------------------------------------------------------------
   7. Screenshot modes: ?shot=title|table|win|loss
   -------------------------------------------------------------------------- */
function cardForBoard(id) {
  const card = CARD_BY_ID[id];
  return { id: card.id, name: card.name, atk: card.atk, hp: card.hp, maxHp: card.hp, canAttack: true, summonedThisTurn: false, rarity: card.rarity };
}

function setupShotTable() {
  state = createGameState();
  state.turn = 'player';
  state.turnCount = 5;

  // Both sides have 3 creatures, the player holds 5 cards, neither hero is at full life.
  state.player.hp = 18;
  state.enemy.hp = 11;
  state.player.maxEnergy = 5;
  state.player.energy = 3;
  state.enemy.maxEnergy = 5;
  state.enemy.energy = 2;

  state.player.board = [cardForBoard('ember_archer'), cardForBoard('cinder_scout'), cardForBoard('stone_sentinel')];
  state.enemy.board = [cardForBoard('ash_hound'), cardForBoard('flame_imp'), cardForBoard('magma_brute')];
  state.player.board.forEach((c) => { c.canAttack = true; c.summonedThisTurn = false; });
  state.enemy.board.forEach((c) => { c.canAttack = true; c.summonedThisTurn = false; });

  state.player.hand = ['fireball', 'ash_hound', 'spark', 'sun_priest', 'fury'];
  state.enemy.hand = ['flame_imp', 'spark', 'magma_brute', 'healing_light'];
  state.player.deck = ['cinder_scout', 'ash_bolt', 'inferno_drake', 'shield_ward', 'cinder_bat', 'fury', 'pyre_blast'];
  state.enemy.deck = ['ash_hound', 'stone_sentinel', 'ash_bolt', 'spark', 'ember_archer', 'fireball'];

  state.log = [
    'Your Stone Sentinel blocks the lane.',
    'Enemy Flame Imp attacks your Cinder Scout.',
    'You cast Spark on the enemy hero.',
    'Enemy summoned Ash Hound.',
    'You summoned Cinder Scout.',
    'Ashen Warden takes 1 damage from Ember Archer.',
  ];

  selected = null;
  pendingTargetKind = null;
  aiRunning = false;
  render();
  showScreen('table');
}

function boot() {
  cacheElements();
  loadRecord();

  const startBtn = ELS['btn-start'];
  const helpBtn = ELS['btn-help'];
  const helpPanel = ELS['help-panel'];
  if (startBtn) startBtn.addEventListener('click', (e) => { e.stopPropagation(); Sound.unlock(); beginMatch(); });
  if (helpBtn && helpPanel) helpBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = helpPanel.hidden;
    helpPanel.hidden = !open;
    helpBtn.setAttribute('aria-expanded', String(open));
  });
  if (ELS['btn-end-turn']) ELS['btn-end-turn'].addEventListener('click', (e) => { e.stopPropagation(); Sound.unlock(); endPlayerTurn(); });
  if (ELS['btn-win-again']) ELS['btn-win-again'].addEventListener('click', (e) => { e.stopPropagation(); Sound.unlock(); beginMatch(); });
  if (ELS['btn-loss-again']) ELS['btn-loss-again'].addEventListener('click', (e) => { e.stopPropagation(); Sound.unlock(); beginMatch(); });

  ELS.app.addEventListener('click', onAppClick);
  document.addEventListener('keydown', onKeyDown);

  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot === 'table') {
    setupShotTable();
  } else if (shot === 'win') {
    wins = 3; losses = 1;
    ELS['win-record'].textContent = recordText();
    showScreen('win');
  } else if (shot === 'loss') {
    wins = 2; losses = 2;
    ELS['loss-record'].textContent = recordText();
    showScreen('loss');
  } else {
    showScreen('title');
  }
}

/* --------------------------------------------------------------------------
   Exports for Node tests (browser ignores)
   -------------------------------------------------------------------------- */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CARDS, CARD_BY_ID, createGameState, setupGame, beginTurn, canPlayCard, playCard, attack, endPlayerTurn, spellTargetKind,
    getState: () => state,
  };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
