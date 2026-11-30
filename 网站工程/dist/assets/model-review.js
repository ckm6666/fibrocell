(function(root){
'use strict';
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const signed=v=>(v>=0?'+':'')+v.toFixed(4);
function mount(){
 const D=root.FibroCellReviewData;if(!D)return;
 const metrics=(r,policy)=>Object.fromEntries(r.metrics.filter(m=>!policy||m.policy===policy).map(m=>[m.method,m]));
 const A=D.endpoint48h,B=D.matched24h,am=metrics(A,'all_supplied_rows'),bm=metrics(B);
 document.getElementById('review-baseline-cards').innerHTML=[
  {title:'同条件24 h · 独立复核',dataset:'GSE298860',time:'MRC-5 · 10 ng/mL · 24 h',ms:bm,status:'固定效应优于零响应',kind:'matched',text:'五基因均值方向一致，幅度仍有差异。此研究是在48 h检验后选择的探索性跟进。'},
  {title:'跨研究48 h · 外推检验',dataset:'GSE225159',time:'MRC-5 · 10 ng/mL · 48 h',ms:am,status:'固定效应劣于零响应',kind:'failed',text:'不能原样沿用24 h的定量效应。时间与研究背景混杂；原始比对参考仍待核实。'}
 ].map(x=>`<article class="baseline-card ${x.kind}"><span class="eyebrow">${e(x.title)}</span><h3><a href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${x.dataset}" target="_blank" rel="noopener noreferrer">${x.dataset}</a></h3><p>${e(x.time)}</p><div class="baseline-metric"><div><small>沿用24 h效应 · MAE</small><strong>${x.ms.carry_24h_effect.MAE.toFixed(3)}</strong></div><div><small>零响应参考 · MAE</small><strong>${x.ms.no_response.MAE.toFixed(3)}</strong></div></div><b class="baseline-verdict">${e(x.status)}</b><p>${e(x.text)}</p></article>`).join('');
 const a=Object.fromEntries(A.primary_results.map(x=>[x.gene,x])),b=Object.fromEntries(B.primary_results.map(x=>[x.gene,x]));
 document.getElementById('review-gene-table').innerHTML=['SIRT3','SIRT6','SIRT7','ACTA2','COL1A1'].map(g=>`<tr><td><strong>${g}</strong><small>${['ACTA2','COL1A1'].includes(g)?'主要读出':'次要观测'}</small></td><td>${signed(a[g].carry_24h_prediction)}</td><td>${signed(b[g].observed_delta_24h)}</td><td>${signed(a[g].observed_delta_48h)}</td></tr>`).join('');
 document.getElementById('review-metric-table').innerHTML=[['独立24 h',bm],['独立48 h',am]].flatMap(([name,ms])=>Object.entries(ms).map(([key,m])=>`<tr><td>${name}</td><td>${key==='carry_24h_effect'?'沿用24 h效应':'零响应'}</td><td>${m.MAE.toFixed(6)}</td><td>${m.RMSE.toFixed(6)}</td></tr>`)).join('');
 document.getElementById('review-catalog-table').innerHTML=D.dataset_catalog.map(x=>`<tr><td><a href="${e(x.url)}" target="_blank" rel="noopener noreferrer">${e(x.dataset)}</a></td><td>${e(x.cell)}<small>${e(x.conditions)}</small></td><td>${e(x.role)}</td><td>${e(x.decision)}</td></tr>`).join('');
}
root.FibroCellReview={mount};
})(window);
