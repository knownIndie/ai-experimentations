"""Redirect gameplay entry points in the pinned public adaptive enemy module."""
def patch(r,s):
 if '/__common-' not in str(r):return s
 lines=s.splitlines(keepends=True)
 hits=[i for i,l in enumerate(lines) if l.rstrip().endswith('},942,[817,931,818,932,933,949]);')]
 if len(hits)!=1:raise ValueError('Ambush module changed')
 i=hits[0]
 for name,sym in [('createAmbushes','E'),('triesSince','u'),('isLost','h'),('ambushOut','R'),('roofDown','O'),('holeSince','w'),('tileTurn','D'),('isTileThere','M'),('chaseEdge','Q'),('echoNow','K'),('guideNow','A'),('addAmbushSolids','_'),('stepAmbushes','oe')]:
  a='Object.defineProperty(e,"'+name+'",{enumerable:!0,get:function(){return '+sym+'}})'
  if lines[i].count(a)!=1: raise ValueError('Changed ambush hook: '+name)
  lines[i]=lines[i].replace(a,a.replace('return '+sym+'}', 'return globalThis.EscapeLab.engine==="blood"?globalThis.EscapeAmbush.'+name+':'+sym+'}'))
 return ''.join(lines)
