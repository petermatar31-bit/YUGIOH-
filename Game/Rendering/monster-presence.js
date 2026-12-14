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
    scene.add(new THREE.HemisphereLight(0xc7f7ff,0x142039,2.25));
    const key=new THREE.DirectionalLight(0xffffff,2.7);key.position.set(2,4,5);scene.add(key);
    const rim=new THREE.PointLight(0x27dfff,2.0,8);rim.position.set(-2,1,2);scene.add(rim);
    const root=new THREE.Group();scene.add(root);
    const camera=new THREE.PerspectiveCamera(31,1,.1,30);camera.position.set(0,1.55,4.05);camera.lookAt(0,.72,0);
    const tint=hashColor(name),skin=material(tint,.48,.34),dark=material(tint.clone().multiplyScalar(.34),.62,.3);
    const armor=material(new THREE.Color(0x9dbbc8).lerp(tint,.24),.82,.23);
    const glow=new THREE.MeshBasicMaterial({color:0x9af7ff});
    const add=(geo,mat,parent=root,pos=[0,0,0],scale=[1,1,1],rot=[0,0,0])=>{
      const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.scale.set(...scale);m.rotation.set(...rot);parent.add(m);return m;
    };
    const sphere=(mat,pos,scale)=>add(new THREE.SphereGeometry(1,12,9),mat,root,pos,scale);
    const torso=add(new THREE.CapsuleGeometry(.24,.48,4,9),skin,root,[0,.66,0],[1,1,1]);
    sphere(skin,[0,.88,.02],[.3,.27,.23]);
    sphere(armor,[0,.79,.18],[.24,.2,.075]);
    const head=new THREE.Group();head.position.set(0,1.17,.04);root.add(head);
    add(new THREE.SphereGeometry(.19,12,10),armor,head,[0,0,0],[.92,1.08,.9]);
    add(new THREE.SphereGeometry(.12,10,8),skin,head,[0,-.08,.095],[1,.72,.75]);
    for(const side of [-1,1]){
      add(new THREE.SphereGeometry(.043,8,6),glow,head,[side*.085,.015,.17]);
      add(new THREE.ConeGeometry(.065,.28,6),dark,head,[side*.13,.22,-.015],[1,1,1],[0,0,side*-.28]);
    }
    const shoulders=[],arms=[],legs=[],wings=[];
    for(const side of [-1,1]){
      const shoulder=new THREE.Group();shoulder.position.set(side*.27,.86,0);root.add(shoulder);shoulders.push(shoulder);
      add(new THREE.SphereGeometry(.15,10,8),armor,shoulder,[0,0,0],[1,1,.85]);
      const arm=add(new THREE.CapsuleGeometry(.075,.34,3,7),skin,shoulder,[side*.035,-.23,.025],[1,1,1],[0,0,side*-.18]);arms.push(arm);
      add(new THREE.ConeGeometry(.095,.32,6),armor,shoulder,[side*.08,-.48,.08],[1,1,1],[Math.PI*.82,0,side*-.22]);
      const leg=new THREE.Group();leg.position.set(side*.13,.36,0);root.add(leg);legs.push(leg);
      add(new THREE.CapsuleGeometry(.09,.34,3,7),dark,leg,[0,-.12,0]);
      add(new THREE.BoxGeometry(.18,.1,.28),armor,leg,[0,-.34,.075]);
    }
    const wingRoot=new THREE.Group();wingRoot.position.set(0,.88,-.08);root.add(wingRoot);
    for(const side of [-1,1]){
      const pivot=new THREE.Group();pivot.position.x=side*.16;wingRoot.add(pivot);wings.push(pivot);
      add(new THREE.ConeGeometry(.055,.55,5),armor,pivot,[side*.27,.19,-.02],[1,1,1],[0,0,side*.48]);
      const membrane=new THREE.BufferGeometry();
      const verts=[0,0,0,side*.72,.12,-.08,side*.52,.55,-.05,side*.16,.35,-.02];
      membrane.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));membrane.setIndex([0,1,2,0,2,3]);membrane.computeVertexNormals();
      add(membrane,new THREE.MeshStandardMaterial({color:tint,side:THREE.DoubleSide,transparent:true,opacity:.84,metalness:.28,roughness:.42}),pivot);
    }
    const tail=new THREE.Group();tail.position.set(0,.43,-.12);root.add(tail);
    for(let i=0;i<4;i++)add(new THREE.ConeGeometry(.105-i*.014,.26,7),dark,tail,[0,-.02-i*.13,-.12-i*.13],[1,1,1],[Math.PI/2,0,0]);
    // A luminous sigil and rotating ground ring keep each actor readable on a phone.
    const aura=add(new THREE.TorusGeometry(.48,.018,5,36),new THREE.MeshBasicMaterial({color:0x45eaff,transparent:true,opacity:.78}),root,[0,-.015,0],[1,1,1],[Math.PI/2,0,0]);
    const sigil=add(new THREE.OctahedronGeometry(.11,1),glow,root,[0,1.48,0],[1,1,1]);
    const archetype=/drake|dragon|wing/i.test(name)?"dragon":/stag|crystal/i.test(name)?"beast":/knight|guardian|paladin|squire/i.test(name)?"warrior":"shadow";
    if(archetype==="beast"){
      for(const side of [-1,1])add(new THREE.ConeGeometry(.07,.38,7),armor,head,[side*.12,.24,-.02],[1,1,1],[0,0,side*-.42]);
      add(new THREE.ConeGeometry(.12,.42,7),dark,tail,[0,-.08,-.52],[1,1,1],[Math.PI/2,0,0]);
    }
    if(archetype==="warrior"){
      add(new THREE.BoxGeometry(.42,.12,.12),armor,root,[0,1.02,.04]);
      for(const side of [-1,1])add(new THREE.ConeGeometry(.055,.42,5),armor,root,[side*.34,.67,.08],[1,1,1],[0,0,side*.18]);
    }
    root.scale.setScalar(.78);
    return {scene,root,wings,aura,sigil,camera,name,phase:(name.length%11)*.47,legs,tail,archetype};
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
      model.root.rotation.y=Math.sin(t*.42)*.16;\n      model.root.rotation.z=Math.sin(t*.8+model.phase)*.018;\n      model.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(t*1.2+i*Math.PI)*.035;});\n      model.tail.rotation.x=Math.sin(t*1.3+model.phase)*.08;\n      model.sigil.rotation.y=t*.9; model.sigil.position.y=1.48+Math.sin(t*1.7)*.035;
      model.wings.forEach((wing,i)=>{wing.rotation.z=(i===0?-1:1)*(.08+Math.sin(t*2.1)*.13);wing.rotation.x=Math.sin(t*1.8+i)*.08;});
      model.aura.rotation.z=t*.32; model.aura.material.opacity=.48+Math.sin(t*1.7)*.22;
      renderer.render(model.scene,camera);
    }
    renderer.setScissorTest(false);
  }
  requestAnimationFrame(frame);
  return { sync, dispose(){disposed=true;observer.disconnect();renderer.dispose();renderer.domElement.remove();} };
}
