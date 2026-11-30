"""Sync reviewed scientific model artifacts into the existing workbench."""
from pathlib import Path
import json,shutil,hashlib
ROOT=Path(__file__).resolve().parents[1]
SOURCE=Path('/workspace/deliverables/fibrocell-mechanistic-model')
target=ROOT/'source-data/cell-model';target.mkdir(parents=True,exist_ok=True)
files={'states':'data/state_variables.json','edges':'data/mechanism_edges.json','sources':'data/sources.json','samples':'data/sample_audit.json','parameter_gaps':'data/parameter_gaps.json','acquisition_plan':'data/data_acquisition_plan.json','quality_findings':'evidence/data_quality_findings.json','spec':'model/model_spec.json','validation':'model/validation_plan.json','target_profile':'model/parameters_mrc5_template.json','software_profile':'model/parameters_software_check.json','verification':'results/numerical_verification.json','holdout_quality':'evidence/GSE225159_prevalidation_quality.json'}
payload={};provenance=[]
for key,rel in files.items():
 local=target/(key+'.json')
 if SOURCE.exists():shutil.copy2(SOURCE/rel,local)
 if not local.exists():raise FileNotFoundError(local)
 payload[key]=json.loads(local.read_text());provenance.append({'key':key,'source':rel,'sha256':hashlib.sha256(local.read_bytes()).hexdigest()})
payload['snapshot_date']='2026-11-28';payload['resource_constraint']='public_data_only'
(ROOT/'dist/assets/model-data.js').write_text('/* Reviewed cell-model records; rebuild with scripts/sync_cell_model.py. */\nwindow.FibroCellModelData = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n')
(ROOT/'source-data/cell-model/provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2)+'\n')
items={
 'cell-model-guide.pdf':SOURCE/'纤胞智演_细胞模型构建说明.pdf',
 'cell-model-workbook.xlsx':SOURCE/'纤胞智演_细胞模型构建工作簿.xlsx',
 'cell-model-source.zip':Path('/workspace/deliverables/纤胞智演_细胞模型构建_v0.1.zip'),
 'cell-model-spec.json':SOURCE/'model/model_spec.json',
 'cell-state-variables.csv':SOURCE/'data/state_variables.csv',
 'cell-mechanism-edges.csv':SOURCE/'data/mechanism_edges.csv'}
for name,src in items.items():
 dst=ROOT/'dist/downloads'/name
 if src.exists():shutil.copy2(src,dst)
 elif not dst.exists():raise FileNotFoundError(src)
print(json.dumps({'dynamic_states':len(payload['spec']['state_order']),'missing_target_parameters':sum(v is None for v in payload['target_profile']['parameters'].values()),'datasets':len(set(x['dataset'] for x in payload['samples'])),'downloads_synced':len(items)}))
