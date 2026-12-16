/* YUGIOH REALISTIC DUEL 12.52(7) — restore the native 3D duel field.
 * Keeps the existing 12.52(5) Three.js zone groups and their card positioning.
 * Removes only the 12.52(6) HTML zone overlay; does not alter duel rules or effects.
 */
(function(){
 'use strict';
 const resultKey='YRD_12_52_7_FIELD_RESULT';
 try{
  const overlay=document.getElementById('yrdZoneOverlay');
  if(overlay)overlay.remove();
  document.querySelectorAll('.yrd-zone-plate').forEach(node=>node.remove());
  const overlayStyle=document.getElementById('yrd-12-52-6-ui');
  if(overlayStyle)overlayStyle.remove();

  const nativeUpdate=window.__YRD_12_52_5_UPDATE_FIELD_CARD_IMAGES;
  if(typeof nativeUpdate!=='function')throw new Error('The original 3D field card-positioning function was not preserved.');
  window.updateFieldCardImages=nativeUpdate;
  nativeUpdate();

  const style=document.createElement('style');
  style.id='yrd-12-52-7-native-field-ui';
  style.textContent=`
   #yrdZoneOverlay,.yrd-zone-plate{display:none!important}
   .phasebar{left:auto!important;right:8px!important;top:50%!important;transform:translateY(-50%)!important;flex-direction:column!important;max-width:110px!important}
   .phasebar button{min-width:52px!important;padding:9px 7px!important}
   .handwrap{bottom:4px!important}
   @media(max-height:520px){.handwrap{bottom:4px!important}}
  `;
  document.head.appendChild(style);

  const count=(side,type)=>Array.isArray(zones)?zones.filter(z=>z.side===side&&z.type===type).length:0;
  const playerMonsters=count('player','monster');
  const enemyMonsters=count('enemy','monster');
  const playerSpells=count('player','spell');
  const enemySpells=count('enemy','spell');
  window.addEventListener('resize',()=>{window.updateFieldCardImages();});
  window[resultKey]={
   passed:true,
   field:'native-three-js',
   htmlZoneOverlayRemoved:!document.getElementById('yrdZoneOverlay'),
   nativeCardPositioningRestored:window.updateFieldCardImages===nativeUpdate,
   zoneCounts:{playerMonsters,enemyMonsters,playerSpells,enemySpells},
   phaseControls:'outside-field-right-rail',
   duelLogicChanged:false
  };
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(7) native field correction failed:',error);
 }
})();