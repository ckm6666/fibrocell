"""Publish completed culture components without inventing survival outputs."""
from pathlib import Path
import json,shutil,zipfile
R=Path(__file__).resolve().parents[1];S=Path('/workspace/deliverables/fibrocell-culture-model');T=R/'source-data/culture';T.mkdir(exist_ok=True)
D=json.loads((S/'results/culture_growth.json').read_text())
shutil.copy2(S/'results/culture_growth.json',T/'growth.json')
(R/'dist/assets/culture-data.js').write_text('/* Public MRC-5 culture trajectory; one serial-passaged population record. */\nwindow.FibroCultureData='+json.dumps({'growth':D},ensure_ascii=False,separators=(',',':'))+';\n')
for src,dst in [('culture_growth.json','culture-growth.json'),('growth_original_rows.csv','culture-original-rows.csv')]:shutil.copy2(S/'results'/src,R/'dist/downloads'/dst)
for ext in ['svg','pdf']:shutil.copy2(S/'figures'/('culture_growth.'+ext),R/'dist/figures'/('culture-growth.'+ext))
with zipfile.ZipFile(R/'dist/downloads/culture-growth-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in [S/'build_growth.py',S/'analysis_plan.json',S/'evidence/NatAging_extended1.xlsx',S/'results/culture_growth.json',S/'results/growth_original_rows.csv',S/'results/growth_intervals.csv',S/'results/growth_fit_check.json',S/'results/source_manifest.json',S/'figures/culture_growth.svg',S/'figures/culture_growth.pdf']:
        z.write(f,str(f.relative_to(S)))
    z.writestr('SCOPE.txt','Source: https://doi.org/10.1038/s43587-024-00776-z ; Source Data Extended Data Fig.1, sheet Ext Fig 1 A. Original Excel unchanged. Attribution retained in JSON.\nPDL is serial-passaging history, not current dish cell count. First day0 PDL0 has unexplained offset relative to day1 PDL19; it is retained but excluded from rate fitting.\nReplay/PCHIP within 1-140 source days only. No apoptosis, survival, RNA, DNA-damage or changed-environment response is inferred.\nRun build_growth.py with Python numpy scipy openpyxl matplotlib. Source workbook under evidence/.\n')
desk=Path('/home/agent/Desktop/纤胞智演_培养与生命活动_分阶段成果/03_培养历史与条件记录');desk.mkdir(parents=True,exist_ok=True)
for f in [*sorted((S/'results').glob('*')),*sorted((S/'figures').glob('*')),R/'dist/downloads/culture-growth-source.zip']:shutil.copy2(f,desk/f.name)
shutil.copy2(S/'evidence/NatAging_extended1.xlsx',desk/'NatAging_原始生长及衰老数据.xlsx')
rawdesk=desk.parent/'公开材料原件';rawdesk.mkdir(exist_ok=True)
for f in (S/'evidence').iterdir():
    if f.is_file():shutil.copy2(f,rawdesk/f.name)
(desk/'说明.txt').write_text('第3阶段：MRC-5培养历史与条件记录。\n已接入真实32点累积群体倍增（PDL）轨迹，建立时间回放与来源范围内PCHIP插值。首个可用观测为原研究第1天PDL19；回放0天对应此点。\n条件记录：DMEM+10%FBS、37℃、5%CO2、5%O2、持续传代。条件改变后不外推存活或死亡。\nPDL不是当前培养皿细胞数；本阶段没有逐时RNA、DNA损伤或凋亡模型。\n原表第0天到第1天坐标存在未解释跳变，原值保留，不用于速率识别。经验曲线仅作回顾性检查，无独立验证。\n')
print(json.dumps({'growth_points':len(D['points']),'desktop':str(desk),'zip_bytes':(R/'dist/downloads/culture-growth-source.zip').stat().st_size},ensure_ascii=False))
