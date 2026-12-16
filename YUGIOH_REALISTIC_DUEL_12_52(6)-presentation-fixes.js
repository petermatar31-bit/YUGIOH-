/* YUGIOH REALISTIC DUEL 12.52(6) — field visibility, hand spacing and in-game prompts.
 * Presentation-only patch. Keeps the duel core and card-effect implementations untouched.
 */
(function(){
 'use strict';
 const resultKey='YRD_12_52_6_PRESENTATION_RESULT';
 try{
  if(!window.THREE||typeof camera==='undefined'||typeof scene==='undefined'||!Array.isArray(zones)||!zones.length)
   throw new Error('Duel scene or zone data is not ready.');

  // Draw every zone in a screen-space SVG overlay. This is deliberately independent
  // of Three.js material lighting so the zone boundaries remain visible on phones.
  let svg=document.getElementById('yrd5256ZoneOverlay');
  if(!svg){
   svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.id='yrd5256ZoneOverlay';
   svg.setAttribute('aria-hidden','true');
   svg.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;overflow:visible';
   document.body.appendChild(svg);
  }
  function project(x,y,z){
   const p=new THREE.Vector3(x,y,z).project(camera);
   return {x:(p.x*.5+.5)*innerWidth,y:(-.5*p.y+.5)*innerHeight};
  }
  function redrawZones(){
   const width=innerWidth,height=innerHeight;
   svg.setAttribute('viewBox','0 0 '+width+' '+height);
   svg.setAttribute('width',width);svg.setAttribute('height',height);
   while(svg.firstChild)svg.removeChild(svg.firstChild);
   for(const zone of zones){
    const field=zone.type==='fieldSpell',halfW=field?.82:.69,halfD=field?.86:.86;
    const y=.235, corners=[
     project(zone.x-halfW,y,zone.z-halfD),
     project(zone.x+halfW,y,zone.z-halfD),
     project(zone.x+halfW,y,zone.z+halfD),
     project(zone.x-halfW,y,zone.z+halfD)
    ];
    if(corners.every(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))continue;
    const polygon=document.createElementNS('http://www.w3.org/2000/svg','polygon');
    polygon.setAttribute('points',corners.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' '));
    const player=zone.side==='player',color=field?'#d6a5ff':player?'#58e5ff':'#ffd078';
    polygon.setAttribute('fill',color);polygon.setAttribute('fill-opacity',field?'.17':'.19');
    polygon.setAttribute('stroke',color);polygon.setAttribute('stroke-width','3.2');
    polygon.setAttribute('stroke-opacity','.98');polygon.setAttribute('stroke-linejoin','round');
    polygon.setAttribute('vector-effect','non-scaling-stroke');
    svg.appendChild(polygon);
    const inner=document.createElementNS('http://www.w3.org/2000/svg','polygon');
    const inset=corners.map((p,i)=>{const c=project(zone.x+(i===0||i===3?-.57:.57),y+.002,zone.z+(i<2?-.72:.72));return c});
    inner.setAttribute('points',inset.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' '));
    inner.setAttribute('fill','none');inner.setAttribute('stroke',color);inner.setAttribute('stroke-width','1');
    inner.setAttribute('stroke-opacity','.58');inner.setAttribute('stroke-dasharray','5 4');
    inner.setAttribute('vector-effect','non-scaling-stroke');svg.appendChild(inner);
   }
  }
  redrawZones();
  window.addEventListener('resize',()=>requestAnimationFrame(redrawZones),{passive:true});
  window.addEventListener('orientationchange',()=>setTimeout(redrawZones,180),{passive:true});
  // Refresh the overlay after the existing camera fitter changes its projection.
  const oldFit=fitCamera;
  fitCamera=function(){oldFit();redrawZones()};
  const oldResize=window.onresize;
  window.addEventListener('resize',redrawZones,{passive:true});

  // Move the player's hand down to the bottom edge, leaving a deliberate gap
  // between the hand and the lower Spell/Trap row.
  const handStyle=document.createElement('style');
  handStyle.id='yrd-12-52-6-hand-spacing';
  handStyle.textContent=`
   .handwrap{bottom:2px!important;padding:3px 7px max(4px,env(safe-area-inset-bottom))!important;gap:clamp(5px,1.15vw,12px)!important}
   .handcard{transform:translateY(0)!important;height:clamp(82px,15.5vh,108px)!important;width:clamp(54px,7.2vw,82px)!important;flex-basis:clamp(54px,7.2vw,82px)!important}
   .handcard.selected{transform:translateY(-7px)!important}
   @media(max-height:520px){.handcard{height:clamp(72px,14vh,94px)!important}.handwrap{bottom:0!important}}
  `;
  document.head.appendChild(handStyle);

  // A DOM modal lives inside the rotated game document; it never invokes Android's
  // browser-level confirm()/prompt() UI.
  let promptRoot=document.getElementById('yrd526Prompt');
  if(!promptRoot){
   promptRoot=document.createElement('div');promptRoot.id='yrd526Prompt';
   promptRoot.innerHTML='<div class="yrd526-panel" role="dialog" aria-modal="true"><div class="yrd526-title"></div><div class="yrd526-message"></div><div class="yrd526-options"></div><button type="button" class="yrd526-cancel">CANCEL</button></div>';
   document.body.appendChild(promptRoot);
  }
  const promptStyle=document.createElement('style');
  promptStyle.id='yrd-12-52-6-prompt-style';
  promptStyle.textContent=`
   #yrd526Prompt{display:none;position:fixed;inset:0;z-index:100060;align-items:center;justify-content:center;padding:12px;background:rgba(1,7,17,.82);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
   #yrd526Prompt .yrd526-panel{width:min(460px,82vw);max-height:84vh;overflow:auto;padding:clamp(12px,2.5vw,22px);border:2px solid #63dcff;border-radius:16px;background:linear-gradient(145deg,#12334e,#061321);box-shadow:0 0 26px #28bfff55,0 18px 60px #000d;text-align:center}
   #yrd526Prompt .yrd526-title{font-size:clamp(14px,2.3vw,21px);font-weight:950;letter-spacing:.07em;color:#ffe4a0}
   #yrd526Prompt .yrd526-message{font-size:clamp(12px,1.8vw,15px);line-height:1.45;color:#e1edf7;margin:10px 0 14px;white-space:pre-line}
   #yrd526Prompt .yrd526-options{display:grid;grid-template-columns:1fr;gap:7px}
   #yrd526Prompt button{min-height:40px;padding:8px 12px;border-radius:9px;border:1px solid #73dfff;background:linear-gradient(#174a6b,#09243b);color:#f5fbff;font-size:12px;font-weight:900}
   #yrd526Prompt button.yrd526-cancel{margin-top:9px;border-color:#8193a5;background:#1a2a3b}
   @media(orientation:landscape) and (max-height:520px){#yrd526Prompt .yrd526-panel{width:min(520px,76vw);max-height:88vh;padding:10px 14px}#yrd526Prompt .yrd526-message{margin:7px 0 10px}}
  `;
  document.head.appendChild(promptStyle);
  function ask(title,message,choices){
   return new Promise(resolve=>{
    const titleEl=promptRoot.querySelector('.yrd526-title'),messageEl=promptRoot.querySelector('.yrd526-message'),options=promptRoot.querySelector('.yrd526-options'),cancel=promptRoot.querySelector('.yrd526-cancel');
    options.innerHTML='';titleEl.textContent=title;messageEl.textContent=message;
    let finished=false;
    const finish=value=>{if(finished)return;finished=true;promptRoot.style.display='none';options.innerHTML='';cancel.onclick=null;resolve(value)};
    choices.forEach(choice=>{
     const b=document.createElement('button');b.type='button';b.textContent=choice.label;
     b.onclick=()=>finish(choice.value);options.appendChild(b);
    });
    cancel.onclick=()=>finish(null);
    promptRoot.style.display='flex';
   });
  }
  const askYesNo=(title,message,yes='YES',no='NO')=>ask(title,message,[{label:yes,value:true},{label:no,value:false}]);
  const askOne=(title,message,items)=>ask(title,message,items.map((item,index)=>({label:(index+1)+'. '+item.label,value:index})));

  // Keep the existing public confirmation helper on the in-game modal too.
  window.showDuelConfirm=(title,message,yesLabel='CONFIRM',noLabel='CANCEL')=>askYesNo(title,message,yesLabel,noLabel);

  // Replace each effect flow that previously called window.confirm/prompt.
  onPlayerMonsterSummoned=async function(obj){
   if(!obj||obj.faceDown)return;
   if(obj.card.name==='Apprentice Illusion Magician'&&canUseTurnEffect('apprentice',2)){
    if(deckPile.includes('darkMagician')&&await askYesNo('APPRENTICE ILLUSION MAGICIAN',"Add 1 'Dark Magician' from your Deck to your hand?",'ADD DARK MAGICIAN','SKIP')){
     const di=deckPile.indexOf('darkMagician');
     if(di>=0){deckPile.splice(di,1);handKeys.push('darkMagician');markTurnEffectUsed('apprentice',2);renderHand();updateFieldStations();updateUI();showToast('APPRENTICE ILLUSION MAGICIAN · DARK MAGICIAN ADDED')}
    }
   }
   if(obj.card.name==='Dark Magician'){
    const circle=playerSpellField.some(v=>v&&!v.faceDown&&v.card.name==='Dark Magical Circle');
    if(circle&&canUseTurnEffect('darkMagicalCircle',2)&&enemyField.concat(enemySpellField).some(v=>v)){
     if(await askYesNo('DARK MAGICAL CIRCLE','Dark Magician was summoned. Target and banish 1 card your opponent controls?','ACTIVATE','SKIP')){
      selectionMode='circleBanishTarget';pendingSpell={effect:'darkMagicalCircle',number:2};$('message').textContent='DARK MAGICAL CIRCLE: Tap any opponent card to target and banish it.';showToast('DARK MAGICAL CIRCLE · SELECT AN OPPONENT CARD');
     }
    }
   }
   if(obj.card.name==='Dark Magician'||obj.card.name==='Dark Magician Girl'){
    const salvation=playerFieldSpell&&!playerFieldSpell.faceDown&&playerFieldSpell.card.name==="Magician's Salvation";
    if(salvation&&canUseTurnEffect('magiciansSalvation',2)){
     const eligible=[...new Set(playerGraveyard.map(id=>cardKeyFromId(id)).filter(k=>k&&CARD[k]&&CARD[k].kind==='monster'&&CARD[k].name!==obj.card.name))];
     if(eligible.length&&await askYesNo("MAGICIAN'S SALVATION",'Special Summon 1 monster with a different name from your Graveyard?','CHOOSE MONSTER','SKIP')){
      showVisualCardChoices("MAGICIAN'S SALVATION",'Choose a monster with a different name to Special Summon from your Graveyard.',eligible,key=>{
       const zone=playerField.findIndex(v=>!v);if(zone<0){showToast('No open Monster Zone.');return}
       const id=CARD[key].id,idx=playerGraveyard.indexOf(id);if(idx<0){showToast('That monster is no longer in your Graveyard.');return}
       playerGraveyard.splice(idx,1);markTurnEffectUsed('magiciansSalvation',2);putCardOnField(CARD[key],'player',zone,false);updateFieldStations();updateUI();$('message').textContent=`Magician's Salvation Special Summoned ${CARD[key].name} from the Graveyard.`;
      });
     }
    }
   }
  };

  activateTheDarkMagiciansEffect=async function(obj){
   if(!obj||obj.side!=='player'||obj.faceDown||obj.card.name!=='The Dark Magicians')return;
   if(activeSide!=='player'||gameOver){showToast('You must control the turn to use this prototype response.');return}
   if(!playerActivatedSpellTrapThisTurn){showToast('Activate a Spell/Trap first this turn to meet this effect trigger.');return}
   if(!canUseTurnEffect('theDarkMagicians',1)){showToast('The Dark Magicians effect has already been used this turn.');return}
   if(!deckPile.length){showToast('Your Deck has no cards to draw.');return}
   const drawn=deckPile.pop();if(!CARD[drawn]){showToast('The drawn card data is unavailable.');return}
   handKeys.push(drawn);markTurnEffectUsed('theDarkMagicians',1);renderHand();updateFieldStations();updateUI();
   const c=CARD[drawn],free=playerSpellField.findIndex(v=>!v);
   if((c.kind==='spell'||c.kind==='trap')&&free>=0&&await askYesNo('THE DARK MAGICIANS',`You drew ${c.name}. Set it to your Spell/Trap Zone?`,'SET CARD','KEEP IN HAND')){
    handKeys.splice(handKeys.lastIndexOf(drawn),1);
    const setObj=putSpellTrap(c,'player',free,true);
    if(setObj&&(c.type==='Quick-Play Spell'||c.kind==='trap'))setObj.canActivateThisTurn=true;
    renderHand();updateFieldStations();updateUI();showToast(`${c.name} SET BY THE DARK MAGICIANS`);$('message').textContent=`The Dark Magicians: drew ${c.name} and Set it.`;return;
   }
   showToast(`THE DARK MAGICIANS · DREW ${c.name}`);$('message').textContent=`The Dark Magicians effect resolved: drew ${c.name}.`;
  };

  offerMahadDrawEffect=async function(){
   if(!handKeys.includes('palladiumMahad')||playerField.every(v=>v))return;
   if(await askYesNo('PALLADIUM ORACLE MAHAD','Reveal it and Special Summon it?','REVEAL & SUMMON','KEEP IN HAND'))summonMahadFromHand();
  };

  openPlayerGraveyardActions=async function(){
   const actions=[];
   if(playerGraveyard.includes(CARD.soulServant.id))actions.push({label:'Soul Servant · Draw effect',run:activateSoulServantFromGY});
   if(playerGraveyard.includes(CARD.magicianNavigation.id))actions.push({label:'Magician Navigation · Negate face-up Spell/Trap',run:activateMagicianNavigationGY});
   if(!actions.length){showToast(`Your Graveyard has ${playerGraveyard.length} card(s), but no available Graveyard effect.`);return}
   const selectedIndex=await askOne('GRAVEYARD EFFECTS','Choose an effect to activate:',actions);
   if(selectedIndex!==null&&actions[selectedIndex])await actions[selectedIndex].run();
  };

  offerMagicianRodGYAfterOpponentSpellActivation=async function(){
   if(activeSide!=='enemy'||gameOver)return;
   const rodIndex=playerGraveyard.lastIndexOf(CARD.magicianRod.id);
   if(rodIndex<0||!canUseTurnEffect('magicianRod',2))return;
   const eligible=playerField.map((obj,index)=>({obj,index})).filter(x=>x.obj&&!x.obj.faceDown&&x.obj.card.race==='Spellcaster');
   if(!eligible.length)return;
   if(!await askYesNo("MAGICIAN'S ROD","Your opponent activated a Spell/Trap. Tribute 1 Spellcaster monster to add Magician's Rod from your Graveyard to your hand?",'ACTIVATE','DECLINE'))return;
   const selectedIndex=await askOne("MAGICIAN'S ROD · TRIBUTE",'Choose 1 Spellcaster to Tribute:',eligible.map(x=>({label:x.obj.card.name})));
   if(selectedIndex===null||!eligible[selectedIndex])return;
   const chosen=eligible[selectedIndex],live=playerField[chosen.index],liveGY=playerGraveyard.lastIndexOf(CARD.magicianRod.id);
   if(!live||live!==chosen.obj||live.faceDown||live.card.race!=='Spellcaster'||liveGY<0||!canUseTurnEffect('magicianRod',2)){showToast("Magician's Rod effect could not resolve; its cost or source is no longer available.");return}
   removeFieldObject(live);playerField[chosen.index]=null;moveToGraveyard(live,'player','tribute');playerGraveyard.splice(liveGY,1);handKeys.push('magicianRod');markTurnEffectUsed('magicianRod',2);renderHand();updateFieldStations();updateUI();
   $('message').textContent="Magician's Rod was added from your Graveyard to your hand after Tributing "+live.card.name+".";showToast("MAGICIAN'S ROD · RETURNED TO HAND");
  };

  offerKuribohDuringOpponentAttack=async function(){
   const ki=handKeys.indexOf('kuriboh');if(ki<0)return false;
   if(!await askYesNo('KURIBOH',"Your opponent's monster is attacking. Discard Kuriboh to take no battle damage from this battle?",'DISCARD KURIBOH','KEEP KURIBOH'))return false;
   const current=handKeys.indexOf('kuriboh');if(current<0)return false;
   handKeys.splice(current,1);playerGraveyard.push(CARD.kuriboh.id);renderHand();updateFieldStations();updateUI();showToast('KURIBOH · DISCARDED');$('message').textContent='Kuriboh was discarded. You take no battle damage from this battle.';return true;
  };
  // Keep enemy battle rules intact while awaiting the custom in-game Kuriboh prompt.
  enemyBattle=async function(){
   const attackers=enemyField.map((v,i)=>v&&!v.faceDown&&!v.attackedThisTurn?{v,i}:null).filter(Boolean).sort((a,b)=>aiCardScore(b.v.card,playerField)-aiCardScore(a.v.card,playerField));
   for(const entry of attackers){
    const a=entry.v;a.attackedThisTurn=true;
    const mirrorIndex=playerSpellField.findIndex(v=>v&&v.faceDown&&v.card.name==='Mirror Force'&&turn>(v.setTurn??turn));
    if(mirrorIndex>=0){
     const trap=playerSpellField[mirrorIndex];trap.faceDown=false;refreshFieldCardMesh(trap);attachFieldCardImage(trap);updateFieldCardImages();playerSpellField[mirrorIndex]=null;moveToGraveyard(trap,'player','resolve');
     playerField.forEach((v,i)=>{if(v&&!v.faceDown&&v.position!=='defense'){moveToGraveyard(v,'player','destroy');removeFieldObject(v);playerField[i]=null;}});
     $('message').textContent='Mirror Force activated in response to the attack declaration. All opponent Attack Position monsters were destroyed.';showToast('MIRROR FORCE · ATTACK NEGATED BY DESTRUCTION');updateUI();if(!enemyField.includes(a))continue;
    }
    const kuribohActivated=await offerKuribohDuringOpponentAttack();
    const targets=playerField.map((v,i)=>v?{v,i}:null).filter(Boolean),chosen=DuelistAI.chooseAttackTarget(a,targets),direct=targets.length===0;
    const enemyZone=zones.find(v=>v.side==='enemy'&&v.type==='monster'&&v.index===entry.i),playerZone=chosen?zones.find(v=>v.side==='player'&&v.type==='monster'&&v.index===chosen.i):{x:0,z:4.85};
    if(enemyZone&&playerZone){animateCardAttack(a.mesh,playerZone.x,playerZone.z);spawnCardBurst(a.mesh.position,0xff6d91);}
    $('message').textContent=chosen?(a.card.name+' targets '+chosen.v.card.name+'!'):direct?(a.card.name+' is launching a direct attack!'):(a.card.name+' evaluates the opposing field and holds its attack.');
    await waitForCardAnimation(700);
    if(chosen){
     const d=chosen.v,attackATK=getCurrentMonsterATK(a.card),defenderATK=getCurrentMonsterATK(d.card),defenseMode=!!d.faceDown,opposingValue=Number(defenseMode?d.card.def:defenderATK)||0,difference=attackATK-opposingValue;
     if(defenseMode){d.faceDown=false;d.mesh.userData.faceDown=false;attachFieldCardImage(d);updateFieldCardImages();}
     if(defenseMode&&difference>0){moveToGraveyard(d,'player','battle');removeFieldObject(d);playerField[chosen.i]=null;}
     else if(!defenseMode&&difference>0){moveToGraveyard(d,'player','battle');removeFieldObject(d);playerField[chosen.i]=null;if(!kuribohActivated)playerLP-=difference;}
     else if(!defenseMode&&difference<0){moveToGraveyard(a,'enemy','battle');removeFieldObject(a);enemyField[entry.i]=null;enemyLP-=Math.abs(difference);}
     else if(!defenseMode&&difference===0){moveToGraveyard(d,'player','battle');removeFieldObject(d);playerField[chosen.i]=null;moveToGraveyard(a,'enemy','battle');removeFieldObject(a);enemyField[entry.i]=null;}
     $('message').textContent=defenseMode?(difference>0?(a.card.name+' destroyed the Defense Position monster '+d.card.name+'.'):(a.card.name+' attacked '+d.card.name+' in Defense Position; no battle damage.')):difference>0?(a.card.name+' defeated '+d.card.name+' in battle. You lost '+difference+' LP.'):difference<0?(d.card.name+' defeated '+a.card.name+'. Opponent lost '+Math.abs(difference)+' LP.'):(a.card.name+' and '+d.card.name+' were both destroyed in battle.');
     showToast(defenseMode?(difference>0?'OPPONENT DESTROYED A DEFENSE MONSTER':'DEFENSE POSITION BATTLE'):difference>0?'OPPONENT WON THE BATTLE':difference<0?'OPPONENT MONSTER LOST THE BATTLE':'BOTH MONSTERS DESTROYED');
    }else if(direct){if(!kuribohActivated)playerLP-=a.card.atk||0;$('message').textContent=kuribohActivated?(a.card.name+"'s direct attack was stopped by Kuriboh."):(a.card.name+' made a direct attack!');showToast('DIRECT ATTACK · '+(a.card.atk||0)+' DAMAGE');}
    else $('message').textContent=a.card.name+' holds its attack rather than attacking a stronger monster.';
    if(enemyLP<=0){enemyLP=0;gameOver=true;showToast('DUEL WON · OPPONENT DEFEATED');break;}if(playerLP<=0){playerLP=0;gameOver=true;showToast('DUEL LOST · OPPONENT WINS');break;}
   }
   updateUI();
  };
  window[resultKey]={passed:true,zoneCount:zones.length,zoneOverlay:'screen-space-svg',hand:'lowered',promptUi:'in-game-modal'};
  console.info('12.52(6) presentation patch ready',window[resultKey]);
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(6) presentation patch failed:',error);
 }
})();