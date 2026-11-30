"""Sync completed scientific checkpoints only; keep original data provenance."""
from pathlib import Path
import json, shutil, zipfile
R=Path(__file__).resolve().parents[1]
S=Path('/workspace/deliverables/fibrocell-dynamics-identification')
T=R/'source-data/identification';T.mkdir(exist_ok=True)
A=json.loads((S/'results/target_data_audit.json').read_text())
payload={'audit':A}
if (S/'results/identifiability.json').exists():
    import csv
    I=json.loads((S/'results/identifiability.json').read_text());payload['identifiability']=I
    shutil.copy2(S/'results/identifiability.json',T/'identifiability.json')
    summary=json.loads((R/'source-data/research-review/summary.json').read_text())
    original=list(csv.DictReader((S.parent/'fibrocell-model-next/data/GSE97829_gene_summary.csv').open(encoding='utf-8-sig')))
    means={g['gene']:{'gene':g['gene'],'control_mean':float(g['control_mean_log2_cpm1']),'tgf_mean':float(g['tgf_mean_log2_cpm1'])} for g in original}
    genes=['SIRT3','SIRT6','SIRT7','ACTA2','COL1A1']
    contexts=[]
    for c in A['direct_endpoint_coverage']:
        if c['dataset']=='GSE97829':rows=[means[g] for g in genes]
        else:
            k='matched24h' if c['dataset']=='GSE298860' else 'endpoint48h'
            data={x['gene']:x for x in summary[k]['primary_results']}
            rows=[{name:data[g][name] for name in ['gene','control_mean','tgf_mean']} for g in genes]
        context=dict(id=c['dataset'],cell='MRC-5',time_h=c['time_h'],observed_doses_ng_ml=[0,10],culture=c['culture'],n_per_group=3,genes=rows,source_url='https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc='+c['dataset'],limitations=[c['use'],'终点组均值；非连续响应预测，非实测0 h。','按来源选择仅查询原研究；不证明用户培养条件与该研究一致。'])
        if c['dataset']=='GSE225159':
            context['observed_doses_ng_ml']=[10]
            context['control_harvest_time_unverified']=True
            context['limitations'].append('未刺激DMSO对照的采样时刻未单独说明；其均值仅作该研究参考，不标为已核实48 h观测。')
            context['control_metadata_url']='https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE225159'
        contexts.append(context)
    payload['registry']={'contexts':contexts,'validated_prediction_domains':[],'target_status':'unparameterized_target_cell'}
    (T/'observation_registry.json').write_text(json.dumps(payload['registry'],ensure_ascii=False,indent=2)+'\n')
    shutil.copy2(S/'results/identifiability.json',R/'dist/downloads/identifiability.json')
    shutil.copy2(S/'results/endpoint_equivalent_curves.csv',R/'dist/downloads/endpoint-equivalent-curves.csv')
    for ext in ['svg','pdf']:
        shutil.copy2(S/'figures'/('endpoint_nonidentifiability.'+ext),R/'dist/figures'/('endpoint-nonidentifiability.'+ext))
    # A separate package preserves checkpoint 01 as an independently reviewable unit.
    with zipfile.ZipFile(R/'dist/downloads/identifiability-source.zip','w',zipfile.ZIP_DEFLATED) as z:
        for f in [S/'analyze_identifiability.py',S/'results/identifiability.json',S/'results/endpoint_equivalent_curves.csv',S/'results/illustrative_equivalent_profiles.json',*sorted((S/'figures').glob('*.svg')),*sorted((S/'figures').glob('*.pdf'))]:z.write(f,str(f.relative_to(S)))
        z.write(S.parent/'fibrocell-expression-analysis/data/raw/GSE97829_tablecounts.txt.gz','data/GSE97829_tablecounts.txt.gz')
        z.write(S.parent/'fibrocell-model-next/data/GSE97829_gene_summary.csv','data/GSE97829_gene_summary.csv')
        z.write(R/'source-data/cell-model/software_profile.json','data/software_profile.json')
        z.write(R/'source-data/cell-model/target_profile.json','data/target_profile.json')
        for f in [R/'dist/assets/response-domain.js',T/'observation_registry.json']:z.write(f,'domain/'+f.name)
        z.writestr('SCOPE.txt','This is an identifiability counterexample, NOT a calibrated virtual cell. All rate choices are illustrative. Real data anchor only the 24 h contrast. Zero at t=0 is a function assumption, not a measured initial state.\nReproduce: install numpy pandas scipy matplotlib; run python analyze_identifiability.py. The script uses packaged data/ when original workspace paths are absent. Raw data checksum is enforced.\nDomain engine: Node.js can require domain/response-domain.js; pass request and domain/observation_registry.json to evaluate().\n')
    d2=Path('/home/agent/Desktop/纤胞智演_动力学识别_分阶段成果/02_可识别性与响应范围');d2.mkdir(parents=True,exist_ok=True)
    for f in [S/'results/identifiability.json',S/'results/endpoint_equivalent_curves.csv',*sorted((S/'figures').glob('*')),T/'observation_registry.json',R/'dist/downloads/identifiability-source.zip']:shutil.copy2(f,d2/f.name)
shutil.copy2(S/'results/target_data_audit.json',T/'target_data_audit.json')
(R/'dist/assets/identification-data.js').write_text('/* Completed public-data checkpoints; no inferred biological rates. */\nwindow.FibroCellIdentification = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n')
for source,name in [('target_data_audit.json','target-data-audit.json'),('target_evidence_catalog.csv','target-evidence-catalog.csv')]:
    shutil.copy2(S/'results'/source,R/'dist/downloads'/name)
audit_files=[S/'results'/n for n in ['target_data_audit.json','Gong2021_qpcr_wells.json','Gong2021_qpcr_wells.csv','target_evidence_catalog.csv']]
if not (R/'dist/downloads/dynamics-audit-source.zip').exists():
  with zipfile.ZipFile(R/'dist/downloads/dynamics-audit-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in [S/'audit_target_data.py',*audit_files,*sorted((S/'evidence/Gong2021_tables').glob('*.xlsx'))]:
        z.write(f,str(f.relative_to(S)))
    z.writestr('SOURCE_AND_SCOPE.txt','Public-data audit, 2026-11-29. Gong et al. 2021 DOI:10.3389/fphar.2021.756131.\nOriginal Excel files are unchanged. Original figures/WB are available in the official supplementaryFiles URL recorded in the JSON manifest.\nThis package excludes the large original image archives; their URL and SHA256 are retained. No kinetic calibration or time-zero measurement has been completed.\nReproduction requires openpyxl and the historical candidate catalog and target_profile paths referenced in the script.\n')
desktop=Path('/home/agent/Desktop/纤胞智演_动力学识别_分阶段成果/01_目标数据审计')
desktop.mkdir(parents=True,exist_ok=True)
for f in audit_files:shutil.copy2(f,desktop/f.name)
shutil.copy2(R/'dist/downloads/dynamics-audit-source.zip',desktop/'原始Excel与核查脚本.zip')
shutil.copy2(S/'evidence/Gong2021_supplementary.zip',desktop/'Gong2021_官方完整补充材料.zip')
(desktop/'说明.txt').write_text('第一阶段：真实目标细胞数据审计已完成。\n新获得5份Excel及公开未裁剪WB；qPCR质量问题尚未核实，不进入拟合。\n目前9项M1参数、4个初值仍为空。未刺激终点不是0 h。\n详见target_data_audit.json与原始Excel与核查脚本.zip。\n网站：https://fibrocell-lab-2026.thankfultetra4.chatgpt.site/#model\n')
print(json.dumps({'checkpoint':A['checkpoint'],'evidence_entries':len(A['datasets']),'desktop':str(desktop),'zip_bytes':(R/'dist/downloads/dynamics-audit-source.zip').stat().st_size},ensure_ascii=False))
