'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const I=read('source-data/identification/identifiability.json'),A=read('source-data/identification/target_data_audit.json'),R=read('source-data/identification/observation_registry.json'),P=read('source-data/cell-model/target_profile.json');
assert.equal(A.qpcr.wells,44);assert.equal(A.qpcr.inconsistent_cq_mean_rows,21);assert.equal(A.new_excel_files,5);
assert.equal(I.parameters.length,13);assert(I.parameters.every(x=>x.value===null));assert(Object.values(P.parameters).every(x=>x===null));assert(Object.values(P.initial).every(x=>x===null));assert.equal(I.observation_map_identified,false);assert.equal(R.validated_prediction_domains.length,0);
const proof=I.fixed_dose_proof;assert(proof.illustrative_only);for(const p of proof.profiles)assert(Math.abs(p.k_r_on*10/(p.K_L+10)-1)<1e-14);assert(proof.four_state_max_abs_difference_fixed_dose<1e-8);assert(proof.four_state_max_abs_difference_other_dose>.01);
for(const g of ['ACTA2','COL1A1']){const f=I.endpoint_counterexample.families.filter(x=>x.gene===g);assert.equal(f.length,3);assert(f.every(x=>Math.abs(x.residual_at_24h)<1e-10));assert(Math.max(...f.map(x=>x.curve_48h))-Math.min(...f.map(x=>x.curve_48h))>.5);}
const gate=require('../dist/assets/response-domain.js');let checks=0;
function query(overrides={}){checks++;return gate.evaluate({kind:'observation',cell:'MRC-5',context:'GSE97829',dose_ng_ml:10,time_h:24,...overrides},R);}
for(const context of R.contexts)for(const dose of context.observed_doses_ng_ml){const r=query({context:context.id,dose_ng_ml:dose,time_h:context.time_h});assert.equal(r.status,'observed');assert.equal(r.result_type,'published_endpoint_observation');assert.equal(r.values.length,5);assert.equal(r.prediction,null);assert.equal(r.can_replace_wet_experiment,false);}
assert(query({context:'GSE225159',dose_ng_ml:0,time_h:48}).reasons.some(x=>x.code==='CONTROL_HARVEST_TIME_UNVERIFIED'));
for(const overrides of [{kind:'prediction'},{dose_ng_ml:5},{dose_ng_ml:1e6},{time_h:12},{time_h:48},{time_h:0},{context:'custom'},{cell:'IMR-90'},{time_h:NaN},{dose_ng_ml:-1},{dose_ng_ml:'10'},{kind:'arbitrary'}]){const r=query(overrides);assert.equal(r.status,'blocked');assert.equal(r.prediction,null);assert(r.reasons.length>0);}
// A dose supported by a different paper remains unsupported for this context.
assert(query({dose_ng_ml:2}).reasons.some(x=>x.code==='UNMEASURED_DOSE'));
assert(query({time_h:0}).reasons.some(x=>x.code==='INITIAL_STATE_UNMEASURED'));
// Arbitrary numbers in a user-supplied profile cannot unlock prediction.
const fake={...R,target_status:'calibrated',parameters:{K_L:1,k_r_on:1},validated_prediction_domains:[]};assert.equal(gate.evaluate({kind:'prediction',cell:'MRC-5',context:'GSE97829',dose_ng_ml:10,time_h:24},fake).status,'blocked');
const nodes={};const page=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');for(const m of page.matchAll(/\bid="([^"]+)"/g))nodes[m[1]]={innerHTML:'',value:'',disabled:true,addEventListener:(event,fn)=>{}};
const c={window:{FibroResponseDomain:gate},document:{getElementById:id=>{assert(nodes[id],'Missing DOM target '+id);return nodes[id];}}};vm.runInNewContext(fs.readFileSync(path.join(root,'dist/assets/identification-data.js'),'utf8'),c);vm.runInNewContext(fs.readFileSync(path.join(root,'dist/assets/identification-workbench.js'),'utf8'),c);c.window.FibroCellIdentificationUI.mount();assert.equal((nodes['identification-catalog'].innerHTML.match(/<tr>/g)||[]).length,16);assert.equal((nodes['identification-parameters'].innerHTML.match(/<tr>/g)||[]).length,13);
console.log(JSON.stringify({raw_qpcr_audit:'44 wells, 21 mean-field discrepancies',M1_parameters_and_initials_unchanged:true,exact_fixed_dose_invariance:'passed',endpoint_counterexample:'same endpoint, different trajectories',response_requests_checked:checks,arbitrary_condition_prediction:'blocked',renderer_data_binding:'passed without browser',browser_interaction_QA:'not_completed'},null,2));
