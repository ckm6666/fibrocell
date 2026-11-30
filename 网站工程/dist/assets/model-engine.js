/* Numerical software check only. Equations ported from model/engine.py v0.1. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FibroCellDynamics=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const names=['K_L','k_r_on','k_r_off','k_s_on','k_s_off','d_acta2','a_acta2','d_col1a1','a_col1a1'],initialNames=['r0','s0','m_acta2_0','m_col1a1_0'];
function validate(profile){
 if(!profile||!profile.parameters||!profile.initial)throw new Error('缺少模型配置');
 const missing=[...names.filter(k=>profile.parameters[k]===null||profile.parameters[k]===undefined),...initialNames.filter(k=>profile.initial[k]===null||profile.initial[k]===undefined)];
 if(missing.length)throw new Error('目标细胞参数或初值未识别：'+missing.join('、'));
 if(profile.status!=='synthetic_software_check_only')throw new Error('当前仅允许明确标注的软件检查配置');
 names.forEach(k=>{const n=profile.parameters[k];if(typeof n!=='number'||!Number.isFinite(n)||(k.startsWith('a_')?n<0:n<=0))throw new Error('参数无效：'+k);});
 initialNames.forEach(k=>{const n=profile.initial[k];if(typeof n!=='number'||!Number.isFinite(n)||(k.startsWith('m_')?n<=0:n<0||n>1))throw new Error('初值无效：'+k);});
}
function derivatives(y,p,dose){const[r,s,a,c]=y;return[p.k_r_on*dose/(p.K_L+dose)*(1-r)-p.k_r_off*r,p.k_s_on*r*(1-s)-p.k_s_off*s,p.d_acta2*(1-a)+p.a_acta2*s,p.d_col1a1*(1-c)+p.a_col1a1*s];}
function runSoftwareCheck(profile,{dose=10,duration=48,withdraw=null,sampleStep=.25,integrationStep=.02}={}){
 validate(profile);if(![dose,duration,sampleStep,integrationStep].every(v=>typeof v==='number'&&Number.isFinite(v))||dose<0||duration<=0||duration>240||sampleStep<=0||integrationStep<=0||duration/sampleStep>10000||duration/integrationStep>100000)throw new Error('刺激或时间设置无效');
 if(withdraw!==null&&(!Number.isFinite(withdraw)||withdraw<=0||withdraw>=duration))throw new Error('撤除时间无效');
 const p=profile.parameters;let y=initialNames.map(k=>profile.initial[k]),t=0;const rows=[];
 const add=(base,k,h)=>base.map((v,i)=>v+k[i]*h);
 function row(time){return{time_h:time,R_active:y[0],S_active:y[1],M_ACTA2:y[2],M_COL1A1:y[3],result_type:'synthetic_software_check_only'};}
 rows.push(row(0));const sampleTimes=[];for(let n=1;n*sampleStep<duration-1e-10;n++)sampleTimes.push(n*sampleStep);sampleTimes.push(duration);
 for(const target of sampleTimes){
  while(t<target-1e-10){
   let h=Math.min(integrationStep,target-t);if(withdraw!==null&&t<withdraw-1e-10)h=Math.min(h,withdraw-t);
   const u=withdraw!==null&&t>=withdraw-1e-10?0:dose;
   const k1=derivatives(y,p,u),k2=derivatives(add(y,k1,h/2),p,u),k3=derivatives(add(y,k2,h/2),p,u),k4=derivatives(add(y,k3,h),p,u);
   y=y.map((v,i)=>v+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]));t+=h;
  }
  if(!y.every(Number.isFinite)||y[0]<-1e-8||y[0]>1+1e-8||y[1]<-1e-8||y[1]>1+1e-8||y[2]<0||y[3]<0)throw new Error('数值状态超出范围');
  rows.push(row(target));
 }
 return{result_type:'synthetic_software_check_only',biologically_validated:false,can_replace_wet_experiment:false,state_unit:'normalized_proxy_only',method:'RK4 with explicit input boundaries',dose_ng_ml:dose,duration_h:duration,withdraw_at_h:withdraw,parameters:profile.parameters,initial:profile.initial,rows};
}
return{validate,derivatives,runSoftwareCheck};
});
