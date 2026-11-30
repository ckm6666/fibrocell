"""Publish a small assay snapshot and keep complete public originals on the desktop."""
from pathlib import Path
import json,shutil,zipfile
R=Path(__file__).resolve().parents[1];S=Path('/workspace/deliverables/fibrocell-apoptosis');T=R/'source-data/apoptosis';T.mkdir(exist_ok=True)
D=json.loads((S/'results/assay.json').read_text())
for src,dst in [(S/'results/assay.json',T/'assay.json'),(S/'analysis_plan.json',T/'analysis_plan.json')]:shutil.copy2(src,dst)
(R/'dist/assets/apoptosis-data.js').write_text('/* Published image assay observations, not single-cell fate predictions. */\nwindow.FibroApoptosisData='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
for ext in ['svg','pdf']:shutil.copy2(S/'figures'/('caspase_timecourse.'+ext),R/'dist/figures'/('caspase-timecourse.'+ext))
for src,dst in [('assay.json','apoptosis-assay.json'),('caspase_observations.csv','apoptosis-observations.csv'),('caspase_summary.csv','apoptosis-summary.csv'),('营养撤除与凋亡信号_原值核查.xlsx','apoptosis-assay.xlsx')]:shutil.copy2(S/'results'/src,R/'dist/downloads'/dst)
with zipfile.ZipFile(R/'dist/downloads/apoptosis-assay-source.zip','w',zipfile.ZIP_DEFLATED) as z:
 for f in [S/'analysis_plan.json',S/'analyze_assay.py',S/'fetch_inputs.py',S/'verify_assay.py',S/'evidence/source_downloads.json',*sorted((S/'results').glob('*')),*sorted((S/'figures').glob('*.svg')),*sorted((S/'figures').glob('*.pdf'))]:z.write(f,str(f.relative_to(S)))
 z.writestr('REPRODUCTION_AND_SCOPE.txt','Source: https://doi.org/10.1038/s41467-022-32368-z Figure1E. 6 derived MRC-5 backgrounds/medium combinations, 17 observed times, 306 source-cell-localized measurements.\nCaspase3/7 image activity is not a cell fraction or survival curve. VEC is retroviral vector control and MYC is MYC-ERT2, both with 200nM4-OHT pretreatment. No arbitrary-time, concentration, environment or native-MRC5 death prediction.\nOriginal 15.6MB workbook is NOT duplicated in this web package; full original is on the desktop. Download URL and SHA256 are in evidence/source_downloads.json. Install numpy pandas openpyxl matplotlib; run python fetch_inputs.py, python analyze_assay.py, then python verify_assay.py.\nFigure1A endpoint labeling discrepancy is unresolved and that assay is not incorporated.\n')
desktop=Path('/home/agent/Desktop/纤胞智演_培养与生命活动_分阶段成果/06_营养撤除与凋亡信号');desktop.mkdir(exist_ok=True)
for folder in ['evidence','results','figures']:
 (desktop/folder).mkdir(exist_ok=True)
 for f in (S/folder).iterdir():
  if f.is_file():shutil.copy2(f,desktop/folder/f.name)
for name in ['analysis_plan.json','analyze_assay.py','fetch_inputs.py','verify_assay.py']:shutil.copy2(S/name,desktop/name)
shutil.copy2(S/'results/营养撤除与凋亡信号_原值核查.xlsx',desktop/'营养撤除与凋亡信号_原值核查.xlsx')
shutil.copy2(R/'dist/downloads/apoptosis-assay-source.zip',desktop/'分析脚本与结果.zip')
(desktop/'说明.txt').write_text('第6阶段：营养撤除与凋亡信号参考实验。\n来源为2022年Nature Communications论文Figure1E的原始Excel；不是从图片估读。6种细胞/培养组合、0–48h每3h一个原时点，各3源数据列，共306条观测。每条保留工作表、数值单元格、标题单元格和时间单元格。\nVEC空载体与MYC-ERT2均为改造背景，均接受200nM4-OHT预处理24h；不是普通未处理MRC-5。DMEM、ALL、撤除谷氨酰胺保留源标签。\n图像Caspase3/7读出不等于细胞死亡比例或存活率；没有连续浓度、营养消耗、温度/气体响应模型。不与上一PDL或RNA研究拼成同一条轨迹。\nFigure1A流式终点有标签顺序疑似不一致，本轮不接入其数值。源码与质量记录在对应目录；Excel为整理结果，完整15.6MB原始工作簿位于evidence/MYC_source_data.xlsx。\n')
print(json.dumps({'desktop':str(desktop),'source_observations':306,'web_source_zip_bytes':(R/'dist/downloads/apoptosis-assay-source.zip').stat().st_size},ensure_ascii=False))
