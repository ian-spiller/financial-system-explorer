  const DECISION = {netIncomeRate:.03, hurdleRate:.10};
  const sectionSources = {
    borrower:'FRM II · Credit risks as options · pp. 114–115',
    capital:'FRM II · Capital Structure in Banks · pp. 58–59, 62–64'
  };
  const contextSource = label => `<span>${label}</span>`;
  function decisionValues(rho=S.rho){
    const d=portfolio(rho),q=d.quantiles[String(S.alpha)],exposure=S.n*DATA.assumptions.ead;
    const capital=Math.max(0,q.loss-d.expectedLoss),income=exposure*DECISION.netIncomeRate;
    const profit=income-d.expectedLoss,charge=capital*DECISION.hurdleRate;
    return {d,q,exposure,capital,income,profit,charge,afterCharge:profit-charge,returnOnCapital:capital>0?profit/capital:null,requiredIncome:d.expectedLoss+charge};
  }
  function bigPicture(){
    const v=decisionValues();
    const icons={
      borrower:'<circle cx="16" cy="8" r="4"/><path d="M8 26v-5a8 8 0 0 1 16 0v5M12 26v-6m8 6v-6"/>',
      portfolio:'<rect x="5" y="9" width="22" height="18" rx="3"/><path d="M11 9V5h10v4M5 16h22M13 16v4h6v-4"/>',
      common:'<circle cx="16" cy="7" r="4"/><circle cx="6" cy="25" r="3"/><circle cx="16" cy="25" r="3"/><circle cx="26" cy="25" r="3"/><path d="M16 11v6M6 22v-5h20v5M16 17v5"/>',
      copula:'<circle cx="7" cy="8" r="4"/><circle cx="25" cy="8" r="4"/><circle cx="16" cy="25" r="4"/><path d="M11 8h10M9 12l5 9M23 12l-5 9"/>',
      loss:'<path d="M5 6v21h23M8 23v-4h4v4m3 0V13h4v10m3 0V7h4v16"/>',
      expected:'<path d="M5 17h22M8 23l5-5 5 3 7-12"/><circle cx="16" cy="16" r="12"/>',
      capital:'<path d="M16 3l11 4v8c0 7-5 11-11 14C10 26 5 22 5 15V7zM10 16l4 4 8-9"/>'
    };
    const nodes=[
      {stage:3,name:'portfolio',title:'Credit portfolio',value:`${S.n} loans · ${short(v.exposure)}`,tone:'center',x:430,y:260,w:260,h:130},
      {stage:1,name:'borrower',title:'Borrowers',value:`PD ${pct(S.p,0)}`,tone:'blue',x:30,y:240,w:200,h:100},
      {stage:5,name:'common',title:'Common drivers',value:'Economy & sectors',tone:'purple',x:270,y:25,w:210,h:100},
      {stage:4,name:'copula',title:'Copula',value:`Latent ρ ${pct(S.rho,0)}`,tone:'purple',x:740,y:25,w:210,h:100},
      {stage:6,name:'loss',title:'Portfolio losses',value:`${pct(S.alpha,1)} · ${short(v.q.loss)}`,tone:'amber',x:890,y:240,w:200,h:100},
      {stage:2,name:'expected',title:'Expected loss',value:short(v.d.expectedLoss),tone:'teal',x:140,y:515,w:210,h:100},
      {stage:7,name:'capital',title:'Economic capital',value:short(v.capital),tone:'amber',x:740,y:515,w:210,h:100}
    ];
    const nodeMarkup=nodes.map(n=>`<button class="mind-node ${n.tone} mind-${n.name}" data-stage="${n.stage}" style="left:${n.x/11.2}%;top:${n.y/7.1}%;width:${n.w/11.2}%;height:${n.h/7.1}%" aria-label="${n.title}: ${n.value}. Open explanation"><span class="mind-icon" aria-hidden="true"><svg viewBox="0 0 32 32">${icons[n.name]}</svg></span><span class="mind-title">${n.title}</span><span class="mind-value">${n.value}</span></button>`).join('');
    const edges=`<svg class="mind-edges" viewBox="0 0 1120 710" aria-hidden="true"><defs>${['blue','purple','teal','amber'].map(color=>`<marker id="mind-arrow-${color}" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L8 4.5 1 8" fill="none" stroke="var(--${color})" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>`).join('')}</defs>
      <path class="mind-link blue" d="M230 290C310 290 335 325 430 325" marker-end="url(#mind-arrow-blue)"/><text x="326" y="277">Individual risk</text>
      <path class="mind-link purple" d="M480 75H740" marker-end="url(#mind-arrow-purple)"/><text x="610" y="53">Co-movement</text>
      <path class="mind-link purple" d="M845 125C845 185 990 175 990 240" marker-end="url(#mind-arrow-purple)"/><text x="1000" y="183">Joint defaults</text>
      <path class="mind-link blue" d="M690 325C775 325 800 290 890 290" marker-end="url(#mind-arrow-blue)"/><text x="794" y="280">PD · EAD · LGD</text>
      <path class="mind-link teal" d="M500 390C500 457 245 450 245 515" marker-end="url(#mind-arrow-teal)"/><text x="365" y="430">Average loss</text>
      <path class="mind-link amber" d="M990 340C990 430 845 430 845 515" marker-end="url(#mind-arrow-amber)"/><text x="1000" y="440">Tail loss</text>
      <path class="mind-link teal" d="M350 565H740" marker-end="url(#mind-arrow-teal)"/><text x="548" y="545">Subtract EL</text>
      <path class="mind-link blue feedback" d="M845 615V641Q845 665 821 665H96Q70 665 70 639V368Q70 350 95 350H116Q130 350 130 340" marker-end="url(#mind-arrow-blue)"/><text x="510" y="689">Pricing & limits</text>
      </svg>`;
    return `<section class="mindmap-viewport" aria-label="Credit risk learning map. Each topic opens its explanation."><div class="risk-mindmap">${edges}${nodeMarkup}</div></section>`;
  }
  const BORROWER = {expectedAssets:100e6,logSd:.20,horizonYears:1};
  function borrowerInput(p=S.p){
    const z=DATA.pairs[`${p}|0`].threshold;
    const debt=BORROWER.expectedAssets*Math.exp(-.5*BORROWER.logSd**2+BORROWER.logSd*z);
    const pd=Phi((Math.log(debt/BORROWER.expectedAssets)+.5*BORROWER.logSd**2)/BORROWER.logSd);
    return {debt,pd,z};
  }
  const debtAmount = x => '€'+f(x/1e6,1)+'m';
  function borrowerPlot(){
    const b=borrowerInput(),sd=BORROWER.logSd,mu=Math.log(BORROWER.expectedAssets/1e6)-.5*sd*sd;
    const min=20,max=200,base=318,px=x=>54+(x-min)/(max-min)*736;
    const density=x=>Math.exp(-.5*((Math.log(x)-mu)/sd)**2)/(x*sd*Math.sqrt(2*Math.PI));
    const peak=density(Math.exp(mu-sd*sd)),py=y=>base-y/(peak*1.12)*267;
    const curve=end=>Array.from({length:221},(_,i)=>{const x=min+(end-min)*i/220;return `${i?'L':'M'}${px(x).toFixed(2)} ${py(density(x)).toFixed(2)}`;}).join(' ');
    const area=end=>`M${px(min)} ${base} ${curve(end).replace(/^M/,'L')} L${px(end)} ${base}Z`;
    const d=b.debt/1e6,xd=px(d),xa=px(BORROWER.expectedAssets/1e6);
    const logBand=[-1,1].map(z=>BORROWER.expectedAssets/1e6*Math.exp(-.5*sd*sd+sd*z));
    const xl=px(logBand[0]),xr=px(logBand[1]),xm=(xl+xr)/2;
    let out='';
    [40,80,120,160,200].forEach(x=>{out+=line(px(x),55,px(x),base,'grid')+text(px(x),340,x,'tick','text-anchor="middle"');});
    out+=`<path d="${area(max)}" fill="#81abff16"/><path d="${area(d)}" fill="#fb929b80"/>`;
    out+=`<path d="${curve(max)}" fill="none" stroke="${C.blue}" stroke-width="3.2"/><path d="${curve(d)}" fill="none" stroke="${C.red}" stroke-width="3.6"/>`;
    out+=line(54,base,790,base,'axis');
    out+=line(xa,78,xa,base,'asset-mean-line',`data-marker="expected-assets" stroke="${C.blue}" stroke-width="2" stroke-dasharray="3 4"`);
    out+=line(xd,78,xd,base,'debt-threshold-line',`data-marker="debt" stroke="${C.red}" stroke-width="2" stroke-dasharray="5 4"`);
    out+=text(54,22,'Probability density of asset values','axis-label');
    out+=text(xd,59,`Debt F = ${debtAmount(b.debt)}`,'debt-label','text-anchor="middle"');
    out+=text(xa,42,'Expected assets','mean-label','text-anchor="middle"');
    out+=text(xa,61,`A = ${short(BORROWER.expectedAssets)}`,'mean-value','text-anchor="middle"');
    out+=text(px(47),267,'Default: Vₜ < F','default-label','text-anchor="middle"');
    out+=line(px(49),276,px(Math.min(d-2,60)),py(density(Math.min(d-2,60)))-5,'',`stroke="${C.red}" stroke-width="1.5"`);
    logBand.forEach((v,i)=>{out+=line(px(v),py(density(v))+5,px(v),base,'log-spread-guide',`stroke="${C.blue}" stroke-width="1" stroke-dasharray="2 5" opacity=".45" data-log-z="${i?1:-1}"`);});
    out+=`<path class="log-spread-bracket" data-lower="${logBand[0]}" data-upper="${logBand[1]}" d="M${xl} 357V365H${xm-50} M${xm+50} 365H${xr}V357" fill="none" stroke="${C.blue}" stroke-width="2.2"/>`;
    out+=text(xm,369,'±1 log SD','spread-label','text-anchor="middle"');
    out+=text(xl,390,'Z = −1','spread-z-label','text-anchor="middle"')+text(xr,390,'Z = +1','spread-z-label','text-anchor="middle"');
    out+=text(xm,390,`s = ${sd.toFixed(2)}`,'spread-value','text-anchor="middle"');
    out+=text(422,422,'Year-end asset value Vₜ (€m)','axis-label','text-anchor="middle"');
    return svg(out,840,440,`Probability density of year-end firm asset values. The blue vertical line marks expected assets of ${short(BORROWER.expectedAssets)}. The blue bracket shows minus and plus one standard deviation of log relative asset value: Z from minus one to plus one, mapping to ${debtAmount(logBand[0]*1e6)} and ${debtAmount(logBand[1]*1e6)} on the asset axis. The log standard deviation s is ${sd.toFixed(2)}, not an asset-value amount. The red vertical line marks debt of ${debtAmount(b.debt)}. The red area below debt is the modeled one-year PD of ${pct(b.pd,0)}.`).replace('class="plot"','class="plot borrower-density"');
  }
  function borrowerMobilePlot(){
    const b=borrowerInput(),s=BORROWER.logSd,a=BORROWER.expectedAssets/1e6,mu=Math.log(a)-.5*s*s;
    const min=20,max=200,base=205,px=v=>42+(v-min)/(max-min)*296;
    const density=v=>Math.exp(-.5*((Math.log(v)-mu)/s)**2)/(v*s*Math.sqrt(2*Math.PI));
    const peak=density(Math.exp(mu-s*s)),py=y=>base-y/(peak*1.12)*153;
    const curve=end=>Array.from({length:241},(_,i)=>{const v=min+(end-min)*i/240;return (i?'L':'M')+px(v)+' '+py(density(v));}).join(' ');
    const area=end=>'M'+px(min)+' '+base+' '+curve(end).replace(/^M/,'L')+' L'+px(end)+' '+base+'Z';
    const debt=b.debt/1e6,band=[-1,1].map(z=>a*Math.exp(-.5*s*s+s*z));let out='';
    [40,80,120,160,200].forEach(v=>{out+=line(px(v),52,px(v),base)+text(px(v),225,v,'tick','text-anchor="middle"');});
    out+='<path d="'+area(max)+'" fill="#81abff16"/><path d="'+area(debt)+'" fill="#fb929b80"/><path d="'+curve(max)+'" fill="none" stroke="'+C.blue+'" stroke-width="2.4"/><path d="'+curve(debt)+'" fill="none" stroke="'+C.red+'" stroke-width="2.8"/>';
    out+=line(42,base,338,base,'axis')+line(px(a),55,px(a),base,'', 'stroke="'+C.blue+'" stroke-width="1.3" stroke-dasharray="3 4"')+line(px(debt),41,px(debt),base,'','stroke="'+C.red+'" stroke-width="1.3" stroke-dasharray="4 4"');
    out+=text(42,15,'Probability density of assets','axis-label')+text(px(debt),33,'F = '+debtAmount(b.debt),'debt-label','text-anchor="middle"')+text(px(a),49,'A = '+short(BORROWER.expectedAssets),'mean-value','text-anchor="middle"');
    out+=text(48,165,'Default: Vₜ < F','default-label')+line(82,171,px(debt-3),py(density(debt-3))-3,'','stroke="'+C.red+'" stroke-width="1"');
    band.forEach(v=>out+=line(px(v),py(density(v))+4,px(v),base,'','stroke="'+C.blue+'" stroke-dasharray="2 4" opacity=".45"'));
    out+='<path d="M'+px(band[0])+' 237V244H'+px(band[1])+'V237" fill="none" stroke="'+C.blue+'" stroke-width="1.7"/>';
    out+=text(px(band[0]),264,'Z = −1','spread-z-label','text-anchor="middle"')+text(px(band[1]),264,'Z = +1','spread-z-label','text-anchor="middle"');
    out+=text(190,286,'±1 log SD · s = '+s.toFixed(2),'spread-value','text-anchor="middle"')+text(190,315,'Year-end asset value Vₜ (€m)','axis-label','text-anchor="middle"');
    return svg(out,360,330,'Year-end asset-value density. Expected assets '+short(BORROWER.expectedAssets)+', debt '+debtAmount(b.debt)+'. The red default area is '+pct(b.pd,0)+'. The blue bracket spans Z from minus one to plus one.').replace('class="plot"','class="plot borrower-mobile-density"');
  }
  function borrowerAssetComparisonPlot(){
    const b=borrowerInput(),s=BORROWER.logSd,a=BORROWER.expectedAssets/1e6,mu=Math.log(a)-.5*s*s,min=20,max=200,base=216;
    const px=v=>54+(v-min)/(max-min)*470,density=v=>Math.exp(-.5*((Math.log(v)-mu)/s)**2)/(v*s*Math.sqrt(2*Math.PI));
    const peak=density(Math.exp(mu-s*s)),py=y=>base-y/(peak*1.12)*175;
    const curve=end=>Array.from({length:241},(_,i)=>{const v=min+(end-min)*i/240;return`${i?'L':'M'}${px(v).toFixed(2)} ${py(density(v)).toFixed(2)}`;}).join(' ');
    const area=end=>`M${px(min)} ${base} ${curve(end).replace(/^M/,'L')} L${px(end)} ${base}Z`;
    const d=b.debt/1e6;let out='';
    [40,80,120,160,200].forEach(v=>{out+=line(px(v),60,px(v),base,'grid')+text(px(v),239,v,'tick','text-anchor="middle"');});
    out+=`<path d="${area(max)}" fill="#81abff16"/><path d="${area(d)}" fill="#fb929b80"/><path d="${curve(max)}" fill="none" stroke="${C.blue}" stroke-width="3"/><path d="${curve(d)}" fill="none" stroke="${C.red}" stroke-width="3"/>`;
    out+=line(54,base,524,base,'axis')+line(px(a),42,px(a),base,'asset-mean-line',`data-marker="comparison-expected-assets" stroke="${C.blue}" stroke-width="1.5" stroke-dasharray="3 4"`)+line(px(d),70,px(d),base,'debt-threshold-line',`data-marker="comparison-debt" stroke="${C.red}" stroke-width="1.7" stroke-dasharray="5 4"`);
    out+=text(px(a),28,`A = ${short(BORROWER.expectedAssets)}`,'mean-value','text-anchor="middle"')+text(px(d),58,`F = ${debtAmount(b.debt)}`,'debt-label','text-anchor="middle"');
    out+=text(83,174,`PD ${pct(b.pd,0)}`,'default-label','text-anchor="middle"')+text(289,278,'Year-end asset value Vₜ (€m)','axis-label','text-anchor="middle"');
    return svg(out,575,294,`Original year-end asset-value density. The red debt threshold F is ${debtAmount(b.debt)} and the red default area is ${pct(b.pd,0)}. The blue mean marker is A, ${short(BORROWER.expectedAssets)}.`).replace('class="plot"','class="plot comparison-asset-density"');
  }
  function borrowerNormalPlot(comparison=false){
    const b=borrowerInput(),min=-6,max=6,base=216,px=x=>54+(x-min)/(max-min)*470,py=y=>base-y/.45*175;
    const curve=end=>Array.from({length:241},(_,i)=>{const x=min+(end-min)*i/240;return`${i?'L':'M'}${px(x).toFixed(2)} ${py(pdf(x)).toFixed(2)}`;}).join(' ');
    const area=end=>`M${px(min)} ${base} ${curve(end).replace(/^M/,'L')} L${px(end)} ${base}Z`;
    let out='';[-4,-2,0,2,4].forEach(x=>{out+=line(px(x),56,px(x),base,'grid')+text(px(x),239,x,'tick','text-anchor="middle"');});
    out+=`<path d="${area(max)}" fill="#81abff0d"/><path d="${area(b.z)}" fill="#fb929b50"/><path d="${curve(max)}" fill="none" stroke="${C.blue}" stroke-width="2.5"/><path d="${curve(b.z)}" fill="none" stroke="${C.red}" stroke-width="2.5"/>`;
    out+=line(54,base,524,base,'axis')+line(px(b.z),comparison?70:57,px(b.z),base,'normal-debt-line',`data-marker="normal-debt" stroke="${C.red}" stroke-width="1.5" stroke-dasharray="5 4"`);
    if(comparison){const aScore=.5*BORROWER.logSd;out+=line(px(aScore),42,px(aScore),base,'asset-mean-line',`data-marker="comparison-expected-score" stroke="${C.blue}" stroke-width="1.5" stroke-dasharray="3 4"`)+text(px(aScore),28,`A → Z = ${aScore.toFixed(2)}`,'mean-value','text-anchor="middle"');}
    else out+=text(54,22,'Standard normal density φ(z)','axis-label');
    out+=text(px(b.z),comparison?58:47,`zꜰ ≈ ${f(b.z,3)}`,'debt-label','text-anchor="middle"');
    out+=text(px(-4.15),174,comparison?`PD ${pct(b.pd,0)}`:'Same default area','default-label','text-anchor="middle"');
    out+=text(289,278,'Standardised log asset value Z','axis-label','text-anchor="middle"');
    return svg(out,575,294,`Standard normal density of Z. The debt threshold is now z F of ${f(b.z,3)} standard-normal units. The red area is the same modeled default probability, ${pct(b.pd,0)}, as in the asset-value graph.`).replace('class="plot"','class="plot borrower-normal"');
  }
  function borrowerDerivation(){
    const b=borrowerInput(),s=BORROWER.logSd,half=.5*s*s;
    const zFromDebt=(Math.log(b.debt/BORROWER.expectedAssets)+half)/s;
    const row=(equation,reason)=>`<div class="derivation-row"><div class="math">${equation}</div><p>${reason}</p></div>`;
    const integral=(low,high,body)=>`<span class="bound-integral"><span class="int-high">${high}</span><span class="int-sign">∫</span><span class="int-low">${low}</span></span>${body}`;
    return `<section class="borrower-method detailed-method" aria-labelledby="borrower-method-title"><h3 id="borrower-method-title">The calculation</h3>
      <article class="borrower-derivation-step distribution-step"><header><span class="derivation-badge">1</span><div><h4>Build the asset-value model</h4></div></header>
      <div class="graph-symbols symbols-only named-symbols"><div><small>Year-end asset value</small><b class="blue">Vₜ</b></div><div><small>Expected asset value</small><b class="blue">A = ${short(BORROWER.expectedAssets)}</b></div><div><small>Debt due at year-end</small><b class="red">F = ${debtAmount(b.debt)}</b></div></div>
      <div class="log-value-model from-definitions">
        <svg class="borrower-proof-links" aria-hidden="true"><defs><marker id="borrower-proof-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L6 4 1 7" fill="none" stroke="currentColor" stroke-width="1.5"/></marker></defs><path data-proof-link="definition"/><path data-proof-link="standardisation"/><circle data-proof-junction="definition" r="3"/><path data-proof-link="square" marker-end="url(#borrower-proof-arrow)"/><path data-proof-link="model-input"/><path data-proof-link="mean-input"/><path data-proof-link="substitution" marker-end="url(#borrower-proof-arrow)"/></svg>
        <div class="log-definition-grid"><div class="log-value-definition"><small class="foundation-label">1 · Log asset value relative to A</small>${math('<span class="definition-expression">X = ln(Vₜ/A)</span>')}<div class="x-value-meaning"><span>X &lt; 0: Vₜ &lt; A</span><span>X = 0: Vₜ = A</span><span>X &gt; 0: Vₜ &gt; A</span></div>${math('exp(X) = Vₜ/A ⇔ Vₜ = A · exp(X)')}</div><div><small class="foundation-label">2 · Define its mean and spread</small>${math('μₓ = 𝔼[X]')}${math('s² = Var(X) = 𝔼[(X − μₓ)²]')}<div class="log-spread-input">${math(`s = ${s.toFixed(2)}`)}<small>Log standard deviation<br>Blue bracket on the graph</small></div></div></div>
        <div class="standardisation-proof linked-standardisation"><div class="definition-reuse-connector"><small class="foundation-label">3 · Standardise, then rearrange</small></div><div class="standardisation-equations"><div>${math(`Z = ${frac('X − μₓ','s')}`)}</div><span aria-hidden="true">→</span><div>${math('sZ = X − μₓ')}${math('<span class="standardised-log-expression">X = μₓ + sZ</span>')}</div><span class="definition-merge" aria-hidden="true"><i></i><b>→</b></span><div class="substituted-log-value">${math('ln(Vₜ/A) = μₓ + sZ')}</div></div><div class="standardisation-moments">${math(`𝔼[Z] = ${frac('𝔼[X] − μₓ','s')} = 0`)}${math(`Var(Z) = ${frac('Var(X)','s²')} = 1`)}</div><div class="normal-model-assumption"><span>Model assumption</span>${math('X ~ Normal(μₓ, s²) ⇒ Z ~ Normal(0, 1)')}<p>Normality is assumed, not a result of standardisation.</p></div></div>
        <div class="log-mean-proof"><small class="foundation-label">4 · Match the expected asset value A</small><div class="mean-input-bridge"><small>From step 3 · μₓ is still unknown</small><div>${math('ln(Vₜ/A) = μₓ + sZ')}<span aria-hidden="true">→</span>${math('Vₜ = A · exp(μₓ + sZ)')}</div></div>
        <div class="expected-assets-target"><small>Keep the blue mean line at</small>${math(`𝔼[Vₜ] = A = ${short(BORROWER.expectedAssets)}`)}</div>
        <div class="normal-moment-proof"><h5>Why 𝔼[exp(sZ)] = exp(½s²)</h5><div class="moment-identity-grid"><div><small>Standard normal density</small>${math(`φ(z) = ${frac('exp(−½z²)','√(2π)')}`)}</div><div><small>Complete the square → recognise a normal density</small>${math('<span class="square-identity-expression">sz − ½z² = ½s² − ½(z − s)²</span>')}</div></div><div class="moment-integral-chain">${math('𝔼[exp(sZ)] = '+integral('−∞','∞','exp(sz) · φ(z) dz'))}${math('= '+integral('−∞','∞',frac('exp(sz − ½z²)','√(2π)')+' dz'),'expanded-normal-integral')}${math('= exp(½s²) · '+integral('−∞','∞',frac('<span class="completed-square-integrand">exp(−½(z − s)²)</span>','√(2π)')+' dz'),'completed-normal-integral')}${math('= exp(½s²) · '+integral('−∞','∞','φ(z − s) dz'))}<div class="normal-unit-area"><span>Shifted normal density · total area 1</span>${math('= exp(½s²) · 1 = exp(½s²)')}</div></div></div>
        <div class="mean-choice-grid detailed-mean-choice"><div><h5>Now take the expectation of Vₜ</h5>${math('𝔼[Vₜ] = 𝔼[A · exp(μₓ + sZ)]')}${math('= A · exp(μₓ) · 𝔼[exp(sZ)]')}<small>A and μₓ are constants.</small>${math('= A · exp(μₓ) · exp(½s²)')}${math('= A · exp(μₓ + ½s²)')}</div><div><h5>Match the target and solve for μₓ</h5>${math('A · exp(μₓ + ½s²) = A')}${math('exp(μₓ + ½s²) = 1')}${math('μₓ + ½s² = 0')}${math(`μₓ = −½s² = −${half.toFixed(3)}`)}</div></div></div>
        <div class="centered-log-result"><small class="foundation-label">Substitute the value of μₓ</small><div class="final-model-inputs"><div><small>From step 3</small>${math('<span class="final-model-source">ln(Vₜ/A) = μₓ + sZ</span>')}</div><div><small>From step 4</small>${math('<span class="final-mean-source">μₓ = −½s²</span>')}</div></div><div class="substitution-merge-space" aria-hidden="true"></div><div class="log-terminal-path">${math('<span class="final-log-equation">ln(Vₜ/A) = −½s² + sZ</span>')}<span aria-hidden="true">→</span><div class="terminal-value-result"><small>Random asset value</small>${math('Vₜ = A · exp(−½s² + sZ)')}</div></div></div>
      </div>
      </article>
      <div class="derivation-connector"><span>↓</span> Apply the debt cutoff</div>
      <article class="borrower-derivation-step threshold-step"><header><span class="derivation-badge">2</span><div><h4>Move the debt cutoff onto Z</h4></div></header>
      <div class="derivation-algebra">
      ${row('Vₜ < F','Assets cannot cover the debt at maturity.')}
      ${row('ln(Vₜ/A) < ln(F/A)','Divide by A &gt; 0; ln is increasing.')}
      ${row('−½s² + sZ < ln(F/A)','Use the model from box 1.')}
      ${row(`Z < ${frac('ln(F/A) + ½s²','s')} = z<sub>F</sub>`,'Add ½s²; divide by s &gt; 0.')}
      </div>
      <div class="worked-threshold"><div><span class="mini-label">Debt cutoff in Z units</span><p>Values below use €m.</p></div><div class="threshold-calculation">${math(`z<sub>F</sub> = ${frac(`ln(${f(b.debt/1e6,6)} / ${f(BORROWER.expectedAssets/1e6,0)}) + ${half.toFixed(6)}`,s.toFixed(2))}`)}<span aria-hidden="true">≈</span><output class="normal-cutoff">${f(zFromDebt,6)}</output></div></div></article>
      <div class="derivation-connector"><span>↓</span> From zꜰ to default probability</div>
      <article class="borrower-derivation-step probability-step paired-probability-step"><header><span class="derivation-badge">3</span><div><h4>Read the default probability</h4></div></header>
      <div class="paired-transform-rule">${math(`Z = ${frac('ln(Vₜ/A) + ½s²','s')}`)}<div class="paired-transform-purpose"><small>Use the debt cutoff z<sub>F</sub></small><p><b>Why is this easier?</b> The asset density changes with A and s. Standardising lets us reuse the same normal CDF from tables or software.</p><p class="purpose-payoff">Only the cutoff changes: <span class="purpose-cdf">PD = Φ(z<sub>F</sub>).</span> The probability stays the same.</p></div></div>
      <div class="asset-normal-comparison"><div class="probability-scale-panel"><h5>Asset values · €m</h5>${borrowerAssetComparisonPlot()}<div class="paired-plot-integral">${math('P(Vₜ < F)')}${math('= '+integral('0','F','f<sub>Vₜ</sub>(v) dv'))}</div></div><span class="paired-graph-arrow" aria-hidden="true">→</span><div class="probability-scale-panel"><h5>Standardised log values · Z</h5>${borrowerNormalPlot(true)}<div class="paired-plot-integral">${math('P(Z < z<sub>F</sub>)')}${math('= '+integral('−∞','z<sub>F</sub>','φ(z) dz'))}${math('= Φ(z<sub>F</sub>)')}</div></div></div>
      <div class="normal-correspondence paired-threshold-map"><div class="mini-label">Read the debt cutoff</div><div class="boundary-axis-map"><div><strong>F = ${debtAmount(b.debt)}</strong></div><span>→</span><div><strong>z<sub>F</sub> ≈ ${f(b.z,3)}</strong></div></div><p>The cutoff is ${f(Math.abs(b.z),3)} standard deviations ${b.z<0?'below':'above'} the mean log asset value.</p></div>
      <div class="paired-pd-result"><small>Default probability</small>${math(`PD = Φ(${f(zFromDebt,6)}) ≈ ${b.pd.toFixed(4)}`)}<strong>= ${pct(b.pd,0)}</strong></div></article>
      <div class="borrower-model-notes"><span>Teaching model · one year · one debt payment at maturity · real-world PD</span><span>Debt presets: 1%, 2%, 5% PD · labels rounded, calculations at full precision.</span><span>PD carries forward; loan EAD and LGD remain separate inputs.</span></div><div class="reference">${contextSource(sectionSources.borrower)}</div></section>`;
  }
  function drawBorrowerProofLinks(){
    const root=document.querySelector('.from-definitions'),layer=root?.querySelector('.borrower-proof-links');
    if(!layer)return;
    const box=layer.getBoundingClientRect();
    const rect=selector=>{const r=root.querySelector(selector).getBoundingClientRect();return {x:r.left-box.left,y:r.top-box.top,right:r.right-box.left,bottom:r.bottom-box.top,w:r.width,h:r.height};};
    layer.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
    const path=(name,d)=>layer.querySelector(`[data-proof-link="${name}"]`).setAttribute('d',d);
    const source=rect('.definition-expression'),first=rect('.log-value-definition'),second=rect('.log-definition-grid>div+div'),join=rect('.definition-merge i'),equations=rect('.standardisation-equations');
    const sx=source.right+6,sy=source.y+source.h/2,jx=join.x+join.w/2,jy=join.y+join.h/2;
    const stacked=second.y>first.y+first.h/2,routeX=stacked?box.width-9:(first.right+second.x)/2;
    path('definition',stacked?`M${sx} ${sy}H${routeX}V${jy}H${jx}`:`M${sx} ${sy}H${routeX}V${equations.y-10}H${jx}V${jy}`);
    const algebra=rect('.standardised-log-expression'),ax=algebra.right+6,ay=algebra.y+algebra.h/2;
    path('standardisation',stacked?`M${ax} ${ay}H${jx}V${jy}`:`M${ax} ${ay}H${jx-12}V${jy}H${jx}`);
    const dot=layer.querySelector('[data-proof-junction="definition"]');dot.setAttribute('cx',jx);dot.setAttribute('cy',jy);
    const square=rect('.square-identity-expression'),grid=rect('.moment-identity-grid'),proof=rect('.normal-moment-proof'),term=rect('.completed-square-integrand');
    path('square',`M${square.x+square.w/2} ${square.bottom+4}V${grid.bottom+8}H${proof.right-10}V${term.y+term.h/2}H${term.right+7}`);
    const model=rect('.final-model-source'),mean=rect('.final-mean-source'),result=rect('.final-log-equation');
    const rx=result.x+result.w/2,mergeY=result.y-22;
    path('model-input',`M${model.x+model.w/2} ${model.bottom+4}V${mergeY}H${rx}`);
    path('mean-input',`M${mean.x+mean.w/2} ${mean.bottom+4}V${mergeY}H${rx}`);
    path('substitution',`M${rx} ${mergeY}V${result.y-4}`);
    layer.dataset.definitionStart=`${sx},${sy}`;layer.dataset.definitionEnd=`${jx},${jy}`;
  }
  function borrower(){
    const b=borrowerInput();
    return heading('From asset values to default probability','A one-year structural model.')+
      `<section class="stage-card borrower-clean"><div class="borrower-inputs"><div class="debt-presets"><span>Total debt due</span><div>${[.01,.02,.05].map(p=>{const v=borrowerInput(p);return `<button data-p="${p}" aria-pressed="${S.p===p}" title="Total debt ${eur(v.debt)}">${debtAmount(v.debt)}</button>`;}).join('')}</div></div></div><div class="borrower-chart">${borrowerPlot()}${borrowerMobilePlot()}</div><div class="borrower-result"><div class="default-rule"><span>Assets &lt; debt</span><b>→</b><strong>Default</strong></div><div class="borrower-pd"><small>Red area · one-year PD</small><output aria-live="polite">${pct(b.pd,0)}</output></div></div></section>`+
      borrowerDerivation();
  }
  function creditPortfolio(){
    const e=DATA.assumptions.ead,l=DATA.assumptions.lgd,exposure=S.n*e,severity=e*l,oneExpected=S.p*severity,totalExpected=S.n*oneExpected;
    const clusterDefaults=Math.round(.20*S.n),columns=S.n===25?5:S.n===100?10:25;
    const lossCase=(k,multiple=false)=>`<article class="portfolio-loss-case ${multiple?'multiple':'single'}"><div class="mini-label ${multiple?'purple':'blue'}">${multiple?'20% of borrowers':'One borrower'}</div><h3>${k} ${k===1?'default':'defaults'} out of ${S.n}</h3><div class="portfolio-loan-grid" style="--loan-columns:${columns}" role="img" aria-label="Illustrative outcome: ${k} ${k===1?'default':'defaults'} among ${S.n} loans">${Array.from({length:S.n},(_,i)=>`<i class="${i<k?'defaulted':''}"></i>`).join('')}</div><div class="portfolio-case-loss"><div><small>Credit loss</small><strong class="case-loss-amount">${short(k*severity)}</strong></div><div><small>Share of exposure</small><strong class="case-loss-rate">${pct(k*severity/exposure,2)}</strong></div></div></article>`;
    return heading('From one loan to a credit portfolio','Expected losses add. Dependence shapes the chance of large losses.')+
      `<section class="stage-card content-pad credit-portfolio-card"><div class="portfolio-stats"><div><small>Total exposure</small><strong>${short(exposure)}</strong><span>${S.n} equal loans × ${short(e)}</span></div><div><small>Each borrower’s weight</small><strong>${pct(1/S.n,2)}</strong><span>1 / ${S.n} of total exposure</span></div><div><small>Expected portfolio loss</small><strong>${short(totalExpected)}</strong><span>${S.n} × ${eur(oneExpected)} from One loan<br>${pct(totalExpected/exposure,2)} of exposure</span></div></div>
      <div class="portfolio-additivity">${math('𝔼[L] = ∑ᵢ 𝔼[Lᵢ]')}<span>No independence assumption needed.</span></div>
      <div class="portfolio-loss-rule"><div><small>Fixed loss per default</small>${math(`L = ${short(severity)} × K`)}</div><span>K = number of defaults</span></div>
      <div class="portfolio-scenario-caption"><span>Illustrative loss scenarios · probabilities come next</span><small>One tile = one loan · red = default</small></div><div class="portfolio-loss-cases">${lossCase(1)}${lossCase(clusterDefaults,true)}</div>
      <div class="portfolio-size-note">Each loan stays at ${short(e)}. Compare loss percentages as the portfolio grows.</div>
      <div class="portfolio-bridge"><div><b>More names reduce single-borrower concentration.</b><span>A common shock can still affect many loans.</span></div><button data-stage="4">How likely are joint defaults? →</button></div></section>`+
      details(step(1,'Expected loss adds without an independence assumption.',math('𝔼[L] = ∑ᵢ EADᵢ × LGDᵢ × PDᵢ')+'<p>With deterministic EAD and LGD, linearity of expectation holds whether defaults are independent or dependent.</p>')+
      step(2,'Portfolio uncertainty also depends on co-movement.',math('Var(L) = ∑ᵢ Var(Lᵢ) + 2∑<sub>i&lt;j</sub> Cov(Lᵢ,Lⱼ)')+'<p>The covariance sum is over distinct pairs. Splitting exposure across names reduces single-name concentration; shared risk drivers can still create joint losses.</p>')+
      step(3,'Separate loss scenarios from their probabilities.',math('K = ∑ᵢ Dᵢ, &nbsp; L = EAD × LGD × K')+'<p>The two grids show chosen counts: one default and defaults among 20% of the loans. These are illustrative outcomes, not simulations or estimated scenario probabilities. The next view models joint default probabilities while keeping each marginal PD fixed.</p>')+
      step(4,'Keep the exposure comparison honest.',math(`Total exposure = ${S.n} × ${short(DATA.assumptions.ead)} = ${short(exposure)}`)+'<p>Each loan remains €100,000 when the borrower count changes, so total exposure also changes. Compare loss rates across sizes. One default costs a smaller share of a larger portfolio; a fixed fraction defaulting still produces the same loss rate. Every tile represents one loan.</p>'));
  }
  function capitalDecision(){
    const v=decisionValues(),rate=v.returnOnCapital,good=v.afterCharge>=-1e-8;
    const cases=[0,.25,.6].map(rho=>({rho,...decisionValues(rho)}));
    const maxCapital=Math.max(...cases.map(c=>c.capital),.01*v.exposure)*1.08,lossPerDefault=DATA.assumptions.ead*DATA.assumptions.lgd;
    const expectedDefaults=v.d.expectedDefaults,capitalDefaults=v.capital/lossPerDefault;
    return heading('From portfolio losses to economic capital','Choose a loss cutoff, fund the gap above the mean, then compare profit with the capital charge.')+
      `<section class="stage-card content-pad capital-journey"><div class="capital-top"><div class="mini-label">Same portfolio and all-economy distribution as Losses</div><div class="confidence-toggle"><span>Loss percentile</span>${[.99,.999].map(a=>`<button data-alpha="${a}" aria-pressed="${S.alpha===a}">${pct(a,1)}</button>`).join('')}</div></div>
      <section class="capital-journey-step"><h3><i>1</i> Read a high-loss cutoff from the distribution</h3><p>Across all economies, the gold cutoff is the smallest loss covering at least ${pct(S.alpha,1)} of the probability.</p><div class="capital-cutoff-readout"><div><small>Mean loss · green line</small><strong>${eur(v.d.expectedLoss)}</strong><span>Average over all economies and borrower shocks.</span></div><b aria-hidden="true">→</b><div><small>${pct(S.alpha,1)} cutoff · gold line</small><strong>${eur(v.q.loss)}</strong><span>${v.q.defaults} defaults × ${eur(lossPerDefault)}.</span></div></div><div class="plot-wrap capital-loss-plot">${histPlot(true)}<div class="legend"><span class="purple"><i></i>All-economy loss probabilities</span><span class="teal"><i></i>Mean loss EL</span><span class="amber"><i></i>Loss cutoff</span></div></div><p class="capital-bracket-note">The purple bracket measures euros, from the green mean to the gold cutoff. Losses can still exceed this selected target.</p></section>
      <div class="capital-step-arrow" aria-hidden="true">↓</div><section class="capital-journey-step"><h3><i>2</i> Fund the extra loss above the expected amount</h3><div class="capital-coverage-assumption"><b>Assumption: expected losses are already covered</b><p>Pricing and provisions cover expected losses. Capital supplies the extra buffer up to the selected cutoff.</p></div><div class="capital-equation"><div class="amber"><small>Full loss cutoff qα(L)</small><strong>${short(v.q.loss)}</strong><span>${pct(v.q.lossRate,1)} of exposure</span></div><b>−</b><div class="teal"><small>Covered expected loss EL</small><strong>${short(v.d.expectedLoss)}</strong><span>${pct(v.d.expectedLossRate,1)} of exposure</span></div><b>=</b><div class="purple"><small>Modeled economic capital EC</small><strong>${short(v.capital)}</strong><span>${pct(v.capital/v.exposure,1)} of exposure</span></div></div><div class="capital-count-link"><small>The same subtraction in default-count units</small>${math('EC = max(0, qα(K) − 𝔼[K]) × EAD × LGD')}${math(`= (${v.q.defaults} − ${f(expectedDefaults,3)}) × ${eur(lossPerDefault)} = ${eur(v.capital)}`)}<p>Mean count: ${S.n} × ${pct(S.p,0)} = ${f(expectedDefaults,3)}. The buffer covers ${f(capitalDefaults,3)} default-loss units above that mean.</p></div><div class="capital-total-coverage">${math(`Covered EL + EC = ${short(v.d.expectedLoss)} + ${short(v.capital)} = ${short(v.q.loss)}`)}<span>This reaches the selected total-loss target.</span></div></section>
      <div class="capital-step-arrow" aria-hidden="true">↓</div><section class="capital-journey-step capital-risk-comparison"><h3><i>3</i> Keep PD fixed and change dependence</h3><p>Same N, PD, EAD and LGD: expected loss stays ${eur(v.d.expectedLoss)}. Select a row to see dependence change the cutoff and capital.</p><div class="capital-risk-table-head"><span>Latent correlation ρ</span><span>Defaults at cutoff</span><span>Loss cutoff</span><span>Economic capital</span></div>${cases.map(c=>`<button class="capital-risk-case ${S.rho===c.rho?'selected':''}" data-rho="${c.rho}" aria-pressed="${S.rho===c.rho}"><span>ρ = ${pct(c.rho,0)}</span><span>${c.q.defaults}</span><span class="amber">${short(c.q.loss)}</span><span><strong>${short(c.capital)}</strong><i style="width:${100*c.capital/maxCapital}%"></i></span></button>`).join('')}</section></section>`+
      `<div class="section-connector"><span>↓</span> Use the capital amount in the return calculation</div><section class="stage-card content-pad capital-return-card"><header><h3>4 · Compare expected profit with the required return on capital</h3><p>Apply the capital hurdle to EC, then compare the charge with expected profit.</p></header><div class="decision-assumptions"><span>One-year teaching inputs · pre-tax</span><b>Net income before credit losses ${pct(DECISION.netIncomeRate,0)} · capital hurdle ${pct(DECISION.hurdleRate,0)}</b></div><div class="profit-path"><div><small>Income after funding & operating costs</small><strong>${short(v.income)}</strong></div><b>−</b><div class="teal"><small>Expected credit loss</small><strong>${short(v.d.expectedLoss)}</strong></div><b>=</b><div><small>Expected profit</small><strong>${short(v.profit)}</strong></div></div><div class="capital-charge-calculation"><small>Required return on capital · the annual capital charge</small>${math(`${pct(DECISION.hurdleRate,0)} × ${short(v.capital)} = ${short(v.charge)}`)}${math(`Expected profit − capital charge = ${short(v.profit)} − ${short(v.charge)} = ${short(v.afterCharge)}`)}</div><div class="return-path"><div><small>Expected profit / modeled capital</small><strong>${rate===null?'Not defined':pct(rate,1)}</strong></div><span>vs</span><div class="purple"><small>Capital return hurdle</small><strong>${pct(DECISION.hurdleRate,0)}</strong></div><div class="decision-result ${good?'teal':'red'}"><small>After the capital charge</small><strong>${short(v.afterCharge)}</strong><span>${good?'Meets this modeled return hurdle':'Below this modeled return hurdle'}</span></div></div><div class="decision-loop"><span>↶</span><div><b>Price, resize or rebalance.</b><small>Required net income before credit losses: ${short(v.d.expectedLoss)} + ${pct(DECISION.hurdleRate,0)} × ${short(v.capital)} = <strong>${short(v.requiredIncome)}</strong></small></div><button data-stage="1">Back to the lending decision →</button></div></section>`+
      details(step(1,'Define the loss-coverage target.',math('qα(L) = inf{ℓ : P(L ≤ ℓ) ≥ α}')+math('Expected loss + additional capital = selected loss cutoff')+math('Economic capital = max(0, qα(L) − 𝔼[L])')+math('= EAD × LGD × max(0, qα(K) − Np)')+'<p>This simplified economic-capital measure assumes expected losses are already covered. It is a loss-absorbing equity requirement in the model, not a separate pot of central-bank reserves. It is not a regulatory capital calculation or a guarantee against all losses.</p>')+
      step(2,'Keep the profitability assumptions explicit.',math(`Net income before credit losses = ${pct(DECISION.netIncomeRate,0)} × ${short(v.exposure)} = ${short(v.income)}`)+math(`Expected profit = ${short(v.income)} − ${short(v.d.expectedLoss)} = ${short(v.profit)}`)+'<p>Net income here is after funding and operating costs but before expected credit losses, tax and a capital return charge. It is assumed, not derived from a quoted loan rate. The hurdle is also pre-tax, so the comparison uses the same basis.</p>')+
      step(3,'Charge for using the modeled capital.',math(`Capital charge = ${pct(DECISION.hurdleRate,0)} × ${short(v.capital)} = ${short(v.charge)}`)+math(`Expected profit − capital charge = ${short(v.afterCharge)}`)+'<p>The expected loss and the return required on capital are different components. The credit loss itself is not deducted twice. The return ratio is undefined if modeled capital is zero.</p>')+
      step(4,'Bring the result back to the bank’s decisions.','<p>At unchanged marginal PDs, EADs and LGDs, greater dependence can increase the selected tail quantile and required capital. With the same expected profit, the return on that capital falls. A bank may adjust pricing, exposure sizes, concentration limits or the portfolio mix. New business should be evaluated using its incremental portfolio impact; this whole-book example is not a single-loan capital-allocation rule.</p>')+
      step(5,'Keep pricing and valuation separate.','<p>The income requirement is one component of a lending decision, not a full market credit-spread formula. Funding, liquidity, competition, tax, options and risk pricing also matter. This default-frequency loss model is not a risk-neutral pricing model.</p>')+`<div class="reference">${contextSource(sectionSources.capital)}</div>`);
  }
