/* YUGIOH REALISTIC DUEL — 12.52(5) FIELD LAYOUT
 * Visible-zone fix preview: filled surfaces plus high-contrast rails.
 * Presentation-only update. Does not modify duel rules, card effects, or card data.
 */
(function(){
 const resultKey='YRD_12_52_5_FIELD_RESULT';
 // Publish a synchronous diagnostic sentinel before touching the scene. The loader
 // can now distinguish a script that ran from one that never executed.
 let diagnosticStage='entered-field-layout-script';
 window[resultKey]={passed:false,error:'Field layout started but has not completed.',stage:diagnosticStage};
 try{
  if(typeof camera==='undefined'||typeof scene==='undefined'||typeof zones==='undefined'||typeof renderer==='undefined')
   throw new Error('The existing duel scene was not ready for the field-layout update.');

  diagnosticStage='camera-setup';
  function fitFieldCamera(){
   const landscape=innerWidth>=innerHeight;
   camera.fov=50;
   camera.aspect=innerWidth/innerHeight;
   if(landscape){
    camera.position.set(0,14.2,6.0);
    camera.lookAt(0,0,.5);
   }else{
    camera.position.set(0,22.0,2.0);
    camera.lookAt(0,0,1.05);
   }
   camera.updateProjectionMatrix();
  }
  fitCamera=fitFieldCamera;
  fitFieldCamera();

  diagnosticStage='board-materials';
  const floor=scene.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters?.width===18&&o.geometry.parameters?.height===19);
  const board=scene.children.find(o=>o.isMesh&&o.geometry?.type==='BoxGeometry'&&o.geometry.parameters?.width===16.2&&o.geometry.parameters?.height===.32&&o.geometry.parameters?.depth===14.8);
  if(floor){
   floor.material.color.setHex(0x65513a);
   floor.material.metalness=.08;
   floor.material.roughness=.92;
   floor.material.needsUpdate=true;
  }
  if(board){
   board.material.color.setHex(0x80643f);
   board.material.metalness=.28;
   board.material.roughness=.68;
   board.material.needsUpdate=true;
   if(!scene.getObjectByName('yrd525BoardTrim')){
    const trim=new THREE.LineSegments(
     new THREE.EdgesGeometry(board.geometry),
     new THREE.LineBasicMaterial({color:0xe3c27c,transparent:true,opacity:.82})
    );
    trim.name='yrd525BoardTrim';
    trim.position.copy(board.position);
    trim.scale.copy(board.scale);
    scene.add(trim);
   }
  }

  diagnosticStage='zone-surfaces';
  for(const z of zones){
   if(!z.group)continue;
   // The base game hides every static scene object after building its illustrated mat.
   // Re-enable the actual zone groups before styling them; otherwise added fills/rails
   // inherit an invisible parent and never reach the camera.
   z.group.visible=true;
   const pad=z.group.children[0],edge=z.group.children[1],rune=z.group.children[2];
   if(pad?.material){
    // High-contrast zone surface: distinct from the warm stone board.
    pad.material.color.setHex(z.side==='player'?0x123f55:0x4b294f);
    if(pad.material.emissive){pad.material.emissive.setHex(z.side==='player'?0x07506b:0x5a174c);pad.material.emissiveIntensity=.72;}
    pad.material.metalness=.38;
    pad.material.roughness=.42;
    pad.material.transparent=false;
    pad.material.opacity=1;
    pad.material.needsUpdate=true;
   }
   if(edge?.material){
    edge.material.color.setHex(z.side==='player'?0x55e7ff:0xff83d2);
    edge.material.wireframe=true;
    edge.material.transparent=false;
    edge.material.opacity=1;
    edge.material.needsUpdate=true;
   }
   if(rune?.material){
    rune.material.color.setHex(z.side==='player'?0x75f0ff:0xffa1e3);
    rune.material.needsUpdate=true;
   }
  }

  diagnosticStage='zone-frames';
  // Add high-contrast, independent zone frames. The original thin wireframe
  // edges can disappear against the board under mobile lighting/tone mapping.
  for(const z of zones){
   if(!z.group||z.group.getObjectByName('yrd525VisibleFrame'))continue;
   const frame=new THREE.Group();
   frame.name='yrd525VisibleFrame';
   const color=z.side==='player'?0x55ddff:0xffc36b;
   // A translucent horizontal plate makes each card zone readable even when
   // thin wireframe rails are lost against mobile lighting or camera distance.
   const fillColor=z.type==='fieldSpell'?0xb58cff:color;
   const fill=new THREE.Mesh(
    new THREE.PlaneGeometry(z.type==='fieldSpell'?1.62:1.28,z.type==='fieldSpell'?1.72:1.60),
    new THREE.MeshBasicMaterial({color:fillColor,transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide})
   );
   fill.name='yrd525ZoneFill';
   fill.rotation.x=-Math.PI/2;
   fill.position.set(0,.052,0);
   fill.renderOrder=18;
   frame.add(fill);
   const railMat=new THREE.MeshBasicMaterial({color:fillColor,transparent:true,opacity:1,depthTest:false});
   const width=1.49,depth=1.84,thick=.045,height=.025,y=.105;
   const rails=[
    [0,y,-depth/2,width,thick],
    [0,y, depth/2,width,thick],
    [-width/2,y,0,thick,depth],
    [ width/2,y,0,thick,depth]
   ];
   for(const [x,ry,zp,w,d] of rails){
    const rail=new THREE.Mesh(new THREE.BoxGeometry(w,height,d),railMat);
    rail.position.set(x,ry,zp);
    rail.renderOrder=20;
    frame.add(rail);
   }
   z.group.add(frame);
  }

  diagnosticStage='card-image-layout';
  updateFieldCardImages=function(){
   const w=innerWidth,h=innerHeight;
   const playerXs=[.29,.395,.50,.605,.71],enemyXs=[.31,.405,.50,.595,.69];
   const layouts={
    playerMonster:{y:.625,width:.066,height:.145},
    enemyMonster:{y:.295,width:.066,height:.135},
    playerSpell:{y:.765,width:.066,height:.135},
    enemySpell:{y:.155,width:.066,height:.13}
   };
   const groups=[
    {arr:playerField,side:'player',kind:'Monster'},
    {arr:enemyField,side:'enemy',kind:'Monster'},
    {arr:playerSpellField,side:'player',kind:'Spell'},
    {arr:enemySpellField,side:'enemy',kind:'Spell'},
    {arr:[playerFieldSpell].filter(Boolean),side:'player',kind:'Field'},
    {arr:[enemyFieldSpell].filter(Boolean),side:'enemy',kind:'Field'}
   ];
   for(const g of groups)for(const obj of g.arr){
    if(!obj||!obj.domImage)continue;
    let x,y,width,height,rotate=false;
    if(obj.fieldSpell){
     x=(obj.side==='player'?.88:.12)*w;
     y=(obj.side==='player'?.78:.22)*h;
     width=.075*w;height=.145*h;
    }else{
     const l=layouts[g.side+(g.kind==='Monster'?'Monster':'Spell')];
     const xs=g.side==='player'?playerXs:enemyXs;
     const i=Math.max(0,Math.min(4,Number(obj.index)||0));
     x=xs[i]*w;y=l.y*h;width=l.width*w;height=l.height*h;
     rotate=!!(obj.position==='defense'&&obj.card.kind==='monster');
     if(g.kind==='Monster'&&obj.mesh){
      const baseZone=zones.find(v=>v.side===g.side&&v.type==='monster'&&v.index===i);
      if(baseZone){
       x+=(obj.mesh.position.x-baseZone.x)*w*.045;
       y+=(obj.mesh.position.z-baseZone.z)*h*.061;
      }
     }
    }
    obj.domImage.style.left=x+'px';
    obj.domImage.style.top=y+'px';
    obj.domImage.style.width=width+'px';
    obj.domImage.style.height=height+'px';
    obj.domImage.style.transform=rotate?'translate(-50%,-50%) rotate(90deg)':'translate(-50%,-50%)';
    obj.domImage.style.zIndex='5';
   }
  };
  updateFieldCardImages();

  diagnosticStage='ui-styles-and-resize-handler';
  const style=document.createElement('style');
  style.id='yrd-12-52-5-field-ui';
  style.textContent=`
   .topbar .lp:first-child{position:fixed;left:10px;bottom:82px;top:auto;min-width:88px}
   .topbar .lp:last-child{position:fixed;right:10px;top:8px;min-width:88px}
   .topbar .phase{position:fixed;left:50%;top:8px;transform:translateX(-50%);text-align:center}
   .phasebar{left:auto;right:8px;top:50%;transform:translateY(-50%);flex-direction:column;max-width:110px;gap:5px}
   .phasebar button{min-width:52px;padding:9px 7px}
   /* Keep the hand below the lower Spell/Trap row, close to the bottom edge. */
   .handwrap{bottom:12px!important}
   .handcard{transform:translateY(0)!important}
   .handcard.selected{transform:translateY(-7px)!important}
   .actions{left:auto;right:8px;top:50%;bottom:auto;transform:translateY(-50%);width:min(132px,19vw);flex-direction:column;align-items:stretch}
   .actions button{padding:9px 7px;font-size:9px}
   /* Effect questions and choices stay inside the rotated game viewport. */
   #rodPicker{position:fixed;inset:0;z-index:10090;padding:clamp(8px,2vw,18px);overflow:hidden}
   #rodPicker .panel{width:min(560px,94vw);max-height:calc(100dvh - 20px);max-height:calc(100vh - 20px);display:flex;flex-direction:column}
   #rodPicker .cards{min-height:0;overflow:auto;overscroll-behavior:contain}
   #rodPicker .yrd-prompt-choice{min-height:48px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:clamp(12px,1.8vw,16px);line-height:1.25;white-space:normal;overflow-wrap:anywhere}
   #rodPicker .cancel{flex:0 0 auto}
   #duelConfirmOverlay{position:fixed;inset:0;z-index:10100}
   #duelConfirmPanel{max-height:calc(100dvh - 20px);overflow:auto}
   @media(max-height:520px){
    .handwrap{bottom:12px!important}
    .handcard{height:clamp(88px,20vh,116px)!important}
    #rodPicker .panel{max-height:calc(100vh - 12px);padding:9px}
   }
   #scene{background:radial-gradient(ellipse at 50% 48%,#5b4328 0%,#24180f 72%,#080706 100%)}
   @media(max-height:520px){
    .topbar .lp:first-child{bottom:68px}
    .handwrap{bottom:54px}
    .actions{width:min(118px,18vw)}
   }
  `;
  document.head.appendChild(style);
  window.addEventListener('resize',()=>{fitFieldCamera();renderer.setSize(innerWidth,innerHeight);updateFieldCardImages();});

  // Replace native browser prompt() dialogs with an in-game choice panel. Browser
  // prompts are outside the rotated game canvas and can switch the phone UI orientation.
  diagnosticStage='prompt-dialogs-and-effect-hooks';
  function showYRDChoiceDialog(title,subtitle,labels){
   return new Promise(resolve=>{
    const picker=document.getElementById('rodPicker');
    const root=document.getElementById('rodChoices');
    const cancel=document.getElementById('rodCancel');
    if(!picker||!root){resolve(null);return;}
    root.replaceChildren();
    picker.querySelector('h2').textContent=title;
    picker.querySelector('p').textContent=subtitle;
    let settled=false;
    const finish=value=>{
     if(settled)return;
     settled=true;
     picker.style.display='none';
     if(cancel)cancel.onclick=null;
     resolve(value);
    };
    labels.forEach((label,index)=>{
     const button=document.createElement('button');
     button.type='button';
     button.className='pick yrd-prompt-choice';
     button.textContent=label;
     button.addEventListener('click',()=>finish(index));
     root.appendChild(button);
    });
    if(cancel){
     cancel.textContent='CANCEL';
     cancel.onclick=()=>finish(null);
     cancel.style.display='block';
    }
    picker.style.display='flex';
   });
  }

  // Graveyard effect selection now uses the same landscape-safe in-game overlays.
  window.openPlayerGraveyardActions=async function(){
   const actions=[];
   if(playerGraveyard.includes(CARD.soulServant.id))actions.push({label:'Soul Servant · Draw effect',run:activateSoulServantFromGY});
   if(playerGraveyard.includes(CARD.magicianNavigation.id))actions.push({label:'Magician Navigation · Negate face-up Spell/Trap',run:activateMagicianNavigationGY});
   if(!actions.length){showToast(`Your Graveyard has ${playerGraveyard.length} card(s), but no available Graveyard effect.`);return;}
   if(actions.length===1){
    if(await showDuelConfirm('GRAVEYARD EFFECT',actions[0].label+'. Activate now?'))await actions[0].run();
    return;
   }
   const index=await showYRDChoiceDialog('GRAVEYARD EFFECT','Choose an effect to activate.',actions.map((action,i)=>`${i+1}. ${action.label}`));
   if(index!==null&&actions[index])await actions[index].run();
  };

  // Magician's Rod's optional response and Tribute choice also remain inside the game.
  window.offerMagicianRodGYAfterOpponentSpellActivation=async function(){
   if(activeSide!=='enemy'||gameOver)return;
   const rodIndex=playerGraveyard.lastIndexOf(CARD.magicianRod.id);
   if(rodIndex<0||!canUseTurnEffect('magicianRod',2))return;
   const eligible=playerField.map((obj,index)=>({obj,index})).filter(x=>x.obj&&!x.obj.faceDown&&x.obj.card.race==='Spellcaster');
   if(!eligible.length)return;
   const accepted=await showDuelConfirm('MAGICIAN\'S ROD',"Your opponent activated a Spell/Trap. Tribute 1 Spellcaster monster to add Magician's Rod from your Graveyard to your hand?");
   if(!accepted)return;
   const choiceIndex=await showYRDChoiceDialog('MAGICIAN\'S ROD · TRIBUTE','Choose 1 Spellcaster monster to Tribute.',eligible.map((x,i)=>`${i+1}. ${x.obj.card.name}`));
   if(choiceIndex===null||!eligible[choiceIndex])return;
   const chosen=eligible[choiceIndex],live=playerField[chosen.index];
   const liveGY=playerGraveyard.lastIndexOf(CARD.magicianRod.id);
   if(!live||live!==chosen.obj||live.faceDown||live.card.race!=='Spellcaster'||liveGY<0||!canUseTurnEffect('magicianRod',2)){
    showToast("Magician's Rod effect could not resolve; its cost or source is no longer available.");return;
   }
   removeFieldObject(live);playerField[chosen.index]=null;
   moveToGraveyard(live,'player','tribute');
   playerGraveyard.splice(liveGY,1);handKeys.push('magicianRod');
   markTurnEffectUsed('magicianRod',2);
   renderHand();updateFieldStations();updateUI();
   $('message').textContent="Magician's Rod was added from your Graveyard to your hand after Tributing "+live.card.name+".";
   showToast("MAGICIAN'S ROD · RETURNED TO HAND");
  };

  diagnosticStage='completed';
  window[resultKey]={passed:true,camera:'angled-landscape',fieldTheme:'warm-stone-and-gold',zones:zones.length,visibleZoneGroups:zones.filter(z=>z.group.visible).length,handSeparated:true,inGamePromptUI:true};
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error),stage:diagnosticStage};
  console.error('12.52(5) field layout failed:',error);
 }
})();
