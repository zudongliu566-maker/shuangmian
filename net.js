/* 房间联机：房主权威同步 */

const Net = {
  peer: null,
  conn: null,
  role: null,
  code: "",
  status: "idle",
  onStatus: null,
  onState: null,
  onAction: null,
  onHello: null,
};

function setNetStatus(status, detail) {
  Net.status = status;
  if (Net.onStatus) Net.onStatus(status, detail || "");
}

function makeRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function peerIdFor(code) {
  return "sm2c-" + String(code || "").trim().toLowerCase();
}

function closeNet() {
  try { if (Net.conn) Net.conn.close(); } catch (err) {}
  try { if (Net.peer) Net.peer.destroy(); } catch (err) {}
  Net.peer = null;
  Net.conn = null;
  Net.role = null;
  Net.code = "";
  setNetStatus("idle");
}

function bindConn(conn) {
  Net.conn = conn;
  conn.on("open", () => setNetStatus("connected"));
  conn.on("data", (msg) => {
    if (!msg || !msg.type) return;
    if (msg.type === "hello" && Net.onHello) Net.onHello(msg);
    if (msg.type === "state" && Net.onState) Net.onState(msg.state);
    if (msg.type === "action" && Net.onAction) Net.onAction(msg.action);
  });
  conn.on("close", () => setNetStatus("disconnected", "对方已离开房间"));
  conn.on("error", () => setNetStatus("error", "连接中断"));
}

function createRoom(code) {
  return new Promise((resolve, reject) => {
    if (typeof Peer === "undefined") {
      reject(new Error("联机组件加载失败"));
      return;
    }
    closeNet();
    Net.role = "host";
    Net.code = code;
    setNetStatus("connecting", "正在创建房间");
    const peer = new Peer(peerIdFor(code), { debug: 0 });
    Net.peer = peer;
    peer.on("open", () => {
      setNetStatus("waiting", "等待对方加入");
      resolve(code);
    });
    peer.on("connection", (conn) => {
      if (Net.conn) {
        conn.close();
        return;
      }
      bindConn(conn);
    });
    peer.on("error", (err) => {
      const message = err && err.type === "unavailable-id" ? "房间号被占用，请重试" : "创建房间失败";
      setNetStatus("error", message);
      reject(new Error(message));
    });
  });
}

function joinRoom(code) {
  return new Promise((resolve, reject) => {
    if (typeof Peer === "undefined") {
      reject(new Error("联机组件加载失败"));
      return;
    }
    closeNet();
    Net.role = "guest";
    Net.code = code;
    setNetStatus("connecting", "正在加入房间");
    const peer = new Peer({ debug: 0 });
    Net.peer = peer;
    peer.on("open", () => {
      const conn = peer.connect(peerIdFor(code), { reliable: true });
      bindConn(conn);
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(code);
      };
      if (conn.open) done();
      else conn.on("open", done);
      setTimeout(() => {
        if (!settled && !conn.open) {
          settled = true;
          setNetStatus("error", "加入超时，请检查房间号后重试");
          reject(new Error("加入超时，请检查房间号后重试"));
        }
      }, 12000);
    });
    peer.on("error", () => {
      setNetStatus("error", "加入失败，请检查房间号");
      reject(new Error("加入失败，请检查房间号"));
    });
  });
}

function sendNet(payload) {
  if (Net.conn && Net.conn.open) Net.conn.send(payload);
}

function broadcastState(state) {
  sendNet({ type: "state", state });
}
