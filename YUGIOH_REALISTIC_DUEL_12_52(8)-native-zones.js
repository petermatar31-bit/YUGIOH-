/* YUGIOH REALISTIC DUEL 12.52(8) — enforce visible native 3D zones.
 * Presentation-only recovery for the original Three.js zone groups.
 * Does not modify duel rules, card data, or effect handlers.
 */
(function(){
 'use strict';
 const key='YRD_12_52_8_NATIVE_ZONES_RESULT';
 try{
  if(typeof scene==='undefined'||typeof zones==='undefined'||!Array.isArray(zones)||typeof renderer==='undefined'||typeof camera==='undefined')
   throw new Error('The native Three.js duel scene is not ready.');
  if(zones.length!==22)throw new Error('Expected 22 native card zones; found '+zones.length+'.');
  const expected=[['player','monster',5],['enemy','monster',5],['player','spell',5],['enemy','spell',5],['player','fieldSpell',1],['enemy','fieldSpell',1]];
  const counts={};
  for(const [side,type,n] of expected){
   const actual=zones.filter(z=>z.side===side&&z.type===type).length;
   counts[side+'_'+type]=actual;
   if(actual!==n)throw new Error('Native '+side+' '+type+' zones: expected '+n+', found '+actual+'.');
  }
  for(const obj of scene.children){
   if(obj&&obj.isMesh&&obj.geometry){
    const p=obj.geometry.parameters||{};
    if(obj.geometry.type==='PlaneGeometry'&&p.width===18&&p.height===19)obj.visible=true;
    if(obj.geometry.type==='BoxGeometry'&&p.width===16.2&&p.height===.32&&p.depth===14.8)obj.visible=true;
   }
  }
  let restored=0,meshCount=0;
  for(const z of zones){
   if(!z.group)throw new Error('A native zone is missing its Three.js group.');
   z.group.visible=true;
   z.group.traverse(node=>{
    if(node===z.group)return;
    node.visible=true;
    if(!node.isMesh)return;
    meshCount++;node.frustumCulled=false;node.renderOrder=30;
    if(node.material){
     const color=z.side==='player'?0x36c9ed:0xc18aff;
     if(node===z.group.children[0]){
      node.material=new THREE.MeshBasicMaterial({color:z.side==='player'?0x124b63:0x4a315c,transparent:true,opacity:.96,side:THREE.DoubleSide});
     }else if(node===z.group.children[1]){
      node.material=new THREE.MeshBasicMaterial({color,wireframe:true,transparent:false,side:THREE.DoubleSide});
     }else if(node.material.color){node.material.color.setHex(color);node.material.needsUpdate=true;}
    }
   });
   restored++;
   if(!z.group.getObjectByName('yrd528NativeBorder')){
    const border=new THREE.Group();border.name='yrd528NativeBorder';
    const mat=new THREE.MeshBasicMaterial({color:z.side==='player'?0x48ddff:0xffc16d,depthTest:true});
    const w=1.48,d=1.82,t=.035,y=.105;
    for(const [x,zz,bw,bd] of [[0,-d/2,w,t],[0,d/2,w,t],[-w/2,0,t,d],[w/2,0,t,d]]){
     const rail=new THREE.Mesh(new THREE.BoxGeometry(bw,.025,bd),mat);
     rail.position.set(x,y,zz);rail.renderOrder=32;rail.frustumCulled=false;border.add(rail);
    }
    z.group.add(border);
   }
  }
  if(typeof fitCamera==='function')fitCamera();
  if(typeof updateFieldCardImages==='function')updateFieldCardImages();
  if(renderer.setSize)renderer.setSize(innerWidth,innerHeight);
  const visible=zones.filter(z=>z.group.visible&&z.group.children.some(c=>c.visible&&c.isMesh)).length;
  if(visible!==22)throw new Error('Only '+visible+' of 22 native zones have visible mesh surfaces.');
  window.addEventListener('resize',()=>{
   if(typeof fitCamera==='function')fitCamera();
   if(renderer.setSize)renderer.setSize(innerWidth,innerHeight);
   if(typeof updateFieldCardImages==='function')updateFieldCardImages();
  });
  window[key]={passed:true,field:'native-three-js',expectedZones:22,restoredGroups:restored,visibleGroups:visible,visibleMeshes:meshCount,zoneCounts:counts,duelLogicChanged:false};
 }catch(error){window[key]={passed:false,error:String(error&&error.message||error)};console.error('12.52(8) native zone recovery failed:',error);}
})();