const MIN=2,MAX=15;
function roles(n){if(!Number.isInteger(n)||n<MIN||n>MAX)throw Error('2–15 players required');const mafia=n<=7?1:2,detective=n>=3?1:0,doctor=n>=4?1:0;return ['Mafia',...Array(mafia-1).fill('Mafia'),...Array(detective).fill('Detective'),...Array(doctor).fill('Doctor'),...Array(n-mafia-detective-doctor).fill('Villager')];}
function winner(players){const live=players.filter(p=>p.alive),m=live.filter(p=>p.role==='Mafia').length;return m===0?'Villagers':m>=live.length-m?'Mafia':null;}
function consensus(votes,mafia,valid){const ids=mafia.map(p=>votes.get(p.id));return ids.length&&ids.every(x=>x&&x===ids[0])&&valid.has(ids[0])?ids[0]:null;}
function plurality(votes,valid){const count=new Map();for(const id of votes)if(valid.has(id))count.set(id,(count.get(id)||0)+1);let best=null,high=0,tie=false;for(const [id,n] of count){if(n>high){best=id;high=n;tie=false;}else if(n===high)tie=true;}return tie?null:best;}
module.exports={MIN,MAX,roles,winner,consensus,plurality};
