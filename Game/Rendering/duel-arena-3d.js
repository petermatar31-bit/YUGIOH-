// Three.js holographic duel arena. DOM remains the touch/control layer;
// all zone plates, field rings and the central reactor are real 3D geometry.
export async function createDuelArenaRenderer(field) {
 const THREE=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
 renderer.setClearColor(0x000000,0);
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.15;
 renderer.domElement.className="duel-arena-3d";
 renderer.domElement.style.cssText="position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none";
 field.insertBefore(renderer.domElement,field.firstChild);
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(42,1,.1,100);
 camera.position.set(0,11.5,15.5);camera.lookAt(0,0,0);
 scene.add(new THREE.HemisphereLight(0xb9f7ff,0x061321,2.1));
 const key=new THREE.DirectionalLight(0xd9fbff,2.6);key.position.set(-5,10,8);scene.add(key);
 const rim=new THREE.PointLight(0x19dfff,4,24);rim.position.set(0,2,0);scene.add(rim);
 const blue=new THREE.PointLight(0x286bff,2.3,20);blue.position.set(0,1,-7);scene.add(blue);
 const platformMat=new THREE.MeshStandardMaterial({color:0x071b2b,metalness:.86,roughness:.28});
 const platform=new THREE.Mesh(new THREE.CylinderGeometry(9.2,9.65,.42,96),platformMat);
 platform.position.y=-.42;scene.add(platform);
 const top=new THREE.Mesh(new THREE.CircleGeometry(9.08,96),new THREE.MeshStandardMaterial({color:0x092b3d,metalness:.72,roughness:.32}));
 top.rotation.x=-Math.PI/2;top.position.y=-.205;scene.add(top);
 const grid=new THREE.GridHelper(18,36,0x29dfff,0x12506c);grid.position.y=-.19;scene.add(grid);
 const addRing=(radius,tube,opacity)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,8,128),new THREE.MeshBasicMaterial({color:0x45eaff,transparent:true,opacity}));m.rotation.x=-Math.PI/2;m.position.y=-.17;scene.add(m);return m;};
 const rings=[addRing(2.05,.025,.8),addRing(2.8,.012,.42),addRing(7.9,.018,.52)];
 const reactor=new THREE.Group();scene.add(reactor);
 const reactorBase=new THREE.Mesh(new THREE.CylinderGeometry(.78,.95,.18,48),new THREE.MeshStandardMaterial({color:0x0d536e,emissive:0x087ca8,emissiveIntensity:1.4,metalness:.9,roughness:.2}));
 reactorBase.position.y=-.06;reactor.add(reactorBase);
 const core=new THREE.Mesh(new THREE.OctahedronGeometry(.42,2),new THREE.MeshStandardMaterial({color:0x9bf8ff,emissive:0x16cfff,emissiveIntensity:2.5,metalness:.4,roughness:.16,transparent:true,opacity:.9}));
 core.position.y=.34;reactor.add(core);
 const orbit=new THREE.Mesh(new THREE.TorusGeometry(.58,.025,8,64),new THREE.MeshBasicMaterial({color:0x7df7ff,transparent:true,opacity:.9}));
 orbit.rotation.x=Math.PI/2;orbit.position.y=.32;reactor.add(orbit);
 const padGroups=new Map();
 const roundedShape=(w,h,r)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;};
 function makePad(id){
  const group=new THREE.Group();
  const geometry=new THREE.ExtrudeGeometry(roundedShape(1,1,.08),{depth:.12,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:5});
  geometry.rotateX(-Math.PI/2);
  const base=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x0a3850,emissive:0x075b78,emissiveIntensity:.62,metalness:.86,roughness:.23}));
  group.add(base);
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:0x73f4ff,transparent:true,opacity:.9}));
  group.add(outline);
  scene.add(group);padGroups.set(id,group);return group;
 }
 function layout(){
  const zones=[...field.querySelectorAll(".zone")],rect=field.getBoundingClientRect();
  const W=Math.max(1,rect.width),H=Math.max(1,rect.height),scale=15/Math.max(W,H*1.08);
  for(const zone of zones){
   if(!zone.id)continue;
   const pad=padGroups.get(zone.id)||makePad(zone.id),r=zone.getBoundingClientRect();
   const w=Math.max(.48,zone.clientWidth*scale*.94),h=Math.max(.36,zone.clientHeight*scale*.9);
   pad.children[0].scale.set(w,1,h);pad.children[1].scale.set(w,1,h);
   pad.position.set((r.left+r.width/2-rect.left-W/2)*scale,.015,(r.top+r.height/2-rect.top-H/2)*scale);
  }
  for(const [id,p] of padGroups)if(!zones.some(z=>z.id===id)){scene.remove(p);p.traverse(o=>{o.geometry?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});padGroups.delete(id);}
 }
 let dead=false,last=0;
 const resize=()=>{const w=Math.max(1,field.clientWidth),h=Math.max(1,field.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();layout();};
 const observer=new ResizeObserver(resize);observer.observe(field);resize();
 const frame=ms=>{if(dead)return;requestAnimationFrame(frame);if(ms-last<33)return;last=ms;layout();core.rotation.y=ms*.00045;core.position.y=.34+Math.sin(ms*.0016)*.045;orbit.rotation.z=ms*.0003;rim.intensity=3.5+Math.sin(ms*.0013)*.55;renderer.render(scene,camera);};
 requestAnimationFrame(frame);
 return {resize,dispose(){dead=true;observer.disconnect();renderer.dispose();renderer.domElement.remove();}};
}
