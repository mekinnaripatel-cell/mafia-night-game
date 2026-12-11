const crypto=require('crypto');
const {PAIRS}=require('./words');
const MIN=3,MAX=15;
function imposters(n,desired){if(!Number.isInteger(n)||n<MIN||n>MAX)throw Error('3-15 players required');if(![1,2].includes(desired)||desired>=n)throw Error('Invalid imposter count');return desired;}
function pickPair(history,random=crypto.randomInt){const available=PAIRS.map((_,i)=>i).filter(i=>!history.includes(i));const pool=available.length?available:PAIRS.map((_,i)=>i);const id=pool[random(pool.length)];return {id,...PAIRS[id]};}
function winner(players){const live=players.filter(p=>p.alive),bad=live.filter(p=>p.imposter).length;return bad===0?'Crew':bad>=live.length-bad?'Imposters':null;}
function tally(votes,valid){const c=new Map();for(const id of votes.values())if(valid.has(id))c.set(id,(c.get(id)||0)+1);let max=0;for(const n of c.values())max=Math.max(max,n);const leaders=[...c].filter(([,n])=>n===max).map(([id])=>id);return {counts:Object.fromEntries(c),leaders,max,tied:leaders.length!==1};}
function wordLeak(text,word){const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();const clean=normalize(text),w=normalize(word);return !!w&&(' '+clean+' ').includes(' '+w+' ');}
module.exports={MIN,MAX,imposters,pickPair,winner,tally,wordLeak};
