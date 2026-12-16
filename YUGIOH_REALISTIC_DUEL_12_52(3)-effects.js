/* YUGIOH REALISTIC DUEL 12.52(3) — Magician's Rod Normal Summon search through the Chain. */
(function () {
 'use strict';
 const engine=window.TCGEffectEngine;
 if(!engine||typeof engine.register!=='function'||typeof engine.activate!=='function'||typeof engine.resolveChain!=='function'){
  window.YRD_12_52_3_EFFECT_READY=false;
  console.error("12.52(3): TCG Effect Engine unavailable.");
  return;
 }
 const EFFECT_KEY='magicianRod:effect1';

 function resolveRodSearch(context) {
  const state=context&&context.state?context.state:{deckPile,handKeys,CARD};
  const cards=state.CARD||CARD;
  const deck=state.deckPile||[];
  const hand=state.handKeys||[];
  const eligible=deck.filter(key=>{
   const card=cards[key];
   return !!card&&(card.kind==='spell'||card.kind==='trap')&&/Dark Magician/i.test(String(card.text||''));
  });
  if(!eligible.length)return {addedCardId:null,reason:'no_eligible_card'};
  if(context&&context.selectedCardKey){
   const key=context.selectedCardKey;
   if(!eligible.includes(key))throw new Error("Selected card is not an eligible Spell/Trap that lists 'Dark Magician'.");
   const index=deck.indexOf(key);
   if(index<0)throw new Error('Selected card is no longer in the Deck.');
   deck.splice(index,1);hand.push(key);
   const card=cards[key];
   return {addedCardId:String(card.id??key),addedCardName:card.name,eligibleCount:eligible.length};
  }
  // Live selection is part of resolution: the player chooses one eligible card.
  return new Promise(resolve=>{
   const picker=document.getElementById('rodPicker');
   const root=document.getElementById('rodChoices');
   if(!picker||!root){resolve({addedCardId:null,reason:'selection_ui_unavailable'});return;}
   root.innerHTML='';
   picker.querySelector('h2').textContent="MAGICIAN'S ROD";
   picker.querySelector('p').textContent="Choose 1 Spell/Trap from your Deck that lists 'Dark Magician'.";
   const finish=value=>{
    picker.style.display='none';
    if(typeof resetVisualPicker==='function')resetVisualPicker();
    resolve(value);
   };
   eligible.forEach(key=>{
    const card=cards[key],button=document.createElement('button');
    button.className='pick';
    const img=document.createElement('img');img.src=typeof imageURL==='function'?imageURL(card):'';img.alt=card.name||'Card';
    const label=document.createElement('span');label.textContent=card.name||String(key);
    button.append(img,label);
    button.onclick=()=>{
     const index=deck.indexOf(key);
     if(index<0){showToast('That card is no longer in the Deck.');finish({addedCardId:null,reason:'card_unavailable'});return;}
     deck.splice(index,1);hand.push(key);
     finish({addedCardId:String(card.id??key),addedCardName:card.name,eligibleCount:eligible.length});
    };
    root.appendChild(button);
   });
   const cancel=document.getElementById('rodCancel');
   if(cancel)cancel.onclick=()=>finish({addedCardId:null,cancelled:true});
   picker.style.display='flex';
  });
 }

 engine.register({key:EFFECT_KEY,label:"Magician's Rod — Normal Summon search",status:'implemented',
  timing:'on-normal-summon',speed:1,scope:'none',resolve:resolveRodSearch});
 window.YRD_12_52_3_EFFECT_READY=true;

 // completeNormalSummon already calls activateRodSearch after Magician's Rod is Normal Summoned.
 // Replace only that effect entry point; all existing summon and field logic remains unchanged.
 window.activateRodSearch=async function(){
  if(activeSide!=='player'||gameOver||!['MAIN PHASE 1','MAIN PHASE 2'].includes(phase))return;
  engine.setTurn(turn,'player');
  const activation=engine.activate(EFFECT_KEY,{owner:'player',sourceCardId:String(CARD.magicianRod.id)});
  if(!activation.ok){showToast("Magician's Rod could not activate: "+activation.reason);return;}
  $('message').textContent="Magician's Rod activated. Its search effect is resolving through the Chain.";
  showToast("MAGICIAN'S ROD · CHAIN LINK ACTIVATED");
  const resolution=await engine.resolveChain();
  const link=resolution&&resolution.ok&&resolution.results?resolution.results[0]:null;
  if(!link||link.status!=='resolved'){
   const reason=link&&link.error?link.error:'The Chain could not resolve.';
   $('message').textContent="Magician's Rod's effect did not resolve: "+reason;
   showToast("MAGICIAN'S ROD · RESOLUTION ERROR");updateFieldStations();updateUI();return;
  }
  const result=link.value;
  renderHand();updateFieldStations();updateUI();
  if(result.addedCardId){
   $('message').textContent="Magician's Rod resolved: added "+result.addedCardName+" from your Deck to your hand.";
   showToast("ROD EFFECT · "+String(result.addedCardName||'CARD').toUpperCase()+" ADDED");
  }else{
   $('message').textContent="Magician's Rod resolved without adding a card: "+(result.reason||'no eligible card was selected')+".";
   showToast("MAGICIAN'S ROD · NO CARD ADDED");
  }
 };

 window.runYRD12523EffectTest=async function(){
  const before=engine.snapshot();
  const mockCards={
   rod:{id:7084129,name:"Magician's Rod",kind:'monster',text:""},
   target:{id:777001,name:'Dark Magician Support',kind:'spell',text:"Add 1 'Dark Magician' from your Deck to your hand."},
   unrelated:{id:777002,name:'Unrelated Spell',kind:'spell',text:'Draw 1 card.'},
   trap:{id:777003,name:'Dark Magician Trap',kind:'trap',text:"This card mentions 'Dark Magician'."}
  };
  const mock={CARD:mockCards,deckPile:['unrelated','target','trap'],handKeys:[]};
  engine.setTurn(before.turn,'player');
  const activation=engine.activate(EFFECT_KEY,{owner:'player',state:mock,selectedCardKey:'target'});
  const resolution=activation.ok?await engine.resolveChain():null;
  const link=resolution&&resolution.ok&&resolution.results?resolution.results[0]:null;
  const passed=!!(activation.ok&&link&&link.status==='resolved'&&link.value.addedCardId==='777001'&&
   mock.handKeys.length===1&&mock.handKeys[0]==='target'&&mock.deckPile.join(',')==='unrelated,trap');
  engine.setTurn(before.turn,before.activePlayer);
  return {passed,activation:activation.ok,addedCardId:link&&link.value?link.value.addedCardId:null,
   hand:mock.handKeys,remainingDeck:mock.deckPile,chainStatus:link?link.status:'not-run'};
 };
 const note="12.52(3) · Magician's Rod Normal Summon search now activates and resolves through the TCG Chain Engine, with a selectable Deck search and an in-page regression test.";
 window.YRD_PATCH_12_52_3=note;
 window.runYRD12523EffectTest().then(result=>{
  window.YRD_12_52_3_TEST_RESULT=result;
  console.info("12.52(3) Magician's Rod chain test:",result);
 }).catch(error=>{
  window.YRD_12_52_3_TEST_RESULT={passed:false,error:String(error&&error.message||error)};
  console.error("12.52(3) Magician's Rod chain test failed:",error);
 });
})();