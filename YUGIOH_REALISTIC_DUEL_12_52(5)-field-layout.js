/* YUGIOH REALISTIC DUEL — 12.52(5) FIELD LAYOUT
 * Presentation-only update. Does not modify duel rules, card effects, or card data.
 */
(function(){
 const resultKey='YRD_12_52_5_FIELD_RESULT';
 try{
  if(typeof camera==='undefined'||typeof scene==='undefined'||typeof zones==='undefined'||typeof renderer==='undefined')
   throw new Error('The existing duel scene was not ready for the field-layout update.');

  function fitFieldCamera(){
   const landscape=innerWidth>=innerHeight;
   camera.fov=50;
   camera.aspect=innerWidth/innerHeight;
   if(landscape){
    camera.position.set(0,14.2,6.0);
    camera.lookAt(0,0,.5);
   }else{
    camera.position.set(0,22.0,2.0);
    camera.lookAt(0,0,1.05);
   }
   camera.updateProjectionMatrix();
  }
  fitCamera=fitFieldCamera;
  fitFieldCamera();

  const floor=scene.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters?.width===18&&o.geometry.parameters?.height===19);
  const board=scene.children.find(o=>o.isMesh&&o.geometry?.type==='BoxGeometry'&&o.geometry.parameters?.width===16.2&&o.geometry.parameters?.height===.32&&o.geometry.parameters?.depth===14.8);
  if(floor){
   floor.material.color.setHex(0x65513a);
   floor.material.metalness=.08;
   floor.material.roughness=.92;
   floor.material.needsUpdate=true;
  }
  if(board){
   board.material.color.setHex(0x80643f);
   board.material.metalness=.28;
   board.material.roughness=.68;
   board.material.needsUpdate=true;
   if(!scene.getObjectByName('yrd525BoardTrim')){
    const trim=new THREE.LineSegments(
     new THREE.EdgesGeometry(board.geometry),
     new THREE.LineBasicMaterial({color:0xe3c27c,transparent:true,opacity:.82})
    );
    trim.name='yrd525BoardTrim';
    trim.position.copy(board.position);
    trim.scale.copy(board.scale);
    scene.add(trim);
   }
  }

  for(const z of zones){
   if(!z.group)continue;
   const pad=z.group.children[0],edge=z.group.children[1],rune=z.group.children[2];
   if(pad?.material){
    // High-contrast zone surface: distinct from the warm stone board.
    pad.material.color.setHex(z.side==='player'?0x123f55:0x4b294f);
    if(pad.material.emissive){pad.material.emissive.setHex(z.side==='player'?0x07506b:0x5a174c);pad.material.emissiveIntensity=.72;}
    pad.material.metalness=.38;
    pad.material.roughness=.42;
    pad.material.transparent=false;
    pad.material.opacity=1;
    pad.material.needsUpdate=true;
   }
   if(edge?.material){
    edge.material.color.setHex(z.side==='player'?0x55e7ff:0xff83d2);
    edge.material.wireframe=true;
    edge.material.transparent=false;
    edge.material.opacity=1;
    edge.material.needsUpdate=true;
   }
   if(rune?.material){
    rune.material.color.setHex(z.side==='player'?0x75f0ff:0xffa1e3);
    rune.material.needsUpdate=true;
   }
  }

  // Add high-contrast, independent zone frames. The original thin wireframe
  // edges can disappear against the board under mobile lighting/tone mapping.
  for(const z of zones){
   if(!z.group||z.group.getObjectByName('yrd525VisibleFrame'))continue;
   const frame=new THREE.Group();
   frame.name='yrd525VisibleFrame';
   const color=z.side==='player'?0x55ddff:0xffc36b;
   const railMat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.98,depthTest:false});
   const width=1.49,depth=1.84,thick=.045,height=.025,y=.105;
   const rails=[
    [0,y,-depth/2,width,thick],
    [0,y, depth/2,width,thick],
    [-width/2,y,0,thick,depth],
    [ width/2,y,0,thick,depth]
   ];
   for(const [x,ry,zp,w,d] of rails){
    const rail=new THREE.Mesh(new THREE.BoxGeometry(w,height,d),railMat);
    rail.position.set(x,ry,zp);
    rail.renderOrder=20;
    frame.add(rail);
   }
   z.group.add(frame);
  }

  updateFieldCardImages=function(){
   const w=innerWidth,h=innerHeight;
   const playerXs=[.29,.395,.50,.605,.71],enemyXs=[.31,.405,.50,.595,.69];
   const layouts={
    playerMonster:{y:.625,width:.066,height:.145},
    enemyMonster:{y:.295,width:.066,height:.135},
    playerSpell:{y:.765,width:.066,height:.135},
    enemySpell:{y:.155,width:.066,height:.13}
   };
   const groups=[
    {arr:playerField,side:'player',kind:'Monster'},
    {arr:enemyField,side:'enemy',kind:'Monster'},
    {arr:playerSpellField,side:'player',kind:'Spell'},
    {arr:enemySpellField,side:'enemy',kind:'Spell'},
    {arr:[playerFieldSpell].filter(Boolean),side:'player',kind:'Field'},
    {arr:[enemyFieldSpell].filter(Boolean),side:'enemy',kind:'Field'}
   ];
   for(const g of groups)for(const obj of g.arr){
    if(!obj||!obj.domImage)continue;
    let x,y,width,height,rotate=false;
    if(obj.fieldSpell){
     x=(obj.side==='player'?.88:.12)*w;
     y=(obj.side==='player'?.78:.22)*h;
     width=.075*w;height=.145*h;
    }else{
     const l=layouts[g.side+(g.kind==='Monster'?'Monster':'Spell')];
     const xs=g.side==='player'?playerXs:enemyXs;
     const i=Math.max(0,Math.min(4,Number(obj.index)||0));
     x=xs[i]*w;y=l.y*h;width=l.width*w;height=l.height*h;
     rotate=!!(obj.position==='defense'&&obj.card.kind==='monster');
     if(g.kind==='Monster'&&obj.mesh){
      const baseZone=zones.find(v=>v.side===g.side&&v.type==='monster'&&v.index===i);
      if(baseZone){
       x+=(obj.mesh.position.x-baseZone.x)*w*.045;
       y+=(obj.mesh.position.z-baseZone.z)*h*.061;
      }
     }
    }
    obj.domImage.style.left=x+'px';
    obj.domImage.style.top=y+'px';
    obj.domImage.style.width=width+'px';
    obj.domImage.style.height=height+'px';
    obj.domImage.style.transform=rotate?'translate(-50%,-50%) rotate(90deg)':'translate(-50%,-50%)';
    obj.domImage.style.zIndex='5';
   }
  };
  updateFieldCardImages();

  const style=document.createElement('style');
  style.id='yrd-12-52-5-field-ui';
  style.textContent=`
   .topbar .lp:first-child{position:fixed;left:10px;bottom:82px;top:auto;min-width:88px}
   .topbar .lp:last-child{position:fixed;right:10px;top:8px;min-width:88px}
   .topbar .phase{position:fixed;left:50%;top:8px;transform:translateX(-50%);text-align:center}
   .phasebar{left:auto;right:8px;top:50%;transform:translateY(-50%);flex-direction:column;max-width:110px;gap:5px}
   .phasebar button{min-width:52px;padding:9px 7px}
   .handwrap{bottom:62px}
   .actions{left:auto;right:8px;top:50%;bottom:auto;transform:translateY(-50%);width:min(132px,19vw);flex-direction:column;align-items:stretch}
   .actions button{padding:9px 7px;font-size:9px}
   #scene{background:radial-gradient(ellipse at 50% 48%,#5b4328 0%,#24180f 72%,#080706 100%)}
   @media(max-height:520px){
    .topbar .lp:first-child{bottom:68px}
    .handwrap{bottom:54px}
    .actions{width:min(118px,18vw)}
   }
  `;
  document.head.appendChild(style);
  window.addEventListener('resize',()=>{fitFieldCamera();renderer.setSize(innerWidth,innerHeight);updateFieldCardImages();});
  window[resultKey]={passed:true,camera:'angled-landscape',fieldTheme:'warm-stone-and-gold',zones:zones.length};
 }catch(error){
  window[resultKey]={passed:false,error:String(error&&error.message||error)};
  console.error('12.52(5) field layout failed:',error);
 }
})();
