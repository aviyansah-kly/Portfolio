"""Compare every deployed asset against this exact build, including the binary mesh."""
from pathlib import Path
import sys,hashlib,subprocess,json,concurrent.futures
root=Path('dist')
base=sys.argv[1].rstrip('/')+'/'
def compare(p):
    url=base+('' if p.name=='index.html' else p.relative_to(root).as_posix())
    req=subprocess.run(['curl','--retry','2','--max-time','50','-LsSf','--compressed',url],capture_output=True)
    actual=req.stdout
    digest=hashlib.sha256(actual).hexdigest()
    return {'file':str(p),'ok':req.returncode==0 and actual==p.read_bytes(),'bytes':len(actual),'sha256':digest}
paths=sorted(p for p in root.rglob('*') if p.is_file() and p.name!='_headers')
with concurrent.futures.ThreadPoolExecutor(6) as pool: res=list(pool.map(compare,paths))
print(sum(r['ok'] for r in res),'/',len(res),'identical assets',sum(r['bytes'] for r in res),'bytes')
for r in res:
    if not r['ok']: print('Mismatch',r['file'])
Path('.work').mkdir(exist_ok=True)
Path('.work/asset-check.json').write_text(json.dumps(res,indent=2))
if not all(r['ok'] for r in res):sys.exit(1)
