/* YUGIOH REALISTIC DUEL 12.52(5) — field layout and camera refinement.
   Runs on the protected 12.52(1) core after the existing 12.52(2)-(4) effect modules. */
(function(){
 'use strict';
 const xs=[.285,.3925,.5,.6075,.715];
 const oldPlayer=[.297,.406,.520,.631,.744];
 const oldEnemy=[.322,.420,.519,.618,.717];
 function cameraAngle(){
  try{
   eval("camera.position.set(0,13.0,3.7);camera.lookAt(0,0,.72);camera.updateProjectionMatrix();");
   return true;
  }catch(error){
   console.warn('12.52(5): camera adjustment unavailable',error);
   return false;
  }
 }
 function adjustCards(){
  const w=innerWidth,h=innerHeight;
  document.querySelectorAll('#fieldCardLayer img.field-card-image').forEach(img=>{
   let x=parseFloat(img.style.left)||0,y=parseFloat(img.style.top)||0;
   let xr=x/w,yr=y/h,index=0,targetY=null,width=.070,height=.137,oldXs=oldPlayer;
   if(xr>.80&&Math.abs(yr-.272)<.11){
    img.style.left=(.875*w)+'px';img.style.top=(.285*h)+'px';
    img.style.width=(.072*w)+'px';img.style.height=(.165*h)+'px';return;
   }
   if(Math.abs(yr-.565)<.10){targetY=.605;oldXs=oldPlayer;width=.070;height=.137;}
   else if(Math.abs(yr-.238)<.10){targetY=.285;oldXs=oldEnemy;width=.070;height=.137;}
   else if(Math.abs(yr-.735)<.11){targetY=.765;oldXs=oldPlayer;width=.070;height=.125;}
   else if(Math.abs(yr-.078)<.10){targetY=.145;oldXs=oldEnemy;width=.070;height=.125;}
   if(targetY===null)return;
   let best=Infinity;
   for(let i=0;i<oldXs.length;i++){const d=Math.abs(xr-oldXs[i]);if(d<best){best=d;index=i;}}
   img.style.left=(xs[index]*w)+'px';
   img.style.top=(targetY*h)+'px';
   img.style.width=(width*w)+'px';
   img.style.height=(height*h)+'px';
  });
 }
 function adjustCounters(){
  const positions={playerDeckLive:[.135,.825],enemyDeckLive:[.865,.175],playerGYLive:[.135,.665],enemyGYLive:[.865,.335]};
  for(const [id,p] of Object.entries(positions)){
   const el=document.getElementById(id);if(el){el.style.left=(p[0]*100)+'%';el.style.top=(p[1]*100)+'%';}
  }
 }
 const oldUpdate=window.updateFieldCardImages;
 if(typeof oldUpdate==='function'){
  window.updateFieldCardImages=function(){oldUpdate();adjustCards();};
 }
 const oldFit=window.fitCamera;
 if(typeof oldFit==='function'){
  window.fitCamera=function(){oldFit();cameraAngle();};
 }
 const cameraAdjusted=cameraAngle();adjustCards();adjustCounters();
 window.addEventListener('resize',()=>{cameraAngle();adjustCards();adjustCounters();});
 window.YRD_12_52_5_LAYOUT_READY=true;
 window.YRD_12_52_5_LAYOUT_INFO={
  cameraAdjusted:cameraAdjusted,alignedFiveZoneRows:true,opponentRows:[.145,.285],
  playerRows:[.605,.765],fieldSpell:[.875,.285]
 };
 console.info('12.52(5) field layout and camera refinement applied.');
})();