"""Copy completed scientific results; this preserves earlier model/CPM snapshots."""
from pathlib import Path
import json,shutil,gzip
R=Path(__file__).resolve().parents[1];S=Path('/workspace/deliverables/fibrocell-scientific-figures');T=R/'source-data/scientific-figures';T.mkdir(exist_ok=True)
for rel in ['results/analysis_summary.json','results/verification.json','evidence/analysis_plan.json','evidence/package_versions.json','results/figure_manifest.json','scripts/analyze_transcriptome.py','scripts/render_figures.py','scripts/verify_analysis.py']:
 src=S/rel;dst=T/src.name
 if src.exists():shutil.copy2(src,dst)
 elif not dst.exists():raise FileNotFoundError(src)
D=json.loads((T/'analysis_summary.json').read_text());(R/'dist/assets/scientific-data.js').write_text('/* Recorded exploratory RNA-seq analysis. */\nwindow.FibroScientificData = '+json.dumps(D,ensure_ascii=False,separators=(',',':'),allow_nan=False)+';\n')
F=R/'dist/figures';F.mkdir(exist_ok=True)
for key in ['volcano','pca-2d','pca-3d','heatmap','expression']:
 for ext in ['svg','pdf','png']:
  src=S/'figures'/f'{key}.{ext}';dst=F/src.name
  if src.exists():shutil.copy2(src,dst)
  elif not dst.exists():raise FileNotFoundError(src)
for name,src in {'scientific-figures.zip':S.parent/'纤胞智演_科研制图与分析资料_v1.zip','PCA-sample-scores.csv':S/'results/PCA_sample_scores.csv','five-gene-VST.csv':S/'results/five_gene_VST_heatmap.csv','five-gene-CPM.csv':S/'results/five_gene_expression.csv'}.items():
 dst=R/'dist/downloads'/name
 if src.exists():shutil.copy2(src,dst)
 elif not dst.exists():raise FileNotFoundError(src)
with gzip.open(S/'results/differential_expression.csv.gz','rb') as f:(R/'dist/downloads/differential-expression.csv').write_bytes(f.read())
methods={'plan':json.loads((T/'analysis_plan.json').read_text()),'software_versions':D['versions'],'verification':json.loads((T/'verification.json').read_text()),'figure_manifest':json.loads((T/'figure_manifest.json').read_text()),'source':D['sources']}
(R/'dist/downloads/scientific-methods.json').write_text(json.dumps(methods,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'figure_files':15,'tested_genes':D['filtered_features'],'PCA_points':len(D['PCA_scores'])}))
