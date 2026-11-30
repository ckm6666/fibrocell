"""Verify archived files against their recorded byte counts and SHA256 values."""
from pathlib import Path,PurePosixPath
import hashlib,json,sys
R=Path(__file__).resolve().parent
name=sys.argv[1] if len(sys.argv)>1 else ('backup-manifest.json' if (R/'backup-manifest.json').exists() else 'source-manifest.json')
D=json.loads((R/name).read_text());total=0
for item in D['files']:
    rel=PurePosixPath(item['path']);assert not rel.is_absolute() and '..' not in rel.parts
    p=R/str(rel);assert p.is_file() and not p.is_symlink(),str(rel)
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    assert p.stat().st_size==item['bytes'] and h.hexdigest()==item['sha256'],str(rel)
    total+=item['bytes']
print(json.dumps({'verified_files':len(D['files']),'verified_bytes':total,'site_version':D['publication']['site_version'],'source_commit':D['publication']['commit_sha'],'integrity':'passed'},ensure_ascii=False,indent=2))
