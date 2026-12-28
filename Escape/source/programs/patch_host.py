"""Route the *local functions*, not just export getters; stage code also
calls these functions directly. JS baseline remains pinned and independent."""
def patch(r,s):
    if '/__common-' not in r: return s
    pairs=[
      ('W=(t,n,o,u)=>{const{kind:l,x:f,y:b,width:h,height:O,red:P=0}=t', 'W=(t,n,o,u)=>{if(globalThis.EscapeLab.engine==="blood")return globalThis.EscapePrograms.pieces(t,n,o,u);const{kind:l,x:f,y:b,width:h,height:O,red:P=0}=t'),
      ('R=(t,s,f)=>{const{kind:h,x:b,y:l,width:y,height:p,seconds:O}=t', 'R=(t,s,f)=>{if(globalThis.EscapeLab.engine==="blood")return globalThis.EscapePrograms.dangers(t,s,f);const{kind:h,x:b,y:l,width:y,height:p,seconds:O}=t'),
      ('A=(n,s,u,l)=>{s.forEach((s,f)=>{const p=u[f]', 'A=(n,s,u,l)=>{if(globalThis.EscapeLab.engine==="blood")return globalThis.EscapePrograms.solids(n,s,u,l);s.forEach((s,f)=>{const p=u[f]'),
      ('K=(n,o,u)=>{o.forEach((o,l)=>{const f=C(o,n)', 'K=(n,o,u)=>{if(globalThis.EscapeLab.engine==="blood")return globalThis.EscapePrograms.step(n,o,u);o.forEach((o,l)=>{const f=C(o,n)'),
    ]
    for k,v in pairs:
      if s.count(k)!=1: raise ValueError('living programs: upstream mismatch for '+k[:25])
      s=s.replace(k,v,1)
    return s
