# LabRehearsal Atlas

**Learn from past cloud-workshop rehearsals, then plan a better human preflight.**

Browser-local ML workbench for campus technology club organizers, student workshop instructors, and volunteer facilitators. Cloud workshops often stall for mundane reasons: sign-in routes, unfamiliar browsers, venue connectivity or sandbox quota/environment availability. This tool learns the categorical patterns in **your own anonymized history**, evaluates predictions on entire unseen rehearsal groups, and suggests a manual check. It does not log into cloud providers, discover resources, authorize access or modify any account.

**Live demo:** [Open labrehearsal-atlas](https://labrehearsal-atlas.vercel.app/) · Public portfolio demonstration, static PWA with fictional data. The source and local setup are available below.

![Rehearsal dashboard with actual synthetic fit and prediction](docs/desktop.png)

[Mobile preview](docs/mobile.png) · [Onboarding](docs/onboarding.png) · [Evaluation detail](docs/evaluation.png) · [Synthetic CSV](docs/synthetic-rehearsal.csv)

## Core experience

1. Begin with the clearly labeled synthetic demo. Download the exact structured CSV template or import your own.
2. Inspect training and held-out group counts. The same anonymous rehearsal group never appears on both sides.
3. Choose an intended configuration. Inspect the learned ranking, feature evidence vs the runner-up, uncertainty flag, and a proposed human rehearsal step.
4. After a real dry run, label the observed outcome and refit training-only. Existing test groups remain fixed and the screen marks their re-use.
5. Export current labeled records or model evidence JSON. No file uploads to a server; records and corrections stay in tab memory until exported. Closing/reloading the tab loses unexported data.

The focus is narrower than generic event checklists or provider health tools: **learned blocker prediction from grouped local rehearsal records**, with explicit holdout and correction loops. A limited public comparison found an adjacent cloud workshop facilitator guide ([ChaiCart](https://theharithsa.github.io/chaicart-cloud-workshop/facilitator-guide.html)); it uses rehearsal checklists and live facilitation, not this app's grouped categorical learner. No claim of world-first, exhaustive market uniqueness, trademark clearance, or affiliation.

## Architecture

![Browser-local training and evaluation architecture](docs/architecture.svg)

The app has no backend, API keys, remote inference, dependencies at runtime, or analytics. Pure ES modules run the model; the service worker caches same-origin app shell assets only for offline use after initial loading. Original app logo, manifest, first-run guide, loading screen, mobile responsive controls, keyboard focus and installation help are included.

### CSV contract

Exact order (case-sensitive):
```csv
rehearsal,browser,login,network,quota,environment,devices,guidance,outcome
R1,current,verified,stable,verified,ready,uniform,rehearsed,clear
```

Use generic rehearsal codes R1–R999999, never actual person/account identifiers. Each row is an anonymized observation nested in the same rehearsal, not an attendee identity. The required primary outcome is one of clear, browser_login, connectivity, quota_environment. Each feature is enumerated:

| Field | Valid values |
|---|---|
| browser | current, older, mixed |
| login | verified, untested, mixed |
| network | stable, variable, unknown |
| quota | verified, limited, unknown |
| environment | ready, fresh, mixed |
| devices | uniform, mixed, unknown |
| guidance | rehearsed, draft, none |

Use at least 24 rows, 6 groups, and all four classes represented in the training split. Limit 5,000 rows, 2 MB. Strict schema rejects extra fields and unrecognized values. Imports are transactional: any error leaves previous data intact. Re-importing exported corrected records may change grouped split; compare predictions only against genuinely fresh validation groups.

## Learning and evaluation

- Deterministic split by hashed anonymous rehearsal code: ~25% whole groups form holdout, minimum two groups. Rehearsal ID is not an input feature.
- Categorical naïve Bayes: Laplace-smoothed class priors and class-conditional counts, log-space scores and normalized posterior-like rankings.
- Uncertainty/abstention: max score under 0.52, top-two margin under 0.12, or a category has fewer than 3 fitted observations. These are illustrative review heuristics, not calibrated safety thresholds.
- Evaluation: accuracy, majority training-class baseline, macro F1 (absent holdout class scores zero), confusion matrix, confident coverage and accuracy, log loss.
- Human corrections update training only; the existing holdout is re-used. Repeated model selection against it reduces independence.
- The runner-up log-likelihood contrast explains estimated association, **not causation**.

### Reproducible synthetic evidence

A seeded simulation creates 320 observations across 40 anonymous rehearsal groups (240 train / 80 held out; 30/10 groups). Conditions influence weighted outcomes but random variation makes labels noisy. **These are simulated outcomes, not actual cloud or workshop measurements.**

| Metric | Measured demo |
|---|---:|
| Accuracy | 38.75% (31/80) |
| Majority baseline | 30% (24/80) |
| Macro F1 | 0.3487 |
| Confidence coverage | 25% (20/80) |
| Accuracy in confident subset | 55% (11/20) |
| Multiclass log loss | 1.3116 |

Model performance is modest. Treat all outputs as suggestions, not real-world guarantees. No measured performance on real workshops or providers, no causal inference, no reliable confidence calibration, and no multi-blocker classification. If real rehearsal patterns shift, collect new validated examples and use an independent holdout. Never use the tool to make access or personnel decisions.

## Run locally

Node 20+ and Python 3:

```sh
npm ci --offline
npm test
npm run build
npm start
# open http://localhost:4173
```

No dependencies are needed for the production static bundle in `dist/`. To reproduce browser QA, install Python Playwright and an available Chromium binary through normal tooling, then:
```sh
CHROMIUM_PATH=/path/to/chromium python tests/browser.py
```

The browser script hosts the built app on a temporary loopback origin and writes the screenshots and evidence. Original test result: **14 Node model tests + 30 actual Chromium checks passed**, including labeled CSV import and invalid preservation, stale-result guards, correction/refit and unchanged holdout, exports, offline model execution, desktop/mobile layout and onboarding, no page errors or off-origin requests. See [browser evidence](docs/browser-evidence.json). Non-Chromium browsers, physical device installation, and production hosted operation have not been verified.

Deployment configuration for Vercel is included with static output/CSP; deploy the verified source only after confirming normal creation availability. There is no server or database requirement.

## Data responsibility

App explicitly requests generic categorical inputs and anonymous rehearsal codes only. Do not include names, emails, credentials, account IDs, personal information or secret observations. User-selected downloads create local files. Local app onboarding preference is persisted, but the dataset is not. Never treat predicted cloud status as verified; repeat real dry runs and confirm provider terms/quota/availability through official channels.

