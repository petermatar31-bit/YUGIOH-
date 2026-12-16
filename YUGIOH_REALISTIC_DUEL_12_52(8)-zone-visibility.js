/* YUGIOH REALISTIC DUEL 12.52(8) — restore and verify the native 3D field.
 * Presentation-only: does not modify card effects, turn rules, or duel state.
 */
(function(){
 'use strict';
 const key='YRD_12_52_8_ZONE_VISIBILITY_RESULT';
 try{
  if(typeof scene==='undefined'||typeof zones==='undefined'||!Array.isArray(zones)||!zones.length)
   throw new Error('The native duel scene or zone registry is unavailable.');

  // The base game hides all static scene children after drawing its illustrated mat.
  // Re-enable only the original board, floor, field labels and registered zone groups.
  const floor=scene.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters?.width===18&&o.geometry.parameters?.height===19);
  const board=scene.children.find(o=>o.isMesh&&o.geometry?.type==='BoxGeometry'&&o.geometry.parameters?.width===16.2&&o.geometry.parameters?.height===.32&&o.geometry.parameters?.depth===14.8);
  if(floor)floor.visible=true;
  if(board)board.visible=true;
  for(const obj of scene.children){
   if(obj.isMesh&&obj.geometry?.type==='PlaneGeometry'&&obj.geometry.parameters?.width===4&&obj.geometry.parameters?.height===.75&&obj.material?.map)obj.visible=true;
  }

  let restored=0;
  for(const z of zones){
   if(!z.group)continue;
   if(z.group.parent!==scene)scene.add(z.group);
   z.group.visible=true;
   z.group.traverse(child=>{child.visible=true;});
   const pad=z.group.children[0],edge=z.group.children[1],rune=z.group.children[2];
   if(pad?.material){
    pad.material.color.setHex(z.side==='player'?0x123f55:0x4b294f);
    if(pad.material.emissive){pad.material.emissive.setHex(z.side==='player'?0x07506b:0x5a174c);pad.material.emissiveIntensity=.72;}
    pad.material.transparent=false;pad.material.opacity=1;pad.material.needsUpdate=true;
   }
   if(edge?.material){
    edge.material.color.setHex(z.side==='player'?0x55e7ff:0xff83d2);
    edge.material.wireframe=true;edge.material.transparent=false;edge.material.opacity=1;edge.material.needsUpdate=true;
   }
   if(rune?.material){rune.material.color.setHex(z.side==='player'?0x75f0ff:0xffa1e3);rune.material.needsUpdate=true;}

   // Add a readable native 3D plate/frame if the earlier field pass did not create one.
   if(!z.group.getObjectByName('yrd525VisibleFrame')){
    const frame=new THREE.Group();frame.name='yrd525VisibleFrame';
    const color=z.type==='fieldSpell'?0xb58cff:(z.side==='player'?0x55ddff:0xffc36b);
    const fill=new THREE.Mesh(new THREE.PlaneGeometry(z.type==='fieldSpell'?1.62:1.28,z.type==='fieldSpell'?1.72:1.60),
     new THREE.MeshBasicMaterial({color,transparent:true,opacity:.30,depthWrite:false,side:THREE.DoubleSide}));
    fill.name='yrd528ZoneFill';fill.rotation.x=-Math.PI/2;fill.position.set(0,.052,0);fill.renderOrder=18;frame.add(fill);
    const railMat=new THREE.MeshBasicMaterial({color,depthTest:false});
    const width=1.49,depth=1.84,thick=.045,height=.025,y=.105;
    for(const [x,rz,w,d] of [[0,-depth/2,width,thick],[0,depth/2,width,thick],[-width/2,0,thick,depth],[width/2,0,thick,depth]]){
     const rail=new THREE.Mesh(new THREE.BoxGeometry(w,height,d),railMat);
     rail.position.set(x,y,rz);rail.renderOrder=20;frame.add(rail);
    }
    z.group.add(frame);
   }
   restored++;
  }

  // Restore the landscape camera used by the native field layout.
  if(typeof camera!=='undefined'){
   camera.fov=50;camera.aspect=innerWidth/innerHeight;
   if(innerWidth>=innerHeight){camera.position.set(0,14.2,6.0);camera.lookAt(0,0,.5);}
   else{camera.position.set(0,22.0,2.0);camera.lookAt(0,0,1.05);}
   camera.updateProjectionMatrix();
  }
  if(typeof renderer!=='undefined')renderer.setSize(innerWidth,innerHeight);
  if(typeof updateFieldCardImages==='function')updateFieldCardImages();
  if(typeof syncOccupiedZonePads==='function')syncOccupiedZonePads();

  const counts={playerMonster:0,enemyMonster:0,playerSpell:0,enemySpell:0,fieldSpell:0};
  for(const z of zones){
   if(z.type==='monster')counts[z.side+'Monster']++;
   else if(z.type==='spell')counts[z.side+'Spell']++;
   else if(z.type==='fieldSpell')counts.fieldSpell++;
  }
  const visible=zones.filter(z=>z.group?.visible&&z.group.children.some(c=>c.visible)).length;
  if(restored!==zones.length||visible!==zones.length)throw new Error('Zone visibility verification failed: '+visible+'/'+zones.length+' groups visible.');
  window.addEventListener('resize',()=>{
   if(typeof camera!=='undefined'){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
   if(typeof renderer!=='undefined')renderer.setSize(innerWidth,innerHeight);
   if(typeof updateFieldCardImages==='function')updateFieldCardImages();
  });
  window[key]={passed:true,restoredGroups:restored,visibleGroups:visible,totalGroups:zones.length,counts,boardVisible:!!board?.visible,floorVisible:!!floor?.visible,field:'native-three-js'};
 }catch(error){
  window[key]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(8) native zone visibility failed:',error);
 }
})();