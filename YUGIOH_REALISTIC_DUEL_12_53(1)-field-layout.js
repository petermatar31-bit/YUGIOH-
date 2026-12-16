/* YUGIOH REALISTIC DUEL 12.53(1) — connected field geometry and station restoration.
 * Presentation-only first pass: preserves the existing duel state and card rules.
 * The two Extra Monster Zones are visual placeholders pending their own interaction pass.
 */
(function(){
 'use strict';
 const key='YRD_12_53_1_FIELD_RESULT';
 try{
  if(typeof THREE==='undefined'||typeof scene==='undefined'||!Array.isArray(zones)||!zones.length)
   throw new Error('The existing Three.js duel scene or zone registry is unavailable.');
  const old=scene.getObjectByName('yrd1253ArenaRoot');
  if(old)scene.remove(old);
  const root=new THREE.Group();root.name='yrd1253ArenaRoot';scene.add(root);
  const floor=scene.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters?.width===18&&o.geometry.parameters?.height===19);
  const board=scene.children.find(o=>o.isMesh&&o.geometry?.type==='BoxGeometry'&&o.geometry.parameters?.width===16.2&&o.geometry.parameters?.height===.32&&o.geometry.parameters?.depth===14.8);
  if(!floor||!board)throw new Error('The original arena floor or continuous board mesh could not be found.');
  floor.visible=true;board.visible=true;
  if(floor.material?.color){floor.material.color.setHex(0x17121d);floor.material.roughness=.88;floor.material.metalness=.12;}
  if(board.material?.color){
   board.material.color.setHex(0x8a7355);board.material.roughness=.82;board.material.metalness=.22;
   if(board.material.emissive){board.material.emissive.setHex(0x241509);board.material.emissiveIntensity=.18;}
   board.material.needsUpdate=true;
  }
  // One continuous engraved-stone surface; zones are markings on it, not raised tiles.
  const stone=document.createElement('canvas');stone.width=512;stone.height=512;
  const ctx=stone.getContext('2d');ctx.fillStyle='#74634f';ctx.fillRect(0,0,512,512);
  let seed=125301;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<512;y+=64)for(let x=0;x<512;x+=64){
   const v=Math.floor(90+rand()*42);ctx.fillStyle='rgb('+(v+22)+','+(v+10)+','+(v-4)+')';ctx.fillRect(x+2,y+2,60,60);
   ctx.strokeStyle='rgba(226,190,126,.24)';ctx.lineWidth=2;ctx.strokeRect(x+3,y+3,58,58);
   ctx.strokeStyle='rgba(22,15,12,.22)';ctx.lineWidth=1;ctx.strokeRect(x+7,y+7,50,50);
   for(let n=0;n<13;n++){ctx.fillStyle='rgba(255,225,170,'+(rand()*.10)+')';ctx.fillRect(x+rand()*64,y+rand()*64,1+rand()*3,1+rand()*2);}
  }
  const texture=new THREE.CanvasTexture(stone);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(4,4);
  board.material.map=texture;board.material.color.setHex(0xffffff);board.material.needsUpdate=true;
  const gold=new THREE.MeshStandardMaterial({color:0xc69a50,metalness:.78,roughness:.28,emissive:0x4b2b08,emissiveIntensity:.22});
  const goldGlow=new THREE.MeshBasicMaterial({color:0xffd98a});
  const blue=new THREE.MeshBasicMaterial({color:0x42cfff});
  const purple=new THREE.MeshBasicMaterial({color:0xd477ff});
  const dark=new THREE.MeshStandardMaterial({color:0x17121b,metalness:.55,roughness:.48});
  function bar(parent,x,y,z,w,h,d,material,name){
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.name=name||'yrd1253Detail';parent.add(mesh);return mesh;
  }
  function frame(parent,x,z,color,w=1.58,d=1.88){
   const g=new THREE.Group();g.name='yrd1253ZoneFrame';g.position.set(x,.137,z);parent.add(g);
   const m=new THREE.MeshBasicMaterial({color}),t=.035;
   bar(g,0,0,-d/2,w,.018,t,m,'zone-edge');bar(g,0,0,d/2,w,.018,t,m,'zone-edge');
   bar(g,-w/2,0,0,t,.018,d,m,'zone-edge');bar(g,w/2,0,0,t,.018,d,m,'zone-edge');
   for(const sx of [-1,1])for(const sz of [-1,1])bar(g,sx*(w/2-.035),.006,sz*(d/2-.035),.11,.025,.11,goldGlow,'zone-corner');
   return g;
  }
  const regularZones=zones.filter(z=>z.type==='monster'||z.type==='spell'||z.type==='fieldSpell');
  for(const z of regularZones){
   if(!z.group)continue;z.group.visible=true;
   for(const child of z.group.children)if(child.name==='yrd525VisibleFrame'||child.name==='yrd528ZoneFill')child.visible=false;
   for(let i=0;i<Math.min(3,z.group.children.length);i++)z.group.children[i].visible=false;
   frame(root,z.x,z.z,0xb38a4d,z.type==='fieldSpell'?1.5:1.58,z.type==='fieldSpell'?1.68:1.88);
   bar(root,z.x,.151,z.z+(z.side==='player'?.89:-.89),.34,.018,.045,z.side==='player'?blue:purple,'side-accent');
  }
  // Exactly two individual Extra Monster Zones in the shared central gap.
  const extraZones=[
   {id:'opponent-extra-monster-zone',owner:'enemy',x:-1.72,z:0,color:0xd477ff},
   {id:'player-extra-monster-zone',owner:'player',x:1.72,z:0,color:0x42cfff}
  ];
  for(const e of extraZones){
   const g=frame(root,e.x,e.z,e.color,1.58,1.88);g.name=e.id;
   const sigil=new THREE.Mesh(new THREE.TorusGeometry(.28,.018,8,36),new THREE.MeshBasicMaterial({color:e.color}));
   sigil.rotation.x=Math.PI/2;sigil.position.set(e.x,.16,e.z);sigil.name=e.id+'-sigil';root.add(sigil);
  }
  // Center emblem fits in the gap between the two separate Extra Monster Zones.
  const medallion=new THREE.Group();medallion.position.set(0,.145,0);root.add(medallion);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.035,10,64),goldGlow);ring.rotation.x=Math.PI/2;medallion.add(ring);
  const inner=new THREE.Mesh(new THREE.TorusGeometry(.29,.018,8,48),gold);inner.rotation.x=Math.PI/2;medallion.add(inner);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.20,24,12),goldGlow);eye.scale.set(1,.12,.42);eye.position.y=.018;medallion.add(eye);
  const pupil=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),dark);pupil.scale.set(1,.16,.7);pupil.position.y=.03;medallion.add(pupil);
  // Restore stations hidden by the original illustrated-mat initialization.
  const stacks=[playerDeckStation,enemyDeckStation,playerExtraStation,enemyExtraStation];
  for(const s of stacks){if(s?.group)s.group.visible=true;if(s?.label?.mesh)s.label.mesh.visible=true;}
  const rounds=[playerGYStation,playerBanishedStation,enemyGYStation,enemyBanishedStation];
  for(const s of rounds){if(s?.base)s.base.visible=true;if(s?.ring)s.ring.visible=true;if(s?.label?.mesh)s.label.mesh.visible=true;}
  // Opponent pair left: GY above Banished; player pair right: Banished above GY.
  function moveRound(s,x,z){if(s?.base)s.base.position.set(x,.06,z);if(s?.ring)s.ring.position.set(x,.12,z);if(s?.label?.mesh)s.label.mesh.position.set(x,.16,z+.78);}
  moveRound(enemyGYStation,-6.35,-4.65);moveRound(enemyBanishedStation,-6.35,-3.25);
  moveRound(playerBanishedStation,6.35,3.25);moveRound(playerGYStation,6.35,4.65);
  for(const s of [playerBanishedStation,enemyBanishedStation]){
   if(s?.base)s.base.scale.set(.78,1,.78);if(s?.ring)s.ring.scale.set(.78,1,.78);if(s?.label?.mesh)s.label.mesh.scale.set(.82,.82,1);
  }
  if(typeof updateFieldStations==='function')updateFieldStations();
  for(const obj of scene.children)if(obj.isMesh&&obj.geometry?.type==='PlaneGeometry'&&obj.geometry.parameters?.width===4&&obj.geometry.parameters?.height===.75&&obj.material?.map)obj.visible=true;
  // Perimeter rails reinforce that every zone belongs to one continuous board.
  const y=.145,halfW=8,halfD=7.25,t=.12;
  bar(root,0,y,-halfD,halfW*2,.08,t,gold,'arena-rail');bar(root,0,y,halfD,halfW*2,.08,t,gold,'arena-rail');
  bar(root,-halfW,y,0,t,.08,halfD*2,gold,'arena-rail');bar(root,halfW,y,0,t,.08,halfD*2,gold,'arena-rail');
  if(typeof camera!=='undefined'){
   camera.fov=50;camera.aspect=innerWidth/innerHeight;
   if(innerWidth>=innerHeight){camera.position.set(0,14.2,6);camera.lookAt(0,0,.5);}
   else{camera.position.set(0,22,2);camera.lookAt(0,0,1.05);}
   camera.updateProjectionMatrix();
  }
  if(typeof renderer!=='undefined')renderer.setSize(innerWidth,innerHeight);
  if(typeof updateFieldCardImages==='function')updateFieldCardImages();
  if(typeof syncOccupiedZonePads==='function'){
   const originalSync=syncOccupiedZonePads;window.__YRD_1253_ORIGINAL_SYNC=originalSync;
   window.syncOccupiedZonePads=function(){originalSync();for(const z of regularZones)for(let i=0;i<Math.min(3,z.group?.children?.length||0);i++)z.group.children[i].visible=false;};
   window.syncOccupiedZonePads();
  }
  window.addEventListener('resize',()=>{
   if(typeof camera!=='undefined'){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
   if(typeof renderer!=='undefined')renderer.setSize(innerWidth,innerHeight);
   if(typeof updateFieldCardImages==='function')updateFieldCardImages();
  });
  const visibleStations=[...stacks,...rounds].filter(s=>(s.group?.visible||s.base?.visible)&&s.label?.mesh?.visible).length;
  const zoneFrames=root.children.filter(o=>o.name==='yrd1253ZoneFrame').length;
  if(regularZones.length!==22)throw new Error('Expected 22 original field zones, found '+regularZones.length+'.');
  if(zoneFrames!==regularZones.length)throw new Error('Expected '+regularZones.length+' connected field-zone outlines, found '+zoneFrames+'.');
  if(extraZones.length!==2)throw new Error('Expected exactly two Extra Monster Zones.');
  if(visibleStations!==8)throw new Error('Side-station visibility check failed: '+visibleStations+'/8 stations visible.');
  window[key]={passed:true,field:'continuous-stone-board',regularZones:regularZones.length,extraMonsterZones:extraZones.map(e=>({owner:e.owner,x:e.x,z:e.z})),visibleStations,zoneFrames,gyBanishedLayout:'opponent-GY-above-banish;player-banish-above-GY',duelRulesChanged:false,extraMonsterZoneInteraction:'visual-only-in-this-step'};
 }catch(error){window[key]={passed:false,error:String(error&&error.message||error)};console.error('12.53(1) field layout failed:',error);}
})();