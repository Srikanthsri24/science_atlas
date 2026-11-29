import json,subprocess,sys,time
from pathlib import Path
root=Path(__file__).resolve().parent
state=json.loads((root/'state.json').read_text());work=Path(state['worktree']);node='/Users/macbookpro/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node'
steps=[('frozen-reviewed-sources',['python3','scripts/chemistry/update_progress.py']),('typescript',[node,'node_modules/typescript/bin/tsc','--noEmit','--incremental','--tsBuildInfoFile','/tmp/science-atlas-0150-publish.tsbuildinfo']),('tests',[node,'--test','--test-concurrency=2','tests/*.test.mjs']),('inventory',[node,'scripts/validate-inventory.mjs']),('ledger',[node,'scripts/concept-ledger.mjs']),('practicals',[node,'scripts/review-practicals.mjs']),('concept-reviews',[node,'scripts/review-concepts.mjs']),('prepare-public',[node,'scripts/prepare-public.mjs']),('pages-build',[node,'node_modules/vite/bin/vite.js','build','--base=/science_atlas/'])]
results=[]
for name,command in steps:
 if name=='tests':command=command[:-1]+[str(p.relative_to(work)) for p in sorted((work/'tests').glob('*.test.mjs'))]
 (root/'validation-state.json').write_text(json.dumps(dict(status='running',current=name,completed=results,worktree=str(work)),indent=2)+'\n')
 start=time.time()
 with (root/(name+'.txt')).open('w') as log:code=subprocess.call(command,cwd=work,stdout=log,stderr=subprocess.STDOUT)
 results.append(dict(step=name,exitCode=code,seconds=round(time.time()-start,2)));print(name,code,flush=True)
 if code:
  (root/'validation-state.json').write_text(json.dumps(dict(status='failed',completed=results,worktree=str(work)),indent=2)+'\n');sys.exit(code)
assert (work/'data/chemistry-labs.json').read_bytes()==(work/'public/data/chemistry-labs.json').read_bytes()==(work/'dist/data/chemistry-labs.json').read_bytes()
(root/'validation-state.json').write_text(json.dumps(dict(status='passed',completed=results,worktree=str(work),cataloguesByteIdentical=True),indent=2)+'\n')
