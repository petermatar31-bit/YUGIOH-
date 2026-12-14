// Perspective 3D duel arena foundation. UI and rules remain DOM-driven.
export async function createDuelArenaRenderer(field) {
 const THREE=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.setClearColor(0,0);
 renderer.domElement.className="duel-arena-3d";field.insertBefore(renderer.domElement,field.firstChild);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(43,1,.1,80);
 camera.position.set(0,10,14);camera.lookAt(0,0,0);
 scene.add(new THREE.HemisphereLight(0x9defff,0x06101d,2));
 const key=new THREE.DirectionalLight(0xb9f6ff,2.2);key.position.set(-4,9,6);scene.add(key);
 const cyan=new THREE.PointLight(0x13cfff,3,22);cyan.position.set(0,3,0);scene.add(cyan);
 const blue=new THREE.PointLight(0x285bff,2,18);blue.position.set(0,2,-7);scene.add(blue);
 const floor=new THREE.Mesh(new THREE.CylinderGeometry(8.8,9.5,.34,64),new THREE.MeshStandardMaterial({color:0x071c2c,metalness:.78,roughness:.3}));floor.position.y=-.38;scene.add(floor);
 const top=new THREE.Mesh(new THREE.CircleGeometry(8.65,64),new THREE.MeshStandardMaterial({color:0x0a2b3b,metalness:.65,roughness:.34}));top.rotation.x=-Math.PI/2;top.position.y=-.19;scene.add(top);
 const grid=new THREE.GridHelper(17,34,0x24dfff,0x126080);grid.position.y=-.17;scene.add(grid);
 const ringMat=new THREE.MeshBasicMaterial({color:0x23dfff,transparent:true,opacity:.72});
 for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1+i*.72,.018,5,96),ringMat);ring.rotation.x=Math.PI/2;ring.position.y=-.14+i*.002;scene.add(ring);}
 const core=new THREE.Mesh(new THREE.CylinderGeometry(.52,.72,.12,32),new THREE.MeshStandardMaterial({color:0x146b89,emissive:0x087da5,emissiveIntensity:1.3,metalness:.8,roughness:.2}));core.position.y=-.05;scene.add(core);
 const pads=new Map(),padMat=new THREE.MeshStandardMaterial({color:0x123d55,emissive:0x087ca0,emissiveIntensity:.45,metalness:.8,roughness:.25});
 function makePad(id){const g=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(1,1,.16),padMat);g.add(base);g.add(new THREE.LineSegments(new THREE.EdgesGeometry(base.geometry),new THREE.LineBasicMaterial({color:0x5ceaff,transparent:true,opacity:.9})));scene.add(g);pads.set(id,g);return g;}
 function layout(){const zones=[...field.querySelectorAll(".zone")],rect=field.getBoundingClientRect(),W=Math.max(1,rect.width),H=Math.max(1,rect.height),scale=14/Math.max(W,H*1.25);for(const zone of zones){if(!zone.id)continue;const pad=pads.get(zone.id)||makePad(zone.id),r=zone.getBoundingClientRect(),w=Math.max(.48,zone.clientWidth*scale*.94),h=Math.max(.38,zone.clientHeight*scale*.92);pad.children[0].scale.set(w,h,1);pad.children[1].scale.set(w,h,1);pad.position.set((r.left+r.width/2-rect.left-W/2)*scale,-.02,(r.top+r.height/2-rect.top-H/2)*scale);}for(const [id,p] of pads)if(!zones.some(z=>z.id===id)){scene.remove(p);pads.delete(id);}}
 let dead=false,last=0;const resize=()=>{renderer.setSize(Math.max(1,field.clientWidth),Math.max(1,field.clientHeight),false);camera.aspect=Math.max(1,field.clientWidth)/Math.max(1,field.clientHeight);camera.updateProjectionMatrix();layout();};
 const observer=new ResizeObserver(resize);observer.observe(field);resize();
 const frame=ms=>{if(dead)return;requestAnimationFrame(frame);if(ms-last<40)return;last=ms;layout();core.rotation.y=ms*.00035;cyan.intensity=2.5+Math.sin(ms*.0015)*.45;renderer.render(scene,camera);};requestAnimationFrame(frame);
 return {resize,dispose(){dead=true;observer.disconnect();renderer.dispose();renderer.domElement.remove();}};
}