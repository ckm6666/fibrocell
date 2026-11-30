'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto');
const R=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(R,p),'utf8'),D=JSON.parse(read('source-data/rna/states.json')),E=require('../dist/assets/rna-engine.js');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
assert.equal(hash(read('source-data/rna/analysis_plan.json')),D.source.plan_sha256);
assert.equal(D.samples.length,6);assert.equal(D.sample_mapping.length,21);assert.equal(new Set(D.sample_mapping.map(s=>s.matrix_sample)).size,21);
assert.equal(D.observations.length,66);assert.equal(D.genes.length,11);assert.equal(D.sample_mapping.filter(s=>s.selected).length,6);
for(const s of D.samples){const m=D.sample_mapping.find(m=>m.gsm===s.gsm);assert(m.selected);assert.equal(m.title,s.title);assert.equal(m.matrix_sample,s.matrix_sample);}
assert.equal(D.quality.all_missing_gene_rows,540);assert.equal(D.quality.missing_imputed,false);assert.equal(D.quality.fractional_RSEM_count_cells,29044);assert.equal(D.quality.differential_p_values_computed,false);
assert.equal(D.context.matches_growth_profile,false);assert.equal(D.context.fbs_percent_submitted,5);assert.equal(D.context.fbs_percent_article_general_method,10);assert.equal(D.context.co2_percent_submitted,null);
let checked=0;
for(const state of ['young','replicative_senescent'])for(const scale of ['TPM','log2_TPM1'])for(const gene of D.genes){
 const q={kind:'observed_state',state,scale,gene:gene.gene},out=E.query(q,D),rows=D.observations.filter(r=>r.gene===gene.gene&&r.group===state);
 assert.equal(out.status,'observed');assert.equal(out.values.length,1);assert.equal(out.values[0].n,3);assert.equal(rows.length,3);
 for(const r of rows){assert(Number.isFinite(r.TPM));assert(Math.abs(r.log2_TPM1-Math.log2(r.TPM+1))<1e-12);assert(D.samples.some(s=>s.gsm===r.gsm&&s.matrix_sample===r.sample&&s.group===r.group));}
 assert.equal(out.values[0].observations.length,3);assert.equal(new Set(out.values[0].observations.map(o=>o.gsm)).size,3);
 assert(Math.abs(out.values[0].mean-rows.reduce((a,r)=>a+r[scale],0)/3)<1e-12);
 assert.equal(out.prediction,null);assert.equal(out.transcription_rate,null);assert.equal(out.degradation_rate,null);assert.equal(out.absolute_RNA_copies,null);assert.equal(out.apoptosis_fraction,null);assert.equal(out.can_replace_wet_experiment,false);checked++;
}
for(const g of D.genes)assert(Math.abs(g.delta_mean_log2_TPM1-(g.groups.replicative_senescent.mean_log2_TPM1-g.groups.young.mean_log2_TPM1))<1e-12);
const base={kind:'observed_state',state:'young',scale:'TPM'};
assert.equal(E.query(base,D).values.length,11);
for(const q of [null,{}, {...base,kind:'predict'}, {...base,state:'apoptotic'}, {...base,gene:'unverified'}, {...base,scale:'RNA_copies'}, {...base,intervention:'TGF'}, ...['time_h','elapsed_days','pdl','temperature_c','o2_percent','co2_percent','fbs_percent','dose_ng_ml'].map(k=>({...base,[k]:0}))]){
 const r=E.query(q,D);assert.equal(r.status,'unsupported');assert.equal(r.RNA,null);assert.equal(r.prediction,null);assert.equal(r.apoptosis_fraction,null);assert.equal(r.can_replace_wet_experiment,false);checked++;
}
for(const row of D.heatmap.row_z){assert(Math.abs(row.reduce((a,b)=>a+b,0))<1e-10);assert(Math.abs(row.reduce((a,b)=>a+b*b,0)/5-1)<1e-10);}
assert.equal(D.pca.samples.length,6);assert.equal(D.pca.selected_genes.length,500);assert.equal(D.pca.complete_features,18974);assert(Math.abs(D.pca.explained_variance_ratio.reduce((a,b)=>a+b,0)-1)<1e-10);
for(const key of ['supports_time_prediction','supports_environment_prediction','supports_apoptosis','supports_absolute_RNA','M1_kinetic_parameters_fitted'])assert.equal(D[key],false);
const target=JSON.parse(read('source-data/cell-model/target_profile.json'));assert(Object.values(target.parameters).every(x=>x===null));assert(Object.values(target.initial).every(x=>x===null));
const html=read('dist/index.html'),nodes={};for(const m of html.matchAll(/\bid="([^"]+)"/g)){assert(!nodes[m[1]],'duplicate id '+m[1]);nodes[m[1]]={value:'',innerHTML:'',textContent:'',handlers:{},addEventListener(event,fn){this.handlers[event]=fn;}};}
nodes['rna-state'].value='young';nodes['rna-gene'].value='SIRT3';nodes['rna-scale'].value='log2_TPM1';
const c={window:{FibroRNAStates:E},document:{getElementById:id=>{assert(nodes[id],id);return nodes[id];}}};
vm.runInNewContext(read('dist/assets/rna-data.js'),c);assert.equal(JSON.stringify(c.window.FibroRNAStateData),JSON.stringify(D));vm.runInNewContext(read('dist/assets/rna-workbench.js'),c);c.window.FibroRNAUI.mount();
assert.equal((nodes['rna-current-samples'].innerHTML.match(/<tr>/g)||[]).length,3);assert.equal((nodes['rna-summary-table'].innerHTML.match(/<tr>/g)||[]).length,11);assert.equal((nodes['rna-mapping'].innerHTML.match(/<tr>/g)||[]).length,21);assert.equal((nodes['rna-gene-plot'].innerHTML.match(/<circle /g)||[]).length,6);
assert(nodes['rna-current'].innerHTML.includes(D.genes[0].groups.young.mean_log2_TPM1.toFixed(3)));nodes['rna-state'].value='replicative_senescent';nodes['rna-state'].handlers.change();assert(nodes['rna-current'].innerHTML.includes(D.genes[0].groups.replicative_senescent.mean_log2_TPM1.toFixed(3)));assert(nodes['rna-current-samples'].innerHTML.includes('GSM8180584'));assert(!nodes['rna-current-samples'].innerHTML.includes('GSM8180575'));
nodes['rna-scale'].value='TPM';nodes['rna-scale'].handlers.change();assert(nodes['rna-current'].innerHTML.includes(D.genes[0].groups.replicative_senescent.mean_TPM.toFixed(3)));
assert(nodes['rna-pca-caption'].textContent.includes('不是分类准确率'));
console.log(JSON.stringify({RNA_queries_checked:checked,selected_samples:6,observations_verified:66,sample_mapping_records:21,unsupported_time_environment_intervention:'rejected',M1_parameters_unchanged:true,renderer_binding:'passed without browser',browser_QA:'not_completed'},null,2));
