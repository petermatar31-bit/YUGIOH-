/* YUGIOH REALISTIC DUEL 12.52(8) — restore visible native 3D field zones.
 * Presentation-only repair. Rebuilds zone plates as direct Three.js scene children
 * after the base game hides its static scene objects. Duel rules/effects are untouched.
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

  // The base scene hides every static object after constructing the board.
  // Restore the original zone groups, then add visible native plates directly
  // to the scene so they cannot inherit a hidden parent.
  if(!Array.isArray(zones)||zones.length<22)throw new Error('Expected 22 original duel zones; found '+(Array.isArray(zones)?zones.length:'no zone array'));
  for(const z of zones){
   if(z.group){
    z.group.visible=true;
    z.group.children.forEach(child=>{child.visible=true;});
   }
  }

  const oldLayer=scene.getObjectByName('yrd527NativeZoneLayer');
  if(oldLayer)scene.remove(oldLayer);
  const layer=new THREE.Group();
  layer.name='yrd527NativeZoneLayer';
  layer.visible=true;

  function makeLabel(text,color){
   const canvas=document.createElement('canvas');
   canvas.width=512;canvas.height=128;
   const ctx=canvas.getContext('2d');
   ctx.clearRect(0,0,512,128);
   ctx.fillStyle='rgba(3,10,20,.88)';
   ctx.strokeStyle=color;ctx.lineWidth=7;
   ctx.beginPath();ctx.roundRect(8,8,496,112,18);ctx.fill();ctx.stroke();
   ctx.fillStyle=color;ctx.font='bold 39px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(text,256,66);
   const texture=new THREE.CanvasTexture(canvas);
   texture.colorSpace=THREE.SRGBColorSpace;
   const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.29),material);
   mesh.rotation.x=-Math.PI/2;
   mesh.position.y=.275;
   mesh.renderOrder=31;
   return mesh;
  }

  for(const z of zones){
   const isPlayer=z.side==='player';
   const color=z.type==='fieldSpell'?0xc49aff:(isPlayer?0x42dfff:0xffc36e);
   const width=z.type==='fieldSpell'?1.52:1.38;
   const depth=z.type==='fieldSpell'?1.72:1.72;
   const plate=new THREE.Mesh(
    new THREE.PlaneGeometry(width,depth),
    new THREE.MeshBasicMaterial({
     color,
     transparent:true,
     opacity:z.type==='fieldSpell'?.28:.24,
     depthTest:false,
     depthWrite:false,
     side:THREE.DoubleSide
    })
   );
   plate.name='yrd527ZoneFill';
   plate.rotation.x=-Math.PI/2;
   plate.position.set(z.x,.255,z.z);
   plate.renderOrder=28;
   layer.add(plate);

   const border=new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(width,depth)),
    new THREE.LineBasicMaterial({color,transparent:false,depthTest:false})
   );
   border.name='yrd527ZoneBorder';
   border.rotation.x=-Math.PI/2;
   border.position.set(z.x,.262,z.z);
   border.renderOrder=29;
   layer.add(border);

   const labelText=z.type==='fieldSpell'?'FIELD SPELL':(isPlayer?'YOUR ':'OPPONENT ')+(z.type==='monster'?'MONSTER':'SPELL / TRAP');
   const label=makeLabel(labelText,'#'+color.toString(16).padStart(6,'0'));
   label.position.x=z.x;
   label.position.z=z.z;
   layer.add(label);
  }

  scene.add(layer);
  layer.updateMatrixWorld(true);
  if(typeof renderer!=='undefined'&&typeof camera!=='undefined')renderer.render(scene,camera);

  const style=document.createElement('style');
  style.id='yrd-12-52-7-native-field-ui';
  style.textContent=`
   #yrdZoneOverlay,.yrd-zone-plate{display:none!important}
   .phasebar{left:auto!important;right:8px!important;top:50%!important;transform:translateY(-50%)!important;flex-direction:column!important;max-width:110px!important}
   .phasebar button{min-width:52px!important;padding:9px 7px!important}
   .handwrap{bottom:4px!important}
   @media(max-height:520px){.handwrap{bottom:4px!important}}
  `;
  const oldStyle=document.getElementById(style.id);
  if(oldStyle)oldStyle.remove();
  document.head.appendChild(style);

  const count=(side,type)=>zones.filter(z=>z.side===side&&z.type===type).length;
  const playerMonsters=count('player','monster');
  const enemyMonsters=count('enemy','monster');
  const playerSpells=count('player','spell');
  const enemySpells=count('enemy','spell');
  window.addEventListener('resize',()=>{window.updateFieldCardImages();});
  window[resultKey]={
   passed:true,
   field:'native-three-js',
   nativeZoneLayerVisible:layer.visible,
   nativeZonePlates:layer.children.filter(o=>o.name==='yrd527ZoneFill').length,
   nativeZoneBorders:layer.children.filter(o=>o.name==='yrd527ZoneBorder').length,
   originalZoneGroupsVisible:zones.filter(z=>z.group&&z.group.visible).length,
   zoneCounts:{playerMonsters,enemyMonsters,playerSpells,enemySpells},
   phaseControls:'outside-field-right-rail',
   duelLogicChanged:false
  };
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(8) native field correction failed:',error);
 }
})();