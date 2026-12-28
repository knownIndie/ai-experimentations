#!/usr/bin/env python3
"""Build the exact, checksummed Pages publication file list. No network or uploads.
All payloads originate in Escape/web, and its *contents* (not the directory)
mount at /<repo>/Escape/. Deliberately include only the current build's routes,
explicit bytecode/adapters, and published original static dependencies.
"""
from pathlib import Path
import argparse, hashlib, json, re
p=argparse.ArgumentParser();p.add_argument('--report',type=Path);p.add_argument('--source-report',type=Path);p.add_argument('--combined-report',type=Path);args=p.parse_args()
ROOT=Path(__file__).resolve().parents[1];WEB=ROOT/'web';spec=json.loads((WEB/'experiment-build.json').read_text())
allow={'index.html','pages/index.html','settings/index.html','canvaskit.js','canvaskit.wasm','icon-192.png','icon-512.png','share.png','manifest.json','experiment-hud.js','experiment-build.json','blood-kernel.js','movement.wasm'}
allow.update(r.rstrip('/')+'/index.html' for r in spec['routes'])
for m in spec['modules']:
 if m not in ('movement','stage','course','story/corruption'):allow.update({m+'.wasm',m+'-adapter.js'})
# Every relative ES module dependency of the declared adapter entrypoints.
# Do not include stale adapters just because a previous build left them in web/.
seen=set();queue=[f for f in allow if f.endswith('.js') and f!='canvaskit.js']
while queue:
 f=queue.pop()
 if f in seen:continue
 seen.add(f)
 for dep in re.findall(r'''(?:from\s+|import\s*\(?\s*)["'](\./[^\"']+?\.js)["']''',(WEB/f).read_text()):
  dst=(WEB/f).parent/dep
  resolved=dst.resolve().relative_to(WEB.resolve()).as_posix();allow.add(resolved);queue.append(resolved)
allow.update(str(f.relative_to(WEB)) for sub in ['_expo','assets'] for f in (WEB/sub).rglob('*') if f.is_file() and not f.is_symlink() and not any(x.startswith('.') for x in f.relative_to(WEB).parts))
files=[];total=0
for f in sorted(allow):
 fp=WEB/f
 if not fp.is_file() or fp.is_symlink():raise SystemExit('Missing deploy file: '+f)
 raw=fp.read_bytes();total+=len(raw);files.append({'path':'Escape/'+f,'sourceFile':'web/'+f,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'gitBlob':hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\x00'+raw).hexdigest()})
report={'basePath':spec['base']+'/','originRelease':spec['originalRelease'],'modules':spec['modules'],'fileCount':len(files),'bytes':total,'files':files}
if args.report:args.report.write_text(json.dumps(report,indent=2)+'\n')
else:print(json.dumps(report,indent=2))

# Publish explicitly whitelisted experiment source, with no private TS files,
# developer credentials, compiler download, private recordings, generated caches
# or stale build snapshot. Source adapters are intentionally duplicated in
# source/web to make an independent local rebuild trivial.
if args.source_report or args.combined_report:
 logical={x for x in ['README.md','browser-host.md','THIRD-PARTY-NOTICES.md'] if (ROOT/x).is_file()}
 for d in ['engine','programs','traps','ambush','things','legacy','shots','world','overseer']:
  for f in (ROOT/d).iterdir():
   if not f.is_file() or f.is_symlink():continue
   if f.suffix in ('.blood','.py','.mjs','.md') or f.name=='parity-results.json':logical.add(f.relative_to(ROOT).as_posix())
 for d in ['tools','tests']:
  for f in (ROOT/d).iterdir():
   if not f.is_file() or f.is_symlink():continue
   if f.suffix in ('.py','.md','.mjs','.cjs','.json') and f.stat().st_size>0:logical.add(f.relative_to(ROOT).as_posix())
 for f in allow:
  if f.endswith('.js') and '/' not in f and f!='canvaskit.js':logical.add('web/'+f)
 source_files=[]
 for f in sorted(logical):
  raw=(ROOT/f).read_bytes();dest='Escape/README.md' if f=='README.md' else 'Escape/source/'+f
  source_files.append({'path':dest,'sourceFile':f,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'gitBlob':hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\x00'+raw).hexdigest()})
 source_total=sum(x['bytes'] for x in source_files)
 source_spec={'basePath':spec['base']+'/','originRelease':spec['originalRelease'],'fileCount':len(source_files),'bytes':source_total,'files':source_files}
 combined={**report,'fileCount':len(files)+len(source_files),'bytes':total+source_total,'files':files+source_files,'runtimeFileCount':len(files),'sourceFileCount':len(source_files)}
 for dst,val in [(args.source_report,source_spec),(args.combined_report,combined)]:
  if dst:dst.write_text(json.dumps(val,indent=2)+'\n')
