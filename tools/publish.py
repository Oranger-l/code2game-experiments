#!/usr/bin/env python3
"""Publish an explicitly reviewed experiment; stdlib only, no recursive uploads."""
import argparse
import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
KINDS = {'.png':'image', '.jpg':'image', '.jpeg':'image', '.webp':'image',
         '.gif':'image', '.mp4':'video', '.webm':'video', '.html':'html'}
MAX_FILE = 25 * 1024**2
MAX_SITE = 750 * 1024**2

def git(*args):
    return subprocess.check_output(['git', '-C', str(ROOT), *args], text=True).strip()

def validate(spec, base):
    if spec.get('public_release') is not True:
        raise ValueError('Set public_release=true only after reviewing all assets and metadata for public release.')
    rid = spec.get('id', '')
    if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,79}', rid):
        raise ValueError('id must be a unique lowercase slug, max 80 characters')
    title, description = spec.get('title'), spec.get('description', '')
    if not isinstance(title,str) or not title.strip() or len(title)>200:
        raise ValueError('title must contain 1–200 characters')
    if not isinstance(description,str) or len(description)>6000:
        raise ValueError('description must be text, max 6000 characters')
    tags=spec.get('tags',[])
    if not isinstance(tags,list) or len(tags)>12 or any(not isinstance(t,str) or len(t)>60 for t in tags):
        raise ValueError('tags must be up to 12 short strings')
    metrics=spec.get('metrics',{})
    if not isinstance(metrics,dict) or len(metrics)>20 or any(not isinstance(v,(str,int,float)) or isinstance(v,bool) for v in metrics.values()):
        raise ValueError('metrics must contain up to 20 scalar values')
    json.dumps(metrics,allow_nan=False)
    assets=spec.get('assets',[])
    if not isinstance(assets,list) or not 1<=len(assets)<=20:
        raise ValueError('Supply 1–20 explicit asset files; no directories/globs')
    result=[]
    for i,a in enumerate(assets):
        p=base / a['source']
        if p.is_symlink() or not p.is_file():raise ValueError('Asset must be a regular file, not a symlink')
        p=p.resolve()
        ext=p.suffix.lower()
        if ext not in KINDS:raise ValueError('Unsupported asset extension: '+ext)
        if not 0<p.stat().st_size<=MAX_FILE:raise ValueError('Each asset must be 1 byte–25 MiB; transcode long videos first')
        label=a.get('label',f'Result {i+1}')
        if not isinstance(label,str) or len(label)>120:raise ValueError('Asset label too long')
        with p.open('rb') as f:digest=hashlib.file_digest(f,'sha256').hexdigest() if hasattr(hashlib,'file_digest') else hashlib.sha256(f.read()).hexdigest()
        name=f'{i+1:02d}-{digest[:16]}{ext}'
        result.append((p,{'path':f'runs/{rid}/{name}','kind':KINDS[ext],'label':label,'bytes':p.stat().st_size,'sha256':digest}))
    run={'id':rid,'title':title,'description':description,'tags':tags,'metrics':metrics,
         'created_at':datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00','Z'),
         'assets':[a for _,a in result]}
    # Source paths and other spec fields deliberately never enter the public index.
    return run,result

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('spec',type=Path)
    ap.add_argument('--publish',action='store_true',help='Commit and push; without this flag only validate')
    args=ap.parse_args()
    specpath=args.spec.resolve()
    run,assets=validate(json.loads(specpath.read_text()),specpath.parent)
    print(json.dumps({'id':run['id'],'assets':len(assets),'bytes':sum(a['bytes'] for _,a in assets),'mode':'publish' if args.publish else 'check'},ensure_ascii=False))
    if not args.publish:return
    with (ROOT/'.publish.lock').open('w') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        if git('branch','--show-current')!='main':raise RuntimeError('Publish from main only')
        if git('status','--porcelain'):raise RuntimeError('Working tree is not clean; resolve existing changes first')
        git('pull','--ff-only','origin','main')
        if git('rev-list','--count','origin/main..HEAD')!='0':raise RuntimeError('Unpushed commits exist; inspect and push them before creating another experiment')
        index=ROOT/'docs/data/experiments.json'
        data=json.loads(index.read_text())
        dest=ROOT/'docs/runs'/run['id']
        if dest.exists() or any(r['id']==run['id'] for r in data['experiments']):raise ValueError('Run id already exists; use a new versioned id')
        current=sum(p.stat().st_size for p in (ROOT/'docs').rglob('*') if p.is_file())
        if current+sum(a['bytes'] for _,a in assets)>MAX_SITE:raise ValueError('Site budget 750 MiB exceeded; archive or use external object storage')
        dest.parent.mkdir(exist_ok=True)
        stage=Path(tempfile.mkdtemp(prefix='.upload-',dir=dest.parent))
        try:
            for source,a in assets:
                target=stage/Path(a['path']).name
                shutil.copyfile(source,target)
                if hashlib.sha256(target.read_bytes()).hexdigest()!=a['sha256']:raise RuntimeError('Source changed during copy; publish only finished files')
            os.replace(stage,dest)
        finally:
            if stage.exists():shutil.rmtree(stage)
        data['experiments'].insert(0,run);data['updated_at']=run['created_at']
        tmp=index.with_suffix('.json.tmp')
        tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
        os.replace(tmp,index)
        git('add','--',str(dest.relative_to(ROOT)),'docs/data/experiments.json')
        git('commit','-m','Publish experiment '+run['id'])
        # Never force push. On a race/failure preserve the commit for an agent to inspect.
        git('push','origin','main')
        config=json.loads((ROOT/'site.json').read_text())
        url=config.get('public_url')
        if url:print(url.rstrip('/')+'/#'+run['id'])
        else:print('Pushed to GitHub. Public hosting is not configured yet; see HOSTING.md.')

if __name__=='__main__':
    try:main()
    except (ValueError,RuntimeError,KeyError,OSError,subprocess.CalledProcessError) as e:
        raise SystemExit('Publish failed: '+str(e))
