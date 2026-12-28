#!/usr/bin/env python3
"""Build Blood modules into a separate directory, check twice, and verify shipped bytes.
Never modifies web assets or original repository. Python 3 + Node + pinned Blood + LLVM.
"""
import argparse, hashlib, json, os, pathlib, re, shutil, subprocess, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
LOCK = json.loads((ROOT / "tools/blood-toolchain-lock.json").read_text())
p = argparse.ArgumentParser(description=__doc__)
p.add_argument("--blood", default=os.environ.get("BLOOD_BIN") or shutil.which("blood"))
p.add_argument("--cc", default=os.environ.get("BLOOD_CC") or shutil.which("clang"))
p.add_argument("--wasm-ld", default=os.environ.get("BLOOD_WASM_LD") or shutil.which("wasm-ld"))
p.add_argument("--packages", nargs="+", choices=tuple(LOCK["modules"]), default=list(LOCK["modules"]))
p.add_argument("--out", type=pathlib.Path, required=True)
p.add_argument("--compare-web", action="store_true", help="Fail unless fresh hashes equal web artifacts")
p.add_argument("--allow-other-llvm", action="store_true", help="Report non-reference tool versions; hashes may differ")
a = p.parse_args()
def fail(msg): raise SystemExit(msg)
def tool(path):
    if not path: fail("Specify --blood, --cc and --wasm-ld or set their environment variables")
    loc = pathlib.Path(path).expanduser()
    if not loc.is_file():
        found = shutil.which(path)
        if not found: fail("Tool not found: " + path)
        return str(pathlib.Path(found).resolve())
    return str(loc.absolute()) # do not resolve llvm tool symlinks; basename may change behavior
blood, cc, wasm_ld = map(tool, (a.blood, a.cc, a.wasm_ld))
env = dict(os.environ, BLOOD_CC=cc, BLOOD_WASM_LD=wasm_ld)
def invoke(args, cwd=ROOT):
    res=subprocess.run(args, cwd=cwd, env=env, text=True, capture_output=True)
    if res.returncode: fail("Command failed: "+str(args)+"\n"+res.stdout+"\n"+res.stderr)
    return res.stdout.strip()
version = invoke([blood, "--version"])
if version != f'blood {LOCK["blood"]["version"]} (store vintage {LOCK["blood"]["storeVintage"]})':
    fail("Wrong Blood compiler/store: " + version)
clang = invoke([cc, "--version"]).splitlines()[0]
lld = invoke([wasm_ld, "--version"]).splitlines()[0]
if not a.allow_other_llvm and (not re.search(r'\bclang version '+re.escape(LOCK["referenceClang"])+r'\b',clang) or lld != LOCK["referenceLinker"]):
    fail("Wrong LLVM reference versions: "+clang+" / "+lld+ "; use --allow-other-llvm only for non-reference rebuild")
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def source_hashes(folder):
    return {str(f.relative_to(folder)):sha(f) for f in sorted(folder.rglob("*.blood")) if f.is_file()}
out=a.out.resolve()
if out.is_relative_to((ROOT/"web").resolve()):
    fail("--out must be separate from web/")
out.mkdir(exist_ok=True, parents=True)
report={"compiler":version,"clang":clang,"linker":lld,"target":LOCK["target"],"emit":LOCK["emit"],"comparedShipped":a.compare_web,"modules":{}}
# Fresh build twice under different output locations. Never overwrite source or any live web asset.
# Calling check/lint before build also flags syntax/layout errors in compiler-visible modules.
with tempfile.TemporaryDirectory(prefix="blood-rebuild-") as tmp:
    for key in a.packages:
        m=LOCK["modules"][key]; folder=ROOT/m["directory"]
        sources=source_hashes(folder)
        if "package.blood" not in sources: fail("Source package missing: "+m["directory"])
        declared=(folder/"package.blood").read_text()
        if not re.search(r'name:\s*"'+re.escape(m["package"])+'"',declared): fail("Wrong manifest package: "+key)
        for action in (["check",*[f for f in sources if f != "package.blood"]],["lint",m["package"]]):
            invoke([blood,*action],cwd=folder)
        one=pathlib.Path(tmp)/("one-"+m["file"])
        two=pathlib.Path(tmp)/("two-"+m["file"])
        flags=[blood,"build",m["package"],"--emit",LOCK["emit"],"--target",LOCK["target"],"-o"]
        invoke([*flags,str(one)],cwd=folder); invoke([*flags,str(two)],cwd=folder)
        digest=sha(one)
        if digest!=sha(two): fail("Non-deterministic output bytes: "+key)
        if sources!=source_hashes(folder): fail("Source changed while rebuilding: "+key)
        abi=json.loads(invoke(["node","-e",'''
const fs=require("node:fs"),file=process.argv[1],m=new WebAssembly.Module(fs.readFileSync(file));
const e=WebAssembly.Module.exports(m),i=WebAssembly.Module.imports(m);
process.stdout.write(JSON.stringify({exports:e,imports:i}));
''',str(one)]))
        names={r["name"] for r in abi["exports"]}
        if abi["imports"] or not {"memory", "blood_alloc", "blood_free"} <= names:
            fail("Unexpected ABI/imports for "+key)
        declared_symbols=re.search(r'symbols\s*:\s*\[(.*?)\]',declared,flags=re.S)
        if not declared_symbols: fail("No FFI symbols list: "+key)
        expected=set(re.findall(r'"([^"]+)"',declared_symbols.group(1)))
        if not expected or not expected <= names: fail("Wasm missed expected export(s): "+str(expected-names))
        shipped=ROOT/"web"/m["file"]
        shipped_digest=sha(shipped) if shipped.is_file() else None
        if a.compare_web and digest != shipped_digest: fail("Fresh build != shipped wasm: "+key+" ("+digest+" vs "+str(shipped_digest)+")")
        shutil.copyfile(one,out/m["file"])
        report["modules"][key]={"sources":sources,"sha256":digest,"bytes":one.stat().st_size,"repeatedBuildsEqual":True,"checkPassed":True,"lintPassed":True,"shippedSha256":shipped_digest,"ffiSymbols":sorted(expected),**abi}
        print(key+": "+str(one.stat().st_size)+" bytes; "+digest+"; check/lint and repeat build passed")
(out/"blood-rebuild-report.json").write_text(json.dumps(report,indent=2)+"\n")
