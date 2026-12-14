// Lightweight shared Three.js renderer for persistent monsters on the duel field.
// One WebGL context is shared across every occupied Monster Zone for mobile compatibility.
export async function createMonsterPresenceRenderer(field) {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:false, powerPreference:"low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = "monster-3d-overlay";
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1";
  field.style.position = "relative";
  field.appendChild(renderer.domElement);
  field.classList.add("three-monsters-ready");

  const scenes = new Map();
  const clock = new THREE.Clock();
  const material = (color, metalness=.25, roughness=.48) => new THREE.MeshStandardMaterial({color,metalness,roughness});
  const hashColor = name => {
    let h=0; for(let i=0;i<name.length;i++) h=(h*31+name.charCodeAt(i))|0;
    const hue=((Math.abs(h)%360)/360);
    return new THREE.Color().setHSL(hue,.68,.55);
  };
  function makeCreature(name) {
    const scene=new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xb8f6ff,0x132238,2.1));
    const key=new THREE.DirectionalLight(0xffffff,2.4); key.position.set(2,4,5); scene.add(key);
    const rim=new THREE.PointLight(0x27dfff,1.8,8); rim.position.set(-2,1,2); scene.add(rim);
    const root=new THREE.Group(); scene.add(root);
    const camera=new THREE.PerspectiveCamera(34,1,.1,30);
    camera.position.set(0,1.5,3.5); camera.lookAt(0,.62,0);
    const tint=hashColor(name);
    const skin=material(tint), dark=material(tint.clone().multiplyScalar(.42),.35), glow=new THREE.MeshBasicMaterial({color:0x8cf6ff});
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.55,3,7),skin); torso.position.y=.62; root.add(torso);
    const chest=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),skin); chest.position.set(0,.83,.08); chest.scale.set(1,.75,.75); root.add(chest);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.19,8,6),skin); head.position.set(0,1.12,.06); root.add(head);
    const eyeGeo=new THREE.SphereGeometry(.035,6,5);
    for(const side of [-1,1]) {
      const eye=new THREE.Mesh(eyeGeo,glow); eye.position.set(side*.09,1.14,.22); root.add(eye);
      const horn=new THREE.Mesh(new THREE.ConeGeometry(.065,.28,5),dark); horn.position.set(side*.13,1.34,.02); horn.rotation.z=side*.24; root.add(horn);
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.35,2,5),dark); arm.position.set(side*.3,.72,0); arm.rotation.z=side*.35; root.add(arm);
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.34,2,5),dark); leg.position.set(side*.13,.2,0); root.add(leg);
    }
    const wingGeo=new THREE.BufferGeometry();
    wingGeo.setAttribute("position",new THREE.Float32BufferAttribute([0,0,0,-.72,.15,-.12,-.48,.5,-.05, 0,0,0,.72,.15,-.12,.48,.5,-.05],3));
    wingGeo.setIndex([0,1,2,3,5,4]); wingGeo.computeVertexNormals();
    const wings=[];
    for(const side of [-1,1]) {
      const wing=new THREE.Mesh(wingGeo,new THREE.MeshStandardMaterial({color:tint,side:THREE.DoubleSide,transparent:true,opacity:.88,metalness:.25,roughness:.5}));
      wing.position.set(side*.18,.85,-.04); wing.scale.x=side; root.add(wing); wings.push(wing);
    }
    const aura=new THREE.Mesh(new THREE.TorusGeometry(.46,.018,4,28),new THREE.MeshBasicMaterial({color:0x45eaff,transparent:true,opacity:.8}));
    aura.rotation.x=Math.PI/2; aura.position.y=-.02; root.add(aura);
    root.scale.setScalar(.78);
    return {scene,root,wings,aura,camera,name,phase:(name.length%11)*.47};
  }
  function sync() {
    const occupied=[...field.querySelectorAll(".zone.monster-zone:not(.empty)")];
    const live=new Set();
    for(const zone of occupied) {
      const label=zone.querySelector(".zone-card");
      const id=zone.dataset.monsterId || zone.id;
      const name=label?.textContent?.split(" · ")[0] || "Duel Monster";
      live.add(id);
      if(!scenes.has(id)) scenes.set(id,makeCreature(name));
    }
    for(const id of scenes.keys()) if(!live.has(id)) scenes.delete(id);
  }
  function resize() {
    const w=Math.max(1,field.clientWidth),h=Math.max(1,field.clientHeight);
    renderer.setSize(w,h,false);
  }
  const observer=new ResizeObserver(resize); observer.observe(field); resize();
  let last=0,disposed=false;
  function frame(ms) {
    if(disposed)return;
    requestAnimationFrame(frame);
    if(ms-last<33)return; last=ms;
    sync();
    const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
    renderer.setScissorTest(true);
    renderer.setViewport(0,0,w,h); renderer.setScissor(0,0,w,h);
    renderer.clear();
    for(const zone of field.querySelectorAll(".zone.monster-zone:not(.empty)")) {
      const id=zone.dataset.monsterId || zone.id, model=scenes.get(id); if(!model)continue;
      const r=zone.getBoundingClientRect(),f=field.getBoundingClientRect();
      const x=r.left-f.left,y=r.top-f.top,vw=r.width,vh=r.height;
      if(vw<4||vh<4)continue;
      renderer.setViewport(x,h-y-vh,vw,vh); renderer.setScissor(x,h-y-vh,vw,vh);
      const camera=model.camera; camera.aspect=vw/vh; camera.updateProjectionMatrix();
      const t=clock.getElapsedTime()+model.phase;
      model.root.position.y=.05+Math.sin(t*1.5)*.045;
      model.root.rotation.y=Math.sin(t*.42)*.16;
      model.wings.forEach((wing,i)=>{wing.rotation.z=(i===0?-1:1)*(.08+Math.sin(t*2.1)*.13)});
      model.aura.rotation.z=t*.32; model.aura.material.opacity=.48+Math.sin(t*1.7)*.22;
      renderer.render(model.scene,camera);
    }
    renderer.setScissorTest(false);
  }
  requestAnimationFrame(frame);
  return { sync, dispose(){disposed=true;observer.disconnect();renderer.dispose();renderer.domElement.remove();} };
}
