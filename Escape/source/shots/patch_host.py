"""Route the shared popup-cross rules in published Metro module 935."""
def patch(r,s):
 if '/__common-' not in str(r):return s
 lines=s.splitlines(keepends=True); hits=[i for i,v in enumerate(lines) if '},935,[' in v]
 if len(hits)!=1:raise ValueError('shots module mismatch')
 i=hits[0]
 for key,sym in [('stepShots','P'),('leaperAt','h'),('shotX','A'),('shotY','b'),('shotAge','p')]:
  old='Object.defineProperty(e,"'+key+'",{enumerable:!0,get:function(){return '+sym+'}})'
  if lines[i].count(old)!=1:raise ValueError('shots export mismatch: '+key)
  expr='globalThis.EscapeLab.engine==="blood"?globalThis.EscapeShots.'+key+':'+sym
  lines[i]=lines[i].replace(old,old.replace('return '+sym+'}','return '+expr+'}'))
 return ''.join(lines)
