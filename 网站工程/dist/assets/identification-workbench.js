(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
 const D=root.FibroCellIdentification;if(!D)return;const A=D.audit;
 document.getElementById('identification-audit-metrics').innerHTML=[['已登记公开证据',A.registered_evidence_count+' 项','含原有候选；不等于全部通过质控'],['本轮取得原始Excel',A.new_excel_files+' 份','MRC-5 · 原始补充材料已保存'],['M1参数 / 初值已识别','0 / 0','9项参数与4个初值仍未确定']].map(([name,value,note])=>`<article class="identification-metric"><span>${esc(name)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></article>`).join('');
 document.getElementById('identification-endpoints').innerHTML=A.direct_endpoint_coverage.map(x=>`<tr><td><a href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${esc(x.dataset)}" target="_blank" rel="noopener noreferrer">${esc(x.dataset)}</a></td><td>${x.dose_ng_ml} ng/mL · ${x.time_h} h<small>${x.n_control}对照 / ${x.n_tgf}刺激</small></td><td>${esc(x.culture)}</td><td>${esc(x.use)}<small>没有刺激前0 h测量</small></td></tr>`).join('');
 document.getElementById('identification-quality').innerHTML=A.findings.map(x=>`<article class="identification-finding"><span>${esc(x.id)}</span><div><h3>${esc(x.finding)}</h3><p>${esc(x.interpretation)}</p></div></article>`).join('');
 document.getElementById('identification-catalog').innerHTML=A.datasets.map(x=>`<tr><td><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.dataset)}</a><small>${esc(x.cell)}</small></td><td>${esc(x.conditions)}</td><td>${esc(x.role)}</td><td>${esc(x.decision)}</td></tr>`).join('');
 const I=D.identifiability;if(!I)return;
 document.getElementById('identification-parameters').innerHTML=I.parameters.map(x=>`<tr><td><code>${esc(x.id)}</code></td><td>${x.status==='fixed_dose_structural_confounding'?'固定剂量结构混杂':'当前观测不足'}<small>未识别 · 数值留空</small></td><td>${esc(x.reason)}</td><td>${esc(x.required)}</td></tr>`).join('');
 document.getElementById('identification-requirements').innerHTML=I.next_public_data_criteria.map(x=>`<li>${esc(x)}</li>`).join('');
 const form=document.getElementById('response-domain-form'),output=document.getElementById('response-domain-result'),save=document.getElementById('response-domain-export');let last=null;
 function clear(){last=null;save.disabled=true;output.innerHTML='<p>选择已测条件可查询真实组均值；选择预测检查可查看目前缺少的依据。</p>';}
 form.addEventListener('input',clear);
 form.addEventListener('submit',event=>{
  event.preventDefault();last=root.FibroResponseDomain.evaluate({kind:document.getElementById('response-kind').value,cell:document.getElementById('response-cell').value,context:document.getElementById('response-context').value,dose_ng_ml:Number(document.getElementById('response-dose').value),time_h:Number(document.getElementById('response-time').value)},D.registry);
  if(last.status==='observed')output.innerHTML=`<div class="domain-verdict"><span class="label purple">真实终点观测</span><h3>${esc(last.dataset)} · ${last.group==='control'?'对照组':'TGF组'}</h3><p>${last.dose_ng_ml} ng/mL · ${last.time_h} h · 每组n=${last.n}。单位：${esc(last.unit)}。</p></div><div class="table-wrap"><table><thead><tr><th>基因</th><th>组内均值</th></tr></thead><tbody>${last.values.map(x=>`<tr><td>${esc(x.gene)}</td><td>${x.mean.toFixed(4)}</td></tr>`).join('')}</tbody></table></div><p class="note">${last.limitations.map(esc).join(' ')}</p>`;
  else output.innerHTML=`<div class="domain-verdict"><span class="label purple">当前不支持该请求</span><h3>没有足够依据输出响应数值</h3><ul>${last.reasons.map(x=>`<li>${esc(x.message)}</li>`).join('')}</ul><p class="note">不生成补齐值或随机曲线。完整检查结果可导出。</p></div>`;
  save.disabled=false;
 });
 save.addEventListener('click',()=>{if(!last)return;const url=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='FibroCell_响应依据检查_'+(last.status==='observed'?'真实终点':'尚不支持')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});clear();
}
root.FibroCellIdentificationUI={mount};
})(window);
