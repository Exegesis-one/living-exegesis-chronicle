import json,collections,os,random
random.seed(7)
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
def boot(rows,pick,B=200):
    by=collections.defaultdict(list)
    for x in rows: by[x['p']].append(x)
    ps=list(by); out=[]
    for _ in range(B):
        s=[y for p in random.choices(ps,k=len(ps)) for y in by[p]]
        e=est(s,pick)
        if e is not None: out.append(e)
    out.sort(); return (out[int(.025*len(out))],out[int(.975*len(out))]) if len(out)>30 else (None,None)
allrows=[]
for s in [14,9]:
  for r in ['0.95','0.6']:
    rows=json.load(open(f'/tmp/sw/rc/t_{s}_{r}.json'))
    for x in rows: x['p']=f'{s}_{r}_{x["p"]}'; x['site']=f'{s}_{r}_{x["site"]}'
    for name,flt,key in [('tracking',lambda x:x.get('trk'),'lt'),('returning-only',lambda x:x.get('ret') and not x.get('trk'),'lr')]:
        rs=[x for x in rows if flt(x)]
        pick=lambda x,key=key:(1 if abs(x[key]-1.8)<.05 else 0 if abs(x[key]-.2)<.05 else None)
        n1=sum(1 for x in rs if pick(x)==1); n0=sum(1 for x in rs if pick(x)==0)
        e=est(rs,pick); lo,hi=boot(rs,pick)
        print(s,r,name,'fit-reason hunts',n1,'unfit',n0,'fit-minus-unfit %+.3f'%e if e is not None else 'n/a','[%+.3f,%+.3f]'%(lo,hi) if lo is not None else '')
    allrows+= [dict(x,_trk=bool(x.get('trk'))) for x in rows]
for name,flt,key in [('tracking',lambda x:x.get('trk'),'lt'),('returning-only',lambda x:x.get('ret') and not x.get('trk'),'lr')]:
    rs=[x for x in allrows if flt(x)]
    pick=lambda x,key=key:(1 if abs(x[key]-1.8)<.05 else 0 if abs(x[key]-.2)<.05 else None)
    e=est(rs,pick); lo,hi=boot(rs,pick)
    print('POOLED',name,'fit-minus-unfit %+.3f [%+.3f,%+.3f]'%(e,lo,hi))
