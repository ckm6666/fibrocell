'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto');
const R=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(R,p),'utf8'),D=JSON.parse(read('source-data/apoptosis/assay.json')),E=require('../dist/assets/apoptosis-engine.js');
assert.equal(crypto.createHash('sha256').update(read('source-data/apoptosis/analysis_plan.json')).digest('hex'),D.source.plan_sha256);
assert.equal(D.observations.length,306);assert.equal(D.summary.length,102);assert.equal(D.conditions.length,6);assert.equal(D.times_h.length,17);assert.equal(D.column_catalog.length,34);
const base={kind:'observed_assay',context:'MYC_paper_Fig1E',background:'MYC',medium:'GLN_MINUS',time_h:0};let queries=0;
for(const condition of D.conditions)for(const t of D.times_h){
 const r=E.query({...base,background:condition.background,medium:condition.medium,time_h:t},D),obs=D.observations.filter(o=>o.condition===condition.id&&o.time_h===t);
 assert.equal(r.status,'source_observed');assert.equal(obs.length,3);assert.equal(r.observations.length,3);assert.equal(r.n_source_columns,3);assert.equal(r.source_label,condition.source_label);
 assert(Math.abs(r.activity_source_value-obs.reduce((a,b)=>a+b.value,0)/3)<1e-12);
 const sd=Math.sqrt(obs.reduce((a,b)=>a+(b.value-r.activity_source_value)**2,0)/2);assert(Math.abs(r.source_sd-sd)<1e-12);
 for(const f of ['survival_fraction','apoptosis_cell_fraction','death_hazard_per_hour','RNA','DNA'])assert.equal(r[f],null);
 assert.equal(r.can_replace_wet_experiment,false);assert.equal(r.independently_validated_prediction,false);queries++;
}
for(const q of [null,{}, {...base,context:'native_MRC5'}, {...base,background:'untreated'}, {...base,medium:'0.5mM'}, ...[-1,1.5,50,NaN,'3',Infinity].map(time_h=>({...base,time_h})), ...['temperature_c','o2_percent','co2_percent','glutamine_mM','fbs_percent','extra_stimulus','dose_ng_ml','SIRT3'].map(k=>({...base,[k]:0}))]){
 const r=E.query(q,D);assert.equal(r.status,'unsupported');assert.equal(r.activity_source_value,null);assert.equal(r.survival_fraction,null);assert.equal(r.apoptosis_cell_fraction,null);queries++;
}
const falling=D.summary.filter(r=>r.condition==='myc_gln_minus');assert(falling.some((r,i)=>i>0&&r.mean<falling[i-1].mean),'Do not monotonize the observed image signal');
for(const k of ['temperature_c','o2_percent','co2_percent','baseline_glutamine_mM','assay_fcs_percent_confirmed'])assert.equal(D.context[k],null);assert.equal(D.context.links_to_previous_growth_or_RNA,false);
for(const f of ['supports_arbitrary_time','supports_arbitrary_concentration','supports_environment_prediction','supports_native_MRC5_survival','supports_cell_fate_probability','M1_parameters_fitted'])assert.equal(D[f],false);
const target=JSON.parse(read('source-data/cell-model/target_profile.json'));assert(Object.values(target.parameters).every(x=>x===null));assert(Object.values(target.initial).every(x=>x===null));
const html=read('dist/index.html'),nodes={};for(const m of html.matchAll(/\bid="([^"]+)"/g)){assert(!nodes[m[1]],m[1]);nodes[m[1]]={value:'',innerHTML:'',textContent:'',handlers:{},attrs:{},disabled:false,addEventListener(k,fn){this.handlers[k]=fn;},setAttribute(k,v){this.attrs[k]=v;},scrollIntoView(){},focus(){}};}
for(const [id,v] of Object.entries({'apop-background':'MYC','apop-medium':'GLN_MINUS','apop-time':'0'}))nodes[id].value=v;
const timers=new Map(),events={},docEvents={};let nextTimer=0;
const c={window:{FibroApoptosisAssay:E,addEventListener(k,fn){events[k]=fn;}},document:{getElementById:id=>{assert(nodes[id],id);return nodes[id];},addEventListener(k,fn){docEvents[k]=fn;},hidden:false},setInterval(fn){timers.set(++nextTimer,fn);return nextTimer;},clearInterval(id){timers.delete(id);},location:{hash:'#culture'}};
vm.runInNewContext(read('dist/assets/apoptosis-data.js'),c);assert.equal(JSON.stringify(c.window.FibroApoptosisData),JSON.stringify(D));vm.runInNewContext(read('dist/assets/apoptosis-workbench.js'),c);c.window.FibroApoptosisUI.mount();
assert.equal((nodes['apop-values'].innerHTML.match(/<tr>/g)||[]).length,3);assert.equal((nodes['apop-comparison'].innerHTML.match(/<tr>/g)||[]).length,6);assert(nodes['apop-values'].innerHTML.includes('Q35'));
nodes['apop-time'].value='9';nodes['apop-time'].handlers.input();assert(nodes['apop-result'].innerHTML.includes(E.query({...base,time_h:9},D).activity_source_value.toFixed(4)));assert(nodes['apop-values'].innerHTML.includes('Q38'));
nodes['apop-background'].value='VEC';nodes['apop-background'].handlers.change();assert(nodes['apop-values'].innerHTML.includes('N38'));assert(!nodes['apop-values'].innerHTML.includes('Q38'));
nodes['apop-time'].value='1.5';nodes['apop-time'].handlers.input();assert.equal(nodes['apop-plot'].innerHTML,'');assert.equal(nodes['apop-values'].innerHTML,'');assert.equal(nodes['apop-export'].disabled,true);
nodes['apop-time'].value='45';nodes['apop-time'].handlers.input();nodes['apop-play'].handlers.click();assert.equal(timers.size,1);[...timers.values()][0]();assert.equal(Number(nodes['apop-time'].value),48);assert.equal(timers.size,0);assert.equal(nodes['apop-play'].attrs['aria-pressed'],'false');
nodes['apop-play'].handlers.click();assert.equal(Number(nodes['apop-time'].value),0);assert.equal(timers.size,1);c.location.hash='#rna';events.hashchange();assert.equal(timers.size,0);nodes['apop-jump'].handlers.click();
console.log(JSON.stringify({assay_queries_checked:queries,observations:306,group_time_combinations:102,unsupported_time_concentration_and_background:'rejected',observed_signal_decreases_preserved:true,M1_parameters_unchanged:true,UI_state_switch_and_replay_pause:'passed without browser',browser_QA:'not_completed'},null,2));
