"""Only route adaptive-learning exports. The separate course hook owns follow."""
def patch(file,s):
    if '/__common-' not in str(file): return s
    pairs={'possibleLessons':'O','learn':'k','changeTraps':'x'}
    lines=s.splitlines(keepends=True)
    matches=[i for i,v in enumerate(lines) if '},1864,[' in v]
    if len(matches)!=1: raise ValueError('Overseer module mismatch')
    i=matches[0]
    for name,symbol in pairs.items():
        orig='Object.defineProperty(e,"'+name+'",{enumerable:!0,get:function(){return '+symbol+'}})'
        new=orig.replace('return '+symbol+'}', 'return globalThis.EscapeLab.engine==="blood"?globalThis.EscapeOverseer.'+name+':'+symbol+'}')
        if lines[i].count(orig)!=1: raise ValueError('Overseer export mismatch '+name)
        lines[i]=lines[i].replace(orig,new,1)
    return ''.join(lines)
