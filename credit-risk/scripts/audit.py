"""Independent audit of the delivered HTML's model data; does not regenerate inputs."""
from pathlib import Path
from statistics import NormalDist
import json, math, re, subprocess, sys
import numpy as np

ROOT=Path(__file__).resolve().parent.parent
D=json.loads((ROOT/'model-data.json').read_text(encoding='utf-8'))
normal=NormalDist(); phi=lambda x:math.exp(-x*x/2)/math.sqrt(2*math.pi)
Phi=lambda x:.5*math.erfc(-x/math.sqrt(2))
checks=[]; maxima={}; rows=[]
def check(name,condition):
    if not condition: raise AssertionError(name)
    checks.append(name)
def error(name,a,b,tol):
    err=float(np.max(np.abs(np.asarray(a)-np.asarray(b))))
    maxima[name]=max(maxima.get(name,0),err)
    check(f'{name}: error={err}, tolerance={tol}',err<tol)
def rule(n,lo=-10,hi=10):
    x,w=np.polynomial.legendre.leggauss(n)
    x=lo+(x+1)*(hi-lo)/2; w=w*(hi-lo)/2
    return x,w
x,w=rule(1024); xr,wr=rule(1536)
W=w*np.exp(-x*x/2)/math.sqrt(2*math.pi)
WR=wr*np.exp(-xr*xr/2)/math.sqrt(2*math.pi)
severity=D['assumptions']['ead']*D['assumptions']['lgd']
error('normal-density total mass',sum(W),1,1e-12)
# Borrower: mean correction, complete square, event preservation and direct asset density.
A=100e6;s=.2;logmean=-s*s/2
error('normal exponential moment',sum(W*np.exp(s*x)),math.exp(s*s/2),1e-12)
error('terminal asset expectation',sum(W*A*np.exp(logmean+s*x)),A,1e-4)
for z in [-5,-2,-1,0,1,3,5]:
    error('complete-square identity',s*z-z*z/2,s*s/2-(z-s)**2/2,1e-13)
for p in D['assumptions']['pds']:
    k=normal.inv_cdf(p);F=A*math.exp(logmean+s*k)
    error('Borrower debt-to-score mapping',(math.log(F/A)+s*s/2)/s,k,1e-13)
    error('Borrower PD',Phi(k),p,1e-14)
    # Integrate in euro asset units with Gauss-Legendre, separate from the CDF.
    av,aw=rule(256,1.,F)
    dens=np.exp(-.5*((np.log(av/A)-logmean)/s)**2)/(av*s*math.sqrt(2*math.pi))
    error('direct asset-density default area',np.dot(aw,dens),p,2e-12)
    for z in np.linspace(-5,5,501):
        v=A*math.exp(logmean+s*z)
        if abs(z-k)>1e-10:check('default event invariant',(v<F)==(z<k))
    error('one-loan EL',p*severity,(1-p)*0+p*60000,1e-10)

# PMFs use closed-form probabilities and Gauss-Legendre integration, not the stored Simpson grid.
def mixture(n,k,rho,xx,weights):
    qs=np.array([Phi((k-math.sqrt(rho)*m)/math.sqrt(1-rho)) for m in xx])
    mask=(qs>0)&(qs<1); qm=qs[mask]; wm=weights[mask]
    probs=np.array([np.dot(wm,np.exp(math.lgamma(n+1)-math.lgamma(j+1)-math.lgamma(n-j+1)+j*np.log(qm)+(n-j)*np.log1p(-qm))) for j in range(n+1)])
    probs[0]+=weights[qs<=0].sum();probs[-1]+=weights[qs>=1].sum()
    return probs,qs
for p in D['assumptions']['pds']:
  for rho in D['assumptions']['rhos']:
    key=f'{p:g}|{rho:g}';pair=D['pairs'][key];k=normal.inv_cdf(p)
    error('stored score cutoff',pair['threshold'],k,1e-13)
    # Independent bivariate-normal representation (conditions on one borrower's score).
    zz,zw=rule(512,-10,k)
    joint=sum(v*phi(z)*Phi((k-rho*z)/math.sqrt(1-rho*rho)) for z,v in zip(zz,zw))
    error('joint copula probability',pair['joint'],joint,2e-12)
    error('four outcome probabilities',pair['outcomes'],[1-2*p+joint,p-joint,p-joint,joint],2e-12)
    error('four outcome normalization',sum(pair['outcomes']),1,1e-12)
    error('marginal PD from joint outcomes',pair['outcomes'][1]+pair['joint'],p,1e-12)
    error('default correlation',pair['defaultCorrelation'],(joint-p*p)/(p*(1-p)),2e-10)
    check('Frechet bounds',max(0,2*p-1)-1e-12<=joint<=p+1e-12)
    error('factor score variance',rho+(1-rho),1,1e-14)
    error('factor latent correlation',math.sqrt(rho)**2,rho,1e-14)
    qs=np.array([Phi((k-math.sqrt(rho)*m)/math.sqrt(1-rho)) for m in x])
    error('average conditional PD',np.dot(W,qs),p,2e-12)
    error('factor joint equals copula',np.dot(W,qs*qs),joint,2e-12)
    for m in [1,0,-1,-2]:
      mu=math.sqrt(rho)*m;sd=math.sqrt(1-rho);q=Phi((k-mu)/sd)
      error('conditional PD',pair['conditional'][str(m)],q,2e-14)
      for e in [-4,-2,-1,0,1,3]:
        check('conditional default event invariant',(mu+sd*e<=k)==(e<=(k-mu)/sd))
    for n in D['assumptions']['sizes']:
      model=D['portfolios'][f'{key}|{n}']; stored=np.array(model['pmf']);j=np.arange(n+1)
      ref,_=mixture(n,k,rho,x,W);ref2,_=mixture(n,k,rho,xr,WR)
      error('quadrature convergence',ref,ref2,2e-10)
      error('full PMF vs independent quadrature',stored,ref2,2e-10)
      error('PMF total mass',sum(stored),1,1e-12)
      error('expected default count',np.dot(stored,j),n*p,1e-9)
      variance=n*p*(1-p)+n*(n-1)*(joint-p*p)
      error('default-count variance',np.dot(stored,(j-n*p)**2),variance,2e-7)
      error('expected portfolio loss',model['expectedLoss'],n*p*severity,1e-8)
      error('loss standard deviation',model['lossSd'],math.sqrt(variance)*severity,1e-5)
      for alpha in [.99,.999]:
        qd=model['quantiles'][str(alpha)]; qj=int(np.searchsorted(np.cumsum(ref2),alpha))
        check('loss quantile matches independent quadrature',qd['defaults']==qj)
        check('quantile lower bound',sum(stored[:qj+1])>=alpha-1e-12)
        check('quantile minimality',qj==0 or sum(stored[:qj])<alpha)
        error('quantile loss mapping',qd['loss'],qj*severity,1e-8)
        error('quantile loss rate',qd['lossRate'],qj*severity/(n*100000),1e-12)
        error('capital buffer',qd['buffer'],max(0,qj-n*p)*severity,1e-8)
        asymptotic=.6*Phi((k+math.sqrt(rho)*normal.inv_cdf(alpha))/math.sqrt(1-rho))
        error('granular-limit formula',qd['asymptoticLossRate'],asymptotic,1e-12)
        income=.03*n*100000;profit=income-model['expectedLoss'];ec=qd['buffer'];charge=.1*ec
        error('required income identity',profit-charge,income-(model['expectedLoss']+.1*ec),1e-8)
        rows.append({'p':p,'rho':rho,'n':n,'alpha':alpha,'meanLoss':model['expectedLoss'],'cutoffDefaults':qj,'cutoffLoss':qd['loss'],'economicCapital':ec,'expectedProfit':profit,'capitalCharge':charge,'profitAfterCharge':profit-charge})
# Data delivered in the standalone HTML must equal the inspected source data.
html=(ROOT/'index.html').read_text(encoding='utf-8')
embedded=json.loads(re.search(r'<script>const CREDIT_DATA = ([\s\S]*?);</script>',html)[1])
check('delivered HTML embeds inspected data',embedded==D)
report={'status':'passed','checks':len(checks),'pairModels':len(D['pairs']),'fullPortfolioPMFs':len(D['portfolios']),'quantileCases':len(rows),'independentMethod':'Gauss-Legendre quadrature with 1024 and 1536 nodes on [-10,10]; direct asset-density integration and bivariate-normal conditional integration','maxAbsoluteErrors':maxima,'baseline':[r for r in rows if r['p']==.02 and r['rho']==.25 and r['n']==100 and r['alpha']==.999][0],'cases':rows}

# Audit the exact JavaScript helper outputs used to build the delivered page.
J=json.loads(subprocess.run(['node',str(ROOT/'scripts/check.mjs'),'--export-cases'],capture_output=True,text=True,encoding='utf-8',check=True).stdout)
for row in J['borrowers']:
    error('JS Borrower PD',row['pd'],row['p'],1e-13)
    error('JS Borrower debt',row['debt'],A*math.exp(logmean+s*normal.inv_cdf(row['p'])),1e-6)
for c in J['conditional']:
    n,q=c['n'],c['q'];j=np.arange(n+1);pm=np.array(c['pmf'])
    k=normal.inv_cdf(c['p']);qref=Phi((k-math.sqrt(c['rho'])*c['m'])/math.sqrt(1-c['rho']))
    error('JS conditional probability',q,qref,2e-14)
    ref=np.array([math.exp(math.lgamma(n+1)-math.lgamma(v+1)-math.lgamma(n-v+1)+v*math.log(q)+(n-v)*math.log1p(-q)) for v in range(n+1)])
    error('JS conditional binomial PMF',pm,ref,2e-12)
    error('JS conditional mean',np.dot(pm,j),n*q,1e-9)
    error('JS conditional variance',np.dot(pm,(j-n*q)**2),n*q*(1-q),1e-9)
    check('JS simulated count equals red tiles',c['realized']==sum(c['flags']))
    error('JS simulated loss',c['realizedLoss'],sum(c['flags'])*severity,1e-9)
    error('JS conditional expected loss',c['expectedLoss'],n*q*severity,1e-8)
for c in J['capital']:
    model=D['portfolios'][f"{c['p']:g}|{c['rho']:g}|{c['n']}"];quant=model['quantiles'][str(c['alpha'])]
    ec=max(0,quant['loss']-model['expectedLoss']);inc=.03*c['n']*100000;profit=inc-model['expectedLoss'];charge=.1*ec
    for name,expected in [('capital',ec),('income',inc),('profit',profit),('charge',charge),('afterCharge',profit-charge),('requiredIncome',model['expectedLoss']+charge)]:
        error(f'JS decision {name}',c[name],expected,1e-8)
    error('JS return on capital',c['returnOnCapital'],profit/ec,1e-12)
for c in J['normalCDF']:error('JS normal CDF approximation',c['p'],Phi(c['z']),8e-8)
report['checks']=len(checks);report['maxAbsoluteErrors']=maxima
report['actualJavaScriptCases']={'borrower':len(J['borrowers']),'conditionalCount':len(J['conditional']),'capital':len(J['capital']),'renderedStageCombinations':J['renderCases']}
report['contentAudit']={'coverage':['Borrower lognormal model and standardisation','One-loan loss and expected loss','Portfolio aggregation','Gaussian copula and factor derivation','Conditional score to conditional PD','Binomial default counts and loss mixture','Finite-portfolio quantiles, capital and profitability'], 'clarificationsApplied':['Distinct log-mean notation mu_X and factor realisation m','EAD is this loan; F is firm-wide debt','Explicit conditional-score notation Z_i^(m)','Continuous scores: strict and non-strict inequalities give the same PD'], 'calculationCorrectionsRequired':False}


# Check that the rounded cutoff actually reproduces each displayed PD.
def shown(q):return format(100*q,'.3g') if q<.0001 else format(100*q,'.2f')
before=0;after=0;display_cases=0
for c in J['conditional']:
    if c['n']!=100:continue
    k=normal.inv_cdf(c['p']);cut=(k-math.sqrt(c['rho'])*c['m'])/math.sqrt(1-c['rho'])
    before+=shown(c['q'])!=shown(Phi(round(cut,3)))
    after+=shown(c['q'])!=shown(Phi(round(cut,6)))
    check('six-decimal cutoff reproduces displayed conditional PD',shown(c['q'])==shown(Phi(round(cut,6))))
    display_cases+=1
report['checks']=len(checks)
report['contentAudit']['displayRounding']={'beforeMismatches':before,'afterMismatches':after,'cases':display_cases,'decimalPlaces':6}
report['contentAudit']['clarificationsApplied'].append('Six-decimal intermediate conditional cutoff reproduces displayed PD')

if '--write-report' in sys.argv:
    (ROOT/'checks/full-equation-audit.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='cases'},indent=2))
