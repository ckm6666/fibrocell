(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FibroApoptosisAssay=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function query(q,D){
 const reasons=[];
 if(q?.kind!=='observed_assay'||q?.context!=='MYC_paper_Fig1E')reasons.push('仅支持原论文Figure1E的图像读出回放。');
 if(!['VEC','MYC'].includes(q?.background))reasons.push('没有该细胞背景的已接入观测。');
 if(!['DMEM','ALL','GLN_MINUS'].includes(q?.medium))reasons.push('仅有DMEM、ALL与撤除谷氨酰胺三种来源条件。');
 if(typeof q?.time_h!=='number'||!Number.isFinite(q.time_h)||!D.times_h.includes(q.time_h))reasons.push('仅支持0–48小时、每3小时一个原观测时点，不进行连续时间预测。');
 for(const key of Object.keys(q||{}))if(!['kind','context','background','medium','time_h'].includes(key))reasons.push('额外条件'+key+'没有本来源的响应依据。');
 if(reasons.length)return{status:'unsupported',reasons,activity_source_value:null,survival_fraction:null,apoptosis_cell_fraction:null,death_hazard_per_hour:null,RNA:null,DNA:null,can_replace_wet_experiment:false};
 const condition=D.conditions.find(c=>c.background===q.background&&c.medium===q.medium),summary=D.summary.find(r=>r.condition===condition.id&&r.time_h===q.time_h);
 return{status:'source_observed',result_type:'Caspase3_7_image_assay_observation',context:D.context,source:D.source,condition:condition.id,source_label:condition.source_label,time_h:q.time_h,activity_source_value:summary.mean,source_sd:summary.sd,n_source_columns:3,measurement:D.measurement,observations:D.observations.filter(r=>r.condition===condition.id&&r.time_h===q.time_h),survival_fraction:null,apoptosis_cell_fraction:null,death_hazard_per_hour:null,RNA:null,DNA:null,independently_validated_prediction:false,can_replace_wet_experiment:false};
}
return{query};
});
