/* YUGIOH REALISTIC DUEL 12.52(4) — Dark Magical Circle activation search through the Chain. */
(function () {
 'use strict';
 const engine=window.TCGEffectEngine;
 if(!engine||typeof engine.register!=='function'||typeof engine.activate!=='function'||typeof engine.resolveChain!=='function'){
  window.YRD_12_52_4_EFFECT_READY=false;
  console.error('12.52(4): TCG Effect Engine unavailable.');
  return;
 }
 const EFFECT_KEY='darkMagicalCircle:effect1';

 function eligibleTarget(key,cards){
  const card=cards[key];
  if(!card)return false;
  if(card.kind==='monster')return card.name==='Dark Magician';
  return (card.kind==='spell'||card.kind==='trap')&&/['\"]Dark Magician['\"]/i.test(String(card.text||''));
 }
 function sameMultiset(left,right){
  if(!Array.isArray(left)||left.length!==right.length)return false;
  const remaining=right.slice();
  for(const item of left){const index=remaining.indexOf(item);if(index<0)return false;remaining.splice(index,1);}
  return remaining.length===0;
 }
 function chooseCard(title,subtitle,keys,fallback){
  if(!keys.length)return Promise.resolve(null);
  if(keys.length===1)return Promise.resolve(keys[0]);
  return new Promise(resolve=>{
   const picker=document.getElementById('rodPicker'),root=document.getElementById('rodChoices');
   if(!picker||!root){resolve(fallback);return;}
   let settled=false;
   const finish=value=>{
    if(settled)return;settled=true;
    picker.style.display='none';
    if(typeof resetVisualPicker==='function')resetVisualPicker();
    resolve(value);
   };
   showVisualCardChoices(title,subtitle,keys,key=>finish(key));
   const cancel=document.getElementById('rodCancel');
   if(cancel)cancel.onclick=()=>finish(fallback);
  });
 }

 async function resolveCircleSearch(context){
  const live=!(context&&context.state);
  const state=live?{deckPile,handKeys,CARD}:context.state;
  const cards=state.CARD||CARD,deck=state.deckPile||[],hand=state.handKeys||[];
  const top=deck.slice(-3).reverse();
  const eligible=top.filter(key=>eligibleTarget(key,cards));
  if(!eligible.length)return {addedCardId:null,addedCardName:null,eligibleCount:0,inspectedCardIds:top.map(key=>String(cards[key]?.id??key)),reason:'no_eligible_card'};

  let selectedKey=context&&context.selectedCardKey;
  if(!selectedKey&&live){
   selectedKey=await chooseCard('DARK MAGICAL CIRCLE','Choose 1 Dark Magician or a Spell/Trap that specifically lists Dark Magician among the top 3 cards of your Deck.',[...new Set(eligible)],eligible[0]);
  }
  if(!selectedKey||!eligible.includes(selectedKey))throw new Error('Dark Magical Circle requires one eligible card from the inspected top three.');
  const chosenIndex=top.indexOf(selectedKey);
  if(chosenIndex<0)throw new Error('The selected card is no longer among the inspected cards.');
  const remaining=top.filter((_,index)=>index!==chosenIndex);
  let requested=context&&context.remainingOrderCardKeys;
  if(!sameMultiset(requested,remaining)){
   if(live&&remaining.length>1&&new Set(remaining).size>1){
    const first=await chooseCard('DARK MAGICAL CIRCLE · ORDER THE REST','Choose which remaining card will be placed on top of your Deck. The other will go immediately below it.',[...new Set(remaining)],remaining[0]);
    const firstIndex=remaining.indexOf(first);
    requested=firstIndex<0?remaining:[first,remaining[1-firstIndex]];
   }else requested=remaining;
  }
  if(!sameMultiset(requested,remaining))requested=remaining;
  const liveTop=deck.slice(-top.length).reverse();
  if(liveTop.length!==top.length||liveTop.some((key,index)=>key!==top[index]))throw new Error('The Deck changed before Dark Magical Circle resolved.');
  deck.splice(deck.length-top.length,top.length);
  hand.push(selectedKey);
  // Deck draws use pop(); append the requested top-first order in reverse.
  for(let index=requested.length-1;index>=0;index--)deck.push(requested[index]);
  const chosen=cards[selectedKey];
  return {addedCardId:String(chosen.id??selectedKey),addedCardName:chosen.name,eligibleCount:eligible.length,
   inspectedCardIds:top.map(key=>String(cards[key]?.id??key)),
   remainingTopOrder:requested.map(key=>String(cards[key]?.id??key))};
 }

 engine.register({key:EFFECT_KEY,label:'Dark Magical Circle — activation search',status:'implemented',
  timing:'activation',speed:1,scope:'none',resolve:resolveCircleSearch});
 window.YRD_12_52_4_EFFECT_READY=true;

 // activateSpellFromHand has already placed Circle face-up and removed it from the hand.
 // Replace only the activation-effect entry point; the original field/UI flow stays intact.
 window.activateDarkMagicalCircle=async function(){
  if(!canUseTurnEffect('darkMagicalCircle',1)){
   showToast('Dark Magical Circle: its activation effect has already been used this turn.');return;
  }
  const current=engine.snapshot();
  if(current.chainOpen){showToast('Resolve the current Chain before activating Dark Magical Circle.');return;}
  if(current.turn!==turn||current.activePlayer!=='player')engine.setTurn(turn,'player');
  const activation=engine.activate(EFFECT_KEY,{owner:'player',sourceCardId:String(CARD.darkMagicalCircle.id)});
  if(!activation.ok){showToast('Dark Magical Circle could not activate: '+activation.reason);return;}
  markTurnEffectUsed('darkMagicalCircle',1);
  $('message').textContent='Dark Magical Circle activated. Its top-three search is resolving through the Chain.';
  showToast('DARK MAGICAL CIRCLE · CHAIN LINK ACTIVATED');
  const resolution=await engine.resolveChain();
  const link=resolution&&resolution.ok&&resolution.results?resolution.results[0]:null;
  if(!link||link.status!=='resolved'){
   const reason=link&&link.error?link.error:'The Chain could not resolve.';
   $('message').textContent='Dark Magical Circle did not resolve: '+reason;
   showToast('DARK MAGICAL CIRCLE · RESOLUTION ERROR');updateFieldStations();updateUI();return;
  }
  const result=link.value||{};
  renderHand();updateFieldStations();updateUI();
  if(result.addedCardId){
   $('message').textContent='Dark Magical Circle resolved: added '+result.addedCardName+' to your hand and returned the other inspected cards to the top of your Deck in the selected order.';
   showToast('DARK MAGICAL CIRCLE · '+String(result.addedCardName).toUpperCase()+' ADDED');
  }else{
   $('message').textContent='Dark Magical Circle resolved: no eligible card was among the top three cards.';
   showToast('DARK MAGICAL CIRCLE · NO ELIGIBLE CARD');
  }
 };

 window.runYRD12524EffectTest=async function(){
  const before=engine.snapshot();
  const mockCards={
   deep:{id:880004,name:'Deep Support',kind:'spell',text:"Add 1 'Dark Magician' from your Deck to your hand."},
   eligibleSpell:{id:880001,name:'Circle Support Spell',kind:'spell',text:"Add 1 'Dark Magician' from your Deck to your hand."},
   unrelatedMonster:{id:880002,name:'Unrelated Monster',kind:'monster',text:"This effect mentions 'Dark Magician' but it is not a Spell/Trap."},
   eligibleTrap:{id:880003,name:'Circle Support Trap',kind:'trap',text:"Special Summon 1 'Dark Magician' from your Graveyard."}
  };
  const mock={CARD:mockCards,deckPile:['deep','eligibleSpell','unrelatedMonster','eligibleTrap'],handKeys:[]};
  engine.setTurn(before.turn,'player');
  const activation=engine.activate(EFFECT_KEY,{owner:'player',state:mock,selectedCardKey:'eligibleSpell',
   remainingOrderCardKeys:['eligibleTrap','unrelatedMonster']});
  const resolution=activation.ok?await engine.resolveChain():null;
  const link=resolution&&resolution.ok&&resolution.results?resolution.results[0]:null;
  const value=link&&link.value?link.value:{};
  const passed=!!(activation.ok&&link&&link.status==='resolved'&&value.addedCardId==='880001'&&
   value.eligibleCount===2&&mock.handKeys.length===1&&mock.handKeys[0]==='eligibleSpell'&&
   mock.deckPile.join(',')==='deep,unrelatedMonster,eligibleTrap'&&
   value.remainingTopOrder.join(',')==='880003,880002');
  engine.setTurn(before.turn,before.activePlayer);
  return {passed,activation:activation.ok,addedCardId:value.addedCardId||null,
   eligibleCount:value.eligibleCount||0,hand:mock.handKeys,remainingDeck:mock.deckPile,
   topOfDeck:mock.deckPile[mock.deckPile.length-1]||null,chainStatus:link?link.status:'not-run'};
 };
 const note='12.52(4) · Dark Magical Circle activation search now resolves through the TCG Chain Engine, filters targets to Dark Magician or qualifying Spell/Trap cards in the top three, and lets the player order the two remaining cards. Includes an in-page regression test.';
 window.YRD_PATCH_12_52_4=note;
 window.runYRD12524EffectTest().then(result=>{
  window.YRD_12_52_4_TEST_RESULT=result;
  console.info('12.52(4) Dark Magical Circle chain test:',result);
 }).catch(error=>{
  window.YRD_12_52_4_TEST_RESULT={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(4) Dark Magical Circle chain test failed:',error);
 });
})();
