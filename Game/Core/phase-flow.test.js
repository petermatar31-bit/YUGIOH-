import test from 'node:test';
import assert from 'node:assert/strict';
import './phase-flow.js';

const flow=globalThis.YRDPhaseFlow;

test('first turn advances from Main Phase 1 to Main Phase 2, skipping only Battle Phase',()=>{
 assert.equal(flow.nextPlayerPhase('MAIN PHASE 1',1),'MAIN PHASE 2');
});

test('first turn does not enter Battle Phase',()=>{
 assert.notEqual(flow.nextPlayerPhase('MAIN PHASE 1',1),'BATTLE PHASE');
});

test('first-turn Main Phase 2 advances to End Phase',()=>{
 assert.equal(flow.nextPlayerPhase('MAIN PHASE 2',1),'END PHASE');
});

test('later turns advance from Main Phase 1 to Battle Phase',()=>{
 assert.equal(flow.nextPlayerPhase('MAIN PHASE 1',2),'BATTLE PHASE');
});

test('Battle Phase advances to Main Phase 2',()=>{
 assert.equal(flow.nextPlayerPhase('BATTLE PHASE',2),'MAIN PHASE 2');
});

test('Main Phase 2 advances to End Phase',()=>{
 assert.equal(flow.nextPlayerPhase('MAIN PHASE 2',2),'END PHASE');
});

test('automatic and opponent phases do not advance from the player control',()=>{
 for(const phase of ['DRAW PHASE','STANDBY PHASE','END PHASE','OPPONENT TURN']){
  assert.equal(flow.nextPlayerPhase(phase,2),null);
 }
});

test('only the player can advance during manual phases',()=>{
 for(const phase of ['MAIN PHASE 1','BATTLE PHASE','MAIN PHASE 2']){
  assert.equal(flow.canAdvance('player',false,phase),true);
  assert.equal(flow.canAdvance('enemy',false,phase),false);
  assert.equal(flow.canAdvance('player',true,phase),false);
 }
 assert.equal(flow.canAdvance('player',false,'STANDBY PHASE'),false);
});
