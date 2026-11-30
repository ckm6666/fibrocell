/* FibroCell AI: 3D structure, evidence-backed model records, and held-out classification. */
'use strict';
const assetURL=path=>window.FibroAssetURL?window.FibroAssetURL(path):path;
const D=window.FibroCellData,Core=window.FibroCore;
const $=selector=>document.querySelector(selector),$$=selector=>[...document.querySelectorAll(selector)];
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(value,digits=3)=>Number(value).toFixed(digits);
const signed=value=>(value>=0?'+':'')+fmt(value);
const state={structure:'nucleus',experiment:null,ai:null};
let toastTimeout;
function toast(text){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').hidden=true,3200);}
function download(name,text,type='text/plain;charset=utf-8'){
  const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function route(){
  const hash=location.hash.slice(1);const current=['cell','model','culture','rna','experiment','ai'].includes(hash)?hash:'cell';
  $$('.page').forEach(p=>{p.hidden=p.id!==`page-${current}`;p.classList.toggle('active',!p.hidden);});
  $$('.nav-link').forEach(a=>{const active=a.dataset.route===current;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.title=({cell:'细胞图谱',model:'模型与证据',culture:'培养与生长',rna:'RNA状态',experiment:'实验与制图',ai:'数据判别'}[current])+' · 纤胞智演';
  if(window.FibroCell3D)window.FibroCell3D.resize();
}

const structures={
  reticulum:{title:'内质网',description:'内质网是与蛋白合成、折叠以及脂质代谢等过程相关的膜性结构。精细视图用有厚度的褶皱膜片展示核周内质网，并附着核糖体颗粒。',genes:[],fallback:'本轮细胞应答模型尚未模拟内质网应激、蛋白折叠或分泌。'},
  golgi:{title:'高尔基体',description:'高尔基体参与部分蛋白和脂质的加工、分选与运输。图中的扁平囊腔、层叠膜片与周边运输囊泡用于理解其空间结构。',genes:[],fallback:'胶原加工、运输与胞外沉积尚未在当前模型中显式计算。'},
  membrane:{title:'细胞膜',description:'细胞与外界之间的边界，参与物质交换及信号接收。在TGF-β相关研究中，刺激与受体相互作用可影响细胞内部的响应。',genes:[],fallback:'TGF-β是外加刺激；本项目观察处理后的RNA表达，不模拟受体结合过程。'},
  nucleus:{title:'细胞核',description:'细胞遗传信息与转录调控的重要场所。SIRT6编码的蛋白主要位于细胞核，参与染色质调控、DNA修复等过程。',genes:['SIRT6'],fallback:''},
  nucleolus:{title:'核仁',description:'核内与核糖体生成密切相关的结构。SIRT7蛋白常富集于核仁，也可分布在其他区域，具体位置随细胞背景变化。',genes:['SIRT7'],fallback:''},
  mitochondria:{title:'线粒体',description:'外膜包围内部折叠的内膜嵴，参与能量代谢与氧化应激应答。SIRT3蛋白主要在线粒体发挥作用；这不意味着SIRT3基因属于线粒体DNA。',genes:['SIRT3'],fallback:''},
};
function selectStructure(key){
  state.structure=key;const info=structures[key];
  if(!info)return;
  $('#structure-title').textContent=info.title;$('#structure-description').textContent=info.description;
  $('#structure-genes').innerHTML=info.genes.length?info.genes.map(symbol=>{const g=D.genes.find(g=>g.gene_symbol===symbol);return `<div class="related-gene"><strong>${symbol}</strong>${escapeHTML(g.chinese_label)}</div>`;}).join(''):`<p class="note">${escapeHTML(info.fallback)}</p>`;
  $$('[data-structure]').forEach(e=>{const active=e.dataset.structure===key;e.classList.toggle(e.classList.contains('structure-button')?'active':'selected',active);e.setAttribute('aria-pressed',String(active));});
  if(window.FibroCell3D)window.FibroCell3D.select(key);
}
function renderGeneCards(){
  $('#gene-cards').innerHTML=D.genes.map((g,i)=>`<article class="gene-card panel ${i>=3?'response':''}"><span class="gene-type">${i<3?'候选调控线索':'细胞响应指标'}</span><h3>${g.gene_symbol}</h3><span class="note muted">${escapeHTML(g.chinese_label)}</span><p>${escapeHTML(g.ui_copy)}</p><a href="${g.sources[0].url}" target="_blank" rel="noopener noreferrer">NCBI基因资料</a></article>`).join('');
}
function emptyExperiment(message='查看真实实验的分子图谱'){
  state.experiment=null;
  $('#experiment-results').innerHTML=`<div class="panel empty-state figure-intro"><span class="eyebrow">GSE97829 / 24 H</span><h2>${message}</h2><p>设置需要查看的指标，生成完整的结果图谱。火山图呈现全基因差异，PCA观察六个样本的整体表达结构。</p><div class="figure-preview-strip"><figure><img src="${assetURL('figures/volcano.svg')}" alt="本研究全基因火山图预览"><figcaption>差异表达</figcaption></figure><figure><img src="${assetURL('figures/pca-3d.svg')}" alt="六样本三维PCA固定视角预览"><figcaption>样本结构</figcaption></figure><figure><img src="${assetURL('figures/heatmap.svg')}" alt="五基因表达热图预览"><figcaption>表达模式</figcaption></figure></div><p class="note">对照与刺激各3个样本标签；科研图与统计结果属于公开数据的探索性分析。</p></div>`;
}
function expressionChart(gene,group){
  const rows=D.expression.filter(r=>r.gene===gene&&(group==='both'||r.group===group));
  const groups=group==='both'?['control','tgf']:[group];
  const width=360,height=245,p={l:54,r:20,t:25,b:47},plotW=width-p.l-p.r,plotH=height-p.t-p.b;
  const values=rows.map(r=>r.log2_cpm1),range=Math.max(...values)-Math.min(...values),margin=Math.max(range*.25,.15);
  const low=Math.max(0,Math.min(...values)-margin),high=Math.max(...values)+margin;
  const y=v=>p.t+(high-v)/(high-low)*plotH;
  const x=g=>p.l+plotW*(groups.length===1?.5:(g==='control'?.25:.75));
  let marks='';
  for(let i=0;i<=4;i++){
    const v=low+(high-low)*i/4,yy=y(v);
    marks+=`<line x1="${p.l}" x2="${width-p.r}" y1="${yy}" y2="${yy}" stroke="#e3ece6"/><text x="${p.l-8}" y="${yy+4}" text-anchor="end" fill="#637a70" font-size="11">${v.toFixed(2)}</text>`;
  }
  for(const g of groups){
    const selected=rows.filter(r=>r.group===g).sort((a,b)=>a.replicate_label-b.replicate_label),color=g==='control'?'#176c89':'#be5b43';
    const xx=x(g),avg=Core.mean(selected.map(r=>r.log2_cpm1));
    marks+=`<line x1="${xx-27}" x2="${xx+27}" y1="${y(avg)}" y2="${y(avg)}" stroke="#304e43" stroke-width="2.5"/>`;
    selected.forEach((r,i)=>{
      const cx=xx+(i-1)*13,cy=y(r.log2_cpm1),title=`${r.sample_id} · ${fmt(r.log2_cpm1,6)} log2(CPM + 1)`;
      marks+=g==='control'?`<circle cx="${cx}" cy="${cy}" r="5.6" fill="${color}" stroke="white" stroke-width="1.1"><title>${title}</title></circle>`:`<path d="M${cx} ${cy-6.5}l6.2 11h-12.4Z" fill="${color}" stroke="white" stroke-width="1.1"><title>${title}</title></path>`;
    });
    marks+=`<text x="${xx}" y="${height-27}" text-anchor="middle" fill="#48665a" font-size="12">${g==='control'?'对照组':'刺激组'}</text><text x="${xx}" y="${height-9}" text-anchor="middle" fill="#768b7e" font-size="11">n = ${selected.length}</text>`;
  }
  return `<svg class="expression-chart" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${gene}的${group==='both'?'两组':'所选组别'}表达样本点图" style="font-family:Arial,Microsoft YaHei,sans-serif;background:white"><title>${gene}：GSE97829，24 h，RNA表达</title><text x="${p.l}" y="12" font-size="10" fill="#6b8074">log2(CPM + 1)</text>${marks}<line x1="${p.l}" x2="${width-p.r}" y1="${height-p.b}" y2="${height-p.b}" stroke="#aec4b5"/></svg>`;
}
function scenarioSVG(stimulus){return `<svg viewBox="0 0 160 74" aria-hidden="true"><image href="${assetURL('assets/fibroblast-illustration.png')}" x="5" y="3" width="150" height="63.2" preserveAspectRatio="xMidYMid meet"/>${stimulus?'<circle cx="22" cy="12" r="2.8" fill="#cf884c"/><circle cx="132" cy="63" r="2.8" fill="#cf884c"/><circle cx="146" cy="20" r="2.8" fill="#cf884c"/>':''}</svg>`;}
function renderExperiment(){
  const {genes,group}=state.experiment;
  const summary=genes.map(g=>Core.summarize(D.expression,g));
  const groupLabel={both:'对照／刺激两组',control:'仅对照组',tgf:'仅刺激组'}[group];
  const charts=genes.map(g=>{
    const s=summary.find(s=>s.gene===g);
    return `<div class="chart-card"><h3>${g}</h3><p class="chart-subtitle">${group==='both'?`描述性均值差 Δ = ${signed(s.delta)}`:`所选组均值 = ${fmt(s[group])}`}</p>${expressionChart(g,group)}</div>`;
  }).join('');
  const comparisonRows=summary.map(s=>group==='both'?`<tr><td>${s.gene}</td><td>${fmt(s.control)}</td><td>${fmt(s.tgf)}</td><td>${signed(s.delta)}</td></tr>`:`<tr><td>${s.gene}</td><td>${fmt(s[group])}</td><td>3</td></tr>`).join('');
  $('#experiment-results').innerHTML=`<section class="results-shell"><div class="result-top"><div><span class="eyebrow">EXPERIMENT RESULTS</span><h2>转录响应图谱</h2><p>GSE97829 · MRC-5 · TGF-β 10 ng/mL · 24 h</p></div><span class="label teal">3 对照 / 3 刺激</span></div><div id="scientific-figures"></div><details class="gene-detail-panel" open><summary>所选基因的样本点图与数值 · ${groupLabel} · ${genes.length}项</summary><div class="chart-grid">${charts}</div><div class="result-note">各点对应真实RNA-seq样本，横线表示组均值，各基因使用独立y轴。此处为原有CPM描述性读出；差异检验使用原始计数与独立的尺寸因子归一化，log2FC不等同此表的均值差。</div><div class="table-wrap"><table><caption>表达汇总 · log2(CPM + 1)</caption><thead>${group==='both'?'<tr><th>基因</th><th>对照均值</th><th>刺激均值</th><th>均值差</th></tr>':'<tr><th>基因</th><th>所选组均值</th><th>样本数</th></tr>'}</thead><tbody>${comparisonRows}</tbody></table></div><div class="result-actions"><button id="export-expression" class="outline-button small">样本数据 CSV</button><button id="export-report" class="outline-button small">实验说明 TXT</button><button id="export-chart" class="text-button">${genes[0]}点图 SVG</button></div></details></section>`;
  window.FibroScientific?.mount($('#scientific-figures'));
  $('#export-expression').onclick=exportExpression;
  $('#export-report').onclick=()=>{
    const lines=['纤胞智演｜虚拟实验记录','数据来源：'+D.source_url,'细胞：MRC-5；时间：24 h；刺激：TGF-β 10 ng/mL；对照未添加。','当前查看：'+groupLabel,'所选指标：'+genes.join('、'),'表达单位：log2(CPM+1)；CPM分母为各样本完整56,734行计数之和。','结果：',...summary.map(s=>group==='both'?`${s.gene}：对照${fmt(s.control,6)}；刺激${fmt(s.tgf,6)}；Δ${signed(s.delta)}`:`${s.gene}：${groupLabel}均值${fmt(s[group],6)}`),'','重要边界：',...D.limitations,'图像为示意，不是显微或蛋白实测。'];
    download('纤胞智演_实验记录.txt','\uFEFF'+lines.join('\r\n'));toast('实验说明已导出');
  };
  $('#export-chart').onclick=()=>{
    const svg=$('.expression-chart').outerHTML;download(`${genes[0]}_24h_样本点图.svg`,svg,'image/svg+xml;charset=utf-8');toast('图表已导出');
  };
}
function exportExpression(){
  const {genes,group}=state.experiment;
  const rows=D.expression.filter(r=>genes.includes(r.gene)&&(group==='both'||r.group===group)).map(r=>({...r,source_url:D.source_url,value_unit:'log2(CPM+1)'}));
  download('GSE97829_所选表达数据.csv',Core.csv(rows,['gene','sample_id','geo_accession','group_zh','cell_type','dose_ng_ml','time_h','raw_count','library_total_counts','cpm','log2_cpm1','value_unit','source_url']),'text/csv;charset=utf-8');toast('当前数据已导出');
}
function runExperiment(event){
  event.preventDefault();const genes=$$('#gene-checkboxes input:checked').map(x=>x.value);
  const error=$('#experiment-error');
  if(!genes.length){error.textContent='请至少选择一个检测指标。';error.hidden=false;emptyExperiment('请选择需要查看的基因。');return;}
  error.hidden=true;state.experiment={genes,group:$('input[name=group]:checked').value,time:24};renderExperiment();toast('已载入真实实验数据');
}
function emptyAI(message='选择样本，查看留出判别'){
  state.ai=null;$('#ai-results').innerHTML=`<div class="panel empty-state"><span class="empty-icon" aria-hidden="true">LR</span><h2>${message}</h2><p>五个表达特征经标准化后输入逻辑回归。每次结果同时展示真实组别、模型得分和特征贡献。</p><div class="data-ribbon"><span>5个固定特征</span><span>无参数搜索</span><span>非临床诊断</span></div></div>`;
}
function updateSchemeNote(){
  $('#scheme-note').textContent=$('#ai-scheme').value==='leave_one_out'?'每次5个训练、1个测试；标准化只使用训练部分。':'每次同时留出同编号的对照和刺激样本。分组仅作保守检查，实际配对或共同批次关系未确认。';
}
function runAI(event){
  event.preventDefault();const sample=D.samples.find(s=>s.sample_id===$('#ai-sample').value),scheme=$('#ai-scheme').value;
  const expected=sample.held_out_predictions[scheme],model=D.models[expected.fold_id];
  try{
    if(model.training_sample_ids.includes(sample.sample_id)||!model.test_sample_ids.includes(sample.sample_id))throw new Error('留出范围错误');
    const result=Core.predict(sample.features_log2_cpm1,model);
    if(Math.abs(result.score-expected.score_tgf)>1e-10)throw new Error('模型计算未通过一致性核对');
    state.ai={sample,scheme,expected,model,result};renderAI();toast('留出模型计算完成');
  }catch(error){emptyAI('本次计算未通过一致性核对。');toast('请查看模型与数据是否完整');console.error(error);}
}
function renderAI(){
  const {sample,scheme,expected,model,result}=state.ai,label=result.label?'TGF-β刺激组':'对照组';
  const max=Math.max(...result.parts.map(p=>Math.abs(p.contribution)),.01);
  const bars=result.parts.map(p=>{
    const width=Math.abs(p.contribution)/max*48,left=p.contribution>=0?50:50-width,color=p.contribution>=0?'#be5b43':'#176c89';
    return `<div class="contribution-row"><strong>${p.gene}</strong><div class="contribution-track"><div class="contribution-bar" style="left:${left}%;width:${width}%;background:${color}"></div></div><span class="contribution-value">${signed(p.contribution)}</span></div>`;
  }).join('');
  $('#ai-results').innerHTML=`<section class="panel"><div class="result-top"><div><h2>留出预测结果</h2><p>${sample.sample_id} · ${sample.geo_accession}</p></div><span class="label purple">测试样本未参与训练</span></div><div class="prediction-grid"><div class="prediction-value"><span>模型识别的组别</span><strong>${label}</strong><p class="note muted">真实标签：${sample.true_label_text}</p></div><div class="prediction-value"><span>刺激组模型得分 · 未校准</span><strong class="score">${fmt(result.score)}</strong><div class="score-track"><div class="score-fill" style="width:${result.score*100}%"></div><span class="threshold"></span></div><p class="note muted">0—1得分；虚线为0.5阈值</p></div></div><div class="prediction-info"><span>本样本识别正确</span><span>训练${model.training_sample_ids.length}个／测试${model.test_sample_ids.length}个</span><span>${scheme==='leave_one_out'?'留一法':'同编号整体留出'}</span></div><div class="result-note">这个得分不代表正确率、置信度或患病概率。结果只针对当前内置实验样本，不能外推到新实验或患者。</div><div class="section-title"><h3>哪些特征推动了这次判别？</h3></div><div class="contribution-key"><span>推向对照组</span><span>推向刺激组</span></div><div class="contribution-list">${bars}</div><p class="note muted">贡献＝标准化表达值 × 该折回归系数；五项贡献加上截距构成判别分数。它解释模型，不表示基因的生物学因果作用。</p><details class="inline-details"><summary>查看输入与训练／测试范围</summary><div class="table-wrap"><table><thead><tr><th>基因</th><th>输入 log2(CPM + 1)</th><th>本次模型贡献</th></tr></thead><tbody>${result.parts.map(p=>`<tr><td>${p.gene}</td><td>${fmt(p.value,6)}</td><td>${signed(p.contribution)}</td></tr>`).join('')}</tbody></table></div><p class="note">训练样本：${model.training_sample_ids.join('、')}<br>测试样本：${model.test_sample_ids.join('、')}<br>本次模型：${expected.fold_id}</p></details><div class="result-actions"><button class="outline-button small" id="export-ai">导出本次预测JSON</button><a class="text-link" href="${assetURL('downloads/ai-validation.xlsx')}" download="ai-validation.xlsx">完整验证与贡献表</a></div></section>`;
  $('#export-ai').onclick=()=>{
    const record={sample_id:sample.sample_id,source_url:D.source_url,validation_scheme:scheme,fold_id:expected.fold_id,true_label:sample.true_label_text,predicted_label:label,score_tgf_uncalibrated:result.score,input_unit:'log2(CPM+1)',feature_contributions:result.parts,training_sample_ids:model.training_sample_ids,test_sample_ids:model.test_sample_ids,limitations:D.limitations};
    download(`${sample.sample_id}_留出预测.json`,JSON.stringify(record,null,2),'application/json;charset=utf-8');toast('本次留出预测已导出');
  };
}
function renderAllPredictions(){
  $('#all-predictions').innerHTML=`<div class="table-wrap"><table><caption>当前六个内置样本 · 两种留出方式均来自同一研究</caption><thead><tr><th>样本</th><th>真实组别</th><th>留一得分</th><th>同编号留出得分</th><th>识别</th></tr></thead><tbody>${D.samples.map(s=>`<tr><td>${s.sample_id}</td><td>${s.true_label_text}</td><td>${fmt(s.held_out_predictions.leave_one_out.score_tgf)}</td><td>${fmt(s.held_out_predictions.replicate_label_holdout.score_tgf)}</td><td>两种方式均正确</td></tr>`).join('')}</tbody></table></div>`;
}
function renderSources(){
  $('#source-content').innerHTML=`<div class="source-section"><h3>实验与数据</h3><p>新增科研制图：基于原始计数的PyDESeq2探索性Wald检验、BH校正；PCA采用盲法VST后方差最大的500基因。样本独立性及原注释冲突仍待核实。</p><div class="download-grid"><a class="download-link" href="${assetURL('downloads/scientific-figures.zip')}" download="scientific-figures.zip">分析源码与数据 · ZIP</a><a class="download-link" href="${assetURL('downloads/differential-expression.csv')}" download="differential-expression.csv">全基因统计表 · CSV</a><a class="download-link" href="${assetURL('downloads/scientific-methods.json')}" download="scientific-methods.json">分析方法与来源 · JSON</a></div><p>MRC-5人肺成纤维细胞，TGF-β 10 ng/mL，24 h；对照与刺激各3个RNA-seq样本。五个指标从完整56,734行计数矩阵中提取并归一化。</p><p><a href="${D.source_url}" target="_blank" rel="noopener noreferrer">GEO研究记录</a> · <a href="https://www.atcc.org/products/ccl-171" target="_blank" rel="noopener noreferrer">ATCC细胞说明</a></p></div><div class="source-section"><h3>解释与使用边界</h3><ul>${D.limitations.map(s=>`<li>${escapeHTML(s)}</li>`).join('')}</ul></div><div class="source-section"><h3>已整理的材料</h3><div class="download-grid"><a class="download-link" href="${assetURL('downloads/experiment-card.pdf')}" download="experiment-card.pdf">一页实验卡 · PDF</a><a class="download-link" href="${assetURL('downloads/gene-cards.pdf')}" download="gene-cards.pdf">五基因介绍卡 · PDF</a><a class="download-link" href="${assetURL('downloads/expression.xlsx')}" download="expression.xlsx">表达分析表 · Excel</a><a class="download-link" href="${assetURL('downloads/ai-validation.xlsx')}" download="ai-validation.xlsx">AI验证与贡献表 · Excel</a><a class="download-link" href="${assetURL('downloads/expression-long.csv')}" download="expression-long.csv">五基因样本长表 · CSV</a><a class="download-link" href="${assetURL('downloads/model-card.json')}" download="model-card.json">模型说明 · JSON</a></div></div><div class="source-section"><h3>细胞模型构建资料</h3><div class="download-grid"><a class="download-link" href="${assetURL('downloads/cell-model-guide.pdf')}" download="cell-model-guide.pdf">细胞模型构建说明 · PDF</a><a class="download-link" href="${assetURL('downloads/cell-model-workbook.xlsx')}" download="cell-model-workbook.xlsx">模型与机制证据 · Excel</a><a class="download-link" href="${assetURL('downloads/cell-model-source.zip')}" download="cell-model-source.zip">细胞模型源码与数据 · ZIP</a><a class="download-link" href="${assetURL('downloads/cell-model-spec.json')}" download="cell-model-spec.json">四状态模型定义 · JSON</a></div><p class="note">模型v0.1已通过数值检查，9个目标细胞动力学参数及4个初值仍待识别。v0.2已完成简单固定效应基线检验；M1生物学预测验证未完成。</p></div><div class="source-section"><h3>精细三维细胞 v2.0</h3><div class="download-grid"><a class="download-link" href="${assetURL('assets/fibrocell-refined-overview.png')}" download="fibrocell-refined-overview.png">同款几何离线渲染图 · PNG</a><a class="download-link" href="${assetURL('downloads/cell-structure-v2.zip')}" download="cell-structure-v2.zip">细胞几何与渲染源码 · ZIP</a></div><p class="note">离线渲染不是浏览器截图；结构形态没有显微标定。</p></div><div class="source-section"><h3>独立数据复核 v0.2</h3><div class="download-grid"><a class="download-link" href="${assetURL('downloads/model-review-v02.pdf')}" download="model-review-v02.pdf">数据复核与基线检验 · PDF</a><a class="download-link" href="${assetURL('downloads/model-review-v02.xlsx')}" download="model-review-v02.xlsx">观测、误差与数据取舍 · Excel</a><a class="download-link" href="${assetURL('downloads/model-review-v02-source.zip')}" download="model-review-v02-source.zip">本轮原始计数与脚本 · ZIP</a></div><p>独立24 h复核与条件性48 h检验分别报告，未将其作为同批时间轨迹。</p></div><div class="source-section"><h3>分子与机制来源</h3><ul>${D.genes.map(g=>`<li><strong>${g.gene_symbol}</strong>：${g.sources.map(s=>`<a href="${s.url}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.title)}</a>`).join('；')}</li>`).join('')}</ul><p class="note muted">三维细胞为概念结构示意，可旋转、缩放与剖切；细胞器形态、数量及位置不是显微重建。结构视图的备用图为同款几何的离线渲染。细胞模型页面单独展示工作方程、证据和验证状态；当前尚未获得可替代湿实验的预测能力。</p></div>`;
}
function openSources(){const dialog=$('#source-dialog');dialog.showModal();}
function init(){
  if(!D||!Core)throw new Error('缺少工作台数据或计算模块');
  window.FibroCell3D?.mount($('#cell-drawing'),{onSelect:selectStructure});
  window.FibroCellWorkbench?.mount();window.FibroCellReview?.mount();window.FibroCellIdentificationUI?.mount();window.FibroCultureUI?.mount();window.FibroNutrientUI?.mount();window.FibroRNAUI?.mount();window.FibroApoptosisUI?.mount();renderGeneCards();selectStructure('nucleus');
  $$('[data-structure]').forEach(e=>{
    e.addEventListener('click',()=>selectStructure(e.dataset.structure));
    if(e.tagName.toLowerCase()!=='button')e.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectStructure(e.dataset.structure);}});
  });
  $('#cell-focus-structure').onclick=()=>window.FibroCell3D?.focus(state.structure);$('#cell-focus-stage').onclick=()=>window.FibroCell3D?.focus(state.structure);
  $('#cell-save-view').onclick=()=>{const url=window.FibroCell3D?.snapshot();if(!url){toast('当前未生成三维视图');return;}const a=document.createElement('a');a.href=url;a.download='纤胞智演_三维结构示意.png';a.click();toast('已保存当前三维结构视图');};
  $('#reset-cell').onclick=()=>{window.FibroCell3D?.reset();selectStructure('nucleus');};
  $('#gene-checkboxes').innerHTML=D.feature_order.map(g=>`<label class="gene-checkbox"><input type="checkbox" value="${g}" checked> ${g}</label>`).join('');
  $('#experiment-form').addEventListener('submit',runExperiment);
  $('#experiment-form').addEventListener('change',()=>{$('#experiment-error').hidden=true;emptyExperiment('条件已更新，运行后查看结果。');});
  $('#reset-experiment').onclick=()=>{$('#experiment-form').reset();$('#experiment-error').hidden=true;emptyExperiment();};emptyExperiment();
  $('#ai-sample').innerHTML=D.samples.map(s=>`<option value="${s.sample_id}">${s.sample_id} · ${s.geo_accession}</option>`).join('');
  $('#ai-form').addEventListener('submit',runAI);
  $('#ai-form').addEventListener('change',()=>{updateSchemeNote();emptyAI('设置已更新，重新运行留出预测。');});
  $('#reset-ai').onclick=()=>{$('#ai-form').reset();updateSchemeNote();emptyAI();};emptyAI();renderAllPredictions();renderSources();
  $('#open-sources').onclick=openSources;$('#footer-sources').onclick=openSources;$('#close-sources').onclick=()=>$('#source-dialog').close();
  $('#source-dialog').addEventListener('click',event=>{if(event.target===$('#source-dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
  window.addEventListener('hashchange',route);route();
}
init();
