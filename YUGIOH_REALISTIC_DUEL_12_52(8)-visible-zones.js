/* YUGIOH REALISTIC DUEL 12.52(8) — independently rendered visible 3D card zones.
 * Fixes the hidden-static-scene issue without changing duel state, card effects, or rules.
 * Uses the original board coordinates, but renders zone plates as fresh scene-level objects
 * so a hidden original zone group cannot make the visual zones disappear.
 */
(function(){
 'use strict';
 const key='YRD_12_52_8_VISIBLE_ZONES_RESULT';
 try{
  if(typeof scene==='undefined'||typeof THREE==='undefined'||typeof renderer==='undefined'||typeof zones==='undefined')
   throw new Error('The Three.js duel scene or original zone data is unavailable.');

  // Restore the existing board surfaces that the base game hides after drawing its mat.
  for(const object of scene.children){
   if(object.isLight)continue;
   if(object.geometry?.type==='PlaneGeometry'&&object.geometry.parameters?.width===18&&object.geometry.parameters?.height===19)object.visible=true;
   if(object.geometry?.type==='BoxGeometry'&&object.geometry.parameters?.width===16.2&&object.geometry.parameters?.height===.32&&object.geometry.parameters?.depth===14.8)object.visible=true;
  }

  // Keep the original zone groups available for card logic, hit testing and positioning.
  for(const zone of zones){
   if(!zone.group)continue;
   zone.group.visible=true;
   zone.group.traverse(object=>{object.visible=true;});
  }

  // Remove only this patch's previous render group, allowing safe re-execution.
  const previous=scene.getObjectByName('yrd528VisibleZoneRoot');
  if(previous)scene.remove(previous);
  const root=new THREE.Group();
  root.name='yrd528VisibleZoneRoot';
  root.visible=true;
  const playerFill=0x087c9e,enemyFill=0x8b5a27,fieldFill=0x7651a6;
  const addZone=(x,z,side,type,index)=>{
   const isField=type==='fieldSpell';
   const color=isField?fieldFill:(side==='player'?playerFill:enemyFill);
   const group=new THREE.Group();
   group.name='yrd528_'+side+'_'+type+'_'+index;
   group.position.set(x,.205,z);
   const width=isField?1.55:1.38,depth=isField?1.78:1.72;
   const plate=new THREE.Mesh(
    new THREE.PlaneGeometry(width,depth),
    new THREE.MeshBasicMaterial({color,transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide})
   );
   plate.rotation.x=-Math.PI/2;
   plate.position.y=.012;
   plate.renderOrder=80;
   group.add(plate);
   const railMaterial=new THREE.MeshBasicMaterial({color:isField?0xd6b2ff:(side==='player'?0x63eaff:0xffca78),depthTest:false});
   const railY=.045,thickness=.045;
   const rails=[
    [0,railY,-depth/2,width,thickness],
    [0,railY, depth/2,width,thickness],
    [-width/2,railY,0,thickness,depth],
    [ width/2,railY,0,thickness,depth]
   ];
   for(const [rx,ry,rz,rw,rd] of rails){
    const rail=new THREE.Mesh(new THREE.BoxGeometry(rw,.035,rd),railMaterial);
    rail.position.set(rx,ry,rz);
    rail.renderOrder=82;
    group.add(rail);
   }
   // A restrained center glyph makes empty zones readable without crowding card art.
   if(type==='monster'){
    const ring=new THREE.Mesh(
     new THREE.TorusGeometry(.34,.018,6,32),
     new THREE.MeshBasicMaterial({color:side==='player'?0x70efff:0xffd08a,depthTest:false})
    );
    ring.rotation.x=Math.PI/2;
    ring.position.y=.052;
    ring.renderOrder=83;
    group.add(ring);
   }
   group.visible=true;
   root.add(group);
  };

  for(let i=0;i<5;i++){
   const x=(i-2)*1.72;
   addZone(x,-2.55,'enemy','monster',i);
   addZone(x,-4.55,'enemy','spell',i);
   addZone(x, 2.55,'player','monster',i);
   addZone(x, 4.55,'player','spell',i);
  }
  addZone(-5.45,-4.55,'enemy','fieldSpell',0);
  addZone( 5.45, 4.55,'player','fieldSpell',0);
  scene.add(root);

  // Ensure the new render group remains enabled and is not counted as a duel object.
  root.traverse(object=>{object.visible=true;});
  const count=root.children.length;
  if(count!==22)throw new Error('Expected 22 visible card zones, created '+count+'.');

  const style=document.createElement('style');
  style.id='yrd-12-52-8-visible-zones-ui';
  style.textContent=`
   .handwrap{bottom:8px!important;max-height:24vh!important;align-items:flex-end!important}
   .handcard{max-height:clamp(82px,17vh,108px)!important}
   @media(max-height:520px){.handwrap{bottom:6px!important}.handcard{height:clamp(78px,17vh,104px)!important}}
  `;
  const oldStyle=document.getElementById(style.id);
  if(oldStyle)oldStyle.remove();
  document.head.appendChild(style);

  window[key]={
   passed:true,
   renderedZoneCount:count,
   playerMonsterZones:5,
   opponentMonsterZones:5,
   playerSpellTrapZones:5,
   opponentSpellTrapZones:5,
   fieldSpellZones:2,
   independentSceneGroup:!!scene.getObjectByName('yrd528VisibleZoneRoot'),
   duelLogicChanged:false
  };
 }catch(error){
  window[key]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(8) visible 3D zones failed:',error);
 }
})();