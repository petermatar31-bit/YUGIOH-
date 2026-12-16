/* YUGIOH REALISTIC DUEL 12.52(6) — screen-space field zones, hand spacing, in-game prompts.
 * Presentation/UI layer only. The protected duel core and card-effect files are not modified.
 */
(function(){
 'use strict';
 const resultKey='YRD_12_52_6_FIELD_RESULT';
 try{
  if(typeof scene==='undefined'||typeof zones==='undefined'||!Array.isArray(zones)||!zones.length) throw new Error('Existing duel field was not ready.');
  const old=document.getElementById('yrd-12-52-6-zone-layer'); if(old)old.remove();
  const layer=document.createElement('div'); layer.id='yrd-12-52-6-zone-layer';
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden;';
  const rows=[
   {side:'enemy',type:'spell',y:.145,xs:[.31,.405,.50,.595,.69]},
   {side:'enemy',type:'monster',y:.315,xs:[.31,.405,.50,.595,.69]},
   {side:'player',type:'monster',y:.595,xs:[.29,.395,.50,.605,.71]},
   {side:'player',type:'spell',y:.765,xs:[.29,.395,.50,.605,.71]}
  ];
  const slots=[];
  for(const row of rows) for(let i=0;i<5;i++){
   const el=document.createElement('div'); el.className='yrd-zone-slot';
   el.dataset.side=row.side;el.dataset.type=row.type;el.dataset.index=String(i+1);
   el.style.left=(row.xs[i]*100)+'%';el.style.top=(row.y*100)+'%';
   layer.appendChild(el);slots.push(el);
  }
  for(const [side,x,y] of [['enemy',.12,.145],['player',.88,.765]]){
   const el=document.createElement('div');el.className='yrd-zone-slot yrd-field-spell';
   el.dataset.side=side;el.dataset.type='fieldSpell';el.textContent='FIELD';
   el.style.left=(x*100)+'%';el.style.top=(y*100)+'%';layer.appendChild(el);slots.push(el);
  }
  document.body.appendChild(layer);
  const style=document.createElement('style');style.id='yrd-12-52-6-ui';
  style.textContent=`
   .yrd-zone-slot{position:absolute;box-sizing:border-box;width:8.3%;height:17%;transform:translate(-50%,-50%);border:2px solid rgba(93,220,255,.96);border-radius:7px;background:linear-gradient(145deg,rgba(17,104,135,.43),rgba(4,25,46,.48));box-shadow:inset 0 0 0 1px rgba(210,246,255,.18),0 0 12px rgba(39,197,255,.36);outline:1px solid rgba(255,255,255,.08)}
   .yrd-zone-slot[data-side="enemy"]{border-color:rgba(255,195,107,.96);background:linear-gradient(145deg,rgba(142,91,34,.38),rgba(44,25,12,.45));box-shadow:inset 0 0 0 1px rgba(255,238,194,.18),0 0 12px rgba(255,178,75,.28)}
   .yrd-zone-slot.yrd-field-spell{width:7.5%;height:15%;display:flex;align-items:flex-end;justify-content:center;padding-bottom:2px;color:#ffe5a3;font:800 clamp(6px,1vw,10px) Arial;text-shadow:0 1px 3px #000}
   .handwrap{bottom:4px!important;padding-bottom:2px!important}
   .handcard{height:clamp(52px,14vh,74px)!important;width:clamp(44px,7.5vw,64px)!important;transform:translateY(0)!important}
   .handcard.selected{transform:translateY(-5px)!important}
   .handcard .nm{font-size:clamp(6px,.95vw,8px)!important;flex-basis:15px!important;max-height:15px!important}
   #yrd-12-52-6-prompt{position:fixed;inset:0;z-index:100200;display:none;align-items:center;justify-content:center;padding:10px;background:rgba(0,5,14,.84);backdrop-filter:blur(6px);box-sizing:border-box}
   #yrd-12-52-6-prompt .panel{width:min(560px,78vw);max-height:86dvh;overflow:auto;box-sizing:border-box;padding:clamp(12px,2vw,20px);border:2px solid #71dfff;border-radius:15px;background:linear-gradient(145deg,#102b46,#061321);box-shadow:0 0 28px #28bfff55,0 16px 55px #000d;color:#f4f8ff;text-align:center}
   #yrd-12-52-6-prompt h2{font-size:clamp(14px,2vw,20px);color:#ffe5a1;margin:0 0 8px}
   #yrd-12-52-6-prompt p{font-size:clamp(11px,1.5vw,15px);line-height:1.45;color:#d5e6f2;margin:0 0 12px;white-space:pre-line}
   #yrd-12-52-6-prompt .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
   #yrd-12-52-6-prompt button{min-height:40px;padding:8px;border:1px solid #6ccce8;border-radius:8px;background:linear-gradient(#17466a,#092039);color:white;font-weight:850;font-size:clamp(10px,1.3vw,13px)}
   #yrd-12-52-6-prompt button.cancel{background:#26384a;border-color:#71869a}
   @media(orientation:landscape) and (max-height:520px){#yrd-12-52-6-prompt .panel{width:min(600px,78vw);max-height:88dvh;padding:10px 14px}#yrd-12-52-6-prompt .choices{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}}
  `;
  document.head.appendChild(style);
  const overlay=document.createElement('div');overlay.id='yrd-12-52-6-prompt';
  overlay.innerHTML='<div class="panel" role="dialog" aria-modal="true"><h2 id="yrdPromptTitle"></h2><p id="yrdPromptText"></p><div class="choices" id="yrdPromptChoices"></div></div>';
  document.body.appendChild(overlay);
  function choose(title,message,options,onChoose){
   const t=document.getElementById('yrdPromptTitle'),p=document.getElementById('yrdPromptText'),root=document.getElementById('yrdPromptChoices');
   t.textContent=title;p.textContent=message;root.replaceChildren();
   options.forEach((option,index)=>{const b=document.createElement('button');b.textContent=option.label;b.onclick=()=>{overlay.style.display='none';onChoose(option.value,index)};root.appendChild(b)});
   const cancel=document.createElement('button');cancel.className='cancel';cancel.textContent='CANCEL';cancel.onclick=()=>{overlay.style.display='none';onChoose(null,-1)};root.appendChild(cancel);
   overlay.style.display='flex';
  }
  // Replace the old browser prompt in the Graveyard action picker with an in-game,
  // landscape-safe choice panel. The actual registered effect handlers remain unchanged.
  if(typeof window.openPlayerGraveyardActions==='function'){
   window.openPlayerGraveyardActions=function(){
    const actions=[];
    if(typeof playerGraveyard!=='undefined'&&typeof CARD!=='undefined'&&CARD.soulServant&&playerGraveyard.includes(CARD.soulServant.id))actions.push({label:'Soul Servant · Draw effect',run:activateSoulServantFromGY});
    if(typeof playerGraveyard!=='undefined'&&typeof CARD!=='undefined'&&CARD.magicianNavigation&&playerGraveyard.includes(CARD.magicianNavigation.id))actions.push({label:'Magician Navigation · Negate face-up Spell/Trap',run:activateMagicianNavigationGY});
    if(!actions.length){showToast('No available Graveyard effect.');return}
    if(actions.length===1){choose('GRAVEYARD EFFECT',actions[0].label,[{label:'ACTIVATE',value:0}],v=>{if(v===0)actions[0].run()});return}
    choose('CHOOSE A GRAVEYARD EFFECT','Select an effect to activate.',actions.map((a,i)=>({label:a.label,value:i})),v=>{if(v!==null&&actions[v])actions[v].run()});
   };
  }
  window.addEventListener('resize',()=>{layer.style.display='block'});
  window[resultKey]={passed:true,screenSpaceZones:22,handPosition:'bottom-safe-area',prompt:'in-game-landscape'};
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(6) presentation update failed:',error);
 }
})();