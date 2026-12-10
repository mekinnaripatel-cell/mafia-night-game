const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const rooms = new Map();
const MAX_PLAYERS = 12;
const NIGHT_MS = 60000;
const DAY_MS = 90000;

function code() { return crypto.randomBytes(3).toString("hex").toUpperCase(); }
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function roomFor(socket) {
  const { roomCode, playerId } = socket.data;
  const room = rooms.get(roomCode);
  return room && room.players.get(playerId) ? { room, player: room.players.get(playerId) } : null;
}
function publicState(room, playerId) {
  const me = room.players.get(playerId);
  return {
    code: room.code, hostId: room.hostId, phase: room.phase,
    players: [...room.players.values()].map(p => ({
      id: p.id, name: p.name, alive: p.alive, connected: p.connected,
      isHost: p.id === room.hostId
    })),
    me: me ? { id: me.id, name: me.name, role: me.role, alive: me.alive } : null,
    mafiaTeammates: me && me.role === "Mafia"
      ? [...room.players.values()].filter(p => p.role === "Mafia" && p.id !== me.id).map(p => p.name)
      : [],
    log: room.log.slice(-30), deadline: room.deadline,
    winner: room.winner
  };
}
function sendRoom(room) {
  for (const p of room.players.values()) {
    if (p.socketId) io.to(p.socketId).emit("state", publicState(room, p.id));
  }
}
function say(room, message) {
  room.log.push({ message, at: Date.now() });
  if (room.log.length > 80) room.log.shift();
}
function alive(room) { return [...room.players.values()].filter(p => p.alive); }
function finishCheck(room) {
  const living = alive(room);
  const mafia = living.filter(p => p.role === "Mafia").length;
  const town = living.length - mafia;
  if (mafia === 0) room.winner = "Villagers";
  else if (mafia >= town) room.winner = "Mafia";
  if (room.winner) {
    room.phase = "ended";
    clearTimeout(room.timer);
    say(room, `Game over! ${room.winner} win.`);
    sendRoom(room);
    return true;
  }
  return false;
}
function startNight(room) {
  room.phase = "night";
  room.actions = { mafia: new Map(), doctor: null, detective: null };
  room.deadline = Date.now() + NIGHT_MS;
  say(room, "Night has fallen. Special roles, make your moves.");
  clearTimeout(room.timer);
  room.timer = setTimeout(() => resolveNight(room), NIGHT_MS);
  sendRoom(room);
}
function resolveNight(room) {
  if (room.phase !== "night") return;
  const votes = [...room.actions.mafia.values()];
  const counts = new Map();
  votes.forEach(id => counts.set(id, (counts.get(id) || 0) + 1));
  let target = null, high = 0;
  for (const [id, n] of counts) if (n > high) { target = id; high = n; }
  if (target && target !== room.actions.doctor) {
    const victim = room.players.get(target);
    if (victim && victim.alive) {
      victim.alive = false;
      say(room, `${victim.name} was eliminated during the night. They were ${victim.role}.`);
    }
  } else if (target) say(room, "Someone was targeted, but the Doctor saved them!");
  else say(room, "The night passed without an attack.");
  if (finishCheck(room)) return;
  room.phase = "day";
  room.votes = new Map();
  room.deadline = Date.now() + DAY_MS;
  say(room, "Daytime! Discuss, then vote to eliminate a player.");
  clearTimeout(room.timer);
  room.timer = setTimeout(() => resolveDay(room), DAY_MS);
  sendRoom(room);
}
function resolveDay(room) {
  if (room.phase !== "day") return;
  const counts = new Map();
  for (const id of room.votes.values()) counts.set(id, (counts.get(id) || 0) + 1);
  let target = null, high = 0, tied = false;
  for (const [id, n] of counts) {
    if (n > high) { target = id; high = n; tied = false; }
    else if (n === high) tied = true;
  }
  if (target && !tied) {
    const p = room.players.get(target);
    if (p && p.alive) { p.alive = false; say(room, `${p.name} was voted out. They were ${p.role}.`); }
  } else say(room, "The vote was tied or inconclusive. Nobody was eliminated.");
  if (finishCheck(room)) return;
  startNight(room);
}
io.on("connection", socket => {
  socket.on("createRoom", ({ name }, cb) => {
    const clean = String(name || "").trim().slice(0, 20);
    if (!clean) return cb({ error: "Enter a player name." });
    let c; do { c = code(); } while (rooms.has(c));
    const id = crypto.randomUUID();
    const room = { code: c, hostId: id, players: new Map(), phase: "lobby", log: [], votes: new Map(), actions: {}, deadline: null, winner: null };
    room.players.set(id, { id, name: clean, role: null, alive: true, connected: true, socketId: socket.id });
    rooms.set(c, room);
    socket.data.roomCode = c; socket.data.playerId = id;
    cb({ code: c, playerId: id }); sendRoom(room);
  });
  socket.on("joinRoom", ({ code: raw, name }, cb) => {
    const c = String(raw || "").trim().toUpperCase();
    const clean = String(name || "").trim().slice(0, 20);
    const room = rooms.get(c);
    if (!clean) return cb({ error: "Enter a player name." });
    if (!room) return cb({ error: "Room not found. Check the code." });
    if (room.phase !== "lobby") return cb({ error: "This game has already started." });
    if (room.players.size >= MAX_PLAYERS) return cb({ error: "This room is full (12 players maximum)." });
    const id = crypto.randomUUID();
    room.players.set(id, { id, name: clean, role: null, alive: true, connected: true, socketId: socket.id });
    socket.data.roomCode = c; socket.data.playerId = id;
    cb({ code: c, playerId: id }); sendRoom(room);
  });
  socket.on("startGame", cb => {
    const found = roomFor(socket);
    if (!found) return;
    const { room, player } = found;
    if (player.id !== room.hostId) return cb && cb({ error: "Only the host can start." });
    if (room.phase !== "lobby" || room.players.size !== MAX_PLAYERS) return cb && cb({ error: "Exactly 12 players are required to start." });
    const roles = shuffle(["Mafia", "Mafia", "Mafia", "Detective", "Doctor", "Villager", "Villager", "Villager", "Villager", "Villager", "Villager", "Villager"]);
    shuffle([...room.players.values()]).forEach((p, i) => { p.role = roles[i]; p.alive = true; });
    say(room, "The game has started. Roles have been secretly assigned.");
    startNight(room);
    if (cb) cb({ ok: true });
  });
  socket.on("nightAction", ({ targetId }, cb) => {
    const found = roomFor(socket);
    if (!found) return;
    const { room, player } = found;
    const target = room.players.get(targetId);
    if (room.phase !== "night" || !player.alive || !target || !target.alive || target.id === player.id)
      return cb && cb({ error: "That action is not available." });
    if (player.role === "Mafia") room.actions.mafia.set(player.id, targetId);
    else if (player.role === "Doctor") room.actions.doctor = targetId;
    else if (player.role === "Detective") {
      room.actions.detective = player.id;
      socket.emit("investigation", { name: target.name, result: target.role === "Mafia" ? "Mafia" : "Not Mafia" });
    } else return cb && cb({ error: "Your role has no night action." });
    if (cb) cb({ ok: true });
    const mafia = [...room.players.values()].filter(p => p.alive && p.role === "Mafia");
    const detective = [...room.players.values()].find(p => p.alive && p.role === "Detective");
    const doctor = [...room.players.values()].find(p => p.alive && p.role === "Doctor");
    const mafiaDone = mafia.every(p => room.actions.mafia.has(p.id));
    const detectiveDone = !detective || room.actions.detective === detective.id;
    const doctorDone = !doctor || room.actions.doctor !== null;
    if (mafiaDone && detectiveDone && doctorDone) resolveNight(room);
  });
  socket.on("dayVote", ({ targetId }, cb) => {
    const found = roomFor(socket);
    if (!found) return;
    const { room, player } = found;
    const target = room.players.get(targetId);
    if (room.phase !== "day" || !player.alive || !target || !target.alive || target.id === player.id)
      return cb && cb({ error: "That vote is not available." });
    room.votes.set(player.id, targetId);
    if (cb) cb({ ok: true });
    if (alive(room).every(p => room.votes.has(p.id))) resolveDay(room);
    else sendRoom(room);
  });
  socket.on("disconnect", () => {
    const found = roomFor(socket);
    if (found) {
      found.player.connected = false;
      found.player.socketId = null;
      sendRoom(found.room);
    }
  });
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Mafia Night running on port ${PORT}`));
