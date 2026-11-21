import json,collections,os,random,glob
random.seed(11)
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
m=lambda v:sum(v)/len(v) if v else float('nan')
pooled=collections.defaultdict(list)
for f in sorted(glob.glob('/tmp/sw/rd/t_*.json')):
    s,r,a=os.path.basename(f)[2:-5].split('_'); rows=json.load(open(f))
    for x in rows: x['p']=f'{s}{r}{a}{x["p"]}'; x['site']=f'{s}{r}{a}{x["site"]}'
    # tracking manipulation and outcome
    t=[x for x in rows if x.get('trk')]; hi=[x['psr'] for x in t if x['lt']>1.05]; lo=[x['psr'] for x in t if x['lt']<.95]
    pk=lambda x:(1 if x['lt']>1.05 else 0 if x['lt']<.95 else None)
    e=est(t,pk); l,h=boot(t,pk)
    # returning-only
    q=[x for x in rows if x.get('ret') and not x.get('trk')]; qh=[1 if x['atlast'] else 0 for x in q if x['lr']>1.05]; ql=[1 if x['atlast'] else 0 for x in q if x['lr']<.95]
    pr=lambda x:(1 if x['lr']>1.05 else 0 if x['lr']<.95 else None)
    e2=est(q,pr); l2,h2=boot(q,pr)
    print(f'seed {s} RHO {r} A {a} | trk signrank hi {m(hi):.3f}(n{len(hi)}) lo {m(lo):.3f}(n{len(lo)}) | out hi-lo {e*100 if e is not None else float("nan"):+.1f} [{(l or 0)*100:+.1f},{(h or 0)*100:+.1f}] || ret atlast hi {m(qh):.3f}(n{len(qh)}) lo {m(ql):.3f}(n{len(ql)}) | out hi-lo {e2*100 if e2 is not None else float("nan"):+.1f} [{(l2 or 0)*100:+.1f},{(h2 or 0)*100:+.1f}]')
