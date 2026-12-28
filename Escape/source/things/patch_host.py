"""Only substitute the Blood-backed facade; exact upstream integration point."""
def patch(r,s):
    if "/__common-" not in r:return s
    old='Object.defineProperty(e,"thingOf",{enumerable:!0,get:function(){return xe}})'
    new='Object.defineProperty(e,"thingOf",{enumerable:!0,get:function(){return globalThis.EscapeLab.engine==="blood"?globalThis.EscapeThings.thingOf:xe}})'
    assert s.count(old)==1,"Original things facade changed"
    return s.replace(old,new,1)
