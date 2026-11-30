(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FibroCultureEngine=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const settings=['temperature_c','co2_percent','o2_percent','fbs_percent'];
function evaluate(request,data){
 const P=data.profile,errors=[];
 for(const key of settings){if(typeof request[key]!=='number'||!Number.isFinite(request[key]))errors.push('培养条件数值无效：'+key);else if(request[key]!==P[key])errors.push('所选'+({temperature_c:'温度',co2_percent:'CO₂',o2_percent:'O₂',fbs_percent:'血清比例'}[key])+'不同于来源；该条件响应尚未校准。');}
 if(request.medium!==P.medium)errors.push('培养基不同于来源方案。');
 if(request.ph!==null&&request.ph!==undefined)errors.push('来源未提供可匹配的pH数值；不能据此推演改变pH后的进程。');
 if(typeof request.elapsed_days!=='number'||!Number.isFinite(request.elapsed_days)||request.elapsed_days<0||request.elapsed_days>P.source_day_end-P.source_day_start)errors.push('超出来源可用时间范围。');
 if(errors.length)return{status:'unsupported',reasons:errors,pdl:null,live_cell_count:null,apoptosis_fraction:null,can_replace_wet_experiment:false};
 const day=P.source_day_start+request.elapsed_days,points=data.points,exact=points.find(p=>p.source_day===day),knots=data.interpolation.knots,C=data.interpolation.coefficients;
 let i=0;while(i<knots.length-2&&day>=knots[i+1])i++;const dx=day-knots[i],pdl=exact?exact.pdl:((C[0][i]*dx+C[1][i])*dx+C[2][i])*dx+C[3][i];
 const speed=(points[i+1].pdl-points[i].pdl)/(points[i+1].source_day-points[i].source_day);
 return{status:exact?'observed':'interpolated',result_type:exact?'published_PDL_observation':'within_source_PCHIP_not_forecast',elapsed_days:request.elapsed_days,source_day:day,pdl,interval_net_pdl_per_day:speed,interval_start_day:points[i].source_day,interval_end_day:points[i+1].source_day,source_row:exact?.source_row??null,initial_observed_pdl:P.initial_pdl_observed,live_cell_count:null,apoptosis_fraction:null,DNA_damage:null,RNA:null,can_replace_wet_experiment:false,source:data.source.doi};
}
return{evaluate};
});
