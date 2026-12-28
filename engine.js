/* 《双冕》规则引擎 */

const RAW_KEYS = ["wood", "stone", "clay", "ore"];
const GOODS_KEYS = ["glass", "paper"];
const ALL_RES = [...RAW_KEYS, ...GOODS_KEYS];

function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function emptyCost() {
  return { wood: 0, stone: 0, clay: 0, ore: 0, glass: 0, paper: 0 };
}

function addRes(target, source, times = 1) {
  if (!source) return target;
  for (const key of ALL_RES) target[key] += (source[key] || 0) * times;
  return target;
}

function createPlayer(index, name) {
  return {
    index,
    name,
    coins: 7,
    city: [clone(CAPITALS[index])],
    wonders: [],
    builtWonders: 0,
    extraTurns: 0,
  };
}

function cityCards(player) {
  return player.city;
}

function hasCard(player, id) {
  return player.city.some((card) => card.id === id) || player.wonders.some((w) => w.built && w.id === id);
}

function countType(player, type) {
  return player.city.filter((card) => card.type === type).length;
}

function scienceSet(player) {
  const set = new Set();
  for (const card of player.city) if (card.science) set.add(card.science);
  for (const wonder of player.wonders) if (wonder.built && wonder.science) set.add(wonder.science);
  return set;
}

function discountMap(player) {
  const map = {};
  for (const card of player.city) {
    if (card.discount === "raw") RAW_KEYS.forEach((key) => (map[key] = 1));
    if (card.discount === "goods") GOODS_KEYS.forEach((key) => (map[key] = 1));
  }
  return map;
}

function collectProduction(player) {
  const fixed = emptyCost();
  const flex = [];
  const sources = [...player.city, ...player.wonders.filter((w) => w.built)];
  for (const card of sources) {
    addRes(fixed, card.produce);
    if (card.produceChoice) flex.push(card.produceChoice.slice());
  }
  return { fixed, flex };
}

function opponentPrice(opponent, key, discounts) {
  if (discounts[key]) return 1;
  const prod = collectProduction(opponent);
  let amount = prod.fixed[key] || 0;
  for (const choice of prod.flex) if (choice.includes(key)) amount += 1;
  return 2 + amount;
}

function paymentPlan(player, opponent, card) {
  if (card.chain && hasCard(player, card.chain)) {
    return { ok: true, coins: 0, buy: emptyCost(), free: true };
  }
  const need = emptyCost();
  addRes(need, card.cost);
  const baseCoins = card.coins || 0;
  const { fixed, flex } = collectProduction(player);
  const discounts = discountMap(player);
  const missing = emptyCost();

  for (const key of ALL_RES) {
    missing[key] = Math.max(0, need[key] - fixed[key]);
  }

  const unusedFlex = flex.map((choice) => choice.slice());
  const buy = emptyCost();
  const order = ALL_RES.slice().sort((a, b) => opponentPrice(opponent, b, discounts) - opponentPrice(opponent, a, discounts));

  for (const key of order) {
    while (missing[key] > 0) {
      const idx = unusedFlex.findIndex((choice) => choice.includes(key));
      if (idx >= 0) {
        unusedFlex.splice(idx, 1);
        missing[key] -= 1;
      } else {
        buy[key] += 1;
        missing[key] -= 1;
      }
    }
  }

  let trade = 0;
  for (const key of ALL_RES) trade += buy[key] * opponentPrice(opponent, key, discounts);
  const coins = baseCoins + trade;
  return { ok: player.coins >= coins, coins, buy, free: false, trade };
}

function layoutSlots(age) {
  const { widths } = AGE_LAYOUTS[age];
  const slots = [];
  let id = 0;
  widths.forEach((width, row) => {
    for (let col = 0; col < width; col++) {
      const faceUp = AGE_LAYOUTS[age].invert ? row % 2 === 0 : row % 2 === 1 || row === 0 && false;
      slots.push({ id, row, col, width, faceUp: false, taken: false, card: null });
      id += 1;
    }
  });
  // Face pattern: accessible outer row starts face up, then alternate.
  const invert = AGE_LAYOUTS[age].invert;
  for (const slot of slots) {
    if (!invert) {
      const fromBottom = widths.length - 1 - slot.row;
      slot.faceUp = fromBottom % 2 === 0;
    } else {
      slot.faceUp = slot.row % 2 === 0;
    }
  }
  return slots;
}

function coveringIds(slots, slot, age) {
  const invert = AGE_LAYOUTS[age].invert;
  if (!invert) {
    const below = slots.filter((s) => s.row === slot.row + 1);
    if (!below.length) return [];
    return below.filter((s) => s.col === slot.col || s.col === slot.col + 1).map((s) => s.id);
  }
  const above = slots.filter((s) => s.row === slot.row - 1);
  if (!above.length) return [];
  return above.filter((s) => s.col === slot.col || s.col === slot.col + 1).map((s) => s.id);
}

function isAvailable(state, slotId) {
  const slot = state.slots[slotId];
  if (!slot || slot.taken) return false;
  return coveringIds(state.slots, slot, state.age).every((id) => state.slots[id].taken);
}

function revealOpen(state) {
  for (const slot of state.slots) {
    if (!slot.taken && isAvailable(state, slot.id)) slot.faceUp = true;
  }
}

function dealAge(state, age) {
  state.age = age;
  let deck;
  if (age === 1) deck = shuffle(AGE1);
  else if (age === 2) deck = shuffle(AGE2);
  else {
    const guilds = shuffle(GUILDS).slice(0, 3);
    deck = shuffle([...AGE3_BASE, ...guilds]);
  }
  state.slots = layoutSlots(age);
  state.slots.forEach((slot, i) => {
    slot.card = deck[i];
  });
  revealOpen(state);
}

function startDraft(names) {
  const wonders = shuffle(WONDERS);
  return {
    phase: "draft",
    names,
    pool: wonders.slice(0, 4),
    rest: wonders.slice(4),
    picks: [[], []],
    draftRound: 0,
    draftTurn: 0,
    draftTaken: 0,
    log: ["双方开始挑选奇迹。"],
  };
}

function draftPick(state, wonderId) {
  const idx = state.pool.findIndex((w) => w.id === wonderId);
  if (idx < 0) return state;
  const wonder = state.pool.splice(idx, 1)[0];
  state.picks[state.draftTurn].push({ ...clone(wonder), built: false, science: null });
  state.draftTaken += 1;
  state.log.unshift(`${state.names[state.draftTurn]} 选定奇迹「${wonder.name}」。`);

  const order = state.draftRound === 0 ? [0, 1, 1, 0] : [1, 0, 0, 1];
  if (state.draftTaken < 4) {
    state.draftTurn = order[state.draftTaken];
  } else if (state.draftRound === 0) {
    state.draftRound = 1;
    state.pool = state.rest;
    state.rest = [];
    state.draftTaken = 0;
    state.draftTurn = 1;
    state.log.unshift("第二轮奇迹挑选开始。");
  } else {
    return beginMatch(state);
  }
  return state;
}

function beginMatch(draft) {
  const state = {
    phase: "play",
    age: 1,
    turn: 0,
    starter: 0,
    military: 0,
    loot: { 3: false, 6: false, "-3": false, "-6": false },
    players: [createPlayer(0, draft.names[0]), createPlayer(1, draft.names[1])],
    slots: [],
    winner: null,
    winType: null,
    log: ["第一时代开始。"],
    pending: null,
    lastAction: null,
  };
  state.players[0].wonders = draft.picks[0];
  state.players[1].wonders = draft.picks[1];
  dealAge(state, 1);
  return state;
}

function builtWonderCount(state) {
  return state.players[0].builtWonders + state.players[1].builtWonders;
}

function applyMilitary(state, playerIndex, shields) {
  if (!shields) return;
  const dir = playerIndex === 0 ? 1 : -1;
  const before = state.military;
  state.military = Math.max(-9, Math.min(9, state.military + dir * shields));
  const after = state.military;
  const crossed = (mark) => (dir > 0 ? before < mark && after >= mark : before > mark && after <= mark);
  const victim = state.players[1 - playerIndex];
  if (crossed(dir > 0 ? 3 : -3) && !state.loot[String(dir > 0 ? 3 : -3)]) {
    const loss = Math.min(2, victim.coins);
    victim.coins -= loss;
    state.loot[String(dir > 0 ? 3 : -3)] = true;
    state.log.unshift(`${victim.name} 因战线后退失去 ${loss} 金。`);
  }
  if (crossed(dir > 0 ? 6 : -6) && !state.loot[String(dir > 0 ? 6 : -6)]) {
    const loss = Math.min(5, victim.coins);
    victim.coins -= loss;
    state.loot[String(dir > 0 ? 6 : -6)] = true;
    state.log.unshift(`${victim.name} 因战线大退失去 ${loss} 金。`);
  }
  if (after >= 9) {
    state.winner = 0;
    state.winType = "military";
    state.phase = "end";
  } else if (after <= -9) {
    state.winner = 1;
    state.winType = "military";
    state.phase = "end";
  }
}

function checkScience(state, playerIndex) {
  if (scienceSet(state.players[playerIndex]).size >= 5) {
    state.winner = playerIndex;
    state.winType = "science";
    state.phase = "end";
  }
}

function takeSlot(state, slotId) {
  const slot = state.slots[slotId];
  slot.taken = true;
  const card = slot.card;
  revealOpen(state);
  return card;
}

function finishTurn(state) {
  if (state.phase === "end") return;
  const remaining = state.slots.filter((s) => !s.taken).length;
  const player = state.players[state.turn];
  if (remaining > 0 && player.extraTurns > 0) {
    player.extraTurns -= 1;
    state.log.unshift(`${player.name} 因观星台再行动一次。`);
    return;
  }
  player.extraTurns = 0;
  if (remaining === 0) {
    if (state.age < 3) {
      const next = state.age + 1;
      const behind = state.military === 0 ? 1 - state.starter : state.military > 0 ? 1 : 0;
      state.starter = behind;
      state.turn = behind;
      dealAge(state, next);
      state.log.unshift(`第${next === 2 ? "二" : "三"}时代开始。`);
      return;
    }
    settleScore(state);
    return;
  }
  state.turn = 1 - state.turn;
}

function applyBuildEffects(state, playerIndex, card) {
  const player = state.players[playerIndex];
  if (card.gainCoins) player.coins += card.gainCoins;
  if (card.shields) applyMilitary(state, playerIndex, card.shields);
  if (card.science) checkScience(state, playerIndex);
}

function playBuild(state, slotId) {
  const player = state.players[state.turn];
  const opponent = state.players[1 - state.turn];
  const slot = state.slots[slotId];
  const plan = paymentPlan(player, opponent, slot.card);
  if (!plan.ok) return false;
  player.coins -= plan.coins;
  const card = takeSlot(state, slotId);
  player.city.push(card);
  applyBuildEffects(state, state.turn, card);
  state.log.unshift(`${player.name} 建成「${card.name}」。`);
  state.lastAction = { type: "build", card };
  finishTurn(state);
  return true;
}

function playDiscard(state, slotId) {
  const player = state.players[state.turn];
  const card = takeSlot(state, slotId);
  const bonus = 2 + countType(player, "trade");
  player.coins += bonus;
  state.log.unshift(`${player.name} 弃掉「${card.name}」，获得 ${bonus} 金。`);
  state.lastAction = { type: "discard", card };
  finishTurn(state);
  return true;
}

function playWonder(state, slotId, wonderId, sciencePick) {
  const player = state.players[state.turn];
  const opponent = state.players[1 - state.turn];
  if (builtWonderCount(state) >= 7) return false;
  const wonder = player.wonders.find((w) => w.id === wonderId && !w.built);
  if (!wonder) return false;
  const plan = paymentPlan(player, opponent, wonder);
  if (!plan.ok) return false;
  player.coins -= plan.coins;
  const buried = takeSlot(state, slotId);
  wonder.built = true;
  wonder.buried = buried.name;
  player.builtWonders += 1;
  if (wonder.gainCoins) player.coins += wonder.gainCoins;
  if (wonder.extraTurn) player.extraTurns += 1;
  if (wonder.sciencePick) {
    const owned = scienceSet(player);
    const pick = sciencePick && !owned.has(sciencePick) ? sciencePick : Object.keys(SCIENCE).find((k) => !owned.has(k));
    wonder.science = pick || null;
  }
  if (wonder.shields) applyMilitary(state, state.turn, wonder.shields);
  if (wonder.science) checkScience(state, state.turn);
  state.log.unshift(`${player.name} 建成奇迹「${wonder.name}」。`);
  state.lastAction = { type: "wonder", wonder };
  finishTurn(state);
  return true;
}

function civicPoints(player) {
  return player.city.reduce((sum, card) => sum + (card.points || 0), 0);
}

function wonderPoints(player) {
  return player.wonders.reduce((sum, w) => sum + (w.built ? w.points || 0 : 0), 0);
}

function tradeScore(player) {
  let points = 0;
  let coins = 0;
  for (const card of player.city) {
    if (card.tradePoints === "rawCoins") {
      coins += countType(player, "raw");
    }
    if (card.tradePoints === "rawScore") {
      const n = countType(player, "raw");
      points += n;
      coins += n;
    }
    if (card.tradePoints === "goodsScore") {
      const n = countType(player, "goods");
      points += n * 2;
      coins += n;
    }
    if (card.tradePoints === "tradeScore") {
      const n = countType(player, "trade");
      points += n;
      coins += n;
    }
  }
  return { points, coins };
}

function guildScore(player, opponent) {
  let points = 0;
  for (const card of player.city) {
    if (!card.guild) continue;
    if (card.guild === "raw") points += Math.max(countType(player, "raw"), countType(opponent, "raw")) * 2;
    if (card.guild === "goods") points += Math.max(countType(player, "goods"), countType(opponent, "goods")) * 2;
    if (card.guild === "science") points += Math.max(countType(player, "science"), countType(opponent, "science")) * 2;
    if (card.guild === "war") points += Math.max(countType(player, "war"), countType(opponent, "war")) * 2;
    if (card.guild === "rawgoods") {
      const a = countType(player, "raw") + countType(player, "goods");
      const b = countType(opponent, "raw") + countType(opponent, "goods");
      points += Math.max(a, b);
    }
    if (card.guild === "wonder") points += Math.max(player.builtWonders, opponent.builtWonders) * 2;
  }
  return points;
}

function militaryPoints(state, playerIndex) {
  const m = playerIndex === 0 ? state.military : -state.military;
  if (m >= 6) return 10;
  if (m >= 3) return 5;
  if (m >= 1) return 2;
  return 0;
}

function scorePlayer(state, index) {
  const player = state.players[index];
  const opponent = state.players[1 - index];
  const trade = tradeScore(player);
  const science = scienceSet(player);
  let sciencePts = science.size;
  const counts = {};
  for (const card of player.city) if (card.science) counts[card.science] = (counts[card.science] || 0) + 1;
  for (const wonder of player.wonders) if (wonder.built && wonder.science) counts[wonder.science] = (counts[wonder.science] || 0) + 1;
  for (const key of Object.keys(counts)) if (counts[key] >= 2) sciencePts += 3;
  const coinsAfterTrade = player.coins + trade.coins;
  return {
    civic: civicPoints(player),
    wonders: wonderPoints(player),
    trade: trade.points,
    guild: guildScore(player, opponent),
    science: sciencePts,
    military: militaryPoints(state, index),
    coins: Math.floor(coinsAfterTrade / 3),
    coinCount: coinsAfterTrade,
    total:
      civicPoints(player) +
      wonderPoints(player) +
      trade.points +
      guildScore(player, opponent) +
      sciencePts +
      militaryPoints(state, index) +
      Math.floor(coinsAfterTrade / 3),
  };
}

function settleScore(state) {
  const a = scorePlayer(state, 0);
  const b = scorePlayer(state, 1);
  state.scores = [a, b];
  if (a.total > b.total) state.winner = 0;
  else if (b.total > a.total) state.winner = 1;
  else if (a.civic > b.civic) state.winner = 0;
  else if (b.civic > a.civic) state.winner = 1;
  else state.winner = null;
  state.winType = "score";
  state.phase = "end";
  state.log.unshift("第三时代结束，开始清算国力。");
}

function availableWonderBuilds(state, playerIndex) {
  if (builtWonderCount(state) >= 7) return [];
  const player = state.players[playerIndex];
  const opponent = state.players[1 - playerIndex];
  return player.wonders.filter((w) => !w.built && paymentPlan(player, opponent, w).ok);
}
