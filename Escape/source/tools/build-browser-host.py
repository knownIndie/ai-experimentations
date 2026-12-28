#!/usr/bin/env python3
"""Prepare the published Escape renderer for the Blood movement experiment.
Inputs: the user's local original public web release at the pinned revision.
No network, no uploads, no private source, no new media. Fail on upstream drift.
"""
import argparse, hashlib, importlib.util, json, re, shutil, subprocess, sys
sys.dont_write_bytecode=True
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument("release",type=Path)
p.add_argument("--base",default="/ai-experimentations/Escape")
p.add_argument("--modules",default="auto",help="auto (every delivered complete module), none, or comma-separated things,programs,traps,ambush,legacy,shots,world,overseer")
args=p.parse_args()
SRC=args.release.resolve(); ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/"web"
BASE=args.base.rstrip("/")
if not re.fullmatch(r"/[A-Za-z0-9_./-]+",BASE) or ".." in BASE: raise SystemExit("Invalid deployment base")
PIN="7b22e45f9759cf92964440bc78b1307ebd280ac7"
branch=subprocess.check_output(["git","-C",str(SRC),"rev-parse","HEAD"],text=True).strip()
if branch!=PIN:raise SystemExit("Expected pinned public release "+PIN)
if subprocess.check_output(["git","-C",str(SRC),"status","--porcelain","--untracked-files=no"],text=True).strip():raise SystemExit("Release has modified tracked files")
OUT.mkdir(exist_ok=True,parents=True)
builtin_modules=['movement','stage']
optional_names=['things','programs','traps','ambush','legacy','shots','world','overseer']
if args.modules=='auto':
 modules=[name for name in optional_names if (ROOT/name/'patch_host.py').is_file() and (OUT/(name+'-adapter.js')).is_file() and (OUT/(name+'.wasm')).is_file()]
else:
 modules=[] if args.modules=='none' else args.modules.split(',')
 if len(set(modules))!=len(modules) or any(name not in optional_names for name in modules):raise SystemExit("Invalid --modules selection")
hooks=[]
if "course-adapter.js" in (OUT/'blood-kernel.js').read_text():
 for f in [ROOT/'engine/patch_course_host.py',OUT/'course-adapter.js']:
  if not f.is_file():raise SystemExit("Incomplete Blood course integration "+str(f))
 spec=importlib.util.spec_from_file_location("escape_course_hook",ROOT/'engine/patch_course_host.py')
 mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);hooks.append(mod.patch);builtin_modules.append('course')
if 'story-adapter.js' in (OUT/'blood-kernel.js').read_text():
 if not (OUT/'story-adapter.js').is_file() or 'course' not in builtin_modules:raise SystemExit("Incomplete story/corruption integration")
 builtin_modules.append('story/corruption')
for name in modules:
 for f in [ROOT/name/'patch_host.py',OUT/(name+'-adapter.js'),OUT/(name+'.wasm')]:
  if not f.is_file():raise SystemExit("Missing required file "+str(f))
 spec=importlib.util.spec_from_file_location(f"escape_{name}_hook",ROOT/name/'patch_host.py')
 mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);hooks.append(mod.patch)
def change(s,a,b):
 if s.count(a)!=1:raise ValueError("Upstream integration point changed: "+a[:75])
 return s.replace(a,b,1)
def webpath(s):return s.replace("/escape-game", BASE)
def put(rel,text):
 path=OUT/rel;path.parent.mkdir(parents=True,exist_ok=True);path.write_text(text)
def copy(rel):
 dest=OUT/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(SRC/rel,dest)
# Only ship the release packages actually referenced by this exact public build. No developer tree or stale bundles.
home=(SRC/"index.html").read_text()
initial=re.findall(r'"/escape-game/(_expo/[^"]+\.js)"',home)
assert len(initial)==3,initial
entry=(SRC/initial[-1]).read_text()
chunks=list(dict.fromkeys(initial+re.findall(r'"/escape-game/(_expo/[^"]+\.js)"',entry)))
assert len(chunks)==8,chunks
for r in chunks:
 s=(SRC/r).read_text()
 if '/__common-' in r:
  for name,original in [('moveBody','G'),('touches','N')]:
   a=f'Object.defineProperty(e,"{name}",{{enumerable:!0,get:function(){{return {original}}}}})'
   s=change(s,a,f'Object.defineProperty(e,"{name}",{{enumerable:!0,get:function(){{return globalThis.EscapeLab.engine==="blood"?globalThis.EscapeBlood.{name}:{original}}}}})')
  # Disable the original release's optional name/progress sharing
  # only in this benchmarking experiment, in both modes.
  collector=re.findall(r'url:"https://docs\.google\.com/forms/[^"]+/formResponse"',s)
  if len(collector)!=1:raise ValueError("Unexpected original reporting configuration")
  s=change(s,collector[0],'url:""')
  # Isolate experiment saves/settings from the real game on the same github.io origin.
  s=change(s,"const t='escape/',c={read(c)","const t='escape-blood-lab/v1/',c={read(c)")
 if '/pages-' in r:
  # Development comparison has no reporting UI: retain local times/records,
  # omit the original optional native-share button as well as the collector.
  s=change(s,'Me=(0,M.jsx)(h.default,{style:G.send,children:(0,M.jsx)(O.TextKey,{label:"send how it went",onPress:R})})','Me=null')
  s=change(s,'function R(){o.default.share({message:(0,j.describeNotes)()}).catch(T)}','function R(){}')
 if '/[page]-' in r:
  s=change(s,'Object.defineProperty(e,"Stage",{enumerable:!0,get:function(){return o}})','Object.defineProperty(e,"Stage",{enumerable:!0,get:function(){return globalThis.EscapeLab.engine==="blood"?globalThis.EscapeBlood.stageClass(o):o}})')
  a="const{ticks:c,between:p}=u.frame(h);if(!this.isPaused)for(let s=0;s<c;s++)this.step();s.audio.setMix((0,t.stageMix)(l.stage),this.page.id),this.inBetween.show(l.stage,this.isPaused?1:p,()=>this.draw(n,o)),this.showResultInTime()"
  b="const{ticks:c,between:p}=u.frame(h);const __a=performance.now();if(!this.isPaused)for(let s=0;s<c;s++)this.step();const __b=performance.now();s.audio.setMix((0,t.stageMix)(l.stage),this.page.id),this.inBetween.show(l.stage,this.isPaused?1:p,()=>this.draw(n,o)),this.showResultInTime();globalThis.EscapeLab.frame(__a,__b,performance.now(),this.isPaused?0:c,l.stage,this.page.id,this.isPaused)"
  s=change(s,a,b)
 for hook in hooks:s=hook(r,s)
 put(r,webpath(s))
for rel in ['canvaskit.js','canvaskit.wasm','icon-192.png','icon-512.png','share.png']:copy(rel)
# Existing WAV/voice/stem files are the user's unchanged game media in the authorized local project.
for f in (SRC/'assets').rglob('*'):
 if f.is_file() and not f.is_symlink():copy(f.relative_to(SRC))
manifest=json.loads((SRC/'manifest.json').read_text());manifest.update(name="Escape · Blood Lab",short_name="Escape Lab",start_url=BASE+'/',scope=BASE+'/')
put('manifest.json',json.dumps(manifest,separators=(',',':')))
routes=['index.html']+[str(f.relative_to(SRC)) for folder in ('play','pages','settings') for f in sorted((SRC/folder).glob('**/index.html'))]
bootstrap="if(typeof globalThis.EscapeBlood?.course?.step!=='function')throw new Error('Missing course adapter.');\n" if 'course' in builtin_modules else ""
if 'story/corruption' in builtin_modules:bootstrap+="if(typeof globalThis.EscapeBlood?.story?.stepStory!=='function'||typeof globalThis.EscapeBlood?.story?.stepCorruptions!=='function')throw new Error('Missing story/corruption adapter.');\n"
for name in modules:
 entry={"things":"initEscapeThings","programs":"initEscapePrograms","traps":"initTraps","ambush":"initAmbush","legacy":"initLegacy","shots":"initShots","world":"initWorld","overseer":"initEscapeOverseer"}[name]
 bootstrap+=f"      {{const mod=await import('{BASE}/{name}-adapter.js'); const start=mod.{entry}||globalThis.{entry}; if(typeof start!=='function') throw new Error('Missing {name} initializer'); await start('{BASE}/{name}.wasm');}}\n"
capabilities=builtin_modules+modules
for r in routes:
 s=webpath((SRC/r).read_text())
 s=change(s,'<title>Escape</title>','<title>Escape · Blood Lab</title>')
 # Defense against external collectors in both engines.
 s=change(s,'<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="connect-src \'self\' blob: data:; form-action \'none\';">')
 s=change(s,'<script src="'+BASE+'/canvaskit.js"></script>','<script src="'+BASE+'/experiment-hud.js" data-blood-modules="'+','.join(capabilities)+'"></script>\n<script src="'+BASE+'/canvaskit.js"></script>')
 s=change(s,'    // The part that draws.',"""    if(globalThis.EscapeLab.engine === 'blood'){
      says.textContent = 'starting Blood movement';
      const bridge = await import('BASEURL/blood-kernel.js');
      const init = bridge.initEscapeBlood || globalThis.initEscapeBlood;
      if(typeof init !== 'function') throw new Error('Blood bridge not loaded.');
      await init('BASEURL/movement.wasm');
      if(!globalThis.EscapeBlood || typeof globalThis.EscapeBlood.moveBody !== 'function' || typeof globalThis.EscapeBlood.touches !== 'function' || typeof globalThis.EscapeBlood.stageClass !== 'function') throw new Error('Blood movement did not initialize. No JS fallback.');
      EXTRA_BOOTSTRAP
    }
    says.textContent = 'opening Escape';
    // The part that draws.""".replace('BASEURL',BASE).replace('EXTRA_BOOTSTRAP',bootstrap))
 put(r,s)
put('experiment-build.json',json.dumps({'originalRelease':PIN,'base':BASE,'scope':'Blood: '+', '.join(capabilities)+'; other page logic in JS, original Skia render','modules':capabilities,'externalProgressSharing':False,'hudSamples':'local only','gameTickHz':120,'routes':[r.removesuffix('/index.html') for r in routes if r.startswith('play/')]},indent=2)+'\n')
print(f"{capabilities}; {len(chunks)} current bundles; {len(routes)} entry points; original {PIN}; base {BASE}")
