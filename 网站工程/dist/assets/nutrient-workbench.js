(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
 const D=root.FibroNutrientData,E=root.FibroNutrientEngine;if(!D||!E)return;
 const $=id=>document.getElementById(id),form=$('nutrient-form'),result=$('nutrient-result'),save=$('nutrient-export');let record=null;
 $('nutrient-factors').innerHTML=D.factors.map(f=>`<div><label class="field-label" for="nutrient-${f.id}">${esc(f.label)}（${esc(f.unit)}）</label><input id="nutrient-${f.id}" type="number" min="${f.minimum}" max="${f.maximum}" step="any" value="${f.center}" required></div>`).join('');
 const request=()=>({time_h:Number($('nutrient-time').value),context:'Table2_source_only',extra_stimulus:$('nutrient-stimulus').value,factors:Object.fromEntries(D.factors.map(f=>[f.id,Number($('nutrient-'+f.id).value)]))});
 function clear(){record=null;save.disabled=true;result.innerHTML='<p>选择表2覆盖的配方，查看原始记录或48 h检测读数的经验近似。</p>';}
 form.addEventListener('input',clear);
 form.addEventListener('submit',event=>{event.preventDefault();const q=request();record={request:q,result:E.evaluate(q,D)};const r=record.result;
   if(r.status==='unsupported')result.innerHTML=`<div class="culture-unavailable"><strong>该组合尚不支持计算</strong><ul>${r.reasons.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p>不把缺少依据的响应填成0，也不据此判定细胞死亡。</p></div>`;
   else result.innerHTML=`<span class="label purple">${r.status==='source_observed'?'原表中存在该配方':'原实验组合范围内的数学近似'}</span><div class="nutrient-value"><strong>${r.response.toFixed(2)}</strong><span>模型读数 · 表2百分比标度</span></div>${r.source_mean!==null?`<p>原表记录均值：${r.source_mean.toFixed(2)}；${r.source_values.length}条记录，run ${r.source_runs.join('、')}。记录次数不等于已确认独立生物重复。</p>`:''}<p><strong>这是WST-8相关检测读数，不能解释为存活率、细胞数或凋亡率。</strong></p><p class="note">${esc(r.qualification)}</p>`;
   save.disabled=false;
 });
 save.addEventListener('click',()=>{if(!record)return;const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='FibroCell_48h培养因子_非存活率.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 $('nutrient-findings').innerHTML=D.findings.map(x=>`<li>${esc(x.text)}</li>`).join('');
 $('nutrient-metrics').innerHTML=`<span>原表46行 / 41种配方</span><span>训练R² ${D.fit.training_r2.toFixed(4)} · 非准确率</span><span>分组留出MAE ${D.grouped_cv.MAE.toFixed(2)} · 表内百分点</span><span>均值参考MAE ${D.grouped_cv.mean_baseline_MAE.toFixed(2)}</span>`;
 clear();
}
root.FibroNutrientUI={mount};
})(window);
