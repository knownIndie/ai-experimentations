"""Bind V1 page callbacks and painter position queries to the Blood implementation."""
def patch(r,s):
 if '/__common-' not in str(r):return s
 lines=s.splitlines(keepends=True)
 ids={934:('copies','S','{shots:y.stepShots}'),941:('splitView','T','{}'),962:('hisTurn','S','{}'),963:('oneSecondAgo','S','{}'),964:('pageDown','N','{}'),965:('stuckKey','k','{}')}
 helpers={939:[('stepRunawayKey','s'),('isKeyFlying','y'),('runawayKeyX','f'),('runawayKeyY','x')],941:[('isAtDoor','w'),('isDoorClosed','B')],962:[('isHole','A')],963:[('doorBottom','k'),('isRecordingPlaying','h')],964:[('gapLeft','x')]}
 for ident in set(ids)|set(helpers):
  hit=[i for i,v in enumerate(lines) if '},'+str(ident)+',[' in v]
  if len(hit)!=1:raise ValueError('legacy page module mismatch '+str(ident))
  i=hit[0]
  def sub(key,sym,expr):
   old='Object.defineProperty(e,"'+key+'",{enumerable:!0,get:function(){return '+sym+'}})'
   if lines[i].count(old)!=1:raise ValueError('changed legacy page export '+key)
   lines[i]=lines[i].replace(old,old.replace('return '+sym+'}','return globalThis.EscapeLab.engine==="blood"?'+expr+':'+sym+'}'))
  if ident in ids:
   key,sym,bindings=ids[ident];sub(key,sym,'globalThis.EscapeLegacy.wrapPage('+sym+',e,'+bindings+')')
  for key,sym in helpers.get(ident,[]):
   sub(key,sym,'globalThis.EscapeLegacy.'+key if ident==939 else 'globalThis.EscapeLegacy.roomHelper("'+key+'",e)')
 return ''.join(lines)
