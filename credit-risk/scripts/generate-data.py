from pathlib import Path
from statistics import NormalDist
import math, json
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT
OUT.mkdir(exist_ok=True)
PD = [.01, .02, .05]
RHO = [0., .25, .60]
SIZES = [25, 100, 500]
EAD, LGD = 100000., .60
normal = NormalDist()

def Phi(x):
    return .5 * math.erfc(-x / math.sqrt(2))

def grid(p, rho, steps):
    m = np.linspace(-9., 9., steps+1)
    w = np.ones(steps+1)
    w[1:-1:2] = 4
    w[2:-1:2] = 2
    w *= (18 / steps / 3) * np.exp(-m*m/2) / math.sqrt(2*math.pi)
    k = normal.inv_cdf(p)
    q = np.fromiter((Phi((k-math.sqrt(rho)*x)/math.sqrt(1-rho)) for x in m), float)
    return m, w, q

def pmf(n, p, rho, w, q):
    if rho == 0:
        v = np.array([math.exp(math.lgamma(n+1)-math.lgamma(j+1)-math.lgamma(n-j+1)+j*math.log(p)+(n-j)*math.log1p(-p)) for j in range(n+1)])
    else:
        # Endpoint normal CDF values can round to 0 or 1. Handle them as
        # degenerate conditional binomials rather than taking log(0).
        mid = (q > 0) & (q < 1)
        lq = np.log(q[mid]); l1 = np.log1p(-q[mid]); weights = w[mid]
        v = np.array([np.dot(weights, np.exp(math.lgamma(n+1)-math.lgamma(j+1)-math.lgamma(n-j+1)+j*lq+(n-j)*l1)) for j in range(n+1)])
        v[0] += w[q <= 0].sum()
        v[-1] += w[q >= 1].sum()
    assert abs(v.sum()-1) < 2e-10, (n,p,rho,v.sum())
    return v / v.sum()

def quantile(v, alpha):
    return int(np.searchsorted(np.cumsum(v),alpha,side='left'))

def key(p,rho,n):
    return f'{p:g}|{rho:g}|{n}'

checks=[]
def check(name, condition):
    if not condition: raise AssertionError(name)
    checks.append(name)

data={'assumptions':{'ead':EAD,'lgd':LGD,'horizonYears':1,'pds':PD,'rhos':RHO,'sizes':SIZES,'definition':'Homogeneous finite portfolio, one-factor Gaussian copula, deterministic EAD and LGD.'},'pairs':{},'portfolios':{}}
for p in PD:
    for rho in RHO:
        _,w,q=grid(p,rho,3600)
        _,wr,qr=grid(p,rho,7200)
        check(f'marginal {p} {rho}',abs(np.dot(w,q)-p)<1e-11)
        joint=float(np.dot(w,q*q)) if rho else p*p
        # Independent representation: integrate the conditional bivariate-normal
        # probability over the first latent score. This checks that rho is the
        # pairwise latent correlation, rather than the common-factor loading.
        k_threshold=normal.inv_cdf(p)
        z=np.linspace(-10.,k_threshold,7201)
        wz=np.ones(7201);wz[1:-1:2]=4;wz[2:-1:2]=2
        wz *= (k_threshold+10.)/7200/3*np.exp(-z*z/2)/math.sqrt(2*math.pi)
        conditional=np.fromiter((Phi((k_threshold-rho*x)/math.sqrt(1-rho*rho)) for x in z),float)
        alternate_joint=float(np.dot(wz,conditional))
        check(f'bivariate joint reference {p} {rho}',abs(joint-alternate_joint)<1e-10)
        dc=(joint-p*p)/(p*(1-p))
        check(f'joint bounds {p} {rho}',max(0,2*p-1)-1e-12 <= joint <= p+1e-12)
        check(f'default correlation {p} {rho}',-1e-10 <= dc <= 1+1e-10)
        pair={'pd':p,'rho':rho,'threshold':normal.inv_cdf(p),'joint':joint,'defaultCorrelation':dc,
              'outcomes':[1-2*p+joint,p-joint,p-joint,joint],
              'conditional':{str(m):Phi((normal.inv_cdf(p)-math.sqrt(rho)*m)/math.sqrt(1-rho)) for m in [1,0,-1,-2]}}
        data['pairs'][f'{p:g}|{rho:g}']=pair
        for n in SIZES:
            v=pmf(n,p,rho,w,q); reference=pmf(n,p,rho,wr,qr)
            j=np.arange(n+1)
            mean=float(np.dot(v,j)); variance=float(np.dot(v,(j-n*p)**2))
            theoretical=n*p*(1-p)+n*(n-1)*(joint-p*p)
            check(f'PMF convergence {p} {rho} {n}',float(np.max(abs(v-reference)))<1e-9)
            check(f'EL invariant {p} {rho} {n}',abs(mean-n*p)<1e-9)
            check(f'variance identity {p} {rho} {n}',abs(variance-theoretical)<1e-7)
            qdict={}
            for alpha in [.99,.999]:
                z=quantile(v,alpha)
                check(f'quantile convergence {p} {rho} {n} {alpha}',z==quantile(reference,alpha))
                check(f'quantile definition {p} {rho} {n} {alpha}',float(v[:z+1].sum())>=alpha-1e-12 and (z==0 or float(v[:z].sum())<alpha))
                qdict[str(alpha)]={'defaults':z,'loss':z*EAD*LGD,'lossRate':z/n*LGD,'buffer':z*EAD*LGD-n*p*EAD*LGD,
                    'asymptoticLossRate':LGD*Phi((normal.inv_cdf(p)+math.sqrt(rho)*normal.inv_cdf(alpha))/math.sqrt(1-rho))}
            data['portfolios'][key(p,rho,n)]={'pd':p,'rho':rho,'n':n,'pmf':v.tolist(),'expectedDefaults':n*p,'expectedLoss':n*p*EAD*LGD,
                'expectedLossRate':p*LGD,'lossSd':math.sqrt(variance)*EAD*LGD,'quantiles':qdict}

(OUT/'model-data.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')
(OUT/'calculation-checks.json').write_text(json.dumps({'status':'passed','checks':len(checks),'names':checks,
    'integration':{'method':'Composite Simpson integration of binomial mixture','factorRange':[-9,9],'baseIntervals':3600,'referenceIntervals':7200},
    'baselinePair':data['pairs']['0.02|0.25'],
    'baselinePortfolio':{k:v for k,v in data['portfolios']['0.02|0.25|100'].items() if k!='pmf'}},indent=2),encoding='utf-8')
print(json.dumps({'status':'passed','checks':len(checks),'portfolioModels':len(data['portfolios'])}))
