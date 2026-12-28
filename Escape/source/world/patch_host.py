"""Pure geometry goes through the new compiler only in Blood mode."""
def patch(file,s):
 if '/__common-' not in str(file):return s
 parts=s.splitlines(keepends=True);hits=[i for i,l in enumerate(parts) if l.rstrip().endswith('},945,[817,933,950,947,942,949,944,951]);')]
 if len(hits)!=1:raise ValueError('World layout moved in original release')
 i=hits[0];l=parts[i]
 start='const S=700,b=34';enter='O=(S,O,h)=>{'
 deps=['n.holesOf','c.floorOffset','f.isFloorGone','f.TRAPS','c.bridgeLook','c.scrollOffset','s.addProgramSolids','u.addStorySolids','l.addHazardSolids','n.addAmbushSolids']
 if l.count(start)!=1 or l.count(enter)!=1:raise ValueError('Unsupported original world assembler')
 decl='let zzWorld;const zzd=()=>zzWorld??(zzWorld={'+','.join(d.split('.')[1]+':'+d for d in deps)+'});'
 parts[i]=l.replace(start,decl+start,1).replace(enter,enter+'if(globalThis.EscapeLab.engine==="blood")return globalThis.EscapeWorld.addCourseSolids(S,O,h,zzd());',1)
 # Spawn & adaptation rules captured inside the original 946 closure.
 sig='},946,[817,818,932,935,1865,1856,1861,1863,944,942,949,951,1864]);'
 matches=[i for i,l in enumerate(parts) if l.rstrip().endswith(sig)]
 if len(matches)!=1:raise ValueError('Missing course restart module')
 i=matches[0];g='globalThis.EscapeLab.engine==="blood"';w='globalThis.EscapeWorld'
 pairs=[
 ('A=(t,o)=>{let s=0;',f'A=(t,o)=>{{if({g})return {w}.firstKey(t,o);let s=0;'),
 ('R=({floors:t},n,c)=>{const l=',f'R=(__l,n,c)=>{{if({g})return {w}.aim(__l,n,c);const{{floors:t}}=__l;const l='),
 ('direction:o||(s.breaks%2?-1:1)',f'direction:{g}?{w}.life(0,o,s.breaks):o||(s.breaks%2?-1:1)'),
 ("'always'===o?u.LONG_AGO:t.NEVER",f'{g}?{w}.life(1,+("always"===o),0):'+ "'always'===o?u.LONG_AGO:t.NEVER"),
 ("!!t.lesson&&o.x<t.lesson.to+40",f'!!t.lesson&&({g}?!!{w}.life(2,o.x,t.lesson.to):o.x<t.lesson.to+40)'),
 ('N=(t,o)=>{if(!t.learns)return null;',f'N=(t,o)=>{{if({g}){{const v={w}.life(3,+!!t.learns,+!!o.attempt);if(!v)return null;const a=o.kept.watch;if(v===2)k.learn(a,t,o.attempt.track,o.body.x);return a.lesson;}}if(!t.learns)return null;')]
 for a,b in pairs:
  if parts[i].count(a)!=1:raise ValueError('Changed life input: '+a[:30])
  parts[i]=parts[i].replace(a,b)
 return ''.join(parts)
