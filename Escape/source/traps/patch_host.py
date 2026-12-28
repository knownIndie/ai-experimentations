"""Route the public release's trap, course hazard, and room hazard calls to Blood.
The JS baseline path stays untouched; missing/changed module refuses the build."""
def patch(r,s):
 if '/__common-' not in str(r): return s
 modules = [
  ('},947,[817,952,953,1857,954,1858,955,956,957,1859,958,1856,960,961]);', [('TRAPS','P','TRAPS'),('stepTraps','O','stepTraps'),('isFloorGone','j','isFloorGone'),('looksGone','A','looksGone')]),
  ('},949,[817,818,933]);',[('stepHazards','k','stepCourseHazards'),('addHazardSolids','O','addHazardSolids')]),
  ('},938,[931,818,933]);',[('stepHazards','j','stepRoomHazards'),('stepRoomSaves','k','stepRoomSaves')]),
  ('},944,[817]);',[(k,v,k) for k,v in [('bridgeHolds','o'),('bridgeLook','s'),('scrollOffset','f'),('draggedOffset','l'),('floorOffset','b'),('saveX','p'),('isKeyMoving','y'),('keyX','O')]]),
  ('},1860,[817,944]);',[('stepSaves','s','stepSaves'),('stepKey','c','stepKey')]),
  ('},1862,[817,818,933,944]);',[(k,v,k) for k,v in [('stepBridges','s'),('stepScrollBars','l'),('stepDraggedFloors','p'),('stepHunt','u'),('stepCarryBack','y')]]),
  ('},1865,[]);',[('deal','o','deal')])]
 lines=s.splitlines(keepends=True)
 for sig,props in modules:
  hits=[i for i,line in enumerate(lines) if line.rstrip().endswith(sig)]
  if len(hits)!=1: raise ValueError(f'Expected exactly one trap integration module {sig}, saw {len(hits)}')
  i=hits[0]
  for key,old,method in props:
   a='Object.defineProperty(e,"'+key+'",{enumerable:!0,get:function(){return '+old+'}})'
   if lines[i].count(a)!=1: raise ValueError('Changed trap integration: '+key)
   lines[i]=lines[i].replace(a,a.replace('return '+old+'}', 'return globalThis.EscapeLab.engine==="blood"?globalThis.EscapeTraps.'+method+':'+old+'}'))
 return ''.join(lines)
