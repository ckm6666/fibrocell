'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'dist/assets/model-data.js'),'utf8'),context);
const D=JSON.parse(JSON.stringify(context.window.FibroCellModelData)),Engine=require('../dist/assets/model-engine.js'),THREE=require('../dist/assets/vendor/three-0.160.1.min.js'),Cell=require('../dist/assets/cell3d.js');
assert.equal(D.states.length,16);assert.equal(D.edges.length,18);assert.equal(new Set(D.samples.map(s=>s.dataset)).size,8);assert.equal(D.resource_constraint,'public_data_only');
assert.equal(D.spec.can_replace_wet_experiment,false);assert.equal(Object.values(D.target_profile.parameters).filter(v=>v===null).length,9);assert.equal(Object.values(D.target_profile.initial).filter(v=>v===null).length,4);
assert.throws(()=>Engine.runSoftwareCheck(D.target_profile),/未识别/);
const profile=JSON.parse(JSON.stringify(D.software_profile)),out=Engine.runSoftwareCheck(profile,{withdraw:24});assert.equal(out.rows.length,193);assert.equal(out.biologically_validated,false);assert.equal(out.can_replace_wet_experiment,false);
const text=fs.readFileSync(path.join(root,'source-data/cell-model/reference_software_check.csv'),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/),header=text.shift().split(',');
let maxError=0;for(let i=0;i<text.length;i++){const values=text[i].split(','),reference=Object.fromEntries(header.map((h,j)=>[h,values[j]]));for(const key of ['time_h','R_active','S_active','M_ACTA2','M_COL1A1'])maxError=Math.max(maxError,Math.abs(out.rows[i][key]-Number(reference[key])));}
assert(maxError<1e-6);const zero=Engine.runSoftwareCheck(profile,{dose:0});assert(zero.rows.every(r=>r.R_active===0&&r.S_active===0&&r.M_ACTA2===1&&r.M_COL1A1===1));
assert.throws(()=>Engine.runSoftwareCheck(profile,{dose:-1}));assert.throws(()=>Engine.runSoftwareCheck({...profile,parameters:{...profile.parameters,K_L:NaN}}));
const model=Cell.createModel();model.root.updateMatrixWorld(true);let meshes=0,triangles=0;
model.root.traverse(o=>{if(o.isMesh){meshes++;const p=o.geometry.attributes.position;assert([...p.array].every(Number.isFinite));assert([...o.geometry.attributes.normal.array].every(Number.isFinite));triangles+=(o.geometry.index?o.geometry.index.count:p.count)/3*(o.isInstancedMesh?o.count:1);}});
assert.deepEqual(Object.keys(model.parts).sort(),['membrane','nucleus','nucleolus','mitochondria','reticulum','golgi'].sort());assert(meshes<180&&triangles<300000);
for(const key of Object.keys(model.parts)){const v=Cell.focusView(model,key);assert([...v.target.toArray(),v.distance].every(Number.isFinite));assert(v.distance>=2.2&&v.distance<=38);}assert.throws(()=>Cell.focusView(model,'invalid'));
const size=new THREE.Box3().setFromObject(model.root).getSize(new THREE.Vector3());assert(size.x>9&&size.x<12&&size.y>1&&size.z>2);
const sourceIds=new Set(D.sources.map(s=>s.source_id));D.edges.forEach(e=>e.source_ids.split(';').forEach(id=>assert(sourceIds.has(id))));
console.log(JSON.stringify({four_state_solver_checked:true,python_reference_timepoints:out.rows.length,max_difference_from_scipy:maxError,target_parameters_rejected:true,zero_stimulus_equilibrium:true,six_3d_structures_checked:true,structure_focus_targets_checked:6,three_meshes:meshes,three_triangles:triangles,all_geometry_finite:true,biological_validation:'not_performed',browser_interaction_qa:'not_completed'},null,2));
