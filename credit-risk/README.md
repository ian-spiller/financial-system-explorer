# Credit Risk Explorer

**[Open the interactive explorer](https://ian-spiller.github.io/financial-system-explorer/credit-risk/)** · [Financial System Explorer](../)

A self-contained visual path from a borrower's firm asset values to bank portfolio capital:

1. **Borrower:** lognormal year-end asset values, default below debt and transformation to a standard normal score.
2. **One loan:** default or survival, exposure at default, recovery and expected credit loss.
3. **Portfolio:** additive expected losses and possible clustered-loss outcomes.
4. **Dependence:** fixed marginal PDs, a Gaussian copula and a derived one-factor representation; conditional PD in a selected economy.
5. **Losses:** conditional binomial default counts, euro losses and a mixture over every possible economy.
6. **Capital:** a finite-portfolio loss quantile, the gap above expected loss and an illustrative return-on-capital calculation.

The link in the Banks card opens this module. The header returns to the main map. Each module can also be opened directly or locally without a server.

## Model and units

One-year homogeneous portfolio; fixed €100,000 exposure per loan; deterministic 60% LGD; 25, 100 or 500 loans; 1%, 2% or 5% marginal PD; pairwise latent normal-score correlation 0%, 25% or 60%. The displayed percentiles are 99% and 99.9%.

Borrower's firm-wide expected terminal assets are €100m and its log standard deviation is 0.20. Total firm debt F sets that borrower's PD. F is distinct from this bank's individual loan exposure EAD. The log mean μₓ is distinct from the factor realization m. The score Zᵢ^(m) denotes the conditional score after fixing M = m.

Independent standard normal inputs combine as Zᵢ = √ρ M + √(1−ρ) εᵢ. Once M is fixed, borrower shocks remain independent and K | M = m is binomial. Averaging those conditional count probabilities over M gives the full finite-portfolio distribution. Every count j = 0,…,N maps to L = €60,000 × j with unchanged probability.

Economic capital is max(0, the selected total-loss quantile − expected loss), assuming expected losses are already allowed for in pricing/provisions. The income rate of 3% and capital hurdle of 10% are illustrative, pre-tax inputs. This is a default-frequency teaching model, not a market valuation or regulatory capital calculation. All numerical inputs are hypothetical; simulated tiles are one fixed-seed illustration, distinct from calculated probabilities.

Baseline: PD 2%, ρ 25%, 100 loans and percentile 99.9% give expected loss €120,000, a 29-default loss cutoff of €1,740,000 and modeled economic capital €1,620,000.

## Source and build

The delivered [index.html](index.html) contains all styles, scripts and model data. It does not fetch data at runtime. Editable source files are in work/; model-data.json contains the finite-portfolio probabilities.

Build with Python 3.10+:

~~~sh
python credit-risk/scripts/build.py
~~~

From the repository root, verify the JavaScript model and rendered views with Node.js 20+:

~~~sh
node credit-risk/scripts/check.mjs
~~~

The root project's Node check includes this check automatically. It covers all 27 portfolio distributions, 54 capital cases, 81 conditional count cases and 189 rendered stage combinations.

For the independent numerical audit, install NumPy and run:

~~~sh
python -m pip install -r credit-risk/requirements.txt
python credit-risk/scripts/audit.py
~~~

The audit uses Gauss-Legendre quadrature with 1024/1536 nodes on [-10,10], direct integration of the lognormal asset density, and a bivariate-normal conditional representation. It checks the complete stored PMFs, conditional count recurrence, moments, quantile minimality, loss mapping and actual JavaScript decision outputs. A recorded result is in [checks/full-equation-audit.json](checks/full-equation-audit.json). Run with --write-report to update it.

To regenerate model-data.json, run python credit-risk/scripts/generate-data.py, then rebuild and repeat the checks. Generation uses Simpson integration with 3600/7200 intervals on [-9,9]; the audit uses a different quadrature method.

## Reading references

- GARP, *2024 FRM Part I: Valuation and Risk Models*, Reading 52.2, pp. 79–81: copula percentile transforms and dependence.
- GARP, *2022 FRM Part II: Credit Risk Measurement and Management*, pp. 114–115: firm asset values and default; pp. 147–157: portfolio credit risk and the one-factor model; pp. 58–59 and 62–64: bank economic capital.
- National Bank of Poland, [Working Paper 181, §2.1](https://static.nbp.pl/publikacje/materialy-i-studia/181_en.pdf): the Gaussian-factor construction and the distinction between latent-score and default correlation.

The code is covered by the repository's [MIT license](../LICENSE). Referenced publications retain their own rights; their PDF files are not redistributed here.

