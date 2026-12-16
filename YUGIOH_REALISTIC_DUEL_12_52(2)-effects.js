/* YUGIOH REALISTIC DUEL 12.52(2) — Soul Servant Graveyard effect / live chain integration. */
(function () {
 'use strict';
 const engine=window.TCGEffectEngine;
 if(!engine||typeof engine.register!=='function'||typeof engine.activate!=='function'||typeof engine.resolveChain!=='function'){
  window.YRD_12_52_2_EFFECT_READY=false;
  console.error('12.52(2): TCG Effect Engine unavailable.');
  return;
 }
 const EFFECT_KEY='soulServant:effect2';
 function resolveSoulServantGY(context) {
  const state=context&&context.state?context.state:{
   playerField,enemyField,playerGraveyard,enemyGraveyard,deckPile,handKeys,
   cardForId:id=>{const key=cardKeyFromId(id);return key?CARD[key]||null:null;}
  };
  const names=new Set();
  const add=card=>{
   const c=card&&card.card?card.card:card;
   if(!c||typeof c.name!=='string')return;
   if(c.name==='Dark Magician'||c.name==='Dark Magician Girl'||c.name.startsWith('Palladium'))names.add(c.name);
  };
  (state.playerField||[]).forEach(add);
  (state.enemyField||[]).forEach(add);
  const cardForId=typeof state.cardForId==='function'?state.cardForId:()=>null;
  (state.playerGraveyard||[]).forEach(id=>add(cardForId(id)));
  (state.enemyGraveyard||[]).forEach(id=>add(cardForId(id)));
  const drawn=[],deck=state.deckPile||[],hand=state.handKeys||[];
  while(drawn.length<names.size&&deck.length)drawn.push(deck.pop());
  hand.push(...drawn);
  return {qualifyingNames:[...names],qualifyingNameCount:names.size,drawCount:drawn.length,
   drawnCardIds:drawn.map(key=>{const c=typeof key==='string'?CARD[key]:key;return c&&c.id!=null?String(c.id):String(key);})};
 }
 engine.register({key:EFFECT_KEY,label:'Soul Servant — Graveyard draw',status:'implemented',
  timing:'main-phase-graveyard-activation',speed:1,scope:'none',resolve:resolveSoulServantGY});
 window.YRD_12_52_2_EFFECT_READY=true;

 window.activateSoulServantFromGY=async function(){
  if(activeSide!=='player'||gameOver||!['MAIN PHASE 1','MAIN PHASE 2'].includes(phase)){
   showToast('Soul Servant’s Graveyard effect can be used during your Main Phase.');return;
  }
  if(!canUseTurnEffect('soulServant',2)){
   showToast('Soul Servant’s Graveyard effect has already been used this turn.');return;
  }
  const id=CARD.soulServant.id,gi=playerGraveyard.lastIndexOf(id);
  if(gi<0){showToast('Soul Servant is not in your Graveyard.');return;}
  engine.setTurn(turn,'player');
  const activation=engine.activate(EFFECT_KEY,{owner:'player',sourceCardId:String(id)});
  if(!activation.ok){showToast('Soul Servant could not activate: '+activation.reason);return;}
  playerGraveyard.splice(gi,1);playerBanished.push(id);markTurnEffectUsed('soulServant',2);
  $('message').textContent='Soul Servant activated from the Graveyard. Its effect is resolving through the Chain.';
  showToast('SOUL SERVANT · CHAIN LINK ACTIVATED');
  const resolution=await engine.resolveChain();
  const link=resolution&&resolution.ok&&resolution.results?resolution.results[0]:null;
  if(!link||link.status!=='resolved'){
   const reason=link&&link.error?link.error:'The chain could not resolve.';
   $('message').textContent='Soul Servant was banished as its activation cost, but its effect did not resolve: '+reason;
   showToast('SOUL SERVANT · RESOLUTION ERROR');updateFieldStations();updateUI();return;
  }
  const result=link.value;renderHand();updateFieldStations();updateUI();
  $('message').textContent='Soul Servant resolved: drew '+result.drawCount+' card(s) for '+result.qualifyingNameCount+' different qualifying name(s).';
  showToast('SOUL SERVANT · DREW '+result.drawCount+' CARD'+(result.drawCount===1?'':'S'));
 };

 window.runYRD12522EffectTest=async function(){
  const before=engine.snapshot(),byId=id=>Object.values(CARD).find(card=>String(card.id)===String(id))||null;
  const mock={playerField:[{card:CARD.darkMagician}],enemyField:[{card:CARD.darkMagician}],
   playerGraveyard:[CARD.palladiumMahad.id],enemyGraveyard:[CARD.darkMagicianGirl.id],
   deckPile:['darkMagician','magicianRod','soulServant','kuriboh'],handKeys:[],cardForId:byId};
  engine.setTurn(before.turn,'player');
  const activation=engine.activate(EFFECT_KEY,{owner:'player',state:mock});
  const resolution=activation.ok?await engine.resolveChain():null;
  const link=resolution&&resolution.ok&&resolution.results?resolution.results[0]:null;
  const passed=!!(activation.ok&&link&&link.status==='resolved'&&link.value.qualifyingNameCount===3&&link.value.drawCount===3&&mock.handKeys.length===3);
  engine.setTurn(before.turn,before.activePlayer);
  return {passed,activation:activation.ok,qualifyingNames:link&&link.value?link.value.qualifyingNames:[],
   drawCount:link&&link.value?link.value.drawCount:0,chainStatus:link?link.status:'not-run'};
 };
 const note='12.52(2) · Soul Servant Graveyard effect now pays its banish cost on activation and draws during chain resolution. Includes an in-page chain regression test.';
 window.YRD_PATCH_12_52_2=note;
 [...document.querySelectorAll('#patchNotes,#patchNotesContent,#versionHistory,.patch-notes,.version-history')].forEach(el=>{
  if(!el.textContent.includes('12.52(2)')){const p=document.createElement('p');p.textContent=note;el.prepend(p);}
 });
 window.runYRD12522EffectTest().then(result=>{
  window.YRD_12_52_2_TEST_RESULT=result;
  console.info('12.52(2) Soul Servant chain test:',result);
 }).catch(error=>{
  window.YRD_12_52_2_TEST_RESULT={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(2) Soul Servant chain test failed:',error);
 });
})();