"""Fetch and verify only the CC0 source data. This script is not needed during a Vite build."""
import hashlib,json,os,subprocess,concurrent.futures
from pathlib import Path
manifest=json.loads(Path(__file__).with_name('makehuman.json').read_text())
dest=Path(os.getenv("MH_DATA",".work/mh"))
dest.mkdir(parents=True,exist_ok=True)
def get(entry):
    path,expected=entry
    target=dest/Path(path).name
    if target.is_file():data=target.read_bytes()
    else:
        url='https://raw.githubusercontent.com/makehumancommunity/makehuman/'+manifest['revision']+'/'+path
        data=subprocess.check_output(['curl','--fail','--location','--silent','--show-error','--retry','2',url])
    digest=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\x00'+data).hexdigest()
    if digest!=expected or b'CC0' not in data:
        raise ValueError('Unverified asset or license '+path)
    if not target.exists():target.write_bytes(data)
    return target
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    verified=list(pool.map(get,manifest['files'].items()))
print(len(verified),'verified CC0 source files')
