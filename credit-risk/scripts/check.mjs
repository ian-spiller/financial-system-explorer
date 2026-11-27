import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const data=JSON.parse(fs.readFileSync(path.join(root,'model-data.json'),'utf8'));
assert.deepEqual(JSON.parse(html.match(/<script>const CREDIT_DATA = ([\s\S]*?);<\/script>/)[1]),data);
const source=fs.readFileSync(path.join(root,'work/app.js'),'utf8').replace('/* CONTEXT_VIEWS */',fs.readFileSync(path.join(root,'work/context-views.js'),'utf8'));
const ctx={CREDIT_DATA:data,location:{hash:'#borrower'},document:{addEventListener(){}},window:{addEventListener(){}},history:{pushState(){}}};
vm.runInNewContext(source.replace(/  render\(\);\s*\}\)\(\);\s*$/,'  globalThis.check={S,borrowerInput,decisionValues,conditionalCountModel,Phi,views:[bigPicture,borrower,oneLoan,creditPortfolio,joint,common,losses,capitalDecision]};\n})();'),ctx);
const api=ctx.check;
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol, a+' != '+b);
const cases={borrowers:[],conditional:[],capital:[],normalCDF:[],renderCases:0};
for(const p of data.assumptions.pds){
 api.S.p=p;const b=api.borrowerInput();near(b.pd,p,1e-13);cases.borrowers.push({p,...b});
 for(const rho of data.assumptions.rhos)for(const n of data.assumptions.sizes){
  Object.assign(api.S,{rho,n});const pair=data.pairs[p+'|'+rho],model=data.portfolios[p+'|'+rho+'|'+n];
  near(pair.outcomes.reduce((a,b)=>a+b),1);near(pair.outcomes[1]+pair.joint,p);
  near(model.pmf.reduce((a,b)=>a+b),1);near(model.pmf.reduce((a,b,j)=>a+b*j,0),n*p);
  near(model.pmf.reduce((a,b,j)=>a+b*(j-n*p)**2,0),n*p*(1-p)+n*(n-1)*(pair.joint-p*p),1e-7);
  for(const m of [1,0,-2]){
   api.S.m=m;const c=api.conditionalCountModel();near(c.pmf.reduce((a,b)=>a+b),1);near(c.pmf.reduce((a,b,j)=>a+b*j,0),n*c.q);
   near(c.pmf.reduce((a,b,j)=>a+b*(j-c.mean)**2,0),c.variance);
   assert.equal(c.realized,c.flags.filter(Boolean).length);assert.equal(c.realizedLoss,c.realized*60000);cases.conditional.push({p,rho,n,m,...c});
  }
  for(const alpha of [.99,.999]){
   api.S.alpha=alpha;const d=api.decisionValues(),q=d.q;
   assert.ok(model.pmf.slice(0,q.defaults+1).reduce((a,b)=>a+b,0)>=alpha-1e-12);
   assert.ok(q.defaults===0||model.pmf.slice(0,q.defaults).reduce((a,b)=>a+b,0)<alpha);
   near(d.capital,Math.max(0,q.defaults-n*p)*60000);near(d.income-d.requiredIncome,d.afterCharge);cases.capital.push({p,rho,n,alpha,...d});
  }
  for(const stage of [0,1,2,3,4,6,7]){
   api.S.stage=stage;const view=api.views[stage]();assert.ok(!/NaN|Infinity|>undefined<|= undefined/.test(view));cases.renderCases++;
  }
 }
}
for(let i=0;i<=600;i++){const z=-10+i/30;cases.normalCDF.push({z,p:api.Phi(z)});}
assert.ok(html.includes('href="../"'));assert.ok(!html.includes('drive.google.com/file/'));assert.ok(!/C:\\Users\\|\.codex\/|127\.0\.0\.1/.test(html));
if(process.argv.includes('--export-cases'))process.stdout.write(JSON.stringify(cases));
else console.log('PASS: Credit Risk Explorer — 27 portfolio distributions, 54 capital cases, 81 conditional count cases and 189 rendered stage combinations.');
