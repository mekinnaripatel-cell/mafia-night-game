const test = require('node:test');
const assert = require('node:assert/strict');
const {roleCounts,winner,majorityTarget,consensusTarget} = require('./rules');
test('all permitted sizes allocate exactly n roles and requested mafia', () => {
  for(let n=2;n<=15;n++) {
    const r=roleCounts(n);
    assert.equal(Object.values(r).reduce((a,b)=>a+b,0),n);
    assert.equal(r.Mafia,n<=7?1:2);
    assert.ok(r.Villager>=0);
    assert.equal(r.Detective,n>=3?1:0);
    assert.equal(r.Doctor,n>=4?1:0);
  }
});
test('invalid sizes rejected',()=>{
  for(const n of [0,1,16,100,7.5,-1]) assert.throws(()=>roleCounts(n),RangeError);
});
test('winner by mafia parity and mafia elimination',()=>{
  assert.equal(winner([{alive:true,role:'Mafia'},{alive:true,role:'Villager'}]),'Mafia');
  assert.equal(winner([{alive:true,role:'Villager'},{alive:false,role:'Mafia'}]),'Villagers');
  assert.equal(winner([{alive:true,role:'Mafia'},{alive:true,role:'Villager'},{alive:true,role:'Villager'}]),null);
});
test('tie, empty votes, and ineligible targets never eliminate',()=>{
  const ids=new Set(['a','b']);
  assert.equal(majorityTarget(['a','b'],ids),null);
  assert.equal(majorityTarget([],ids),null);
  assert.equal(majorityTarget(['invalid'],ids),null);
  assert.equal(majorityTarget(['a','a','b','invalid'],ids),'a');
});

test('Mafia agreement yields exactly one target, disagreement yields none',()=>{
 const eligible=new Set(['townA','townB']);
 assert.equal(consensusTarget(new Map([['m1','townA'],['m2','townA']]),['m1','m2'],eligible),'townA');
 assert.equal(consensusTarget(new Map([['m1','townA'],['m2','townB']]),['m1','m2'],eligible),null);
 assert.equal(consensusTarget(new Map([['m1','townA']]),['m1','m2'],eligible),null);
 assert.equal(consensusTarget(new Map([['m1','m2'],['m2','m2']]),['m1','m2'],eligible),null);
 assert.equal(consensusTarget(new Map([['m1','townB']]),['m1'],eligible),'townB');
});
