(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
 const D=root.FibroRNAStateData,E=root.FibroRNAStates;if(!D||!E)return;
 const $=id=>document.getElementById(id),state=$('rna-state'),gene=$('rna-gene'),scale=$('rna-scale');let record=null;
 gene.innerHTML=D.genes.map(g=>`<option value="${g.gene}">${g.gene}${g.role==='context'?' · 背景指标':''}</option>`).join('');
 function plot(g,unit,active){
   const W=650,H=315,p={l:65,r:24,t:30,b:60},vals=D.observations.filter(r=>r.gene===g).map(r=>r[unit]),max=Math.max(...vals)*1.1||1,y=v=>H-p.b-v/max*(H-p.t-p.b),colors=['#2e728e','#ae7546'];let marks='';
   for(let j=0;j<=4;j++){const v=max*j/4;marks+=`<line x1="${p.l}" x2="${W-p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e1e8ec"/><text x="${p.l-11}" y="${y(v)+4}" text-anchor="end" fill="#536777" font-size="13">${v.toFixed(unit==='TPM'&&max>100?0:1)}</text>`;}
   ['young','replicative_senescent'].forEach((s,i)=>{const x=210+i*265,rows=D.observations.filter(r=>r.gene===g&&r.group===s),mean=rows.reduce((a,r)=>a+r[unit],0)/3;marks+=rows.map((r,j)=>`<circle cx="${x+(j-1)*22}" cy="${y(r[unit])}" r="6" fill="${colors[i]}" opacity="${active===s?1:.55}"><title>${esc(r.sample)}：${r[unit].toFixed(4)}</title></circle>`).join('');marks+=`<line x1="${x-42}" x2="${x+42}" y1="${y(mean)}" y2="${y(mean)}" stroke="${colors[i]}" stroke-width="2.5"/><text x="${x}" y="${H-30}" text-anchor="middle" fill="#203748" font-size="14">${i?'复制性衰老':'增殖期 · PDL30'}</text>`;});
   return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${g}，两状态各3个提交样本的${unit==='TPM'?'TPM':'log2(TPM+1)'}，横线为组均值；非显著性检验。"><rect width="${W}" height="${H}" fill="white"/><text x="${p.l}" y="19" fill="#263c4a" font-size="14">${esc(g)} · ${unit==='TPM'?'TPM':'log2(TPM+1)'}</text>${marks}</svg>`;
 }
 function render(){
   record=E.query({kind:'observed_state',state:state.value,gene:gene.value,scale:scale.value},D);const v=record.values[0],name=state.value==='young'?'增殖期 · PDL30':'复制性衰老';
   $('rna-current').innerHTML=`<span class="label purple">已测RNA参考状态</span><h2>${name}</h2><div class="rna-current-value"><strong>${v.mean.toFixed(3)}</strong><span>${esc(v.gene)} · mean ${esc(record.unit)}</span></div><p>3个提交样本的组内均值；属于群体RNA观测，不代表单个细胞或分子活性。</p>`;
   $('rna-gene-plot').innerHTML=plot(gene.value,scale.value,state.value);
   $('rna-current-samples').innerHTML=v.observations.map(r=>`<tr><td><a href="https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=${r.gsm}" target="_blank" rel="noopener noreferrer">${esc(r.sample)}</a></td><td>${r.value.toFixed(4)}</td></tr>`).join('');
 }
 [state,gene,scale].forEach(el=>el.addEventListener('change',render));
 $('rna-export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='FibroCell_GSE262856_'+state.value+'_'+gene.value+'_RNA观测.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 $('rna-summary-table').innerHTML=D.genes.map(g=>`<tr><td><strong>${g.gene}</strong><small>${g.role==='primary'?'原项目关注基因':'状态背景指标'}</small></td><td>${g.groups.young.mean_log2_TPM1.toFixed(4)}</td><td>${g.groups.replicative_senescent.mean_log2_TPM1.toFixed(4)}</td><td>${g.delta_mean_log2_TPM1>=0?'+':''}${g.delta_mean_log2_TPM1.toFixed(4)}</td></tr>`).join('');
 $('rna-findings').innerHTML=D.findings.map(f=>`<article class="identification-finding"><span>${f.id}</span><div><h3>${esc(f.title)}</h3><p>${esc(f.detail)}</p></div></article>`).join('');
 $('rna-mapping').innerHTML=D.sample_mapping.map(s=>`<tr><td>${esc(s.gsm)}</td><td>${esc(s.title)}</td><td>${esc(s.matrix_sample)}</td><td>${s.selected?'本轮纳入':'其他干预背景，未合并'}</td></tr>`).join('');
 const P=D.pca;$('rna-pca-caption').textContent=`本图使用完整可用的${P.complete_features.toLocaleString()}个基因中，通过表达过滤后方差最大的500个基因。PC1解释${(P.explained_variance_ratio[0]*100).toFixed(2)}%方差；Y为增殖期、S为复制性衰老。这是6个测序样本的探索性投影，不是分类准确率或单细胞轨迹。`;
 render();
}
root.FibroRNAUI={mount};
})(window);
