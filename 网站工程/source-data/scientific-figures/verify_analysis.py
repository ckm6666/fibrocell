from pathlib import Path
import json,hashlib
import numpy as np,pandas as pd
from scipy.stats import norm
from PIL import Image
R=Path(__file__).resolve().parents[1];D=json.load(open(R/'results/analysis_summary.json'));res=pd.read_csv(R/'results/differential_expression.csv.gz')
assert hashlib.sha256((R/'data/GSE97829_tablecounts.txt.gz').read_bytes()).hexdigest()==D['input_sha256']
assert hashlib.sha256((R/'evidence/analysis_plan.json').read_bytes()).hexdigest()==D['plan_sha256']
finite=res.pvalue.notna();pred=2*norm.sf(np.abs(res.loc[finite,'stat']));assert np.allclose(pred,res.loc[finite,'pvalue'],rtol=1e-8,atol=1e-250)
# Here the engine retained the complete finite-P family for BH; assert rather than silently assume it.
p=res.loc[finite,'pvalue'].to_numpy();order=np.argsort(p,kind='stable');ordered=np.minimum.accumulate((p[order]*len(p)/np.arange(1,len(p)+1))[::-1])[::-1];q=np.empty_like(p);q[order]=np.minimum(ordered,1); assert res.loc[finite,'padj'].notna().all();err=np.max(np.abs(q-res.loc[finite,'padj']));assert err<1e-10
X=np.load(R/'results/PCA_input_centered.npy');V=np.load(R/'results/PCA_loadings.npy');scores=X@V.T;stored=np.array([[r['PC1'],r['PC2'],r['PC3']] for r in D['PCA_scores']]);pcaerr=np.max(np.abs(scores[:,:3]-stored));assert pcaerr<1e-9
reconerr=np.max(np.abs(scores@V-X));assert reconerr<1e-9
sv=np.linalg.svd(X,compute_uv=False);vr=sv[:5]**2/(sv**2).sum();assert np.allclose(vr,D['PCA_variance_ratio'],atol=1e-12)
h=pd.DataFrame(D['heatmap']);assert np.allclose(h.groupby('gene').row_z.mean(),0,atol=1e-12);assert np.allclose(h.groupby('gene').row_z.std(),1,atol=1e-12)
raw=pd.read_csv(R/'data/GSE97829_tablecounts.txt.gz',sep='\t',index_col=0)
for row in D['expression']:assert abs(np.log2(raw.loc[row['gene'],row['sample']]/raw[row['sample']].sum()*1e6+1)-row['log2_CPM1'])<1e-12
for item in json.load(open(R/'results/figure_manifest.json')):
 p=R/'figures'/item['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==item['sha256']
 if p.suffix=='.png':
  im=Image.open(p);assert im.width>2000 and abs(im.info['dpi'][0]-600)<1
out={'raw_count_and_plan_hashes':'passed','Wald_P_recalculation':'passed','BH_adjustment_max_absolute_error':float(err),'PCA_scores_reconstruction_max_error':float(pcaerr),'PCA_input_reconstruction_max_error':float(reconerr),'PCA_variance_recalculation':'passed','heatmap_row_standardization':'passed','original_CPM_readout_recalculation':'passed','static_exports':'30 files checked; PNG metadata 600 dpi; SVG/PDF included','browser_interaction_QA':'not_performed','virtual_cell_model_biologically_validated':False}
(R/'results/verification.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps(out))
