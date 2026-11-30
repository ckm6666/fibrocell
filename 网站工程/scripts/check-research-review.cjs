'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),context={window:{}},els={};
for(const file of ['data.js','review-data.js'])vm.runInNewContext(fs.readFileSync(path.join(root,'dist/assets',file),'utf8'),context);
const D=JSON.parse(JSON.stringify(context.window.FibroCellReviewData)),original=context.window.FibroCellData;
assert.equal(D.version,'0.2');assert.equal(D.dataset_catalog.length,13);assert.equal(D.annotation.PAR_duplicate_groups,44);assert.equal(D.annotation.original_alignment_reference_verified,false);
for(const result of [D.endpoint48h,D.matched24h]){
 assert.equal(result.M1_parameters_fitted,false);assert.equal(result.M1_biological_validation_completed,false);assert.equal(result.can_replace_wet_experiment,false);
 for(const row of result.primary_results){const observed=result===D.endpoint48h?row.observed_delta_48h:row.observed_delta_24h;assert(Math.abs(row.carry_absolute_error-Math.abs(row.carry_24h_prediction-observed))<1e-12);
 const source=original.expression.filter(x=>x.gene===row.gene),delta=source.filter(x=>x.group==='tgf').reduce((s,x)=>s+x.log2_cpm1,0)/3-source.filter(x=>x.group==='control').reduce((s,x)=>s+x.log2_cpm1,0)/3;
 assert(Math.abs(row.carry_24h_prediction-delta)<1e-9);
 const prediction=context.window.FibroCellReviewData.endpoint48h.primary_results.find(x=>x.gene===row.gene).carry_24h_prediction;
 assert.equal(row.carry_24h_prediction,prediction);
 }
 const primary=result.primary_results.filter(r=>['ACTA2','COL1A1'].includes(r.gene));
 for(const metric of result.metrics){const key=metric.method==='carry_24h_effect'?'carry_absolute_error':'no_response_absolute_error';
 if(metric.policy&&metric.policy!=='all_supplied_rows')continue;
 assert(Math.abs(metric.MAE-primary.reduce((s,x)=>s+x[key],0)/2)<1e-12);assert(Math.abs(metric.RMSE-Math.sqrt(primary.reduce((s,x)=>s+x[key]**2,0)/2))<1e-12);}
}
const a=Object.fromEntries(D.endpoint48h.metrics.filter(x=>x.policy==='all_supplied_rows').map(x=>[x.method,x.MAE])),b=Object.fromEntries(D.matched24h.metrics.map(x=>[x.method,x.MAE]));assert(a.carry_24h_effect>a.no_response);assert(b.carry_24h_effect<b.no_response);
for(const [plan,hash] of [['endpoint_plan.json',D.endpoint48h.frozen_plan_sha256],['followup_plan.json',D.matched24h.frozen_plan_sha256],['mapping_clarification.json',D.matched24h.mapping_clarification_sha256]])assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'source-data/research-review',plan))).digest('hex'),hash);
context.document={getElementById(id){return els[id]??=( {innerHTML:''});}};vm.runInNewContext(fs.readFileSync(path.join(root,'dist/assets/model-review.js'),'utf8'),context);context.window.FibroCellReview.mount();
assert(els['review-baseline-cards'].innerHTML.includes('劣于零响应'));assert(els['review-baseline-cards'].innerHTML.includes('0.860'));assert(els['review-gene-table'].innerHTML.includes('+0.4757'));assert.equal((els['review-catalog-table'].innerHTML.match(/<tr>/g)||[]).length,13);
const html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');for(const id of Object.keys(els))assert(html.includes('id="'+id+'"'));
for(const file of ['model-review-v02.pdf','model-review-v02.xlsx','model-review-v02-source.zip','model-review-v02.json'])assert(fs.statSync(path.join(root,'dist/downloads',file)).size>100);
console.log(JSON.stringify({independent_baseline_gene_outcomes_checked:10,frozen_plan_hashes_checked:3,metric_recomputation:'passed',opposite_baseline_outcomes_disclosed:true,review_renderer_data_binding:'passed_without_browser',M1_biologically_validated:false},null,2));
