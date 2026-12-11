const socket=io(),$=id=>document.getElementById(id);
let state=null,session=null,previousPhase=null,soundEnabled=false,audioContext=null;
function playCue(type){
 if(!soundEnabled)return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  audioContext ||= new AC();
  if(audioContext.state==="suspended")audioContext.resume();
  const now=audioContext.currentTime;
  const tones=type==="night"?[220,165]:type==="day"?[440,660]:type==="ended"?[523,659,784]:[520];
  tones.forEach((freq,i)=>{
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type="sine";osc.frequency.value=freq;
    const at=now+i*.17;
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.055,at+.025);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.22);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start(at);osc.stop(at+.24);
  });
 }catch(e){console.warn("Sound unavailable",e);}
}
$("soundToggle").onclick=()=>{
 soundEnabled=!soundEnabled;
 $("soundToggle").textContent=soundEnabled?"🔊 Sounds on":"🔇 Enable sounds";
 $("soundToggle").setAttribute("aria-pressed",String(soundEnabled));
 if(soundEnabled)playCue("enabled");
};
$("mafiaForm").addEventListener("submit",e=>{
 e.preventDefault();const input=$("mafiaInput");
 const text=input.value.trim();if(!text)return;
 socket.emit("mafiaMessage",{text},r=>{if(r?.error)message(r.error);else input.value="";});
});
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function message(text){$("actionMessage").textContent=text||"";}
function enter(data){
 if(!data||data.error){$("entryError").textContent=data?.error||"Unable to connect.";return;}
 session={code:data.code,playerId:data.playerId,token:data.token};sessionStorage.setItem("mafiaSession",JSON.stringify(session));
 $("entry").classList.add("hidden");$("game").classList.remove("hidden");
 const url=new URL(location.href);url.searchParams.set("room",data.code);history.replaceState({},"",url);
 $("invite").replaceChildren();const text=document.createElement("span");text.textContent=`Invite link: ${url.href} `;
 const copy=document.createElement("button");copy.type="button";copy.textContent="Copy link";
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(url.href);copy.textContent="Copied!";}catch{copy.textContent="Select the link to copy";}};
 $("invite").append(text,copy);
}
$("roomCode").value=new URLSearchParams(location.search).get("room")||"";
$("create").onclick=()=>socket.emit("createRoom",{name:$("name").value},enter);
$("join").onclick=()=>socket.emit("joinRoom",{code:$("roomCode").value,name:$("name").value},enter);
$("start").onclick=()=>socket.emit("startGame",r=>{if(r?.error)message(r.error);});
try{session=JSON.parse(sessionStorage.getItem("mafiaSession"));}catch{session=null;}
socket.on("connect",()=>{if(session?.code&&session?.token)socket.emit("resumeRoom",session,r=>{if(r?.error){session=null;sessionStorage.removeItem("mafiaSession");$("entryError").textContent=r.error;}else enter(r);});});
socket.on("disconnect",()=>message("Connection lost. Reconnecting…"));
socket.on("state",s=>{if(previousPhase&&previousPhase!==s.phase)playCue(s.phase);previousPhase=s.phase;state=s;render();});
socket.on("investigation",r=>message(`Private investigation: ${r.name} is ${r.result}.`));
setInterval(()=>{if(!state?.deadline){$("timer").textContent="--:--";return;}const secs=Math.max(0,Math.ceil((state.deadline-Date.now())/1000));$("timer").textContent=`${String(Math.floor(secs/60)).padStart(2,"0")}:${String(secs%60).padStart(2,"0")}`;},1000);
function render(){
 if(!state?.me)return;
 const s=state,me=s.me;
 $("roomLabel").textContent=s.code;$("phase").textContent=s.phase.toUpperCase();$("count").textContent=`${s.players.length} / ${s.maxPlayers}`;
 $("start").classList.toggle("hidden",!(s.phase==="lobby"&&me.id===s.hostId));
 $("start").disabled=s.players.length<s.minPlayers||s.players.length>s.maxPlayers||s.players.some(p=>!p.connected);
 $("playerList").innerHTML=s.players.map(p=>`<div class="player ${p.alive?"":"dead"}"><span>${safe(p.name)} ${p.isHost?"★":""} ${p.id===me.id?"(you)":""}</span><small class="${p.connected?"online":"offline"}">${p.alive?(p.connected?"ONLINE":"OFFLINE"):"OUT"}</small></div>`).join("");
 $("roleCard").classList.toggle("hidden",!me.role);
 if(me.role){$("roleName").textContent=me.role;$("roleHint").textContent=({Mafia:"Coordinate with Mafia teammates to eliminate the town.",Detective:"Investigate one player each night.",Doctor:"Protect one player each night, including yourself.",Villager:"Discuss, deduce and vote during the day."})[me.role];$("teamHint").textContent=me.role==="Mafia"?`Mafia teammates: ${s.mafiaTeammates.join(", ")||"None"}`:"";}
 $("actionTitle").textContent=({lobby:"Waiting room",night:"Night phase",day:"Day vote",ended:"Game complete"})[s.phase];
 $("actionText").textContent=s.phase==="lobby"?`Host can start when 2–15 players are connected. ${s.players.length} joined.`:s.phase==="night"?"Special roles: choose a target before the timer ends.":s.phase==="day"?"Discuss and cast your vote before time runs out.":"Thanks for playing!";
 const chatAllowed=me.role==="Mafia"&&me.alive&&s.phase==="night";
 $("mafiaChatPanel").classList.toggle("hidden",!chatAllowed);
 if(chatAllowed){
   $("mafiaMessages").innerHTML=(s.mafiaChat||[]).map(m=>`<div class="chat-line"><b>${safe(m.name)}</b>: ${safe(m.text)}</div>`).join("");
 }
 $("targetList").replaceChildren();
 if(!me.alive){message("You were eliminated. You can still watch.");}
 else if(s.submitted){message("Choice submitted. You can change it until the phase ends.");}
 else if(s.phase==="lobby"||s.phase==="ended"){message("");}
 else if(s.phase==="night"&&me.role==="Villager"){message("Wait for morning.");}
 else{message("");}
 const canAct=me.alive&&(s.phase==="day"||(s.phase==="night"&&["Mafia","Doctor","Detective"].includes(me.role)));
 if(canAct)for(const p of s.players){if(!p.alive)continue;if(p.id===me.id&&!(s.phase==="night"&&me.role==="Doctor"))continue;if(s.phase==="night"&&me.role==="Mafia"&&(p.id===me.id||s.mafiaIds.includes(p.id)))continue;
 const b=document.createElement("button");b.type="button";b.className="target";b.textContent=p.name;
 b.onclick=()=>socket.emit(s.phase==="day"?"dayVote":"nightAction",{targetId:p.id},r=>message(r?.error||"Choice submitted."));$("targetList").append(b);
 }
 $("log").innerHTML=s.log.slice().reverse().map(e=>`<div class="event"><time>${new Date(e.at).toLocaleTimeString()}</time>${safe(e.message)}</div>`).join("");
 $("winner").classList.toggle("hidden",!s.winner);if(s.winner)$("winner").textContent=`${s.winner} win!`;
}
