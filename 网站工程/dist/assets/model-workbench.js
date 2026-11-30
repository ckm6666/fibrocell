(function(root){
'use strict';
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let record=null;
function chart(rows,keys,title,unit){
 const colors=['#166c68','#9b6aaf'],w=600,h=245,p={l:54,r:20,t:26,b:40},max=Math.max(...rows.flatMap(r=>keys.map(k=>r[k])))*1.13||1,x=t=>p.l+t/48*(w-p.l-p.r),y=v=>h-p.b-v/max*(h-p.t-p.b);
 let marks='';for(let n=0;n<=4;n++){const v=max*n/4;marks+=`<line x1="${p.l}" x2="${w-p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e2eae4"/><text x="${p.l-9}" y="${y(v)+4}" text-anchor="end" font-size="12" fill="#647b6f">${v.toFixed(1)}</text>`;}
 for(const t of [0,12,24,36,48])marks+=`<text x="${x(t)}" y="${h-16}" text-anchor="middle" font-size="12" fill="#647b6f">${t} h</text>`;
 keys.forEach((k,i)=>{marks+=`<path d="${rows.map((r,j)=>(j?'L':'M')+x(r.time_h).toFixed(2)+' '+y(r[k]).toFixed(2)).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="2.4"/>`;});
 return `<div class="dynamics-chart"><h3>${e(title)}</h3><p>${e(unit)} · 人为软件检查参数</p><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${e(title)}，软件检查曲线，不是MRC-5预测" xmlns="http://www.w3.org/2000/svg">${marks}</svg><div class="curve-legend">${keys.map((k,i)=>`<span><i style="background:${colors[i]}"></i>${e(k)}</span>`).join('')}</div></div>`;
}
function mount(){
 const D=root.FibroCellModelData;if(!D)return;const P=root.FibroCellReviewData;const byId=Object.fromEntries(D.sources.map(s=>[s.source_id,{...s,...P?.current_source_overrides?.[s.source_id]}]));
 function links(ids){return ids.split(';').map(id=>byId[id]?`<a href="${e(byId[id].url)}" target="_blank" rel="noopener noreferrer">${e(id)}</a>`:e(id)).join(' · ');}
 const contextNames={MRC5_direct_endpoint:'MRC-5直接终点观测',MRC5_direct_endpoint_and_other_context:'MRC-5与其他细胞背景',other_context_prior:'其他细胞背景先验',hypothesis:'工作假设',other_human_lung_cell_IMR90:'IMR-90干预先验',other_human_lung_cell_HFL1:'HFL1干预先验',adult_primary_human_lung_fibroblasts:'成人原代肺成纤维细胞',cancer_and_other_cell_prior:'癌细胞等背景先验',structural_definition:'基因产物对应定义'};
 const directions={increase:'均值升高',lower_mean:'均值较低',context_dependent:'依赖细胞背景',activation:'激活假设',inhibitory_effect:'抑制效应',protective_effect:'保护效应',lower_total_expression:'总表达降低',repression:'转录抑制',translation:'翻译关系',contributes_to_synthesis:'参与合成',secretion_and_deposition:'分泌与沉积（假设）'};
 const role={input:'外部输入',dynamic:'动态状态',observed_only:'观测指标',deferred:'待扩展',context:'背景记录'};
 document.getElementById('model-state-table').innerHTML=D.states.map(s=>`<tr><td><strong>${e(s.name_zh)}</strong><small>${e(s.variable_id)}</small></td><td>${role[s.role]||e(s.role)}</td><td>${e(s.unit)}</td><td>${e(s.current_status)}</td><td>${links(s.source_ids)}</td></tr>`).join('');
 document.getElementById('model-edge-table').innerHTML=D.edges.map(s=>`<tr><td>${e(s.source_node)}<br><span class="edge-to">作用关系</span><br>${e(s.target_node)}</td><td>${e(directions[s.direction]||s.direction)}</td><td>${e(contextNames[s.evidence_context]||s.evidence_context)}</td><td>${e(s.interpretation_limit)}</td><td>${links(s.source_ids)}</td></tr>`).join('');
 document.getElementById('model-parameter-table').innerHTML=D.parameter_gaps.map(s=>`<tr><td><strong>${e(s.parameter_id)}</strong><small>${e(s.name_zh)}</small></td><td>${e(s.unit)}</td><td><span class="status-pending">${s.parameter_source==='initial_state_unmeasured'?'初值待测':'参数待识别'}</span></td><td>${e(s.required_evidence)}</td></tr>`).join('');
 const datasetCounts={};D.samples.forEach(x=>datasetCounts[x.dataset]=(datasetCounts[x.dataset]||0)+1);
 const order=['D01','D07','D02','D03','D04','D05','D06','D08'];
 document.getElementById('model-dataset-cards').innerHTML=order.map(id=>{const s=byId[id],dataset=s.title.split('：')[0],kind=id==='D01'?'现有终点':id==='D07'?'条件性探索检验已完成':'背景与候选资料';return `<article class="dataset-card ${id==='D07'?'needs-review':''}"><div><a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(dataset)}</a><span>${e(kind)}</span></div><h3>${e(s.cell_context)}</h3><p>${e(s.evidence_scope)}</p><small>${datasetCounts[dataset]||0}个样本 / 文库已登记</small><details><summary>适用范围与缺口</summary><p>${e(s.limit)}</p></details></article>`;}).join('');
 document.getElementById('model-quality-list').innerHTML=D.quality_findings.map(original=>{const q={...original,...P?.current_quality_overrides?.[original.id]};return `<div class="quality-item"><strong>${e(q.dataset)}</strong><p>${e(q.finding)}</p><small>${e(q.remedy)}</small></div>`;}).join('');
 document.getElementById('model-equations').innerHTML=Object.entries(D.spec.equations).map(([k,v])=>`<div><span>${e(k)}</span><code>d${e(k)}/dt = ${e(v)}</code></div>`).join('');
 document.getElementById('model-software-parameters').innerHTML=Object.entries(D.software_profile.parameters).map(([k,v])=>`<span><b>${e(k)}</b> ${v}</span>`).join('');
 const button=document.getElementById('run-model-check'),output=document.getElementById('model-check-results'),exportButton=document.getElementById('export-model-check'),scenario=document.getElementById('model-check-scenario');
 function clear(){record=null;exportButton.disabled=true;output.innerHTML='<div class="model-check-empty"><strong>方程已实现，生物学参数尚待识别。</strong><p>可运行一组明确标注的人为参数，检查刺激传递与撤除时的数值行为。</p></div>';}
 scenario.addEventListener('change',clear);
 button.addEventListener('click',()=>{try{record=root.FibroCellDynamics.runSoftwareCheck(D.software_profile,{withdraw:scenario.value==='withdraw'?24:null});output.innerHTML=`<div class="check-result-banner"><strong>软件检查结果</strong><span>人为参数 · 非MRC-5实验预测</span></div><div class="dynamics-chart-grid">${chart(record.rows,['R_active','S_active'],'信号状态','归一化有效活性')}${chart(record.rows,['M_ACTA2','M_COL1A1'],'转录状态','相对设定基线的模型状态')}</div><p class="note muted">${scenario.value==='withdraw'?'24 h起将外部输入设为0。':'全程保持指定输入。'}初值与速率均为软件检查数值；此处状态不对应CPM、qPCR、蛋白或胶原沉积。</p>`;exportButton.disabled=false;}catch(err){clear();output.textContent=err.message;}});
 exportButton.addEventListener('click',()=>{if(!record)return;const blob=new Blob([JSON.stringify(record,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='FibroCell_软件检查_非生物学预测.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});clear();
}
root.FibroCellWorkbench={mount};
})(window);
