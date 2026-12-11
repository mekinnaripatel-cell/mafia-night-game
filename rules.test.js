const test=require('node:test'),assert=require('node:assert/strict');
const {roles,winner,consensus,plurality}=require('./rules');
test('roles 2 through 15',()=>{for(let n=2;n<=15;n++){const r=roles(n);assert.equal(r.length,n);assert.equal(r.filter(x=>x==='Mafia').length,n<=7?1:2);assert.equal(r.filter(x=>x==='Detective').length,n>=3?1:0);assert.equal(r.filter(x=>x==='Doctor').length,n>=4?1:0);}});
test('reject invalid counts',()=>{for(const n of [0,1,16,100,2.5])assert.throws(()=>roles(n));});
test('Mafia one shared kill only when agreed',()=>{const valid=new Set(['a','b']);assert.equal(consensus(new Map([['m1','a'],['m2','a']]),[{id:'m1'},{id:'m2'}],valid),'a');assert.equal(consensus(new Map([['m1','a'],['m2','b']]),[{id:'m1'},{id:'m2'}],valid),null);assert.equal(consensus(new Map([['m1','a']]),[{id:'m1'},{id:'m2'}],valid),null);});
test('day tie and winner',()=>{assert.equal(plurality(['a','b'],new Set(['a','b'])),null);assert.equal(winner([{alive:true,role:'Mafia'},{alive:true,role:'Villager'}]),'Mafia');assert.equal(winner([{alive:false,role:'Mafia'},{alive:true,role:'Villager'}]),'Villagers');});
