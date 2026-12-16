/* YUGIOH REALISTIC DUEL 12.52(8) — visible zone guide.
 * Presentation-only overlay aligned to the existing native 3D card positions.
 * Does not change the duel scene, card placement, effects, or rules.
 */
(function(){
 'use strict';
 const resultKey='YRD_12_52_8_ZONES_RESULT';
 try{
  const nativeResult=window.YRD_12_52_7_FIELD_RESULT;
  if(!nativeResult||!nativeResult.passed)throw new Error('The 12.52(7) native field did not pass its load check.');
  const old=document.getElementById('yrd-12-52-8-zone-guide');
  if(old)old.remove();
  const style=document.createElement('style');
  style.id='yrd-12-52-8-zone-guide-style';
  style.textContent=`
   #yrd-12-52-8-zone-guide{position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden}
   #yrd-12-52-8-zone-guide .yrd8-zone{position:absolute;left:var(--x);top:var(--y);width:clamp(54px,8.2vw,126px);height:clamp(52px,16.8vh,122px);transform:translate(-50%,-50%);box-sizing:border-box;border:2px solid var(--edge);border-radius:9px;background:linear-gradient(145deg,var(--fill),rgba(4,10,20,.16));box-shadow:inset 0 0 16px var(--glow),0 0 10px var(--glow)}
   #yrd-12-52-8-zone-guide .yrd8-zone:after{content:"";position:absolute;inset:4px;border:1px solid var(--edge);border-radius:5px;opacity:.58}
   #yrd-12-52-8-zone-guide .yrd8-zone span{position:absolute;z-index:1;left:4px;top:4px;padding:2px 4px;border-radius:4px;background:rgba(0,7,16,.78);color:var(--edge);font:900 clamp(7px,.72vw,10px)/1 Arial,sans-serif;letter-spacing:.04em}
   #yrd-12-52-8-zone-guide .yrd8-monster{--edge:#65e7ff;--fill:rgba(12,132,176,.22);--glow:rgba(37,197,255,.2)}
   #yrd-12-52-8-zone-guide .yrd8-spell{--edge:#d0a0ff;--fill:rgba(115,65,166,.22);--glow:rgba(174,102,255,.2)}
   #yrd-12-52-8-zone-guide .yrd8-enemy{--edge:#ffbd78;--fill:rgba(171,89,38,.2);--glow:rgba(255,153,75,.18)}
   #yrd-12-52-8-zone-guide .yrd8-field{width:clamp(54px,7.6vw,112px);height:clamp(52px,15vh,108px);--edge:#f0d58b;--fill:rgba(161,125,48,.22);--glow:rgba(255,211,111,.2)}
   @media(max-height:520px){
    #yrd-12-52-8-zone-guide .yrd8-zone{height:clamp(46px,16vh,90px)}
    #yrd-12-52-8-zone-guide .yrd8-field{height:clamp(44px,14vh,82px)}
   }
  `;
  document.head.appendChild(style);
  const layer=document.createElement('div');
  layer.id='yrd-12-52-8-zone-guide';
  const playerXs=[.29,.395,.50,.605,.71],enemyXs=[.31,.405,.50,.595,.69];
  const defs=[];
  for(let i=0;i<5;i++){
   defs.push({x:playerXs[i],y:.625,label:'M'+(i+1),kind:'monster'});
   defs.push({x:playerXs[i],y:.765,label:'S'+(i+1),kind:'spell'});
   defs.push({x:enemyXs[i],y:.295,label:'M'+(i+1),kind:'enemy'});
   defs.push({x:enemyXs[i],y:.155,label:'S'+(i+1),kind:'enemy'});
  }
  defs.push({x:.12,y:.22,label:'OPP FIELD',kind:'field'});
  defs.push({x:.88,y:.78,label:'YOUR FIELD',kind:'field'});
  for(const d of defs){
   const el=document.createElement('div');
   el.className='yrd8-zone '+(d.kind==='enemy'?'yrd8-enemy':d.kind==='field'?'yrd8-field':d.kind==='spell'?'yrd8-spell':'yrd8-monster');
   el.style.setProperty('--x',(d.x*100)+'%');
   el.style.setProperty('--y',(d.y*100)+'%');
   const tag=document.createElement('span');tag.textContent=d.label;el.appendChild(tag);layer.appendChild(el);
  }
  document.body.appendChild(layer);
  const count=layer.querySelectorAll('.yrd8-zone').length;
  if(count!==22)throw new Error('Zone guide count mismatch: '+count+'/22.');
  window[resultKey]={passed:true,version:'12.52(8)',visibleZoneGuides:count,duelLogicChanged:false,native3DFieldPreserved:true};
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(8) visible zone guide failed:',error);
 }
})();