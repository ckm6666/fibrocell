"""Sync a completed RNA reference-state module; preserve prior snapshots."""
from pathlib import Path
import json,shutil,zipfile
R=Path(__file__).resolve().parents[1];S=Path('/workspace/deliverables/fibrocell-rna-states');T=R/'source-data/rna';T.mkdir(exist_ok=True)
D=json.loads((S/'results/rna_states.json').read_text());shutil.copy2(S/'results/rna_states.json',T/'states.json');shutil.copy2(S/'analysis_plan.json',T/'analysis_plan.json')
(R/'dist/assets/rna-data.js').write_text('/* GSE262856 observed bulk RNA states; not kinetic predictions. */\nwindow.FibroRNAStateData='+json.dumps(D,ensure_ascii=False,separators=(',',':'),allow_nan=False)+';\n')
for name in ['rna_five_genes','rna_state_heatmap','rna_sample_pca']:
    for ext in ['svg','pdf']:shutil.copy2(S/'figures'/(name+'.'+ext),R/'dist/figures'/(name.replace('_','-')+'.'+ext))
downloads={'rna-states.json':'rna_states.json','rna-observations.csv':'eleven_gene_sample_observations.csv','rna-group-summary.csv':'eleven_gene_group_summary.csv','rna-sample-mapping.csv':'sample_mapping.csv','rna-states.xlsx':'RNA状态观测与样本核查.xlsx'}
for dst,src in downloads.items():shutil.copy2(S/'results'/src,R/'dist/downloads'/dst)
with zipfile.ZipFile(R/'dist/downloads/rna-states-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in [S/'analysis_plan.json',S/'analyze_rna.py',S/'fetch_inputs.py',S/'verify_inputs_and_results.py',S/'evidence/download_manifest.json',S/'evidence/GSE262856_family.soft.gz',S/'evidence/samples_parsed.json',*sorted((S/'results').glob('*')),*sorted((S/'figures').glob('*.svg')),*sorted((S/'figures').glob('*.pdf'))]:z.write(f,str(f.relative_to(S)))
    z.writestr('REPRODUCTION_AND_SCOPE.txt','GSE262856: 6 selected bulk RNA samples, proliferating PDL30 vs replicative senescence. Not a time-course or cell-death model. GEO reports 5%FBS; article general methods 10%FBS, unresolved.\n540 entirely missing gene rows are not zero-imputed. RSEM fractional counts are not rounded. No new p-values or DESeq2 fold changes.\nOriginal expression matrix is NOT duplicated in this small web package. Its official download URL and SHA256 are in evidence/download_manifest.json. The desktop release includes the full matrix.\nReproduce: install numpy pandas matplotlib; run python fetch_inputs.py, then python analyze_rna.py. Original metadata and explicit sample mapping are included.\nThe supplied XLSX is a reader-friendly observation/QC workbook; scientific figures are supplied as SVG/PDF.\n')
desk=Path('/home/agent/Desktop/纤胞智演_培养与生命活动_分阶段成果/05_RNA状态观测');desk.mkdir(parents=True,exist_ok=True)
for f in [S/'analysis_plan.json',S/'analyze_rna.py',S/'fetch_inputs.py',S/'verify_inputs_and_results.py',*sorted((S/'results').glob('*')),*sorted((S/'figures').glob('*')),R/'dist/downloads/rna-states-source.zip']:shutil.copy2(f,desk/f.name)
e=desk/'evidence';e.mkdir(exist_ok=True)
for f in (S/'evidence').iterdir():
    if f.is_file():shutil.copy2(f,e/f.name)
(desk/'说明.txt').write_text('第5阶段：MRC-5 RNA参考状态观测。\n从GSE262856的21个样本中，按明确映射选择未转导的Prolif_PDL30_1–3和Sen_Rep_1–3。另15个RAS转导或博来霉素背景样本不合并。\n11个关注基因，共66条逐样本TPM观测：SIRT3/6/7、ACTA2、COL1A1及6个增殖/衰老背景基因。\n输出TPM、log2(TPM+1)、组均值及组均值差。均值差不是DESeq2 log2FC，不表示显著性或因果。\n540个全缺失基因保留为缺失，不补0；PCA中排除。RSEM读数含小数，本阶段不强制整数化、不做新的p值。\nGEO培养字段为5%FBS、5%O2、37℃；论文通用方法为10%FBS，差异未核实。与原PDL培养轨迹不进行逐日联动。\n年轻/复制性衰老为群体参考状态，不是每个细胞的RNA轨迹。M1速率与初值仍待识别。\n完整原始矩阵已在evidence中；网站小源码包通过fetch_inputs.py从GEO获取并校验输入。\n')
print(json.dumps({'checkpoint':'05_RNA_state_observations','observations':len(D['observations']),'selected_samples':len(D['samples']),'desktop':str(desk),'thin_zip_bytes':(R/'dist/downloads/rna-states-source.zip').stat().st_size},ensure_ascii=False))
