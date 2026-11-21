import json,collections,os,random,sys
random.seed(5)
def est(rows,pick):
    c=collections.defaultdict(lambda:[[],[]])
    for x in rows:
        g=pick(x)
        if g is None: continue
        c[(x['site'],x['t']//512)][g].append(x['ok'])
    nu=de=0
    for a,b in c.values():
        if a and b: w=len(a)*len(b)/(len(a)+len(b)); nu+=w*(sum(b)/len(b)-sum(a)/len(a)); de+=w
    return nu/de if de else None
def boot(rows,pick,B=150):
    by=collections.defaultdict(list)
    for x in rows: by[x['p']].append(x)
    ps=list(by); out=[]
    for _ in range(B):
        s=[y for p in random.choices(ps,k=len(ps)) for y in by[p]]
        e=est(s,pick)
        if e is not None: out.append(e)
    out.sort(); return (out[int(.025*len(out))],out[int(.975*len(out))]) if len(out)>30 else (None,None)
d='/tmp/sw/ra'; tot=collections.defaultdict(list)
for s in sys.argv[1].split(','):
  for r in sys.argv[2].split(','):
    tf=f'{d}/t_{s}_{r}.json'; ff=f'{d}/f_{s}_{r}.json'
    if not (os.path.exists(tf) and os.path.exists(ff)): print(s,r,'missing'); continue
    rows=json.load(open(tf)); fr=json.load(open(ff))
    for k,key in [('tracking','trk'),('returning','ret')]:
        fm=fr.get(k,{}); rs=[x for x in rows if x.get(key) and x['p'] in fm]
        pick=lambda x:(1 if fm[x['p']]['frame']=='cause' else 0 if fm[x['p']]['frame']=='place' else None)
        n1=sum(1 for x in rs if pick(x)==1); n0=sum(1 for x in rs if pick(x)==0)
        e=est(rs,pick)
        if e is None: print(s,r,k,'cause',n1,'place',n0,'unmatched'); continue
        lo,hi=boot(rs,pick)
        print(s,r,k,'cause hunts',n1,'place hunts',n0,'cause-minus-place %+.3f'%e, '[%+.3f,%+.3f]'%(lo,hi) if lo is not None else '[n/a]')
        tot[(r,k)].append(e)
print({k:round(sum(v)/len(v),3) for k,v in tot.items()})
