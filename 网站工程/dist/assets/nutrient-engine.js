(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FibroNutrientEngine=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function evaluate(q,D){
 const reasons=[];if(q.time_h!==48)reasons.push('表2只提供48 h终点；不生成其他时刻的响应。');
 if(q.context!=='Table2_source_only')reasons.push('培养背景与表2不同；该模型不能迁移到上方传代记录或其他培养方案。');
 if(q.extra_stimulus!=='none')reasons.push('表2未校准额外TGF-β或其他干预的组合响应。');
 const x=D.factors.map(f=>{const v=q.factors?.[f.id];if(typeof v!=='number'||!Number.isFinite(v)||v<f.minimum||v>f.maximum)reasons.push(f.label+'超出数值范围或单位不匹配。');return(v-f.center)/f.scale;});
 if(reasons.length===0&&D.fit.hull_equations.some(e=>e.slice(0,5).reduce((v,a,i)=>v+a*x[i],e[5])>1e-8))reasons.push('各因子虽可能分别在范围内，组合仍超出原实验配方的覆盖范围；拒绝组合外推。');
 if(reasons.length)return{status:'unsupported',reasons,response:null,survival_fraction:null,apoptosis_fraction:null,can_replace_wet_experiment:false};
 const terms=[1,...x,...D.fit.pairs.map(([i,j])=>x[i]*x[j]),...x.map(v=>v*v)],fit=terms.reduce((v,a,i)=>v+a*D.fit.coefficients[i],0);
 const matches=D.rows.filter(r=>D.factors.every(f=>Math.abs(r.factors[f.id]-q.factors[f.id])<1e-10));
 return{status:matches.length?'source_observed':'source_math_approximation',result_type:'48h_WST8_related_Table2_response_not_survival',source_runs:matches.map(r=>r.run),source_values:matches.map(r=>r.response),source_mean:matches.length?matches.reduce((s,r)=>s+r.response,0)/matches.length:null,response:fit,unit:'论文表2的百分比标度；非存活比例',time_h:48,survival_fraction:null,apoptosis_fraction:null,RNA:null,DNA:null,independently_validated:false,can_replace_wet_experiment:false,qualification:'仅表内条件下的数学近似。培养基、试剂标签和归一化参考仍有待核实；不作为实际细胞存活预测。'};
}
return{evaluate};
});
