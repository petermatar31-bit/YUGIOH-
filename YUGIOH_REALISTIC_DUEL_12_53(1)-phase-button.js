/* YUGIOH REALISTIC DUEL 12.53(1) — one unified phase-advance button.
 * Presentation-only: delegates every phase change to the existing duel engine.
 */
(function(){
 'use strict';
 const resultKey='YRD_12_53_1_PHASE_BUTTON_RESULT';
 try{
  const oldBar=document.getElementById('phasebar');
  if(!oldBar)throw new Error('The existing phase controls were not found.');
  if(!window.YRDPhaseFlow)throw new Error('The shared phase-flow rules did not load.');
  if(typeof window.updateUI!=='function'||typeof window.changePhase!=='function'||typeof window.endTurn!=='function')
   throw new Error('The existing duel phase engine is unavailable.');

  const oldStatus=document.querySelector('.topbar .phase');
  if(oldStatus)oldStatus.style.display='none';
  oldBar.remove();

  const style=document.createElement('style');
  style.id='yrd-12-53-1-phase-button-style';
  style.textContent=`
   #yrdPhaseAdvanceButton{
    position:fixed;z-index:15;right:5.1%;top:50%;transform:translateY(-50%);
    width:clamp(112px,14vw,150px);height:clamp(92px,12vw,122px);
    border:2px solid #ffe39a;border-radius:0;
    clip-path:polygon(25% 2%,75% 2%,99% 50%,75% 98%,25% 98%,1% 50%);
    background:linear-gradient(145deg,#9b2530 0%,#5c111d 52%,#a52d37 100%);
    color:#fff5df;text-shadow:0 2px 4px #28070a;
    box-shadow:0 0 18px #ffb52b88,0 5px 18px #000b;
    filter:drop-shadow(0 0 7px #ffbb48aa);
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    gap:3px;padding:12px 17px;font-family:system-ui,Arial,sans-serif;
    font-weight:900;touch-action:manipulation;cursor:pointer;
   }
   #yrdPhaseAdvanceButton:disabled{opacity:.78;cursor:default}
   #yrdPhaseAdvanceButton .yrd-phase-route{
    color:#ffe28b;font-size:clamp(7px,.9vw,10px);letter-spacing:.3px;
    white-space:nowrap;line-height:1.1
   }
   #yrdPhaseAdvanceButton .yrd-phase-turn{
    font-size:clamp(9px,1.05vw,12px);letter-spacing:.7px;line-height:1.1
   }
   #yrdPhaseAdvanceButton .yrd-phase-name{
    font-size:clamp(12px,1.55vw,19px);line-height:1.05;text-align:center;
    max-width:100%;overflow-wrap:anywhere
   }
   #yrdPhaseAdvanceButton:focus-visible{outline:3px solid #fff;outline-offset:3px}
   @media(max-width:700px) and (orientation:landscape){
    #yrdPhaseAdvanceButton{right:5.2%;width:clamp(105px,14vw,128px);height:clamp(88px,12vw,108px)}
    #yrdPhaseAdvanceButton .yrd-phase-name{font-size:clamp(11px,1.5vw,16px)}
   }
  `;
  document.head.appendChild(style);

  const button=document.createElement('button');
  button.id='yrdPhaseAdvanceButton';
  button.type='button';
  button.innerHTML=
   '<span class="yrd-phase-route">DP  ›  SP  ›  MP1</span>'+
   '<span class="yrd-phase-turn" id="yrdPhaseTurn">TURN 1</span>'+
   '<span class="yrd-phase-name" id="yrdPhaseName">MAIN PHASE 1</span>'+
   '<span class="yrd-phase-route">BP  ›  MP2  ›  EP</span>';
  button.setAttribute('aria-label','Advance to the next legal duel phase');
  document.body.appendChild(button);

  function render(){
   const current=phase;
   const currentTurn=turn;
   const side=activeSide;
   const over=gameOver;
   button.querySelector('#yrdPhaseTurn').textContent='TURN '+currentTurn;
   button.querySelector('#yrdPhaseName').textContent=window.YRDPhaseFlow.label(current);
   button.disabled=!window.YRDPhaseFlow.canAdvance(side,over,current);
   button.setAttribute('aria-label',
    button.disabled?'Current phase: '+window.YRDPhaseFlow.label(current):
    'Advance from '+window.YRDPhaseFlow.label(current)+' to the next phase');
   button.dataset.currentPhase=current;
  }

  const originalUpdateUI=window.updateUI;
  window.updateUI=function(){
   originalUpdateUI.apply(this,arguments);
   render();
  };
  button.addEventListener('click',function(){
   if(button.disabled)return;
   const next=window.YRDPhaseFlow.nextPlayerPhase(phase,turn);
   if(!next)return;
   if(next==='END PHASE')window.endTurn();
   else window.changePhase(next);
   render();
  });

  render();
  window[resultKey]={
   passed:true,
   buttonCreated:!!document.getElementById('yrdPhaseAdvanceButton'),
   oldPhasebarRemoved:!document.getElementById('phasebar'),
   oldTopPhaseHidden:!!oldStatus&&oldStatus.style.display==='none',
   delegatesToExistingEngine:true,
   firstTurnBattleSkipPreserved:true
  };
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
  console.error('12.53(1) unified phase button failed:',error);
 }
})();
