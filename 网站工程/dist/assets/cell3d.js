/* FibroCell structural illustration, procedural 3D meshes. No calibrated morphology. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./vendor/three-0.160.1.min.js'):root.THREE);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.FibroCell3D=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(THREE){
  'use strict';
  const TAU=Math.PI*2;
  function random(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  // Smooth spindle silhouette with small asymmetries; a structural illustration, not measured MRC-5 morphology.
  function profile(u){const q=Math.max(0,1-u*u);return{w:.016+1.94*Math.pow(q,.92)*(1+.035*Math.sin(4.1*u)),h:.012+1.02*Math.pow(q,1.22)};}
  function spindle(cut,scale=1){
    const nx=120,nr=52,p=[],uv=[],idx=[];
    for(let i=0;i<=nx;i++){
      const u=i/nx*2-1,r=profile(u),x=5.1*u;
      for(let j=0;j<=nr;j++){
        const a=(cut?Math.PI:0)+(cut?Math.PI:TAU)*j/nr;
        const ripple=1+.009*Math.sin(13*a+u*8)+.006*Math.sin(29*a-u*15);
        p.push((x+.055*Math.sin(u*4))*scale,r.h*Math.sin(a)*ripple*scale,(r.w*Math.cos(a)*ripple+.14*Math.sin(u*2))*scale);uv.push(i/nx,j/nr);
      }
    }
    for(let i=0;i<nx;i++)for(let j=0;j<nr;j++){const a=i*(nr+1)+j,b=a+nr+1;idx.push(a,b,a+1,b,b+1,a+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  function sheet(fn,nu,nv,thickness=.035,axis=new THREE.Vector3(0,1,0)){
    const p=[],uv=[],index=[],n=(nu+1)*(nv+1);
    for(let layer=0;layer<2;layer++)for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const v=fn(i/nu,j/nv).addScaledVector(axis,(layer?-.5:.5)*thickness);p.push(v.x,v.y,v.z);uv.push(i/nu,j/nv);
    }
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;index.push(a,b,a+1,b,b+1,a+1,a+n,a+1+n,b+n,b+n,a+1+n,b+1+n);}
    const edge=[];for(let i=0;i<=nu;i++)edge.push(i*(nv+1));for(let j=1;j<=nv;j++)edge.push(nu*(nv+1)+j);for(let i=nu-1;i>=0;i--)edge.push(i*(nv+1)+nv);for(let j=nv-1;j>0;j--)edge.push(j);
    for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];index.push(a,a+n,b,b,a+n,b+n);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
  }
  function organic(geometry,amount=.016,frequency=9){
    const a=geometry.attributes.position,colors=[];
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i),noise=Math.sin(x*frequency+y*6.3)*Math.sin(y*frequency*1.3+z*8.1)*Math.cos(z*frequency*.8-x*5.7),f=1+amount*noise;
      a.setXYZ(i,x*f,y*f,z*f);const shade=.90+.09*(noise*.5+.5);colors.push(shade,shade,shade);
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();return geometry;
  }
  function mergeGeometries(list){
    const pos=[],norm=[],uv=[],idx=[];let offset=0;
    list.forEach(g=>{pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);for(const i of g.index.array)idx.push(i+offset);offset+=g.attributes.position.count;g.dispose();});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
  }
  function createModel(){
    if(!THREE)throw new Error('3D library unavailable');
    const root=new THREE.Group(),targets=[],materials=[],geometry=new Set(),rng=random(3672026),parts={},dummy=new THREE.Object3D();
    function mat(color,roughness=.48,extra={}){const m=new THREE.MeshPhysicalMaterial({color,roughness,metalness:0,clearcoat:.18,clearcoatRoughness:.45,...extra});materials.push(m);return m;}
    function tag(group,key){group.userData.structure=key;parts[key]=parts[key]||[];parts[key].push(group);root.add(group);return group;}
    function mesh(g,m,parent,key){geometry.add(g);const o=new THREE.Mesh(g,m);parent.add(o);if(key)o.userData.structure=key;targets.push(o);return o;}
    function tube(points,radius,material,parent,segments=48,sides=6){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),segments,radius,sides,false),material,parent);}
    function instance(g,m,count,parent){geometry.add(g);const o=new THREE.InstancedMesh(g,m,count);parent.add(o);targets.push(o);return o;}
    const membrane=tag(new THREE.Group(),'membrane'),shellMat=mat(0x689d92,.39,{transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,clearcoat:.5});
    const bowl=mesh(organic(spindle(true),.004,12),shellMat,membrane);bowl.renderOrder=4;
    const full=mesh(organic(spindle(false),.004,12),shellMat.clone(),membrane);full.visible=false;full.material.opacity=.42*.55;materials.push(full.material);full.renderOrder=4;
    const rimGroup=new THREE.Group();membrane.add(rimGroup);const rimMat=mat(0x96c8b6,.42),innerRim=mat(0x507f78,.51);
    for(const side of [-1,1]){
      const points=[];for(let j=0;j<=100;j++){const u=j/100*2-1,p=profile(u);points.push(new THREE.Vector3(5.1*u+.055*Math.sin(u*4),0,p.w*side+.14*Math.sin(u*2)));}
      tube(points,.025,rimMat,rimGroup,116,8);tube(points.map(v=>v.clone().add(new THREE.Vector3(0,-.048,0))),.016,innerRim,rimGroup,116,6);
    }
    const lipidGeo=new THREE.SphereGeometry(.025,7,5),lipids=instance(lipidGeo,rimMat,360,rimGroup);
    for(let j=0;j<360;j++){const u=(j%180)/179*2-1,side=j<180?-1:1,p=profile(u);dummy.position.set(5.1*u+.055*Math.sin(u*4),.006,p.w*side+.14*Math.sin(u*2));dummy.scale.setScalar(.75+.4*rng());dummy.updateMatrix();lipids.setMatrixAt(j,dummy.matrix);}
    // Fine surface proteins are conceptually distributed, not measured receptor densities.
    const receptors=instance(new THREE.SphereGeometry(.032,7,5),mat(0xa7cbbb,.5),100,membrane);
    for(let j=0;j<100;j++){const u=(rng()*2-1)*.96,a=Math.PI+rng()*Math.PI,p=profile(u);dummy.position.set(5.1*u,p.h*Math.sin(a)*1.01,p.w*Math.cos(a)*1.01+.14*Math.sin(u*2));dummy.scale.set(1,1.8,1);dummy.rotation.set(0,0,(rng()-.5));dummy.updateMatrix();receptors.setMatrixAt(j,dummy.matrix);}
    const nucleus=tag(new THREE.Group(),'nucleus');nucleus.position.set(-.48,.10,0);
    const nOuter=mat(0x9a91bd,.43,{vertexColors:true,side:THREE.DoubleSide}),nInner=mat(0x615d8c,.57,{vertexColors:true,side:THREE.DoubleSide});
    const nuclearBowl=mesh(organic(new THREE.SphereGeometry(1,56,28,0,TAU,Math.PI*.43,Math.PI*.57),.012,14),nOuter,nucleus);nuclearBowl.scale.set(1.20,.80,1.0);
    const nuclearInside=mesh(organic(new THREE.SphereGeometry(1,56,28,0,TAU,Math.PI*.43,Math.PI*.57),.008,14),nInner,nucleus);nuclearInside.scale.set(1.155,.756,.955);
    const envelope=mat(0xb3a4cf,.38,{transparent:true,opacity:.15,depthWrite:false,vertexColors:true,side:THREE.DoubleSide});
    const n=mesh(organic(new THREE.SphereGeometry(1,56,36),.012,14),envelope,nucleus);n.scale.set(1.20,.80,1);n.userData.pickThrough=true;n.renderOrder=3;
    const nuclearRim=mat(0xc7bcdd,.42);const ring=[];for(let j=0;j<=90;j++){const a=j/90*TAU,q=Math.sin(Math.PI*.43);ring.push(new THREE.Vector3(1.20*q*Math.cos(a),.80*Math.cos(Math.PI*.43),q*Math.sin(a)));}tube(ring,.018,nuclearRim,nucleus,92,7);
    const poreGeo=new THREE.TorusGeometry(.041,.012,6,12),pores=instance(poreGeo,mat(0x585578,.46),64,nucleus);
    for(let j=0;j<64;j++){const az=j*2.399963,h=.20-1.20*(j+.5)/64,rad=Math.sqrt(1-h*h),v=new THREE.Vector3(rad*Math.cos(az),h,rad*Math.sin(az));dummy.position.set(v.x*1.206,v.y*.806,v.z*1.006);dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(v.x/1.2,v.y/.8,v.z).normalize());dummy.scale.setScalar(1);dummy.updateMatrix();pores.setMatrixAt(j,dummy.matrix);}
    const chromatinMat=mat(0xada1c4,.65),denseChromatin=mat(0x73638e,.68);
    for(let j=0;j<18;j++){
      const pts=[],phase=rng()*TAU,cx=(rng()-.5)*.65,cz=(rng()-.5)*.48;
      for(let k=0;k<=64;k++){const t=k/64,a=t*TAU*1.04+phase,r=.27+.065*Math.sin(t*TAU*2+j);pts.push(new THREE.Vector3(cx+.49*Math.cos(a)+.035*Math.sin(5*a+j),-.18+.26*Math.sin(2*a+j*.7)+.012*Math.sin(7*a),cz+r*Math.sin(a)+.025*Math.cos(5*a)));}
      tube(pts,.009+(j%3)*.003,j%3===0?denseChromatin:chromatinMat,nucleus,128,5);
    }
    const granules=instance(new THREE.IcosahedronGeometry(.025,0),denseChromatin,160,nucleus);
    for(let j=0;j<160;j++){let x,y,z;do{x=rng()*2-1;y=rng()*2-1;z=rng()*2-1;}while(x*x+y*y+z*z>.75);dummy.position.set(x*1.05,y*.57,z*.82);dummy.rotation.set(0,0,0);dummy.scale.setScalar(.65+rng()*.7);dummy.updateMatrix();granules.setMatrixAt(j,dummy.matrix);}
    const nucleolus=tag(new THREE.Group(),'nucleolus');nucleolus.position.set(-.20,.30,.30);
    const nucleolusMat=mat(0xbc7d9a,.58,{vertexColors:true});
    [[0,0,0,.29],[.14,-.025,.03,.19],[-.10,-.08,-.015,.20]].forEach(a=>{const o=mesh(organic(new THREE.SphereGeometry(a[3],32,24),.04,30),nucleolusMat,nucleolus);o.position.set(a[0],a[1],a[2]);o.scale.set(1,1.05,.95);});
    const reticulum=tag(new THREE.Group(),'reticulum'),erMat=mat(0x698999,.54,{side:THREE.DoubleSide}),riboMat=mat(0xd4bd9d,.61),ribosomes=[];
    // Corrugated flattened cisternae with lumen thickness, rather than concentric hose loops.
    for(let j=0;j<6;j++){
      function fn(u,v){const a=.36+j*.035+u*(5.22-j*.035),r=1.22+j*.095+v*(.21+.025*Math.sin(a*3)),fold=.048*Math.sin(a*11+j*.55);return new THREE.Vector3(-.48+r*Math.cos(a),-.35+j*.10+fold+.018*Math.sin(v*8+a*4),r*.90*Math.sin(a));}
      mesh(sheet(fn,64,7,.035),erMat,reticulum);
      for(let k=0;k<76;k++){const q=fn(.025+rng()*.95,.12+rng()*.76);q.y+=.038;ribosomes.push(q);}
    }
    for(let j=0;j<9;j++){
      const pts=[],side=j<5?-1:1;for(let k=0;k<=18;k++){const t=k/18,xx=side*(1.3+t*(1.2+.30*(j%3)));pts.push(new THREE.Vector3(xx,-.15+.10*Math.sin(t*7+j),(.54+j%3*.28)*Math.sin(t*2.5+j*.4)));}
      tube(pts,.025,erMat,reticulum,36,6);
    }
    const ribo=instance(new THREE.IcosahedronGeometry(.023,1),riboMat,ribosomes.length,reticulum);
    ribosomes.forEach((v,j)=>{dummy.position.copy(v);dummy.rotation.set(0,0,0);dummy.scale.setScalar(.8+rng()*.35);dummy.updateMatrix();ribo.setMatrixAt(j,dummy.matrix);});
    const mitoShell=mat(0xbb8054,.40,{transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}),mitoBowl=mat(0xb5774c,.48,{side:THREE.DoubleSide,vertexColors:true}),mitoInner=mat(0xdfad6c,.53,{side:THREE.DoubleSide}),cristaMat=mat(0xefc784,.47,{side:THREE.DoubleSide});
    function bean(g){const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);a.setXYZ(i,x*.72,y*.265,z*.30+.10*(1-x*x));}g.computeVertexNormals();return g;}
    const mitoGeo=bean(new THREE.SphereGeometry(1,36,22)),mitoBottomGeo=organic(bean(new THREE.SphereGeometry(1,36,16,0,TAU,Math.PI/2,Math.PI/2)),.009,22);
    const positions=[[-2.55,.05,.90,.30,.90],[-2.60,.02,-.77,-.36,.90],[2.45,.04,.72,-.48,1.0],[2.90,.0,-.59,.28,.86],[3.80,-.03,.05,-.16,.60],[-3.85,-.02,.03,.15,.61],[.38,.13,-1.48,.12,.73],[.63,.08,1.54,-.20,.77]];
    positions.forEach(a=>{
      const group=tag(new THREE.Group(),'mitochondria');group.position.set(a[0],a[1],a[2]);group.rotation.y=a[3];group.scale.setScalar(a[4]);
      const outside=mesh(mitoGeo,mitoShell,group);outside.userData.pickThrough=true;outside.renderOrder=3;
      mesh(mitoBottomGeo,mitoBowl,group);const inner=mesh(mitoBottomGeo,mitoInner,group);inner.scale.set(.94,.87,.88);
      const plates=[];
      for(let f=0;f<8;f++){
        const x=-.48+f*.137,extent=Math.sqrt(Math.max(.18,1-(x/.70)**2));
        plates.push(sheet((u,v)=>{const y=(v*2-1)*.18*extent,z=(u*2-1)*.235*extent*Math.sqrt(1-((v*2-1)*.8)**2);return new THREE.Vector3(x+.032*Math.sin(u*Math.PI*2)*Math.sin(v*Math.PI),y,z+.10*(1-(x/.72)**2));},11,7,.016,new THREE.Vector3(1,0,0)));
      }
      mesh(mergeGeometries(plates),cristaMat,group);
    });
    const golgi=tag(new THREE.Group(),'golgi');golgi.position.set(1.66,.02,-.33);golgi.rotation.y=-.40;
    const golgiMats=[0x789980,0x84a58b,0x94b398,0xa9c4a1,0xb3cda7].map(c=>mat(c,.49,{side:THREE.DoubleSide}));
    for(let j=0;j<5;j++){
      const g=new THREE.SphereGeometry(1,42,16),a=g.attributes.position;for(let k=0;k<a.count;k++){const x=a.getX(k),y=a.getY(k),z=a.getZ(k);a.setXYZ(k,x*(.70-j*.028),-.20+j*.105+.12*x*x+y*.033,z*(.28-j*.012)+.10*Math.cos(x*2.6)+.038*j);}g.computeVertexNormals();mesh(g,golgiMats[j],golgi);
    }
    const vesicles=instance(organic(new THREE.SphereGeometry(1,14,10),.025,8),mat(0xa1c4aa,.39,{vertexColors:true}),24,golgi);
    for(let j=0;j<24;j++){const side=j%2?-1:1;dummy.position.set(side*(.63+rng()*.24),-.10+rng()*.55,-.18+rng()*.68);dummy.rotation.set(0,0,0);dummy.scale.setScalar(.033+rng()*.055);dummy.updateMatrix();vesicles.setMatrixAt(j,dummy.matrix);}
    const filaments=new THREE.Group();root.add(filaments);const filamentMat=mat(0x75a69c,.64),filamentAccent=mat(0x9db8a5,.64);
    for(let j=0;j<26;j++){
      const side=j<13?-1:1,lane=(j%13)/12,points=[];
      for(let q=0;q<=34;q++){const u=q/34*2-1,p=profile(u),z=side*(.43+lane*.40)*p.w+.14*Math.sin(u*2);points.push(new THREE.Vector3(5.0*u,-.10-(.46+lane*.16)*Math.pow(Math.max(0,1-u*u),1.1),z+.035*Math.sin(u*8+j)));}
      tube(points,.009+(j%3)*.002,j%4?filamentMat:filamentAccent,filaments,64,5);
    }
    // Free cytoplasmic particles represent texture only, not measured molecular abundance.
    const specks=instance(new THREE.IcosahedronGeometry(.025,0),mat(0xb0c8b1,.66),480,root);
    for(let j=0;j<480;j++){
      let x,y,z;do{x=(rng()*2-1)*4.5;const p=profile(x/5.1);z=(rng()*2-1)*p.w*.88;y=-.05-rng()*p.h*.45;}while(((x+.48)/1.40)**2+(y/.9)**2+(z/1.17)**2<1);
      dummy.position.set(x,y,z);dummy.rotation.set(rng()*3,rng()*3,0);dummy.scale.setScalar(.4+rng()*.8);dummy.updateMatrix();specks.setMatrixAt(j,dummy.matrix);
    }
    root.rotation.y=-.10;
    return{root,targets,materials,geometry,parts,bowl,full,rimGroup,detailVersion:'2.0',anchors:{membrane:new THREE.Vector3(-3.65,0,.75),nucleus:new THREE.Vector3(-1.0,.66,-.15),nucleolus:new THREE.Vector3(-.20,.49,.30),mitochondria:new THREE.Vector3(2.45,.27,.72)}};
  }
  function focusView(model,key){
    if(!model.parts[key])throw new Error('Unknown cell structure');model.root.updateMatrixWorld(true);
    const object=key==='mitochondria'?model.parts[key][2]:model.parts[key][0];
    return{target:new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3()),distance:({membrane:15,nucleus:5.3,nucleolus:2.7,mitochondria:3.4,reticulum:7.2,golgi:4.0})[key]};
  }
  let current=null;
  function mount(container,{onSelect=()=>{}}={}){
    if(!container)return null;
    const status=document.getElementById('cell-render-status');
    function fallback(message){container.classList.add('is-fallback');container.classList.remove('is-3d');if(status)status.textContent=message;document.querySelectorAll('[data-view-control]').forEach(x=>x.disabled=true);return null;}
    if(!THREE)return fallback('三维组件未能载入 · 显示离线渲染');
    let renderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){return fallback('当前设备无法启用三维 · 显示离线渲染');}
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100),model=createModel();scene.add(model.root);
    const compact=window.matchMedia('(max-width: 700px)').matches;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,compact?1.5:1.75));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;renderer.shadowMap.enabled=!compact;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    const canvas=renderer.domElement;canvas.className='cell3d-canvas';canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','三维肺成纤维细胞；拖动旋转，滚轮或双指缩放；方向键旋转，Home复位。结构也可由下方按钮选择。');container.prepend(canvas);
    const hemi=new THREE.HemisphereLight(0xe2eff7,0x35514b,1.65);scene.add(hemi);
    [[0xffecde,3.0,[-4,8,6]],[0xbddfff,2.1,[5,3,-4]],[0xe2d6fa,1.7,[-4,2,-4]]].forEach((a,i)=>{const l=new THREE.DirectionalLight(a[0],a[1]);l.position.set(...a[2]);if(i===0){l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-7,right:7,top:5,bottom:-5,near:.5,far:25});l.shadow.camera.updateProjectionMatrix();l.shadow.bias=-.0002;l.shadow.normalBias=.018;l.shadow.radius=3;}scene.add(l);});
    model.root.traverse(o=>{if(o.isMesh){o.castShadow=!o.material.transparent&&!o.isInstancedMesh;o.receiveShadow=!o.material.transparent;}});
    const shadowGeometry=new THREE.PlaneGeometry(13,5),shadowMaterial=new THREE.ShadowMaterial({color:0x071a20,opacity:.20}),shadow=new THREE.Mesh(shadowGeometry,shadowMaterial);shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.08;shadow.receiveShadow=true;scene.add(shadow);
    const orbit={yaw:.33,polar:.73,distance:15.0,target:new THREE.Vector3(0,.02,0)},pointers=new Map(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let dirty=true,frame=0,auto=false,pinch=0,travel=0,width=1,height=1,mode="overall",transition=null,selectedKey=null;
    const selectedColor={membrane:0x3eaa8c,nucleus:0x9e72d3,nucleolus:0xda6e9e,mitochondria:0xe4a453,reticulum:0x939cc9,golgi:0x9dae69};
    const getStructure=o=>{for(let p=o;p;p=p.parent)if(p.userData.structure)return p.userData.structure;return null;};
    const effectivelyVisible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
    model.materials.forEach(m=>{m.userData.baseEmissive=m.emissive?m.emissive.clone():null;m.userData.baseIntensity=m.emissiveIntensity||0;});
    function select(key){
      if(mode==='focus'&&selectedKey!==key)focus(key);selectedKey=key;
      const seen=new Set();model.root.traverse(o=>{if(!o.material||!o.material.emissive||seen.has(o.material))return;seen.add(o.material);const m=o.material,active=getStructure(o)===key;if(active){m.emissive.setHex(selectedColor[key]||0x558877);m.emissiveIntensity=.10;}else{if(m.userData.baseEmissive)m.emissive.copy(m.userData.baseEmissive);m.emissiveIntensity=m.userData.baseIntensity||0;}});dirty=true;
    }
    function cameraUpdate(){camera.position.set(orbit.target.x+orbit.distance*Math.sin(orbit.polar)*Math.sin(orbit.yaw),orbit.target.y+orbit.distance*Math.cos(orbit.polar),orbit.target.z+orbit.distance*Math.sin(orbit.polar)*Math.cos(orbit.yaw));camera.lookAt(orbit.target);camera.updateMatrixWorld();}
    function overviewDistance(){return Math.max(9.8,5.15/(Math.tan(camera.fov*Math.PI/360)*Math.max(.35,camera.aspect)))*1.05;}
    function moveView(target,distance,polar=.58,yaw=.30){
      transition={start:performance.now(),duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:680,from:{target:orbit.target.clone(),distance:orbit.distance,polar:orbit.polar,yaw:orbit.yaw},to:{target,distance,polar,yaw}};dirty=true;
    }
    function focus(key){const v=focusView(model,key);mode=key==='membrane'?'overall':'focus';container.classList.toggle('is-focused',mode==='focus');if(mode==='overall'){reset();return;}moveView(v.target,v.distance);}

    function labels(){
      model.root.updateMatrixWorld(true);
      const lines=document.getElementById('cell-label-lines');if(lines){lines.setAttribute('viewBox',`0 0 ${width} ${height}`);}
      document.querySelectorAll('.cell3d-tag[data-structure]').forEach(el=>{
        const key=el.dataset.structure,anchor=model.anchors[key];if(!anchor)return;
        const point=anchor.clone().applyMatrix4(model.root.matrixWorld).project(camera),line=lines&&lines.querySelector(`[data-line="${key}"]`);
        if(line){line.style.display=container.classList.contains('is-focused')&&!el.classList.contains('selected')?'none':'';const r=el.getBoundingClientRect(),c=container.getBoundingClientRect();line.setAttribute('x1',r.left-c.left+r.width/2);line.setAttribute('y1',r.top-c.top+r.height/2);line.setAttribute('x2',(point.x*.5+.5)*width);line.setAttribute('y2',(-point.y*.5+.5)*height);}
      });
    }
    function render(){cameraUpdate();renderer.render(scene,camera);labels();dirty=false;}
    function resize(){const r=container.getBoundingClientRect();if(r.width<2||r.height<2)return;width=r.width;height=r.height;camera.aspect=width/height;camera.updateProjectionMatrix();if(mode==="overall"&&!transition)orbit.distance=overviewDistance();renderer.setSize(width,height,false);dirty=true;}
    function reset(){mode='overall';transition=null;orbit.yaw=.33;orbit.polar=.73;orbit.distance=overviewDistance();orbit.target.set(0,.02,0);model.root.rotation.y=-.10;container.classList.remove('is-focused');dirty=true;}
    function pick(event){const r=canvas.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);cameraUpdate();raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(model.targets,false).filter(h=>effectivelyVisible(h.object)&&!h.object.userData.pickThrough);let hit=hits.find(h=>getStructure(h.object)&&getStructure(h.object)!=='membrane');if(!hit)hit=hits.find(h=>getStructure(h.object));if(hit)onSelect(getStructure(hit.object));}
    canvas.addEventListener('pointerdown',e=>{transition=null;canvas.focus({preventScroll:true});pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});travel=0;canvas.setPointerCapture(e.pointerId);if(pointers.size===2){const a=[...pointers.values()];pinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}});
    canvas.addEventListener('pointermove',e=>{const old=pointers.get(e.pointerId);if(!old)return;const dx=e.clientX-old.x,dy=e.clientY-old.y;travel+=Math.hypot(dx,dy);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){orbit.yaw-=dx*.006;orbit.polar=THREE.MathUtils.clamp(orbit.polar-dy*.006,.18,Math.PI-.18);}else if(pointers.size===2){mode='manual';const a=[...pointers.values()],distance=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch>0&&distance>0)orbit.distance=THREE.MathUtils.clamp(orbit.distance*pinch/distance,2.2,38);pinch=distance;}dirty=true;});
    canvas.addEventListener('pointerup',e=>{const single=pointers.size===1;if(single&&travel<6)pick(e);pointers.delete(e.pointerId);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);});canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
    canvas.addEventListener('wheel',e=>{e.preventDefault();transition=null;mode='manual';orbit.distance=THREE.MathUtils.clamp(orbit.distance*Math.exp(e.deltaY*.001),2.2,38);dirty=true;},{passive:false});
    canvas.addEventListener('keydown',e=>{const actions={ArrowLeft:()=>orbit.yaw-=.09,ArrowRight:()=>orbit.yaw+=.09,ArrowUp:()=>orbit.polar=THREE.MathUtils.clamp(orbit.polar-.09,.18,Math.PI-.18),ArrowDown:()=>orbit.polar=THREE.MathUtils.clamp(orbit.polar+.09,.18,Math.PI-.18),'+':()=>orbit.distance=Math.max(2.2,orbit.distance*.9),'=':()=>orbit.distance=Math.max(2.2,orbit.distance*.9),'-':()=>orbit.distance=Math.min(38,orbit.distance*1.1),Home:reset};if(actions[e.key]){e.preventDefault();transition=null;if(e.key!=='Home')mode='manual';actions[e.key]();dirty=true;}});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('三维显示连接中断 · 显示离线渲染');});
    const cut=document.getElementById('cell-cutaway'),opacity=document.getElementById('cell-opacity'),spin=document.getElementById('cell-autospin'),tags=document.getElementById('cell-labels-toggle');
    if(cut)cut.addEventListener('change',()=>{model.bowl.visible=cut.checked;model.rimGroup.visible=cut.checked;model.full.visible=!cut.checked;dirty=true;});
    if(opacity)opacity.addEventListener('input',()=>{const n=Number(opacity.value);model.bowl.material.opacity=n;model.full.material.opacity=n*.55;dirty=true;});
    if(spin)spin.addEventListener('change',()=>{auto=spin.checked;dirty=true;});
    if(tags)tags.addEventListener('change',()=>{container.classList.toggle('hide-3d-labels',!tags.checked);dirty=true;});
    document.getElementById('cell-camera-overall')?.addEventListener('click',reset);
    document.getElementById('cell-camera-inside')?.addEventListener('click',()=>{mode='inside';container.classList.remove('is-focused');moveView(new THREE.Vector3(-.30,.05,0),8.3,.24,.1);});
    document.getElementById('cell-fullscreen')?.addEventListener('click',async()=>{try{const panel=container.closest('.cell-canvas');if(document.fullscreenElement===panel)await document.exitFullscreen();else if(panel.requestFullscreen)await panel.requestFullscreen();else if(status)status.textContent='此浏览器暂不支持全屏';}catch{if(status)status.textContent='全屏未启用，仍可旋转与聚焦';}});
    const observer=new ResizeObserver(resize);observer.observe(container);
    function loop(){frame=requestAnimationFrame(loop);if(document.hidden||container.getClientRects().length===0)return;if(transition){const t=transition.duration===0?1:Math.min(1,(performance.now()-transition.start)/transition.duration),f=t*t*(3-2*t);orbit.target.lerpVectors(transition.from.target,transition.to.target,f);for(const k of ['distance','polar','yaw'])orbit[k]=THREE.MathUtils.lerp(transition.from[k],transition.to[k],f);if(t>=1)transition=null;dirty=true;}if(auto&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){orbit.yaw+=.0025;dirty=true;}if(dirty)render();}
    current={select,reset,resize,focus,snapshot(){try{render();return canvas.toDataURL('image/png');}catch{return null;}},dispose(){cancelAnimationFrame(frame);observer.disconnect();model.geometry.forEach(g=>g.dispose());model.materials.forEach(m=>m.dispose());shadowGeometry.dispose();shadowMaterial.dispose();renderer.dispose();canvas.remove();}};
    container.classList.add('is-3d');container.classList.remove('is-fallback');if(status)status.textContent='精细结构示意 · 可聚焦';resize();render();loop();select('nucleus');return current;
  }
  return{createModel,focusView,mount,focus(key){if(current)current.focus(key);},select(key){if(current)current.select(key);},reset(){if(current)current.reset();},resize(){if(current)current.resize();},snapshot(){return current?current.snapshot():null;}};
});
