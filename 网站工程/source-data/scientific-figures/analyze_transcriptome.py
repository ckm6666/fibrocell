"""Exploratory raw-count differential analysis and unsupervised sample PCA.
Requires PyDESeq2 0.5.4. This does not calibrate the M1 virtual-cell model.
"""
from pathlib import Path
import hashlib,json,datetime,shutil,importlib.metadata,sys
import numpy as np,pandas as pd
from pydeseq2.dds import DeseqDataSet
from pydeseq2.ds import DeseqStats
from sklearn.decomposition import PCA
R=Path(__file__).resolve().parents[1]
raw=R/'data/GSE97829_tablecounts.txt.gz'
if not raw.exists():shutil.copy2('/workspace/deliverables/fibrocell-expression-analysis/data/raw/GSE97829_tablecounts.txt.gz',raw)
sha=hashlib.sha256(raw.read_bytes()).hexdigest()
plan={'analysis_id':'GSE97829_exploratory_transcriptome_v1','frozen_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source_url':'https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE97829','input_sha256':sha,'cell':'MRC-5','dose_ng_ml':10,'time_h':24,'condition_groups':{'control':['Control_rep1','Control_rep2','Control_rep3'],'tgf':['TGF_rep1','TGF_rep2','TGF_rep3']},'count_filter':'raw count >=10 in at least 3 of 6 libraries; no outcome-based filtering','design':'~ condition; contrast tgf vs control; no assumed pairing','engine':'PyDESeq2 0.5.4','fit_type':'parametric with documented library fallback','size_factors':'median-of-ratios','test':'Wald, null log2FC=0; unshrunken log2FC','multiple_testing':'Benjamini-Hochberg with PyDESeq2 independent filtering alpha=0.05 and Cook filtering','display_thresholds':{'padj':0.05,'absolute_log2FC':1},'threshold_note':'display categories use padj <0.05 and |unshrunken log2FC|>=1; not a test of effect exceeding 1','PCA':'blind VST use_design=False; top 500 variance genes without group selection; center genes, no feature z-scaling; PCA of 6 sample rows','PCA_sign_convention':'each component loading of largest absolute magnitude made positive; scores flipped identically','heatmap':'five prespecified genes, blind VST row z-score across all 6 libraries, sample SD ddof=1','genes_of_interest':['SIRT3','SIRT6','SIRT7','ACTA2','COL1A1'],'limitations':['Exploratory analysis of six library labels, 3 per group; biological independence, donor origin and pairing not established','Original human MRC-5 metadata also contains inconsistent mouse strain/age fields; source discrepancy retained','No batch adjustment: metadata insufficient to establish batch','These are observed transcriptomes, not predicted virtual-cell results','No inference of protein abundance, causal SIRT effects or clinical performance','PCA separation is descriptive and does not constitute classifier validation']}
pp=R/'evidence/analysis_plan.json'
if pp.exists():
 plan=json.loads(pp.read_text());assert plan['input_sha256']==sha
else:
 pp.write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n');(R/'evidence/analysis_plan.sha256').write_text(hashlib.sha256(pp.read_bytes()).hexdigest()+'\n')
assert hashlib.sha256(pp.read_bytes()).hexdigest()==(R/'evidence/analysis_plan.sha256').read_text().strip()
counts=pd.read_csv(raw,sep='\t',index_col=0)
assert counts.shape==(56734,6) and counts.index.is_unique and not counts.isna().any().any()
assert np.isfinite(counts.to_numpy()).all() and (counts.to_numpy()>=0).all() and np.equal(counts.to_numpy()%1,0).all()
keep=counts.ge(10).sum(axis=1)>=3;filtered=counts.loc[keep].astype('int64');assert all(g in filtered.index for g in plan['genes_of_interest'])
meta=pd.DataFrame({'condition':['control']*3+['tgf']*3},index=counts.columns);meta.to_csv(R/'data/sample_design.csv',index_label='sample')
dds=DeseqDataSet(counts=filtered.T,metadata=meta,design='~condition',fit_type='parametric',refit_cooks=True,n_cpus=2,quiet=False)
dds.deseq2();stat=DeseqStats(dds,contrast=['condition','tgf','control'],alpha=.05,cooks_filter=True,independent_filter=True,n_cpus=2);stat.summary()
res=stat.results_df.copy();res.index.name='gene';res['display_class']='not_selected';valid=res.padj.notna()&np.isfinite(res.log2FoldChange)
res.loc[valid&(res.padj<.05)&(res.log2FoldChange>=1),'display_class']='up';res.loc[valid&(res.padj<.05)&(res.log2FoldChange<=-1),'display_class']='down'
res.to_csv(R/'results/differential_expression.csv.gz',compression='gzip',float_format='%.12g')
res.loc[plan['genes_of_interest']].to_csv(R/'results/five_gene_differential.csv',float_format='%.12g')
np.save(R/'results/normalized_counts.npy',dds.layers['normed_counts'])
dds.vst(use_design=False);vst=np.asarray(dds.layers['vst_counts']);assert vst.shape==(6,len(filtered)) and np.isfinite(vst).all()
var=vst.var(axis=0,ddof=1);idx=np.argsort(-var,kind='stable')[:500];top=list(filtered.index[idx]);X=vst[:,idx]
pca=PCA(n_components=5,svd_solver='full');scores=pca.fit_transform(X)
for k in range(5):
 if pca.components_[k,np.argmax(np.abs(pca.components_[k]))]<0:pca.components_[k]*=-1;scores[:,k]*=-1
pca_rows=[{'sample':sample,'label':('C' if i<3 else 'T')+str(i%3+1),'group':meta.loc[sample,'condition'],'PC1':float(scores[i,0]),'PC2':float(scores[i,1]),'PC3':float(scores[i,2])} for i,sample in enumerate(counts.columns)]
pd.DataFrame(pca_rows).to_csv(R/'results/PCA_sample_scores.csv',index=False,float_format='%.12g');pd.DataFrame({'gene':top,'VST_variance':var[idx]}).to_csv(R/'results/PCA_top500_genes.csv',index=False,float_format='%.12g');np.save(R/'results/PCA_input_centered.npy',X-X.mean(axis=0));np.save(R/'results/PCA_loadings.npy',pca.components_)
heat=[];dots=[];total=counts.sum()
for g in plan['genes_of_interest']:
 j=filtered.index.get_loc(g);v=vst[:,j];z=(v-v.mean())/v.std(ddof=1)
 for i,sample in enumerate(counts.columns):
  heat.append({'gene':g,'sample':sample,'label':pca_rows[i]['label'],'group':pca_rows[i]['group'],'blind_VST':float(v[i]),'row_z':float(z[i])})
  c=int(counts.loc[g,sample]);cpm=c/total[sample]*1e6;dots.append({'gene':g,'sample':sample,'label':pca_rows[i]['label'],'group':pca_rows[i]['group'],'raw_count':c,'library_total':int(total[sample]),'CPM':float(cpm),'log2_CPM1':float(np.log2(cpm+1))})
pd.DataFrame(heat).to_csv(R/'results/five_gene_VST_heatmap.csv',index=False,float_format='%.12g');pd.DataFrame(dots).to_csv(R/'results/five_gene_expression.csv',index=False,float_format='%.12g')
def clean(o):
 if isinstance(o,dict):return {k:clean(v) for k,v in o.items()}
 if isinstance(o,list):return [clean(v) for v in o]
 if isinstance(o,(float,np.floating)):return float(o) if np.isfinite(o) else None
 if isinstance(o,np.integer):return int(o)
 return o
summary=clean({'dataset':'GSE97829','analysis_id':plan['analysis_id'],'input_sha256':sha,'plan_sha256':hashlib.sha256(pp.read_bytes()).hexdigest(),'raw_features':len(counts),'filtered_features':len(filtered),'excluded_low_count_features':int((~keep).sum()),'finite_pvalues':int(res.pvalue.notna().sum()),'finite_padj':int(valid.sum()),'display_up':int((res.display_class=='up').sum()),'display_down':int((res.display_class=='down').sum()),'display_not_selected':int((valid&(res.display_class=='not_selected')).sum()),'display_excluded_NA':int((~valid).sum()),'PCA_feature_count':500,'PCA_variance_ratio':pca.explained_variance_ratio_.tolist(),'PCA_scores':pca_rows,'size_factors':np.asarray(dds.obs['size_factors']).tolist(),'library_totals':total.to_dict(),'five_gene_differential':res.loc[plan['genes_of_interest']].reset_index().to_dict(orient='records'),'heatmap':heat,'expression':dots,'actual_fit_type':dds.uns.get('disp_function_type','see engine log'),'versions':{p:importlib.metadata.version(p) for p in ['pydeseq2','numpy','pandas','scipy','scikit-learn','anndata']},'limitations':plan['limitations'],'is_virtual_cell_prediction':False,'biologically_validated_M1':False,'sources':[{'name':'GEO GSE97829','url':plan['source_url']},{'name':'PyDESeq2 documentation','url':'https://pydeseq2.readthedocs.io/en/stable/auto_examples/plot_minimal_pydeseq2_pipeline.html'},{'name':'DESeq2 official vignette','url':'https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html'}]})
(R/'results/analysis_summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2,allow_nan=False)+'\n');(R/'evidence/package_versions.json').write_text(json.dumps(summary['versions'],indent=2)+'\n')
print(json.dumps({k:summary[k] for k in ['filtered_features','finite_padj','display_up','display_down','display_excluded_NA','PCA_variance_ratio','five_gene_differential']},ensure_ascii=False,indent=2))
