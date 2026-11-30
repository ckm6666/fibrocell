'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist');
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(dist,'assets/data.js'),'utf8'),context);
const D=JSON.parse(JSON.stringify(context.window.FibroCellData));
const Core=require(path.join(dist,'assets/core.js'));
assert.equal(D.expression.length,30);assert.equal(D.samples.length,6);assert.equal(D.genes.length,5);assert.equal(Object.keys(D.models).length,9);
let checkedPredictions=0,checkedContributions=0;
for(const s of D.samples){
  for(const [scheme,expected] of Object.entries(s.held_out_predictions)){
    const model=D.models[expected.fold_id];assert(model);
    assert(!model.training_sample_ids.includes(s.sample_id));assert(model.test_sample_ids.includes(s.sample_id));
    assert(model.test_sample_ids.every(id=>!model.training_sample_ids.includes(id)));
    const out=Core.predict(s.features_log2_cpm1,model);
    assert(Math.abs(out.score-expected.score_tgf)<1e-10);
    assert.equal(out.label,s.true_label_text==='对照组'?0:1);
    if(scheme==='leave_one_out')for(const part of out.parts){assert(Math.abs(part.contribution-s.loo_logit_contributions[part.gene])<1e-10);checkedContributions++;}
    checkedPredictions++;
  }
}
const expectedDelta={SIRT3:-.920689,SIRT6:-.184114,SIRT7:-.335134,ACTA2:3.781299,COL1A1:1.396741};
for(const g of D.feature_order){
  const s=Core.summarize(D.expression,g);assert(Math.abs(s.delta-expectedDelta[g])<1e-6);
  const rows=D.expression.filter(r=>r.gene===g);assert.equal(rows.length,6);
  for(const r of rows){assert(Math.abs(r.cpm-r.raw_count/r.library_total_counts*1e6)<1e-8);assert(Math.abs(r.log2_cpm1-Math.log2(r.cpm+1))<1e-10);}
}
assert.throws(()=>Core.predict({...D.samples[0].features_log2_cpm1,SIRT3:NaN},D.models.leave_one_out_01));
const csv=Core.csv([{a:'含,逗号',b:'带"引号'}],['a','b']);assert(csv.startsWith('\uFEFF'));assert(csv.includes('"带""引号"'));
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
for(const file of ['assets/data.js','assets/core.js','assets/app.js','assets/styles.css','assets/icon.svg','assets/fibroblast-illustration.png','cell-diagram.svg'])assert(fs.existsSync(path.join(dist,file)));
assert(/name="time" value="48" disabled/.test(html));
assert(!/https?:\/\/[^"']+\.js/.test(html));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
for(const source of ['source-data/expression.json','source-data/genes.json','source-data/samples.json','source-data/heldout_models.json'])assert(fs.existsSync(path.join(root,source)));
for(const file of ['expression.xlsx','ai-validation.xlsx','experiment-card.pdf','gene-cards.pdf','model-card.json','expression-long.csv'])assert(fs.statSync(path.join(dist,'downloads',file)).size>100);
const png=fs.readFileSync(path.join(dist,'assets/fibroblast-illustration.png'));assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),1933);assert.equal(png.readUInt32BE(20),814);
const anatomy=html;
for(const key of ['membrane','nucleus','nucleolus','mitochondria'])assert.equal([...anatomy.matchAll(new RegExp('data-structure="'+key+'"','g'))].length,2);
const result={cell_illustration_dimensions:[1933,814],interactive_structure_pairs_checked:4,expression_observations_checked:30,held_out_predictions_checked:checkedPredictions,
  loo_contributions_checked:checkedContributions,summary_genes_checked:5,invalid_feature_rejected:true,
  csv_escaping_checked:true,html_ids_unique:true,all_downloads_present:true,time48_disabled:true,
  browser_qa:'not_completed_preview_relay_unavailable'};
console.log(JSON.stringify(result,null,2));
