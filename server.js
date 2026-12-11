const express = require("express");
const http = require("http");
const crypto = require("crypto");
const { Server } = require("socket.io");
const { MIN_PLAYERS, MAX_PLAYERS, roleCounts, winner, majorityTarget, consensusTarget } = require("./rules");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));
const rooms = new Map();
const NIGHT_MS = 60000, DAY_MS = 90000, LOBBY_GRACE_MS = 30000, END_TTL_MS = 3600000;
const randomCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();
const shuffle = a => { for (let i=a.length-1;i>0;i--) { const j=crypto.randomInt(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const living = room => [...room.players.values()].filter(p => p.alive);
function log(room, message) { room.log.push({message,at:Date.now()}); if(room.log.length>80) room.log.shift(); }
function find(socket) {
  const room = rooms.get(socket.data.roomCode);
  const player = room?.players.get(socket.data.playerId);
  return player && player.socketId === socket.id ? {room,player} : null;
}
function state(room, p) {
  return {
    code:room.code, phase:room.phase, hostId:room.hostId, minPlayers:MIN_PLAYERS, maxPlayers:MAX_PLAYERS,
    players:[...room.players.values()].map(x=>({id:x.id,name:x.name,alive:x.alive,connected:x.connected,isHost:x.id===room.hostId})),
    me:{id:p.id,name:p.name,role:p.role,alive:p.alive},
    mafiaChat:p.role==="Mafia"?room.mafiaChat.slice(-40):[],
    mafiaIds:p.role==="Mafia"?[...room.players.values()].filter(x=>x.role==="Mafia").map(x=>x.id):[],
    mafiaTeammates:p.role==="Mafia"?[...room.players.values()].filter(x=>x.role==="Mafia"&&x.id!==p.id).map(x=>x.name):[],
    submitted:room.phase==="day"?room.votes.has(p.id):room.phase==="night"?(p.role==="Mafia"?room.actions.mafia.has(p.id):p.role==="Doctor"?room.actions.doctorDone:p.role==="Detective"?room.actions.detectiveDone:false):false,
    log:room.log.slice(-30),deadline:room.deadline,winner:room.winner
  };
}
function broadcast(room) { for(const p of room.players.values()) if(p.connected&&p.socketId) io.to(p.socketId).emit("state",state(room,p)); }
function schedule(room,phase,duration,fn) {
  clearTimeout(room.timer); room.phase=phase; room.deadline=Date.now()+duration;
  room.timer=setTimeout(()=>fn(room),duration); broadcast(room);
}
function endIfWon(room) {
  room.winner=winner([...room.players.values()]);
  if(!room.winner) return false;
  clearTimeout(room.timer); room.phase="ended";room.deadline=null;
  log(room,`Game over! ${room.winner} win.`); broadcast(room);
  room.timer=setTimeout(()=>rooms.delete(room.code),END_TTL_MS);
  return true;
}
function startNight(room) {
  room.actions={mafia:new Map(),doctor:null,doctorDone:false,detectiveDone:false};
  room.mafiaChat=[];
  log(room,"Night phase: special roles may act privately.");
  schedule(room,"night",NIGHT_MS,resolveNight);
}
function resolveNight(room) {
  if(room.phase!=="night")return;
  const targets=new Set(living(room).filter(p=>p.role!=="Mafia").map(p=>p.id));
  // Each Mafia member proposes a target. A single victim is selected only
  // when all living Mafia agree; otherwise no kill takes place.
  const mafia=living(room).filter(p=>p.role==="Mafia");
  const target=consensusTarget(room.actions.mafia,mafia.map(p=>p.id),targets);
  if(target && target!==room.actions.doctor) {
    const p=room.players.get(target); p.alive=false;
    log(room,`${p.name} was eliminated during the night. Role: ${p.role}.`);
  } else if(target) log(room,"The Doctor saved the target.");
  else log(room,"No night elimination (no vote or a tie).");
  if(endIfWon(room))return;
  room.votes=new Map(); log(room,"Day phase: discuss and vote.");
  schedule(room,"day",DAY_MS,resolveDay);
}
function resolveDay(room) {
  if(room.phase!=="day")return;
  const target=majorityTarget(room.votes.values(),new Set(living(room).map(p=>p.id)));
  if(target) {const p=room.players.get(target);p.alive=false;log(room,`${p.name} was voted out. Role: ${p.role}.`);}
  else log(room,"No elimination: tied or missing votes.");
  if(endIfWon(room))return;
  startNight(room);
}
function allNightDone(room) {
  const a=room.actions, people=living(room);
  return people.filter(p=>p.role==="Mafia").every(p=>a.mafia.has(p.id)) &&
    (!people.some(p=>p.role==="Doctor")||a.doctorDone) &&
    (!people.some(p=>p.role==="Detective")||a.detectiveDone);
}
function removeLobbyPlayer(room,p) {
  room.players.delete(p.id); if(p.graceTimer)clearTimeout(p.graceTimer);
  if(!room.players.size){rooms.delete(room.code);return;}
  if(room.hostId===p.id) {room.hostId=room.players.values().next().value.id;log(room,"Host reassigned.");}
  broadcast(room);
}
function attach(socket,room,p,cb) {
  if(p.graceTimer)clearTimeout(p.graceTimer);
  if(p.socketId && p.socketId!==socket.id) io.sockets.sockets.get(p.socketId)?.disconnect(true);
  p.socketId=socket.id;p.connected=true;
  socket.data.roomCode=room.code;socket.data.playerId=p.id;
  cb?.({code:room.code,playerId:p.id,token:p.token});broadcast(room);
}
function cleanName(name) {return String(name??"").trim().slice(0,20);}
io.on("connection",socket=>{
  socket.on("createRoom",({name}={},cb)=>{
    if(find(socket))return cb?.({error:"Already in a room."});
    const n=cleanName(name);if(!n)return cb?.({error:"Enter your name."});
    let c;do{c=randomCode();}while(rooms.has(c));
    const p={id:crypto.randomUUID(),token:crypto.randomBytes(24).toString("hex"),name:n,role:null,alive:true,connected:true,socketId:null};
    const room={code:c,hostId:p.id,players:new Map([[p.id,p]]),phase:"lobby",log:[],mafiaChat:[],votes:new Map(),actions:{},deadline:null,winner:null,timer:null};
    rooms.set(c,room);attach(socket,room,p,cb);
  });
  socket.on("joinRoom",({code,name}={},cb)=>{
    if(find(socket))return cb?.({error:"Already in a room."});
    const c=String(code??"").trim().toUpperCase(),n=cleanName(name),room=rooms.get(c);
    if(!n)return cb?.({error:"Enter your name."});
    if(!room)return cb?.({error:"Room not found."});
    if(room.phase!=="lobby")return cb?.({error:"Game already started."});
    if(room.players.size>=MAX_PLAYERS)return cb?.({error:"Room full (15 players)."});
    const p={id:crypto.randomUUID(),token:crypto.randomBytes(24).toString("hex"),name:n,role:null,alive:true,connected:true,socketId:null};
    room.players.set(p.id,p);attach(socket,room,p,cb);
  });
  socket.on("resumeRoom",({code,playerId,token}={},cb)=>{
    const room=rooms.get(String(code??"").toUpperCase()),p=room?.players.get(playerId);
    if(!p||typeof token!=="string"||token!==p.token)return cb?.({error:"Session expired. Join a new game."});
    attach(socket,room,p,cb);
  });
  socket.on("startGame",cb=>{
    const f=find(socket);if(!f)return cb?.({error:"Not in a room."});
    const {room,player}=f;
    if(player.id!==room.hostId)return cb?.({error:"Only host can start."});
    if(room.phase!=="lobby")return cb?.({error:"Game already started."});
    if(room.players.size<MIN_PLAYERS||room.players.size>MAX_PLAYERS)return cb?.({error:"Requires 2 to 15 players."});
    if([...room.players.values()].some(p=>!p.connected))return cb?.({error:"Wait for all players to reconnect."});
    const roles=roleCounts(room.players.size);
    const deck=shuffle(Object.entries(roles).flatMap(([role,n])=>Array(n).fill(role)));
    shuffle([...room.players.values()]).forEach((p,i)=>{p.role=deck[i];p.alive=true;});
    log(room,`Game started with ${room.players.size} players. Roles assigned privately.`);
    startNight(room);cb?.({ok:true});
  });
  socket.on("nightAction",({targetId}={},cb)=>{
    const f=find(socket);if(!f)return cb?.({error:"Not in a room."});
    const {room,player}=f,target=room.players.get(targetId);
    if(room.phase!=="night"||!player.alive||!target?.alive)return cb?.({error:"Action unavailable."});
    if(player.role==="Mafia"){
      if(target.role==="Mafia"||target.id===player.id)return cb?.({error:"Choose a non-Mafia player."});
      room.actions.mafia.set(player.id,targetId);
    }else if(player.role==="Doctor"){
      room.actions.doctor=targetId;room.actions.doctorDone=true;
    }else if(player.role==="Detective"){
      if(target.id===player.id)return cb?.({error:"Choose another player."});
      room.actions.detectiveDone=true;
      socket.emit("investigation",{name:target.name,result:target.role==="Mafia"?"Mafia":"Not Mafia"});
    }else return cb?.({error:"No night action for your role."});
    cb?.({ok:true});
    if(allNightDone(room))resolveNight(room);else broadcast(room);
  });
  // Private, server-authorized Mafia-only discussion during the night.
  socket.on("mafiaMessage",({text}={},cb)=>{
    const f=find(socket);if(!f)return cb?.({error:"Not in a room."});
    const {room,player}=f;
    if(room.phase!=="night"||!player.alive||player.role!=="Mafia")
      return cb?.({error:"Mafia chat is only available to living Mafia at night."});
    const body=String(text??"").trim().slice(0,300);
    if(!body)return cb?.({error:"Enter a message."});
    if(room.mafiaChat.length>=60)room.mafiaChat.shift();
    room.mafiaChat.push({name:player.name,text:body,at:Date.now()});
    cb?.({ok:true});broadcast(room);
  });
  socket.on("dayVote",({targetId}={},cb)=>{
    const f=find(socket);if(!f)return cb?.({error:"Not in a room."});
    const {room,player}=f,target=room.players.get(targetId);
    if(room.phase!=="day"||!player.alive||!target?.alive||target.id===player.id)return cb?.({error:"Vote unavailable."});
    room.votes.set(player.id,targetId);cb?.({ok:true});
    if(living(room).every(p=>room.votes.has(p.id)))resolveDay(room);else broadcast(room);
  });
  socket.on("disconnect",()=>{
    const f=find(socket);if(!f)return;
    const {room,player}=f;player.connected=false;player.socketId=null;
    if(room.phase==="lobby")player.graceTimer=setTimeout(()=>{if(!player.connected&&room.players.has(player.id)&&room.phase==="lobby")removeLobbyPlayer(room,player);},LOBBY_GRACE_MS);
    broadcast(room);
  });
});
const PORT=process.env.PORT||3000;
server.listen(PORT,"0.0.0.0",()=>console.log(`Mafia Night listening on ${PORT}`));
