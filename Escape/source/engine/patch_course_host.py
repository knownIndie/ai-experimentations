"""Stable hooks against the distributed release; never package private source."""
def patch(file,s):
    if '/__common-' not in str(file):return s
    lines=s.splitlines(keepends=True)
    def found(id):
        indices=[j for j,l in enumerate(lines) if '},'+str(id)+',[' in l]
        if len(indices)!=1:raise ValueError(f'Unknown course module {id}: {len(indices)} matches')
        return indices[0]
    def change(i,a,b):
        if lines[i].count(a)!=1:raise ValueError('Course hook mismatch: '+a[:36])
        lines[i]=lines[i].replace(a,b,1)
    i=found(1853)
    deps=['_.follow','l.stepTraps','n.stepPrograms','x.stepCorruptions','c.rememberReach','D.stepStory','h.stepHazards','y.stepAmbushes','b.stepScrollBars','b.stepBridges','b.stepHunt','b.stepDraggedFloors','b.stepCarryBack','p.stepShots','f.stepSaves','f.stepKey']
    factory='let zzCache;const zzActions=()=>zzCache??(zzCache={'+','.join(d.split('.')[1]+':'+d for d in deps)+'});'
    change(i,'const C={jumps:',factory+'const C={jumps:')
    gate='globalThis.EscapeLab.engine==="blood"'
    change(i,'k=(s,c)=>{const{body:',f'k=(s,c)=>{{if({gate})return globalThis.EscapeBlood.course.step(s,c,zzActions());const{{body:')
    change(i,'aimCamera({body:s,heading:o,attempt:p},l){const u=',f'aimCamera(__stage,l){{if({gate})return globalThis.EscapeBlood.course.aimCamera(__stage,n,l);const{{body:s,heading:o,attempt:p}}=__stage;const u=')
    change(i,'progress:({body:t})=>(0,s.clamp)(t.x/p)',f'progress:({{body:t}})=>{gate}?globalThis.EscapeBlood.course.progress(t.x,p):(0,s.clamp)(t.x/p)')
    for id,names in [(932,['rememberReach','usualReach']),(943,['stepBox']),(1863,['createMood','isRedPlace','stepMood']),(1864,['follow'])]:
        i=found(id)
        import re
        for k in names:
            pat=r'Object\.defineProperty\(e,"'+k+r'",\{enumerable:!0,get:function\(\)\{return (\w+)\}\}\)'
            m=re.search(pat,lines[i])
            if not m:raise ValueError('Unknown course function '+k)
            a=m.group(0);change(i,a,a.replace('return '+m.group(1)+'}',f'return {gate}?globalThis.EscapeBlood.course.{k}:'+m.group(1)+'}'))
    for id,names in [(951,['fileGone','isKeyLit','gateOpen','isHeld','stepStory','addStorySolids']),(1861,['corruptedBy','stepCorruptions'])]:
        i=found(id)
        import re
        for k in names:
            pat=r'Object\.defineProperty\(e,"'+k+r'",\{enumerable:!0,get:function\(\)\{return (\w+)\}\}\)'
            m=re.search(pat,lines[i])
            if not m:raise ValueError('Unknown story function '+k)
            a=m.group(0)
            expr='globalThis.EscapeBlood.story.'+k
            if k=='stepCorruptions':expr='((s,l)=>globalThis.EscapeBlood.story.stepCorruptions(s,l,u))'
            change(i,a,a.replace('return '+m.group(1)+'}',f'return {gate}?'+expr+':'+m.group(1)+'}'))
    return ''.join(lines)
