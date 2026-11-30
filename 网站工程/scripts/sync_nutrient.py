from pathlib import Path
import json,shutil,zipfile
R=Path(__file__).resolve().parents[1];S=Path('/workspace/deliverables/fibrocell-culture-model');T=R/'source-data/culture'
D=json.loads((S/'results/nutrient_response.json').read_text());shutil.copy2(S/'results/nutrient_response.json',T/'nutrient.json')
(R/'dist/assets/nutrient-data.js').write_text('/* Source table response; not survival kinetics. */\nwindow.FibroNutrientData='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
shutil.copy2(S/'results/nutrient_source_and_cv.csv',R/'dist/downloads/nutrient-source-and-cv.csv')
shutil.copy2(S/'results/nutrient_response.json',R/'dist/downloads/nutrient-response.json')
for name in ['nutrient_validation','nutrient_surface']:
    for ext in ['svg','pdf']:shutil.copy2(S/'figures'/(name+'.'+ext),R/'dist/figures'/(name.replace('_','-')+'.'+ext))
with zipfile.ZipFile(R/'dist/downloads/nutrient-response-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in [S/'build_nutrient.py',S/'results/nutrient_response.json',S/'results/nutrient_source_and_cv.csv',S/'evidence/serumfree_table1.html',S/'evidence/serumfree_table2.html',*sorted((S/'figures').glob('nutrient_*.svg')),*sorted((S/'figures').glob('nutrient_*.pdf'))]:z.write(f,str(f.relative_to(S)))
    z.writestr('SCOPE.txt','Data source https://doi.org/10.1186/s13036-025-00606-9, Table 2. Factual numeric response-table reproduction; full article remains at publisher.\nThe 48 h WST-8-related percentage scale is NOT a survival fraction or absolute cell count. Response normalization and reagent/media wording are unresolved.\nWithin-design mathematical approximation only; no arbitrary environment, time, TGF or cell-death predictions.\nGroup CV abstains on 6 center rows when rank is 20 for 21 coefficients. No independent validation.\nRun build_nutrient.py with Python numpy pandas scipy lxml matplotlib.\n')
desk=Path('/home/agent/Desktop/纤胞智演_培养与生命活动_分阶段成果/04_培养因子与48h终点');desk.mkdir(parents=True,exist_ok=True)
for f in [S/'results/nutrient_response.json',S/'results/nutrient_source_and_cv.csv',*sorted((S/'figures').glob('nutrient_*')),R/'dist/downloads/nutrient-response-source.zip']:shutil.copy2(f,desk/f.name)
(desk/'说明.txt').write_text('第4阶段：培养因子与48 h检测终点。\n46行原表、41种配方，二次经验模型训练R²=0.8886。按完整配方分组留出，40行可评价；MAE约6.09表内百分点，均值参考约10.78。6个中心记录整组留出后剩余设计失秩，故不输出该折估计。\n读数源于WST-8，不能当作存活率、绝对细胞数、凋亡率或DNA/RNA动态。\n原材料段PDGF-BB与表内PDGF-CC、DMEM/SFM措辞及归一化参考仍待核实。模型仅复现表内响应近似，缺少独立验证。\n输入超出原始配方组合覆盖范围、时间非48 h或加入额外TGF后拒绝计算。与上方长期传代轨迹属于不同实验，不能拼接。\n')
print(json.dumps({'checkpoint':'04_culture_factor_endpoint','source_rows':46,'parameters':21,'survival_model':False,'zip_bytes':(R/'dist/downloads/nutrient-response-source.zip').stat().st_size},ensure_ascii=False))
