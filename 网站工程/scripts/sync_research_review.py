"""Synchronize v0.2 public-data evidence; preserve the historical v0.1 model snapshot."""
from pathlib import Path
import json,shutil,hashlib
R=Path(__file__).resolve().parents[1];S=Path('/workspace/deliverables/fibrocell-model-next');T=R/'source-data/research-review';T.mkdir(exist_ok=True)
files={'summary':'results/review_summary.json','endpoint_plan':'evidence/frozen_endpoint_test_plan.json','followup_plan':'evidence/frozen_24h_followup_plan.json','mapping_clarification':'evidence/24h_mapping_clarification.json','PAR_evidence':'data/PAR_duplicate_evidence.json'}
for key,rel in files.items():
 if (S/rel).exists():shutil.copy2(S/rel,T/(key+'.json'))
 if not (T/(key+'.json')).exists():raise FileNotFoundError(T/(key+'.json'))
D=json.loads((T/'summary.json').read_text());D['current_source_overrides']={'D07':{'limit':'已用于条件性探索基线：原样沿用24 h效应的主要读出误差劣于零响应。44组重复均有X/Y PAR注释证据，五靶基因唯一且属常染色体；原始比对参考仍未核实。已查看结果，后续调参后不可再称为全新盲法留出。','evidence_scope':'10 ng/mL、48 h，3对照+3刺激；共培养组未纳入本轮检验。不是与D01配对的时间点。'}}
D['current_quality_overrides']={'Q05':{'effect':'人类GENCODE注释支持五靶基因和PAR重复解释，但不能核实原始比对；仅开展附条件的探索性基线检验。','remedy':'保留原始参考冲突；未经原始流程核实，不声明完整数据质量通过或M1已验证。'},'Q06':{'finding':'44组重复ID均对应GENCODE v34的X/Y伪常染色体区记录；五靶基因均唯一且位于常染色体。','effect':'本轮三种分母政策的五基因效应最大差异0.000255；仍不能确定每行X/Y来源或正确聚合政策。','remedy':'不自动修订原计数；保留三种政策敏感性结果、官方注释原行与尚未解决的比对问题。'}}
(R/'dist/assets/review-data.js').write_text('/* Public-data review v0.2; scripts/sync_research_review.py. */\nwindow.FibroCellReviewData = '+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
items={'model-review-v02.pdf':S/'artifacts/纤胞智演_独立数据复核与预测基线检验_v0.2.pdf','model-review-v02.xlsx':S/'artifacts/纤胞智演_独立数据复核与预测基线检验_v0.2.xlsx','model-review-v02-source.zip':S.parent/'纤胞智演_数据复核与基线检验_v0.2.zip','model-review-v02.json':S/'results/review_summary.json'}
for name,src in items.items():
 dst=R/'dist/downloads'/name
 if src.exists():shutil.copy2(src,dst)
 elif not dst.exists():raise FileNotFoundError(src)
if (S/'artifacts/five_gene_cross_study.png').exists():shutil.copy2(S/'artifacts/five_gene_cross_study.png',R/'dist/assets/five-gene-cross-study.png')
(T/'provenance.json').write_text(json.dumps([{'file':rel,'snapshot':key+'.json','sha256':hashlib.sha256((T/(key+'.json')).read_bytes()).hexdigest()} for key,rel in files.items()],ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'gene_outcomes':D['verification']['gene_outcomes_verified'],'catalog_entries':len(D['dataset_catalog']),'downloads':len(items),'M1_validated':False}))
