/* YUGIOH REALISTIC DUEL 12.52(6) — visible 2D field rails, separated hand, in-game prompts. */
(function(){
 'use strict';
 const resultKey='YRD_12_52_6_FIELD_RESULT';
 try{
  if(typeof scene==='undefined'||typeof zones==='undefined'||typeof renderer==='undefined')throw new Error('Duel scene is not ready.');
  const style=document.createElement('style');
  style.id='yrd-12-52-6-ui';
  style.textContent=`
   #yrdZoneOverlay{position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden}
   .yrd-zone-plate{position:absolute;transform:translate(-50%,-50%);width:clamp(66px,8.5vw,128px);height:clamp(64px,18vh,126px);border:2px solid var(--zone-color);border-radius:10px;background:linear-gradient(145deg,var(--zone-fill),rgba(3,10,20,.34));box-shadow:inset 0 0 18px var(--zone-glow),0 0 13px var(--zone-glow);display:flex;align-items:flex-start;justify-content:center}
   .yrd-zone-plate:after{content:"";position:absolute;inset:5px;border:1px solid var(--zone-color);border-radius:6px;opacity:.6}
   .yrd-zone-plate span{position:relative;z-index:1;margin-top:4px;padding:2px 5px;border-radius:5px;background:rgba(0,8,18,.68);color:var(--zone-color);font:900 clamp(7px,.7vw,10px)/1 Arial,sans-serif;letter-spacing:.08em;text-shadow:0 1px 3px #000}
   .handwrap{bottom:4px!important;padding:2px 7px 0!important;gap:clamp(4px,.8vw,12px)!important;align-items:flex-end!important;background:linear-gradient(0deg,rgba(0,5,14,.82),rgba(0,5,14,0))!important}
   .handcard{transform:translateY(0)!important;width:clamp(54px,8vw,92px)!important;height:clamp(88px,16vh,118px)!important;flex:0 1 92px!important}
   .handcard.selected{transform:translateY(-8px)!important}
   .topbar .lp:first-child{bottom:8px!important}
   #duelConfirmOverlay{z-index:10050!important;position:fixed!important;inset:0!important;transform:none!important;display:none;align-items:center;justify-content:center;box-sizing:border-box;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
   #duelConfirmPanel{max-width:min(520px,86vw)!important;max-height:82dvh!important}
   #yrdChoiceOverlay{position:fixed;inset:0;z-index:10060;display:none;align-items:center;justify-content:center;box-sizing:border-box;padding:12px;background:rgba(0,5,14,.82);backdrop-filter:blur(7px)}
   #yrdChoicePanel{width:min(540px,86vw);max-height:82dvh;overflow:auto;padding:clamp(14px,2.5vw,22px);border:1px solid #70dfff;border-radius:16px;background:linear-gradient(145deg,#102b46,#071321);box-shadow:0 0 35px #28bfff55,0 18px 60px #000c}
   #yrdChoiceTitle{font:950 clamp(15px,2vw,22px) Arial;color:#e8faff;text-align:center;letter-spacing:.08em}
   #yrdChoiceList{display:grid;gap:8px;margin-top:14px}
   #yrdChoiceList button{min-height:42px;border:1px solid #6ccce8;border-radius:9px;background:#173b56;color:#effaff;font:800 clamp(12px,1.5vw,15px) Arial;padding:9px}
   #yrdChoiceCancel{display:block;width:100%;margin-top:10px;min-height:40px;border:1px solid #8b9bac;border-radius:9px;background:#1a2634;color:#fff;font-weight:800}
   @media(orientation:landscape){.handwrap{bottom:3px!important}.yrd-zone-plate{height:clamp(60px,17vh,120px)}}
  `;
  document.head.appendChild(style);
  let layer=document.getElementById('yrdZoneOverlay');
  if(!layer){layer=document.createElement('div');layer.id='yrdZoneOverlay';document.body.appendChild(layer);}
  const xs=[.30,.40,.50,.60,.70];
  const zoneDefs=[];
  for(let i=0;i<5;i++){
   zoneDefs.push({x:xs[i],y:.30,label:'OPPONENT MONSTER ZONE',color:'#ffd078',fill:'rgba(171,111,39,.25)',glow:'rgba(255,185,75,.28)'});
   zoneDefs.push({x:xs[i],y:.13,label:'OPPONENT SPELL / TRAP',color:'#ffd078',fill:'rgba(171,111,39,.20)',glow:'rgba(255,185,75,.22)'});
   zoneDefs.push({x:xs[i],y:.48,label:'YOUR MONSTER ZONE',color:'#5ce3ff',fill:'rgba(25,143,190,.24)',glow:'rgba(35,205,255,.28)'});
   zoneDefs.push({x:xs[i],y:.66,label:'YOUR SPELL / TRAP',color:'#5ce3ff',fill:'rgba(25,143,190,.20)',glow:'rgba(35,205,255,.22)'});
  }
  zoneDefs.push({x:.13,y:.18,label:'OPPONENT FIELD',color:'#d2a5ff',fill:'rgba(117,74,174,.23)',glow:'rgba(175,116,255,.25)'});
  zoneDefs.push({x:.87,y:.70,label:'YOUR FIELD',color:'#d2a5ff',fill:'rgba(117,74,174,.23)',glow:'rgba(175,116,255,.25)'});
  layer.replaceChildren();
  for(const d of zoneDefs){
   const el=document.createElement('div');el.className='yrd-zone-plate';
   el.style.left=(d.x*100)+'%';el.style.top=(d.y*100)+'%';
   el.style.setProperty('--zone-color',d.color);el.style.setProperty('--zone-fill',d.fill);el.style.setProperty('--zone-glow',d.glow);
   const label=document.createElement('span');label.textContent=d.label;el.appendChild(label);layer.appendChild(el);
  }
  // Reposition card art inside the now-visible zones, keeping defense rotation.
  window.updateFieldCardImages=function(){
   const w=innerWidth,h=innerHeight;
   const groups=[
    {arr:playerField,side:'player',kind:'monster'},
    {arr:enemyField,side:'enemy',kind:'monster'},
    {arr:playerSpellField,side:'player',kind:'spell'},
    {arr:enemySpellField,side:'enemy',kind:'spell'},
    {arr:[playerFieldSpell].filter(Boolean),side:'player',kind:'field'},
    {arr:[enemyFieldSpell].filter(Boolean),side:'enemy',kind:'field'}
   ];
   for(const g of groups)for(const obj of g.arr){
    if(!obj||!obj.domImage)continue;
    let x,y,rotate=false;
    if(g.kind==='field'){x=g.side==='player'?.87:.13;y=g.side==='player'?.70:.18;}
    else{
     const col=Math.max(0,Math.min(4,Number(obj.index)||0));
     x=xs[col];y=g.side==='player'?(g.kind==='monster'?.48:.66):(g.kind==='monster'?.30:.13);
     rotate=!!(obj.position==='defense'&&obj.card.kind==='monster');
    }
    obj.domImage.style.left=(x*w)+'px';obj.domImage.style.top=(y*h)+'px';
    obj.domImage.style.width=(g.kind==='field'?.070:.066)*w+'px';
    obj.domImage.style.height=(g.kind==='field'?.145:.145)*h+'px';
    obj.domImage.style.transform=rotate?'translate(-50%,-50%) rotate(90deg)':'translate(-50%,-50%)';
    obj.domImage.style.zIndex='5';
   }
  };
  window.updateFieldCardImages();
  window.addEventListener('resize',window.updateFieldCardImages);
  // Choice dialog used instead of the browser's portrait-oriented prompt().
  let choiceResolve=null;
  let choice=document.getElementById('yrdChoiceOverlay');
  if(!choice){
   choice=document.createElement('div');choice.id='yrdChoiceOverlay';
   choice.innerHTML='<div id="yrdChoicePanel" role="dialog" aria-modal="true"><div id="yrdChoiceTitle"></div><div id="yrdChoiceList"></div><button id="yrdChoiceCancel" type="button">CANCEL</button></div>';
   document.body.appendChild(choice);
  }
  window.yrdAskChoice=function(title,options){
   return new Promise(resolve=>{
    choiceResolve=resolve;
    document.getElementById('yrdChoiceTitle').textContent=title;
    const list=document.getElementById('yrdChoiceList');list.replaceChildren();
    options.forEach((value,index)=>{
     const button=document.createElement('button');button.type='button';button.textContent=value;
     button.onclick=()=>finishChoice(index);list.appendChild(button);
    });
    choice.style.display='flex';
   });
  };
  function finishChoice(value){choice.style.display='none';if(choiceResolve){const r=choiceResolve;choiceResolve=null;r(value);}}
  document.getElementById('yrdChoiceCancel').onclick=()=>finishChoice(-1);
  // Route the principal card-effect questions through the in-game, landscape-safe dialog.
  const ask=(title,message,yes='YES',no='NO')=>showDuelConfirm(title,message,yes,no);
  window.onPlayerMonsterSummoned=async function(obj){
   if(!obj||obj.faceDown)return;
   if(obj.card.name==='Apprentice Illusion Magician'&&canUseTurnEffect('apprentice',2)&&deckPile.includes('darkMagician')){
    if(await ask('APPRENTICE ILLUSION MAGICIAN',"Add 1 'Dark Magician' from your Deck to your hand?")){
     const di=deckPile.indexOf('darkMagician');if(di>=0){deckPile.splice(di,1);handKeys.push('darkMagician');markTurnEffectUsed('apprentice',2);renderHand();updateFieldStations();updateUI();showToast("APPRENTICE ILLUSION MAGICIAN · DARK MAGICIAN ADDED");}
    }
   }
   if(obj.card.name==='Dark Magician'){
    const circle=playerSpellField.some(v=>v&&!v.faceDown&&v.card.name==='Dark Magical Circle');
    if(circle&&canUseTurnEffect('darkMagicalCircle',2)&&enemyField.concat(enemySpellField).some(v=>v)){
     if(await ask('DARK MAGICAL CIRCLE','Dark Magician was summoned. Target and banish 1 card your opponent controls?')){
      selectionMode='circleBanishTarget';pendingSpell={effect:'darkMagicalCircle',number:2};$('message').textContent='DARK MAGICAL CIRCLE: Tap any opponent card to target and banish it.';showToast('DARK MAGICAL CIRCLE · SELECT AN OPPONENT CARD');
     }
    }
   }
   if(obj.card.name==='Dark Magician'||obj.card.name==='Dark Magician Girl'){
    const salvation=playerFieldSpell&&!playerFieldSpell.faceDown&&playerFieldSpell.card.name==="Magician's Salvation";
    if(salvation&&canUseTurnEffect('magiciansSalvation',2)){
     const eligible=[...new Set(playerGraveyard.map(id=>cardKeyFromId(id)).filter(k=>k&&CARD[k]&&CARD[k].kind==='monster'&&CARD[k].name!==obj.card.name))];
     if(eligible.length&&await ask("MAGICIAN'S SALVATION",'Special Summon 1 monster with a different name from your Graveyard?')){
      showVisualCardChoices("MAGICIAN'S SALVATION",'Choose a monster with a different name to Special Summon from your Graveyard.',eligible,key=>{
       const zoneIndex=playerField.findIndex(v=>!v);if(zoneIndex<0){showToast('No open Monster Zone.');return;}
       const id=CARD[key].id,idx=playerGraveyard.indexOf(id);if(idx<0){showToast('That monster is no longer in your Graveyard.');return;}
       playerGraveyard.splice(idx,1);markTurnEffectUsed('magiciansSalvation',2);putCardOnField(CARD[key],'player',zoneIndex,false);updateFieldStations();updateUI();
      });
     }
    }
   }
  };
  window.activateTheDarkMagiciansEffect=async function(obj){
   if(!obj||obj.side!=='player'||obj.faceDown||obj.card.name!=='The Dark Magicians')return;
   if(activeSide!=='player'||gameOver||!playerActivatedSpellTrapThisTurn||!canUseTurnEffect('theDarkMagicians',1)||!deckPile.length){showToast('The Dark Magicians effect is not available now.');return;}
   const drawn=deckPile.pop();if(!CARD[drawn]){showToast('The drawn card data is unavailable.');return;}
   handKeys.push(drawn);markTurnEffectUsed('theDarkMagicians',1);renderHand();updateFieldStations();updateUI();
   const c=CARD[drawn],free=playerSpellField.findIndex(v=>!v);
   if((c.kind==='spell'||c.kind==='trap')&&free>=0&&await ask('THE DARK MAGICIANS',`You drew ${c.name}. Set it to your Spell/Trap Zone?`)){
    handKeys.splice(handKeys.lastIndexOf(drawn),1);
    const setObj=putSpellTrap(c,'player',free,true);if(setObj&&(c.type==='Quick-Play Spell'||c.kind==='trap'))setObj.canActivateThisTurn=true;
    renderHand();updateFieldStations();updateUI();showToast(`${c.name} SET BY THE DARK MAGICIANS`);return;
   }
   showToast(`THE DARK MAGICIANS · DREW ${c.name}`);
  };
  window.offerMahadDrawEffect=async function(){
   if(!handKeys.includes('palladiumMahad')||playerField.every(v=>v))return;
   if(await ask('PALLADIUM ORACLE MAHAD','Reveal it and Special Summon it?'))summonMahadFromHand();
  };
  window.openPlayerGraveyardActions=async function(){
   const actions=[];
   if(playerGraveyard.includes(CARD.soulServant.id))actions.push({label:'Soul Servant · Draw effect',run:activateSoulServantFromGY});
   if(playerGraveyard.includes(CARD.magicianNavigation.id))actions.push({label:'Magician Navigation · Negate face-up Spell/Trap',run:activateMagicianNavigationGY});
   if(!actions.length){showToast(`Your Graveyard has ${playerGraveyard.length} card(s), but no available Graveyard effect.`);return;}
   if(actions.length===1){if(await ask('GRAVEYARD EFFECT',`${actions[0].label}. Activate now?`))actions[0].run();return;}
   const picked=await window.yrdAskChoice('CHOOSE A GRAVEYARD EFFECT',actions.map(a=>a.label));
   if(picked>=0&&actions[picked])actions[picked].run();
  };
  playerGYLive.removeEventListener('click',openPlayerGraveyardActions);
  playerGYLive.addEventListener('click',window.openPlayerGraveyardActions);
  window.offerMagicianRodGYAfterOpponentSpellActivation=async function(){
   if(activeSide!=='enemy'||gameOver)return;
   const rodIndex=playerGraveyard.lastIndexOf(CARD.magicianRod.id);
   if(rodIndex<0||!canUseTurnEffect('magicianRod',2))return;
   const eligible=playerField.map((obj,index)=>({obj,index})).filter(x=>x.obj&&!x.obj.faceDown&&x.obj.card.race==='Spellcaster');
   if(!eligible.length)return;
   if(!await ask("MAGICIAN'S ROD",'Tribute 1 Spellcaster monster to add Magician’s Rod from your Graveyard to your hand?'))return;
   const picked=await window.yrdAskChoice('CHOOSE A SPELLCASTER TO TRIBUTE',eligible.map(x=>x.obj.card.name));
   if(picked<0||!eligible[picked])return;
   const chosen=eligible[picked],live=playerField[chosen.index],liveGY=playerGraveyard.lastIndexOf(CARD.magicianRod.id);
   if(!live||live!==chosen.obj||live.faceDown||live.card.race!=='Spellcaster'||liveGY<0||!canUseTurnEffect('magicianRod',2)){showToast("Magician's Rod effect could not resolve; its cost or source is no longer available.");return;}
   removeFieldObject(live);playerField[chosen.index]=null;moveToGraveyard(live,'player','tribute');playerGraveyard.splice(liveGY,1);handKeys.push('magicianRod');markTurnEffectUsed('magicianRod',2);renderHand();updateFieldStations();updateUI();showToast("MAGICIAN'S ROD · RETURNED TO HAND");
  };
  window[resultKey]={passed:true,visibleZoneOverlays:22,handSeparated:true,landscapeDialogs:true};
 }catch(error){window[resultKey]={passed:false,error:String(error&&error.message||error)};console.error('12.52(6) presentation patch failed',error);}
})();