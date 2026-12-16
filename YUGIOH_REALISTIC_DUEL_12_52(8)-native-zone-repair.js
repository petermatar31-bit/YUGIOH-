/* YUGIOH REALISTIC DUEL 12.52(8) — native 3D zone visibility repair.
 * Re-enables the existing zone meshes after the base scene's static-object hide pass.
 * No new HTML overlay; no changes to duel rules, card data, or effects.
 */
(function(){
 'use strict';
 const key='YRD_12_52_8_ZONE_REPAIR_RESULT';
 try{
  if(!Array.isArray(window.zones)||!window.zones.length)throw new Error('Native duel zones array is missing or empty.');
  if(!window.scene||!window.renderer||!window.camera)throw new Error('Three.js scene, renderer, or camera is unavailable.');
  let restored=0,missing=[];
  for(const z of window.zones){
   if(!z||!z.group){missing.push('zone group missing');continue;}
   z.group.visible=true;
   z.group.traverse(node=>{
    node.visible=true;
    if(node.material){
     const materials=Array.isArray(node.material)?node.material:[node.material];
     for(const m of materials){
      m.visible=true;
      m.needsUpdate=true;
      if(m.color&&node.name!=='yrd525ZoneFill'){
       if(z.side==='player')m.color.setHex(node===z.group.children[0]?0x164b62:0x55ddff);
       else m.color.setHex(node===z.group.children[0]?0x4b294f:0xffc36b);
      }
      if(m.emissive){m.emissive.setHex(z.side==='player'?0x07506b:0x5a174c);m.emissiveIntensity=.62;}
      if(m.transparent&&m.opacity<.22)m.opacity=.72;
     }
    }
   });
   const pad=z.group.children[0],edge=z.group.children[1];
   if(pad){pad.visible=true;if(pad.material){pad.material.transparent=false;pad.material.opacity=1;}}
   if(edge){edge.visible=true;if(edge.material){edge.material.visible=true;edge.material.wireframe=true;edge.material.color.setHex(z.side==='player'?0x55e7ff:0xff83d2);}}
   if(z.group.parent!==window.scene)window.scene.add(z.group);
   restored++;
  }
  if(restored!==window.zones.length)throw new Error('Only '+restored+' of '+window.zones.length+' native zones were restored. '+missing.join('; '));
  if(typeof window.updateFieldCardImages==='function')window.updateFieldCardImages();
  window.scene.updateMatrixWorld(true);
  window.renderer.render(window.scene,window.camera);
  const visible=window.zones.filter(z=>z.group.visible&&z.group.children.some(c=>c.visible&&c.material&&c.material.visible!==false)).length;
  const result={passed:visible===window.zones.length,field:'native-three-js',zonesFound:window.zones.length,zonesRestored:restored,visibleNativeZones:visible,htmlOverlayUsed:false,duelLogicChanged:false};
  if(!result.passed)throw new Error('Visibility verification failed: '+visible+'/'+window.zones.length+' zones visible.');
  window[key]=result;
 }catch(error){
  window[key]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(8) native zone repair failed:',error);
 }
})();