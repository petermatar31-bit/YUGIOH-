import test from 'node:test';
import assert from 'node:assert/strict';
import './phase-flow.js';

const flow=globalThis.YRDPhaseFlow;

test('first turn advances from Main Phase 1 directly to End Phase',()=>{
 assert.equal(flow.nextPlayerPhase('MAIN PHASE 1',1),'END PHASE');
});

test('first turn does not enter Battle Phase or Main Phase 2',()=>{
 const next=flow.nextPlayerPhase('MAIN PHASE 1',1);
 assert.notEqual(next,'BATTLE PHASE');
 assert.notEqual(next,'MAIN PHASE 2');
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

test('only the player can advance during the three manual phases',()=>{
 assert.equal(flow.canAdvance('player',false,'MAIN PHASE 1'),true);
 assert.equal(flow.canAdvance('player',false,'BATTLE PHASE'),true);
 assert.equal(flow.canAdvance('player',false,'MAIN PHASE 2'),true);
 assert.equal(flow.canAdvance('enemy',false,'MAIN PHASE 1'),false);
 assert.equal(flow.canAdvance('player',true,'MAIN PHASE 1'),false);
 assert.equal(flow.canAdvance('player',false,'STANDBY PHASE'),false);
});
