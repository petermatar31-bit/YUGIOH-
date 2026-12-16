/* YUGIOH REALISTIC DUEL 12.53(2) — direct existing endTurn() handoff.
 * UI-only: reuses the existing changePhase/endTurn rules and does not alter duel state.
 */
(function(){
 'use strict';
 const resultKey='YRD_12_53_1_PHASE_BUTTON_RESULT';
 try{
  const old=document.getElementById('yrd-phase-control-wrap');
  if(old)old.remove();
  const style=document.createElement('style');
  style.id='yrd-12-53-1-phase-button-style';
  style.textContent=`
   #phasebar{display:none!important}
   .topbar .phase{display:none!important}
   #yrd-phase-control-wrap{
    position:fixed;z-index:15;right:max(9px,env(safe-area-inset-right));top:50%;
    transform:translateY(-50%);width:clamp(82px,12vw,112px);height:clamp(88px,13vw,118px);
    pointer-events:none;filter:drop-shadow(0 0 9px #e5a83c88);
   }
   #yrd-phase-control-wrap:before{
    content:"";position:absolute;inset:0;
    background:linear-gradient(145deg,#fff0ae,#b87920 45%,#ffe5a0);
    clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);
   }
   #yrd-phase-control{
    position:absolute;inset:3px;width:calc(100% - 6px);height:calc(100% - 6px);
    border:0;padding:10px 5px;color:#fff8e8;cursor:pointer;pointer-events:auto;
    clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);
    background:linear-gradient(155deg,#d94736 0%,#8c1424 58%,#4c0d1a 100%);
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
    font-family:system-ui,Arial,sans-serif;text-align:center;
    text-shadow:0 1px 3px #25030a;font-weight:900;
    -webkit-tap-highlight-color:transparent;
   }
   #yrd-phase-control:disabled{cursor:default;opacity:.82;filter:saturate(.72)}
   #yrd-phase-control:focus-visible{outline:2px solid #fff2b8;outline-offset:3px}
   #yrd-phase-control .yrd-phase-track{display:flex;align-items:center;justify-content:center;gap:2px;white-space:nowrap;font-size:clamp(6px,1vw,8px);line-height:1.15;color:#ffd77a;letter-spacing:-.03em}
   #yrd-phase-control .yrd-phase-track span{opacity:.66}
   #yrd-phase-control .yrd-phase-track span.active{opacity:1;color:#fff;font-weight:1000;text-shadow:0 0 6px #fff3a8}
   #yrd-phase-control .yrd-phase-turn{font-size:clamp(8px,1.15vw,10px);line-height:1.1;color:#ffe9b0}
   #yrd-phase-control .yrd-phase-current{font-size:clamp(13px,2vw,18px);line-height:1.05;max-width:100%;overflow-wrap:anywhere}
   #yrd-phase-control.opponent-turn{background:linear-gradient(155deg,#a82b43,#591424 70%,#310912)}
   @media(max-height:520px){#yrd-phase-control-wrap{width:78px;height:84px}#yrd-phase-control{gap:2px;padding:7px 4px}#yrd-phase-control .yrd-phase-current{font-size:13px}#yrd-phase-control .yrd-phase-track{font-size:6px}}
   @media(max-width:520px){#yrd-phase-control-wrap{right:5px}}
  `;
  document.head.appendChild(style);
  const wrap=document.createElement('div');
  wrap.id='yrd-phase-control-wrap';
  wrap.innerHTML=`<button id="yrd-phase-control" type="button" aria-live="polite" aria-label="Current duel phase">
   <span class="yrd-phase-track" data-track="early"><span data-phase="DRAW PHASE">DP</span><b>›</b><span data-phase="STANDBY PHASE">SP</span><b>›</b><span data-phase="MAIN PHASE 1">MP1</span></span>
   <span class="yrd-phase-turn">TURN 1</span><strong class="yrd-phase-current">MAIN 1</strong>
   <span class="yrd-phase-track" data-track="late"><span data-phase="BATTLE PHASE">BP</span><b>›</b><span data-phase="MAIN PHASE 2">MP2</span><b>›</b><span data-phase="END PHASE">EP</span></span>
  </button>`;
  document.body.appendChild(wrap);
  const button=wrap.querySelector('#yrd-phase-control');
  const turnLabel=wrap.querySelector('.yrd-phase-turn');
  const currentLabel=wrap.querySelector('.yrd-phase-current');
  const labels={
   'DRAW PHASE':'DRAW','STANDBY PHASE':'STANDBY','MAIN PHASE 1':'MAIN 1',
   'BATTLE PHASE':'BATTLE','MAIN PHASE 2':'MAIN 2','END PHASE':'END',
   'OPPONENT TURN':'OPPONENT','DUEL ENDED':'DUEL ENDED'
  };
  function syncPhaseButton(){
   const current=String(phase||'').toUpperCase();
   const display=gameOver?'DUEL ENDED':(activeSide==='enemy'?'OPPONENT TURN':current);
   turnLabel.textContent='TURN '+turn;
   currentLabel.textContent=labels[display]||display||'DUEL';
   button.classList.toggle('opponent-turn',activeSide==='enemy');
   button.disabled=activeSide!=='player'||gameOver||!['MAIN PHASE 1','BATTLE PHASE','MAIN PHASE 2'].includes(current);
   const action=current==='MAIN PHASE 1'?(turn===1?'skip Battle Phase and enter Main Phase 2':'enter Battle Phase'):
    current==='BATTLE PHASE'?'enter Main Phase 2':current==='MAIN PHASE 2'?'end your turn':'unavailable';
   button.setAttribute('aria-label',display+'. Turn '+turn+'. '+(button.disabled?'Phase control unavailable.':'Tap to '+action+'.'));
   button.title=button.disabled?display:'Tap to '+action;
   button.querySelectorAll('[data-phase]').forEach(el=>{
    el.classList.toggle('active',!gameOver&&activeSide==='player'&&el.dataset.phase===current);
   });
  }
  function advancePhase(){
   if(button.disabled)return;
   const current=String(phase||'').toUpperCase();
   if(current==='MAIN PHASE 1')changePhase(turn===1?'MAIN PHASE 2':'BATTLE PHASE');
   else if(current==='BATTLE PHASE')changePhase('MAIN PHASE 2');
   else if(current==='MAIN PHASE 2'){
    if(typeof endTurn!=='function')throw new Error('Existing endTurn() function was not found');
    endTurn();
    syncPhaseButton();
    return;
   }
   syncPhaseButton();
  }
  button.addEventListener('click',advancePhase);
  if(typeof updateUI!=='function')throw new Error('Existing updateUI function was not found');
  const originalUpdateUI=updateUI;
  updateUI=function(){
   const result=originalUpdateUI.apply(this,arguments);
   syncPhaseButton();
   return result;
  };
  syncPhaseButton();
  window[resultKey]={passed:true,ui:'single-phase-cycle-button',rules:'changePhase-for-phase-advances; direct-existing-endTurn-for-turn-end',firstTurnBattlePhaseSkipped:true,mainPhase2CallsEndTurnDirectly:true,phases:['DRAW PHASE','STANDBY PHASE','MAIN PHASE 1','BATTLE PHASE','MAIN PHASE 2','END PHASE']};
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
 }
})();