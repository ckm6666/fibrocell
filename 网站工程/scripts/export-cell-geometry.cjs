'use strict';
// Offline structural preview export. It does not render or validate the browser renderer.
const fs=require('node:fs'),path=require('node:path');
const THREE=require('../dist/assets/vendor/three-0.160.1.min.js'),Cell=require('../dist/assets/cell3d.js');
const model=Cell.createModel();model.root.updateMatrixWorld(true);const geometries={},materials={},objects=[];
const _m=new THREE.Matrix4();
function save(g,m,matrix,name){
 if(!geometries[g.uuid])geometries[g.uuid]={positions:Array.from(g.attributes.position.array),normals:Array.from(g.attributes.normal.array),colors:g.attributes.color?Array.from(g.attributes.color.array):null,indices:g.index?Array.from(g.index.array):null};
 if(!materials[m.uuid]){const c=m.color;materials[m.uuid]={color:[c.r,c.g,c.b],roughness:m.roughness,metalness:m.metalness,opacity:m.opacity,transparent:m.transparent,vertexColors:m.vertexColors,clearcoat:m.clearcoat||0};}
 objects.push({geometry:g.uuid,material:m.uuid,matrix:matrix.toArray(),name});
}
model.root.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;
 if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,_m);save(o.geometry,o.material,o.matrixWorld.clone().multiply(_m),'instanced-'+i);}}else save(o.geometry,o.material,o.matrixWorld,o.name||'mesh');
});
const dest=process.argv[2];if(!dest)throw Error('Supply an absolute JSON output path');fs.writeFileSync(dest,JSON.stringify({scope:'offline geometry preview; not microscopy or browser QA',geometries,materials,objects}));console.log(JSON.stringify({exported:dest,uniqueGeometries:Object.keys(geometries).length,objects:objects.length}));
