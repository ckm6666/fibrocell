(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FibroRNAStates=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function query(q,D){
 const reasons=[];if(!q||q.kind!=='observed_state')reasons.push('本模块只提供已提交RNA状态观测，尚无动力学预测。');
 if(!['young','replicative_senescent'].includes(q?.state))reasons.push('该状态没有纳入本轮比较。');
 if(!['TPM','log2_TPM1'].includes(q?.scale))reasons.push('当前仅支持来源TPM与log2(TPM+1)。');
 if(q?.gene&&!D.genes.some(g=>g.gene===q.gene))reasons.push('该基因不在本轮已核验的11基因中。');
 for(const key of ['time_h','elapsed_days','pdl','temperature_c','o2_percent','co2_percent','fbs_percent','dose_ng_ml'])if(q&&Object.hasOwn(q,key))reasons.push('没有按'+key+'进行RNA插值或干预预测的证据。');
 if(q?.intervention&&q.intervention!=='none')reasons.push('本比较未估计额外干预下的RNA响应。');
 if(reasons.length)return{status:'unsupported',reasons,RNA:null,prediction:null,apoptosis_fraction:null,can_replace_wet_experiment:false};
 const genes=q.gene?D.genes.filter(g=>g.gene===q.gene):D.genes;
 return{status:'observed',result_type:'published_bulk_RNA_state',dataset:D.source.dataset,state:q.state,scale:q.scale,unit:q.scale==='TPM'?'TPM':'log2(TPM+1)',context:D.context,values:genes.map(g=>({gene:g.gene,gene_id:g.gene_id,n:3,mean:g.groups[q.state][q.scale==='TPM'?'mean_TPM':'mean_log2_TPM1'],observations:D.observations.filter(r=>r.gene===g.gene&&r.group===q.state).map(r=>({sample:r.sample,gsm:r.gsm,value:r[q.scale]}))})),prediction:null,transcription_rate:null,degradation_rate:null,absolute_RNA_copies:null,apoptosis_fraction:null,can_replace_wet_experiment:false};
}
return{query};
});
