(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FibroCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const mean = values => values.reduce((a,b)=>a+b,0)/values.length;
  function predict(features, model) {
    const order = model.feature_order;
    if (!order || order.length !== 5) throw new Error('模型特征顺序无效');
    const parts = order.map((gene,i) => {
      const value = features[gene];
      if (!Number.isFinite(value) || !Number.isFinite(model.scale[i]) || model.scale[i] <= 0) throw new Error('表达值或模型参数无效');
      return {gene,value,standardized:(value-model.mean[i])/model.scale[i],coefficient:model.coef[i],
        contribution:((value-model.mean[i])/model.scale[i])*model.coef[i]};
    });
    const logit = parts.reduce((sum,p)=>sum+p.contribution, model.intercept);
    const score = logit >= 0 ? 1/(1+Math.exp(-logit)) : Math.exp(logit)/(1+Math.exp(logit));
    return {score,logit,label:logit>0?1:0,parts};
  }
  function summarize(rows, gene) {
    const selected=rows.filter(r=>r.gene===gene);
    const control=selected.filter(r=>r.group==='control'),tgf=selected.filter(r=>r.group==='tgf');
    if(control.length!==3||tgf.length!==3) throw new Error('样本数量不匹配');
    return {gene,control:mean(control.map(r=>r.log2_cpm1)),tgf:mean(tgf.map(r=>r.log2_cpm1)),
      delta:mean(tgf.map(r=>r.log2_cpm1))-mean(control.map(r=>r.log2_cpm1))};
  }
  function csv(rows, keys) {
    const escaped = value => {
      const text=String(value??'');
      return '"'+text.replace(/"/g,'""')+'"';
    };
    return '\uFEFF'+[keys,...rows.map(row=>keys.map(k=>row[k]))].map(row=>row.map(escaped).join(',')).join('\r\n');
  }
  return {mean,predict,summarize,csv};
});
