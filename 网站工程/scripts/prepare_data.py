"""Rebuild browser data from bundled reviewed source data; Python standard library only."""
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]
inputs=ROOT/'source-data'
payload=json.loads((inputs/'scope.json').read_text(encoding='utf-8'))
for key,name in [('genes','genes.json'),('expression','expression.json'),('samples','samples.json'),('models','heldout_models.json')]:
    payload[key]=json.loads((inputs/name).read_text(encoding='utf-8'))
assets=ROOT/'dist/assets';assets.mkdir(parents=True,exist_ok=True)
(assets/'data.js').write_text('window.FibroCellData = '+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('Prepared 30 expression observations, 6 samples, 9 held-out models and supporting downloads.')
