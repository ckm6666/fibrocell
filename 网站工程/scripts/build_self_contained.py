"""Build a self-contained display entry and retain large ZIP downloads as site files.
CSS, ordered classic programs, images, scientific figures and non-ZIP exports travel
with index.html. They do not rely on separately authenticated subresource requests.
"""
from pathlib import Path
import base64,hashlib,html,json,mimetypes,re,shutil,subprocess,tarfile
ROOT=Path(__file__).resolve().parents[1];SOURCE=ROOT/'dist';OUT=ROOT/'.output/public';ORIGIN='https://fibrocell-lab-2026.thankfultetra4.chatgpt.site/'
OUT.mkdir(parents=True,exist_ok=True);(OUT/'downloads').mkdir(exist_ok=True)
# This directory is exclusively generated. Remove only previous generated files.
for f in OUT.rglob('*'):
 if f.is_file():f.unlink()
resources={};manifest=[]
def mime(path):return mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
def register(path):
 rel=path.relative_to(SOURCE).as_posix();data=path.read_bytes();resources[rel]={'mime':mime(path),'base64':base64.b64encode(data).decode('ascii')};manifest.append({'file':rel,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
for directory in ['assets','figures','downloads']:
 for f in sorted((SOURCE/directory).rglob('*')):
  if not f.is_file():continue
  if directory=='assets' and f.suffix in ['.js','.css','.txt','.json']:continue
  if directory=='downloads' and f.suffix=='.zip':
   dest=OUT/f.relative_to(SOURCE);dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(f,dest);dest.chmod(0o644);continue
  register(f)
page=(SOURCE/'index.html').read_text(encoding='utf-8');styles=[]
def css(m):
 path=m[1].split('?')[0];styles.append(path);return '<style data-source="'+html.escape(path)+'">\n'+(SOURCE/path).read_text(encoding='utf-8')+'\n</style>'
page=re.sub(r'<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>',css,page)
scripts=[]
def script(m):
 rel=m[1].split('?')[0];code=(SOURCE/rel).read_text(encoding='utf-8');scripts.append((rel,code));return ''
page=re.sub(r'<script\s+defer\s+src="([^"]+)"></script>',script,page)
assert scripts and scripts[0][0]=='assets/asset-runtime.js'
# Static fallback images can display even before any JavaScript runs. Reuse their
# data URI for downloads instead of embedding the same large bytes twice.
image_index=0
def image(m):
 global image_index
 prefix,path,suffix=m.groups();key=path.split('?')[0];entry=resources[key];image_id='fibro-inline-image-'+str(image_index);image_index+=1
 data_uri='data:'+entry['mime']+';base64,'+entry['base64'];resources[key]={'mime':entry['mime'],'element':image_id}
 return prefix+'id="'+image_id+'" src="'+data_uri+'"'+suffix
page=re.sub(r'(<img\b[^>]*?)src="((?:assets|figures)/[^"?]+)(?:\?[^"]*)?"([^>]*>)',image,page)
# The favicon is also local to the document.
def icon(m):
 key=m[1];entry=resources[key];return 'href="data:'+entry['mime']+';base64,'+entry['base64']+'"'
page=re.sub(r'href="(assets/icon.svg)"',icon,page)
def anchor(m):
 prefix,key,suffix=m.groups();suffix=re.sub(r'\bdownload(?=[ >])','download="'+key.split('/')[-1]+'"',suffix)
 return prefix+'href="'+ORIGIN+key+'" data-fibro-href="'+key+'"'+suffix
page=re.sub(r'(<a\b[^>]*?)href="((?:downloads|figures|assets)/[^"]+)"([^>]*>)',anchor,page)
payload='<script type="application/json" id="fibro-resource-payload">'+json.dumps(resources,separators=(',',':'))+'</script>'
ordered=[]
for rel,code in scripts:
 code=re.sub(r'</script',lambda m:'<\\/script',code,flags=re.I)
 ordered.append('<script data-source="'+html.escape(rel)+'">\n'+code+'\n</script>')
page=page.replace('</body>',payload+'\n'+'\n'.join(ordered)+'\n</body>')
assert not re.search(r'<script\b[^>]*\bsrc=',page,re.I)
assert not re.search(r'<link\b[^>]*rel="stylesheet"',page,re.I)
assert not re.search(r'<img\b[^>]*\bsrc="(?!data:)',page.split('<script type="application/json" id="fibro-resource-payload">')[0],re.I)
(OUT/'index.html').write_text(page,encoding='utf-8',newline='\n');(OUT/'index.html').chmod(0o644)
shutil.copy2(SOURCE/'assets/vendor/THREE-LICENSE.txt',OUT/'THIRD_PARTY_LICENSES.txt');(OUT/'THIRD_PARTY_LICENSES.txt').chmod(0o644)
# The historical standalone illustration remains in source/download archives; it is not a display dependency.
for directory in [OUT,*[f for f in OUT.rglob('*') if f.is_dir()]]:directory.chmod(0o755)
# Each inline program must remain valid independently, preserving the original
# classic-script scope and the load order formerly guaranteed by defer.
for rel,code in scripts:
 result=subprocess.run(['node','--check'],input=code,text=True,encoding='utf-8',capture_output=True)
 assert result.returncode==0,(rel,result.stderr)
release={'delivery':'self_contained_entry','origin':ORIGIN,'static_directory':'.output/public','critical_network_dependencies':0,'embedded_files':len(resources),'inline_programs':[x[0] for x in scripts],'inline_stylesheets':styles,'static_inline_images':image_index,'embedded_file_integrity':manifest,'index_bytes':(OUT/'index.html').stat().st_size,'index_sha256':hashlib.sha256((OUT/'index.html').read_bytes()).hexdigest(),'separate_large_downloads':[f.name for f in (OUT/'downloads').iterdir() if f.is_file()]}
assert release['index_bytes']<25_000_000
r=ROOT/'source-data/release';r.mkdir(exist_ok=True);(r/'delivery.json').write_text(json.dumps(release,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps({k:release[k] for k in ['delivery','critical_network_dependencies','embedded_files','inline_programs','index_bytes']},ensure_ascii=False))
