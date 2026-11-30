(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
 const D=root.FibroApoptosisData,E=root.FibroApoptosisAssay;if(!D||!E)return;
 const $=id=>document.getElementById(id),bg=$('apop-background'),medium=$('apop-medium'),time=$('apop-time'),play=$('apop-play');let timer=null,record=null;
 const request=()=>({kind:'observed_assay',context:'MYC_paper_Fig1E',background:bg.value,medium:medium.value,time_h:Number(time.value)});
 function stop(){if(timer!==null)clearInterval(timer);timer=null;play.textContent='播放原观测时点';play.setAttribute('aria-pressed','false');}
 function plot(){
  const W=740,H=330,p={l:65,r:26,t:30,b:48},conditions=D.conditions.filter(c=>c.background===bg.value),points=D.summary.filter(r=>conditions.some(c=>c.id===r.condition)),max=Math.max(...points.map(r=>r.maximum))*1.13||1,x=t=>p.l+t/48*(W-p.l-p.r),y=v=>H-p.b-v/max*(H-p.t-p.b),colors={DMEM:'#8599a9',ALL:'#65bad3',GLN_MINUS:'#e3a47d'},dash={DMEM:'2 4',ALL:'7 4',GLN_MINUS:''};let marks='';
  for(let i=0;i<5;i++){const v=max*i/4;marks+=`<line x1="${p.l}" x2="${W-p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#2c4054"/><text x="${p.l-12}" y="${y(v)+4}" fill="#bed1dc" text-anchor="end" font-size="14">${v.toFixed(max<1?3:1)}</text>`;}
  for(const t of [0,12,24,36,48])marks+=`<text x="${x(t)}" y="${H-23}" fill="#bed1dc" text-anchor="middle" font-size="14">${t}</text>`;
  for(const c of conditions){const rs=D.summary.filter(r=>r.condition===c.id),color=colors[c.medium],active=c.medium===medium.value;marks+=`<path d="${rs.map((r,i)=>(i?'L':'M')+x(r.time_h)+' '+y(r.mean)).join(' ')}" fill="none" stroke="${color}" stroke-width="${active?2.6:1.4}" stroke-dasharray="${dash[c.medium]}" opacity="${active?1:.65}"/>`;marks+=rs.map(r=>`<circle cx="${x(r.time_h)}" cy="${y(r.mean)}" r="${active?3.2:2}" fill="${color}"><title>${esc(c.source_label)} · ${r.time_h}h · mean ${r.mean.toFixed(4)}</title></circle>`).join('');}
  if(record?.status==='source_observed'){marks+=`<line x1="${x(record.time_h)}" x2="${x(record.time_h)}" y1="${p.t}" y2="${H-p.b}" stroke="#d7e5ec" stroke-dasharray="4 5"/>`;marks+=record.observations.map((r,i)=>`<circle cx="${x(record.time_h)+(i-1)*5}" cy="${y(r.value)}" r="4.5" fill="#fff" stroke="${colors[medium.value]}" stroke-width="2"><title>${esc(r.cell)}：${r.value.toFixed(6)}</title></circle>`).join('');}
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${bg.value}背景的三种条件：17个时点组均值与当前3个源值；仅原观测，非存活率。"><text x="${p.l}" y="18" fill="#d2e2eb" font-size="14">Caspase-3/7 · 来源值</text>${marks}<text x="${W-p.r}" y="${H-2}" text-anchor="end" fill="#bed1dc" font-size="14">切换培养基后的时间（h）</text></svg>`;
 }
 function render(){
  record=E.query(request(),D);$('apop-time-label').textContent='原观测时点 · '+time.value+' h';
  if(record.status!=='source_observed'){$('apop-result').innerHTML='<p>尚无该条件的图像读出。</p>';$('apop-plot').innerHTML='';$('apop-values').innerHTML='';$('apop-comparison').innerHTML='';$('apop-export').disabled=true;stop();return;}
  $('apop-export').disabled=false;
  $('apop-result').innerHTML=`<span class="label purple">原研究观测 · 非存活预测</span><div class="apop-reading"><strong>${record.activity_source_value.toFixed(4)}</strong><span>Caspase-3/7来源值 · mean ± SD<br>${record.activity_source_value.toFixed(4)} ± ${record.source_sd.toFixed(4)}</span></div><p>${esc(record.source_label)} · ${record.time_h}h · 3个源数据列。读数不表示有同等百分比的细胞死亡。</p>`;
  $('apop-plot').innerHTML=plot();$('apop-values').innerHTML=record.observations.map(r=>`<tr><td>${esc(r.sheet)}!${esc(r.cell)}</td><td>${r.value.toFixed(6)}</td></tr>`).join('');
  $('apop-comparison').innerHTML=D.summary.filter(r=>r.time_h===record.time_h).map(r=>{const c=D.conditions.find(c=>c.id===r.condition);return `<tr><td>${esc(c.source_label)}</td><td>${r.mean.toFixed(4)}</td><td>${r.sd.toFixed(4)}</td></tr>`;}).join('');
 }
 [bg,medium].forEach(el=>el.addEventListener('change',()=>{stop();render();}));time.addEventListener('input',()=>{stop();render();});
 play.addEventListener('click',()=>{if(timer!==null){stop();return;}if(Number(time.value)>=48)time.value=0;render();play.textContent='暂停回放';play.setAttribute('aria-pressed','true');timer=setInterval(()=>{time.value=Math.min(48,Number(time.value)+3);render();if(Number(time.value)>=48)stop();},650);});
 $('apop-export').addEventListener('click',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({request:request(),result:record},null,2)],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='FibroCell_Caspase观测_'+record.condition+'_'+record.time_h+'h.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
 $('apop-jump').addEventListener('click',()=>{$('apop-heading').scrollIntoView({behavior:'smooth',block:'start'});$('apop-heading').focus({preventScroll:true});});
 $('apop-findings').innerHTML=D.findings.map(f=>`<li><strong>${esc(f.title)}</strong><p>${esc(f.detail)}</p></li>`).join('');
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});root.addEventListener('hashchange',()=>{if(location.hash!=='#culture')stop();});render();
}
root.FibroApoptosisUI={mount};
})(window);
