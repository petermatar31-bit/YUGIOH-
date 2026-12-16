/* Shared phase progression rules for the unified phase control. */
(function(root){
 'use strict';
 const MAIN='MAIN PHASE 1',BATTLE='BATTLE PHASE',MAIN2='MAIN PHASE 2',END='END PHASE';
 function nextPlayerPhase(currentPhase,turn){
  // The first player skips Battle Phase only; Main Phase 2 remains available.
  if(currentPhase===MAIN)return Number(turn)===1?MAIN2:BATTLE;
  if(currentPhase===BATTLE)return MAIN2;
  if(currentPhase===MAIN2)return END;
  return null;
 }
 function canAdvance(activeSide,gameOver,currentPhase){
  return activeSide==='player'&&!gameOver&&[MAIN,MAIN2,BATTLE].includes(currentPhase);
 }
 function label(currentPhase){
  const labels={
   'DRAW PHASE':'DRAW PHASE',
   'STANDBY PHASE':'STANDBY PHASE',
   'MAIN PHASE 1':'MAIN PHASE 1',
   'BATTLE PHASE':'BATTLE PHASE',
   'MAIN PHASE 2':'MAIN PHASE 2',
   'END PHASE':'END PHASE',
   'OPPONENT TURN':'OPPONENT TURN'
  };
  return labels[currentPhase]||String(currentPhase||'').replace(/\s+/g,' ').trim();
 }
 root.YRDPhaseFlow=Object.freeze({nextPlayerPhase,canAdvance,label});
})(globalThis);
