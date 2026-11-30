/* Endpoint lookup and an explicit prediction gate. No interpolation is performed. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FibroResponseDomain=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function evaluate(request,registry){
 const reasons=[];
 const add=(code,message)=>reasons.push({code,message});
 if(!request||!registry||!['observation','prediction'].includes(request.kind))add('INVALID_REQUEST','请选择真实观测查询或预测支持检查。');
 if(!request||typeof request.dose_ng_ml!=='number'||!Number.isFinite(request.dose_ng_ml)||request.dose_ng_ml<0||typeof request.time_h!=='number'||!Number.isFinite(request.time_h)||request.time_h<0)add('INVALID_CONDITION','浓度与时间必须是有限、非负数值。');
 const context=registry?.contexts?.find(c=>c.id===request?.context);
 if(!context)add('UNKNOWN_CULTURE','该培养背景没有可查询的匹配研究；不能自动迁移其他研究的响应。');
 if(request?.cell!=='MRC-5')add('CELL_OUT_OF_SCOPE','当前记录限于MRC-5；其他细胞的动力学尚未校准。');
 if(request?.kind==='prediction'){
   add('NO_CALIBRATED_TARGET_MODEL','MRC-5的9项动力学参数、4个初值和观测映射尚未识别。');
   add('NO_VALIDATED_PREDICTION_DOMAIN','目前没有通过独立生物学检验的连续响应预测范围。');
 }else if(context){
   if(request.time_h!==context.time_h)add(request.time_h===0?'INITIAL_STATE_UNMEASURED':'UNMEASURED_TIME',request.time_h===0?'没有本研究刺激前0 h测量；终点对照不能代替初值。':'该研究没有所选时间的匹配数值观测。');
   if(context.control_harvest_time_unverified&&request.dose_ng_ml===0)add('CONTROL_HARVEST_TIME_UNVERIFIED','原表提供了未刺激对照均值，但没有单独核实对照采样时刻；不将其标为48 h实测值。可在研究复核表查看该参考组。');
   else if(!context.observed_doses_ng_ml.includes(request.dose_ng_ml))add('UNMEASURED_DOSE','该研究没有所选浓度的可用观测；不对剂量作插值。');
 }
 if(reasons.length)return{status:'blocked',result_type:'unsupported_request',request,prediction:null,biologically_validated:false,can_replace_wet_experiment:false,reasons};
 const group=request.dose_ng_ml===0?'control':'tgf';
 return{status:'observed',result_type:'published_endpoint_observation',request,prediction:null,biologically_validated:false,can_replace_wet_experiment:false,dataset:context.id,group,time_h:context.time_h,dose_ng_ml:request.dose_ng_ml,culture:context.culture,unit:'组内 mean(log2(CPM+1))',n:context.n_per_group,values:context.genes.map(g=>({gene:g.gene,mean:g[group+'_mean']})),limitations:context.limitations,source_url:context.source_url};
}
return{evaluate};
});
