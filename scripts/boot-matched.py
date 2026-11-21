import json,collections,os,random,sys
random.seed(3)
def est(rows,key):
    c=collections.defaultdict(lambda:[[],[]])
    for x in rows: c[(x['site'],x['t']//512)][1 if x.get(key) else 0].append(x['ok'])
    nu=de=0
    for a,b in c.values():
        if a and b: w=len(a)*len(b)/(len(a)+len(b)); nu+=w*(sum(b)/len(b)-sum(a)/len(a)); de+=w
    return nu/de if de else None
def boot(rows,key,B=150):
    by=collections.defaultdict(list)
    for x in rows: by[x['p']].append(x)
    ps=list(by); out=[]
    for _ in range(B):
        s=[y for p in random.choices(ps,k=len(ps)) for y in by[p]]
        e=est(s,key)
        if e is not None: out.append(e)
    out.sort(); return (out[int(.025*len(out))],out[int(.975*len(out))]) if len(out)>30 else (None,None)
d=sys.argv[1]; seeds=sys.argv[2].split(','); rhos=sys.argv[3].split(',')
diffs=collections.defaultdict(list)
print('seed rho n | trk adv [CI] | ret adv [CI] | trk-ret')
for s in seeds:
  for r in rhos:
    f=f'{d}/{s}_{r}.json'
    if not os.path.exists(f): print(s,r,'no trace'); continue
    rows=json.load(open(f)); t=est(rows,'trk'); q=est(rows,'ret')
    if t is None or q is None: print(s,r,len(rows),'unmatched'); continue
    tl,th=boot(rows,'trk'); ql,qh=boot(rows,'ret')
    fm=lambda a,b:'[%+.3f,%+.3f]'%(a,b) if a is not None else '[n/a]'
    print(s,r,len(rows),'| %+.3f %s | %+.3f %s | %+.3f'%(t,fm(tl,th),q,fm(ql,qh),t-q)); diffs[r].append(t-q)
print('mean trk-ret by RHO:',{r:round(sum(v)/len(v),3) for r,v in diffs.items() if v},'n',{r:len(v) for r,v in diffs.items()})
