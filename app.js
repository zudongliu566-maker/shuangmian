/* 《双冕》界面与对局控制 */

const app = document.getElementById("app");
let state = null;
let ui = {
  screen: "title",
  modal: null,
  mode: "local",
  seat: null,
  names: ["玄城主", "沧城主"],
  myName: "玄城主",
  roomCode: "",
  joinCode: "",
  netText: "",
  error: "",
};

function isOnline() {
  return ui.mode === "online";
}

function mySeat() {
  return isOnline() ? ui.seat : null;
}

function currentActor() {
  if (!state) return null;
  if (state.phase === "draft") return state.draftTurn;
  if (state.phase === "play") return state.turn;
  return null;
}

function canAct() {
  if (!state) return false;
  if (!isOnline()) return true;
  return mySeat() === currentActor();
}

function afterStateChange() {
  if (!state) return;
  if (state.phase === "draft") ui.screen = "draft";
  if (state.phase === "play") ui.screen = "play";
  if (state.phase === "end") {
    ui.screen = "end";
    if (!state.scores) state.scores = [scorePlayer(state, 0), scorePlayer(state, 1)];
  }
  if (isOnline() && Net.role === "host") broadcastState(state);
}

function applyAction(action) {
  if (!state || !action) return false;
  if (action.kind === "draft") {
    if (state.phase !== "draft") return false;
    state = draftPick(state, action.id);
    return true;
  }
  if (state.phase !== "play") return false;
  if (action.kind === "build") return playBuild(state, action.slotId);
  if (action.kind === "discard") return playDiscard(state, action.slotId);
  if (action.kind === "wonder") return playWonder(state, action.slotId, action.wonderId, action.science);
  return false;
}

function commitAction(action) {
  if (isOnline() && Net.role === "guest") {
    sendNet({ type: "action", action });
    ui.modal = null;
    render();
    return;
  }
  if (!canAct() && isOnline()) return;
  applyAction(action);
  ui.modal = null;
  afterStateChange();
  render();
}

function resText(cost) {
  if (!cost) return "";
  return ALL_RES.filter((key) => cost[key]).map((key) => `${RES[key].short}${cost[key] > 1 ? "×" + cost[key] : ""}`).join(" ");
}

function cardCostText(card) {
  const bits = [];
  if (card.coins) bits.push(`${card.coins}金`);
  const res = resText(card.cost);
  if (res) bits.push(res);
  if (card.chain) bits.push("可连锁");
  return bits.join(" · ") || "免费";
}

function productionSummary(player) {
  const { fixed, flex } = collectProduction(player);
  const chips = ALL_RES.filter((key) => fixed[key]).map((key) => `${RES[key].short}${fixed[key]}`);
  if (flex.length) chips.push(`自选×${flex.length}`);
  return chips;
}

function typeClass(card) {
  return card.type || "wonder";
}

function renderCard(card, extraClass = "", attrs = "", compact = false) {
  if (!card) return "";
  const meta = TYPE_META[card.type] || TYPE_META.wonder;
  return `
    <button class="card ${typeClass(card)} ${extraClass} ${compact ? "compact" : ""}" ${attrs}>
      <div class="band"></div>
      <div class="body">
        <div class="kind">${meta.name}</div>
        <h4>${card.name}</h4>
        ${compact ? "" : `<p>${card.desc || ""}</p>`}
        <div class="cost">${cardCostText(card)}</div>
      </div>
    </button>
  `;
}

function renderBack(extraClass = "") {
  return `<button class="card back compact ${extraClass}" disabled><div class="back-mark">双冕</div></button>`;
}

function titleScreen() {
  return `
    <section class="title-screen">
      <div class="title-card">
        <p class="eyebrow">TWO CROWNS</p>
        <h1>双冕</h1>
        <p class="subtitle">双人策略桌游 · 三时代争锋</p>
        <p class="lead">两位城主轮流从公共牌阵中取牌。可以同机对弈，也可以创建房间，用两台手机远程对局。</p>
        <div class="actions">
          <button class="btn solid" data-act="setup-local">同机对战</button>
          <button class="btn" data-act="setup-online">联机对战</button>
          <button class="btn ghost" data-act="rules">查看规则</button>
        </div>
      </div>
    </section>
  `;
}

function setupScreen() {
  if (ui.mode === "online") return onlineSetupScreen();
  return `
    <section class="screen">
      <div class="panel setup">
        <h2>同机入席</h2>
        <p class="hint">同一台设备轮流操作。建议先看一遍规则，再开始第一局。</p>
        <div class="names">
          <div class="field">
            <label>玄方城主</label>
            <input id="name0" maxlength="8" value="${ui.names[0]}" />
          </div>
          <div class="field">
            <label>沧方城主</label>
            <input id="name1" maxlength="8" value="${ui.names[1]}" />
          </div>
        </div>
        <div class="actions">
          <button class="btn ghost" data-act="title">返回</button>
          <button class="btn solid" data-act="begin-draft">挑选奇迹</button>
        </div>
      </div>
    </section>
  `;
}

function onlineSetupScreen() {
  return `
    <section class="screen">
      <div class="panel setup">
        <h2>联机对战</h2>
        <p class="hint">一人创建房间，另一人输入房间号加入。双方用各自的手机或电脑即可。</p>
        <div class="field">
          <label>你的名号</label>
          <input id="myName" maxlength="8" value="${ui.myName}" />
        </div>
        <div class="online-grid">
          <div class="rule">
            <strong>创建房间</strong>
            <p>生成四位房间号，发给对方。</p>
            <button class="btn solid" data-act="create-room">创建房间</button>
          </div>
          <div class="rule">
            <strong>加入房间</strong>
            <p>输入对方发来的房间号。</p>
            <input id="joinCode" maxlength="4" value="${ui.joinCode}" placeholder="例如 A7K2" />
            <button class="btn" data-act="join-room">加入房间</button>
          </div>
        </div>
        ${ui.error ? `<p class="error-text">${ui.error}</p>` : ""}
        <div class="actions">
          <button class="btn ghost" data-act="title">返回</button>
        </div>
      </div>
    </section>
  `;
}

function lobbyScreen() {
  return `
    <section class="screen">
      <div class="panel setup lobby">
        <p class="eyebrow">房间号</p>
        <h2 class="room-code">${ui.roomCode}</h2>
        <p class="hint">${ui.netText || "等待对方加入"}</p>
        <p class="hint">把房间号发给对方。对方打开同一页面，选择联机对战并加入即可。</p>
        <div class="actions">
          <button class="btn" data-act="copy-code">复制房间号</button>
          <button class="btn ghost" data-act="title">离开房间</button>
        </div>
      </div>
    </section>
  `;
}

function rulesModal() {
  return `
    <div class="modal-backdrop" data-act="close-modal">
      <div class="panel modal" data-stop="1">
        <h3>规则摘要</h3>
        <p>对局分三个时代。每个时代铺开二十张牌，只有不被压住的牌可以拿取。背面牌在被揭开后翻开。</p>
        <p>建成建筑需支付金币与资源。若已拥有连锁前置建筑，部分后期建筑可免费建成。弃牌可获得 2 金，每座商贸建筑再加 1 金。</p>
        <p>军事轨共十九格。越过对方第三、第六格时，对方分别失去 2 金、5 金。抵达对方都城则立即获胜。</p>
        <p>学术符号共六种。集齐五种不同符号立即获胜。终局分数包括民生、奇迹、商贸、行会、学术、军事优势，以及每 3 金 1 分。</p>
        <div class="actions"><button class="btn solid" data-act="close-modal">明白了</button></div>
      </div>
    </div>
  `;
}

function draftScreen() {
  const picker = state.names[state.draftTurn];
  const mine = canAct();
  return `
    <section class="screen">
      <div class="panel draft">
        <h2>挑选奇迹</h2>
        <p class="hint">${mine ? `当前由 <b>${picker}</b> 选择一座奇迹。` : `等待 <b>${picker}</b> 选择奇迹。`}每人最终持有四座。</p>
        <div class="wonder-grid">
          ${state.pool.map((wonder) => renderCard({ ...wonder, type: "wonder" }, `wonder-pick ${mine ? "available" : "locked"}`, mine ? `data-act="draft" data-id="${wonder.id}"` : "disabled")).join("")}
        </div>
        <div class="legend">
          <span>${state.names[0]}：${state.picks[0].map((w) => w.name).join("、") || "尚未选择"}</span>
          <span>${state.names[1]}：${state.picks[1].map((w) => w.name).join("、") || "尚未选择"}</span>
        </div>
      </div>
    </section>
  `;
}

function playerBoard(player, active) {
  const sci = [...scienceSet(player)].map((id) => SCIENCE[id].name).join(" · ") || "尚未开展";
  const you = isOnline() && ui.seat === player.index ? " · 你" : "";
  return `
    <aside class="panel player-board p${player.index} ${active ? "active" : ""}">
      <div class="player-head">
        <h3>${player.name}${you}</h3>
        <div class="coins">${player.coins} 金</div>
      </div>
      <div class="stat-row">
        <span class="chip">建筑 ${player.city.length}</span>
        <span class="chip">奇迹 ${player.builtWonders}/4</span>
      </div>
      <div class="res-row">${productionSummary(player).map((text) => `<span class="chip">${text}</span>`).join("")}</div>
      <div class="sci-row"><span class="chip">学术 ${scienceSet(player).size}/5 · ${sci}</span></div>
      <details class="board-details" ${window.innerWidth > 980 ? "open" : ""}>
        <summary>城邦详情</summary>
        <div class="wonder-list">
          ${player.wonders.map((w) => `<div class="mini ${w.built ? "built" : "idle"}"><b>${w.name}</b><span>${w.built ? "已建成" : cardCostText(w)}</span></div>`).join("")}
        </div>
        <div class="city-list">
          ${player.city.map((card) => `<div class="mini"><b>${card.name}</b><span>${TYPE_META[card.type].name}</span></div>`).join("")}
        </div>
      </details>
    </aside>
  `;
}

function militaryTrack() {
  const cells = [];
  for (let i = -9; i <= 9; i++) {
    const cls = [
      "cell",
      i === 0 ? "mid" : "",
      Math.abs(i) >= 3 && Math.abs(i) < 9 ? "zone" : "",
      Math.abs(i) === 9 ? "capital" : "",
    ].join(" ");
    cells.push(`<div class="${cls}">${state.military === i ? '<div class="pawn"></div>' : ""}</div>`);
  }
  return `
    <section class="panel military">
      <h3>军事轨</h3>
      <div class="track">${cells.join("")}</div>
      <div class="track-labels"><span>${state.players[0].name} 都城</span><span>中线</span><span>${state.players[1].name} 都城</span></div>
    </section>
  `;
}

function pyramid() {
  const rows = [];
  const widths = AGE_LAYOUTS[state.age].widths;
  let cursor = 0;
  widths.forEach((width) => {
    const cards = [];
    for (let i = 0; i < width; i++) {
      const slot = state.slots[cursor++];
      if (slot.taken) {
        cards.push(`<button class="card compact taken" disabled></button>`);
      } else if (!slot.faceUp) {
        cards.push(renderBack("locked"));
      } else {
        const open = isAvailable(state, slot.id);
        const act = open && canAct() ? "open-card" : "inspect-card";
        cards.push(renderCard(slot.card, open ? "available" : "locked", `data-act="${act}" data-id="${slot.id}"`, true));
      }
    }
    rows.push(`<div class="py-row">${cards.join("")}</div>`);
  });
  return `<section class="panel table"><div class="pyramid">${rows.join("")}</div></section>`;
}

function playScreen() {
  const current = state.players[state.turn];
  const turnText = canAct() ? `轮到 ${current.name}` : `等待 ${current.name}`;
  const left = isOnline() && ui.seat === 1 ? state.players[1] : state.players[0];
  const right = left === state.players[0] ? state.players[1] : state.players[0];
  return `
    <section class="screen play-screen">
      <div class="shell">
        <div class="topbar">
          <div class="brand">
            <h1>双冕</h1>
            <span class="age-pill">第${["", "一", "二", "三"][state.age]}时代</span>
          </div>
          <div class="turn-pill">${turnText}</div>
          <button class="btn ghost" data-act="rules">规则</button>
        </div>
        ${isOnline() && ui.netText ? `<p class="net-banner">${ui.netText}</p>` : ""}
        <div class="layout">
          ${playerBoard(left, state.turn === left.index)}
          <div class="center">
            ${militaryTrack()}
            ${pyramid()}
            <div class="legend board-legend">
              <span><i class="dot" style="background:#8a5a32"></i>原料</span>
              <span><i class="dot" style="background:#6d7380"></i>工艺</span>
              <span><i class="dot" style="background:#3b628c"></i>民生</span>
              <span><i class="dot" style="background:#8d3030"></i>军事</span>
              <span><i class="dot" style="background:#2d6a4f"></i>学术</span>
              <span><i class="dot" style="background:#a67c1a"></i>商贸</span>
              <span><i class="dot" style="background:#5b3d72"></i>行会</span>
              <span>金边牌可拿取</span>
            </div>
            <div class="panel log">${state.log.slice(0, 8).map((line) => `<div>${line}</div>`).join("")}</div>
          </div>
          ${playerBoard(right, state.turn === right.index)}
        </div>
      </div>
    </section>
  `;
}

function actionModal() {
  const slot = state.slots[ui.modal.slotId];
  const card = slot.card;
  const inspectOnly = ui.modal.inspect || !canAct();
  const player = state.players[state.turn];
  const opponent = state.players[1 - state.turn];
  const plan = paymentPlan(player, opponent, card);
  const wonders = availableWonderBuilds(state, state.turn);
  const buyText = ALL_RES.filter((key) => plan.buy[key]).map((key) => `${RES[key].name}${plan.buy[key]}`).join("、");
  return `
    <div class="modal-backdrop" data-act="close-modal">
      <div class="panel modal" data-stop="1">
        <h3>${card.name}</h3>
        <p>${TYPE_META[card.type].name} · ${card.desc}</p>
        <p>建造费用：${plan.free ? "连锁免费" : `${plan.coins} 金${buyText ? `（含购入 ${buyText}）` : ""}`}</p>
        ${inspectOnly ? `<p>${canAct() ? "此牌仍被压住，揭开后才能拿取。" : "现在是对方回合，你可以先查看牌面。"}</p>` : `
        <div class="choice-list">
          <button class="choice" data-act="build" ${plan.ok ? "" : "disabled"}>建成此牌${plan.ok ? "" : " · 资源或金币不足"}</button>
          <button class="choice" data-act="discard">弃牌，获得 ${2 + countType(player, "trade")} 金</button>
          ${wonders.map((wonder) => `<button class="choice" data-act="wonder" data-id="${wonder.id}">兴建奇迹「${wonder.name}」· ${paymentPlan(player, opponent, wonder).coins} 金</button>`).join("")}
        </div>`}
        <div class="actions"><button class="btn ghost" data-act="close-modal">${inspectOnly ? "关闭" : "取消"}</button></div>
      </div>
    </div>
  `;
}

function scienceModal() {
  const owned = scienceSet(state.players[state.turn]);
  const options = Object.values(SCIENCE).filter((item) => !owned.has(item.id));
  return `
    <div class="modal-backdrop">
      <div class="panel modal">
        <h3>太学择业</h3>
        <p>选择一种尚未掌握的学术符号。</p>
        <div class="choice-list">
          ${options.map((item) => `<button class="choice" data-act="science" data-id="${item.id}">${item.name}</button>`).join("")}
        </div>
      </div>
    </div>
  `;
}

function endScreen() {
  const winnerText =
    state.winner === null
      ? "双方国力相当，此局平手。"
      : `${state.players[state.winner].name} 夺得冠冕。`;
  const reason = {
    military: "以军事压抵对方都城。",
    science: "以五种学术贯通天下。",
    score: "第三时代结束后国力更高。",
  }[state.winType];
  const scores = state.scores || [scorePlayer(state, 0), scorePlayer(state, 1)];
  const rows = [
    ["民生", "civic"],
    ["奇迹", "wonders"],
    ["商贸", "trade"],
    ["行会", "guild"],
    ["学术", "science"],
    ["军事", "military"],
    ["金币", "coins"],
    ["总分", "total"],
  ];
  return `
    <section class="screen">
      <div class="panel end">
        <p class="eyebrow">终局</p>
        <h2>${winnerText}</h2>
        <p class="hint">${reason}</p>
        <table class="score-table">
          <thead><tr><th>项目</th><th>${state.players[0].name}</th><th>${state.players[1].name}</th></tr></thead>
          <tbody>
            ${rows.map(([label, key]) => `<tr><td>${label}</td><td>${scores[0][key]}</td><td>${scores[1][key]}</td></tr>`).join("")}
          </tbody>
        </table>
        <div class="actions">
          <button class="btn ghost" data-act="title">回到首页</button>
          ${isOnline() ? "" : `<button class="btn solid" data-act="setup-local">再来一局</button>`}
        </div>
      </div>
    </section>
  `;
}

function render() {
  let html = "";
  if (ui.screen === "title") html = titleScreen();
  if (ui.screen === "setup") html = setupScreen();
  if (ui.screen === "lobby") html = lobbyScreen();
  if (ui.screen === "draft") html = draftScreen();
  if (ui.screen === "play") html = playScreen();
  if (ui.screen === "end") html = endScreen();
  if (ui.modal === "rules") html += rulesModal();
  if (ui.modal && ui.modal.type === "card") html += actionModal();
  if (ui.modal && ui.modal.type === "science") html += scienceModal();
  app.innerHTML = html;
}

function readLocalNames() {
  const a = document.getElementById("name0");
  const b = document.getElementById("name1");
  ui.names = [
    (a && a.value.trim()) || "玄城主",
    (b && b.value.trim()) || "沧城主",
  ];
}

function readOnlineName() {
  const input = document.getElementById("myName");
  ui.myName = (input && input.value.trim()) || "城主";
}

function startHostMatch(guestName) {
  ui.names = [ui.myName || "玄城主", guestName || "沧城主"];
  state = startDraft(ui.names);
  ui.screen = "draft";
  ui.modal = null;
  afterStateChange();
  render();
}

function bindNetHandlers() {
  Net.onStatus = (status, detail) => {
    if (status === "waiting") ui.netText = "等待对方加入";
    else if (status === "connecting") ui.netText = detail || "连接中";
    else if (status === "connected") ui.netText = "已连接";
    else if (status === "disconnected" || status === "error") ui.netText = detail || "连接中断";
    if (ui.screen === "lobby" || ui.screen === "play" || ui.screen === "draft") render();
  };
  Net.onHello = (msg) => {
    if (Net.role !== "host") return;
    startHostMatch(msg.name);
  };
  Net.onState = (next) => {
    state = next;
    ui.modal = null;
    ui.netText = "已连接";
    afterStateChange();
    render();
  };
  Net.onAction = (action) => {
    if (Net.role !== "host" || !state) return;
    const actor = currentActor();
    if (actor !== 1) return;
    applyAction(action);
    afterStateChange();
    render();
  };
}

async function hostRoom() {
  readOnlineName();
  ui.error = "";
  ui.seat = 0;
  ui.mode = "online";
  bindNetHandlers();
  for (let i = 0; i < 4; i++) {
    const code = makeRoomCode();
    try {
      await createRoom(code);
      ui.roomCode = code;
      ui.screen = "lobby";
      render();
      return;
    } catch (err) {
      ui.error = err.message;
    }
  }
  ui.screen = "setup";
  render();
}

async function guestRoom() {
  readOnlineName();
  const input = document.getElementById("joinCode");
  ui.joinCode = ((input && input.value) || "").trim().toUpperCase();
  ui.error = "";
  if (ui.joinCode.length !== 4) {
    ui.error = "请输入四位房间号";
    render();
    return;
  }
  ui.seat = 1;
  ui.mode = "online";
  bindNetHandlers();
  try {
    await joinRoom(ui.joinCode);
    ui.roomCode = ui.joinCode;
    sendNet({ type: "hello", name: ui.myName });
    ui.screen = "lobby";
    ui.netText = "已加入，等待房主开局";
    render();
  } catch (err) {
    ui.error = err.message;
    ui.screen = "setup";
    render();
  }
}

app.addEventListener("click", (event) => {
  const stop = event.target.closest("[data-stop]");
  const target = event.target.closest("[data-act]");
  if (!target) return;
  if (target.classList.contains("modal-backdrop") && stop && event.target !== target) return;
  const act = target.dataset.act;

  if (act === "setup-local") {
    closeNet();
    ui.mode = "local";
    ui.seat = null;
    ui.screen = "setup";
    ui.modal = null;
    ui.error = "";
    render();
    return;
  }
  if (act === "setup-online") {
    closeNet();
    ui.mode = "online";
    ui.screen = "setup";
    ui.modal = null;
    ui.error = "";
    render();
    return;
  }
  if (act === "title") {
    closeNet();
    ui.screen = "title";
    ui.modal = null;
    ui.mode = "local";
    ui.seat = null;
    ui.netText = "";
    ui.error = "";
    state = null;
    render();
    return;
  }
  if (act === "rules") {
    ui.modal = "rules";
    render();
    return;
  }
  if (act === "close-modal") {
    ui.modal = null;
    render();
    return;
  }
  if (act === "begin-draft") {
    readLocalNames();
    state = startDraft(ui.names);
    ui.screen = "draft";
    render();
    return;
  }
  if (act === "create-room") {
    hostRoom();
    return;
  }
  if (act === "join-room") {
    guestRoom();
    return;
  }
  if (act === "copy-code") {
    if (navigator.clipboard && ui.roomCode) navigator.clipboard.writeText(ui.roomCode);
    ui.netText = "房间号已复制";
    render();
    return;
  }
  if (act === "draft") {
    if (!canAct()) return;
    commitAction({ kind: "draft", id: target.dataset.id });
    return;
  }
  if (act === "open-card") {
    ui.modal = { type: "card", slotId: Number(target.dataset.id), inspect: false };
    render();
    return;
  }
  if (act === "inspect-card") {
    ui.modal = { type: "card", slotId: Number(target.dataset.id), inspect: true };
    render();
    return;
  }
  if (act === "build") {
    commitAction({ kind: "build", slotId: ui.modal.slotId });
    return;
  }
  if (act === "discard") {
    commitAction({ kind: "discard", slotId: ui.modal.slotId });
    return;
  }
  if (act === "wonder") {
    const wonderId = target.dataset.id;
    const wonder = state.players[state.turn].wonders.find((w) => w.id === wonderId);
    if (wonder && wonder.sciencePick) {
      ui.modal = { type: "science", slotId: ui.modal.slotId, wonderId };
      render();
      return;
    }
    commitAction({ kind: "wonder", slotId: ui.modal.slotId, wonderId });
    return;
  }
  if (act === "science") {
    commitAction({
      kind: "wonder",
      slotId: ui.modal.slotId,
      wonderId: ui.modal.wonderId,
      science: target.dataset.id,
    });
  }
});

render();
