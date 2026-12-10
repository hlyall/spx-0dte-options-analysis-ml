# SPX 0DTE Options Analysis and ML

An open-source local options-research dashboard accompanying **0DTE Options Decoded** and **0DTE Options Engineered**, by **Harmohit Lyall**. Both books focus on SPX, with SPY market context.

Public companion code: **https://github.com/hlyall/spx-0dte-options-analysis-ml**. The two books are separately copyrighted publications; this repository contains the software, documentation and executable mathematical examples.

The dashboard separates price observations, option sensitivities, rule-based playbooks and market context. It supports public/configured feeds, an explicit synthetic demonstration, and playback of locally archived observations. The separate historical downloader uses the same provider connections.

## Website and interactive sample

- [**0DTE Options website**](https://spx0dteoptions.ai/) — book information and the captioned video overview.
- [**Try the sample dashboard**](https://spx0dteoptions.ai/dashboard/index.html) — browser-only session playback, Gamma/OI ladder, chain explorer, and payoff laboratory.
- [**Watch the overview**](https://spx0dteoptions.ai/#overview).

The hosted sample uses invented synthetic data and requires no login or API credentials. Run this repository locally to use configured feeds and archived observations.

## Dashboard walkthrough

A **50-second silent visual tour** of the updated dashboard, built from actual captures of its synthetic demonstration. It shows the full-width 5-minute chart, 1-minute switch, latest-observed-close badge, confirmation panels, Gamma/OI ladder and options laboratory. Captions sit in a separate band below the interface. Refreshed December 10, 2026.

**All prices, quotes, Greeks, news and open interest shown are invented synthetic demo data. They are not historical market observations or trading results.**

[**Watch or download the walkthrough (MP4)**](https://github.com/hlyall/spx-0dte-options-analysis-ml/raw/refs/heads/main/docs/media/dashboard-walkthrough.mp4)

[![Captioned 50-second tour of the synthetic companion dashboard](docs/media/dashboard-walkthrough.gif)](https://github.com/hlyall/spx-0dte-options-analysis-ml/raw/refs/heads/main/docs/media/dashboard-walkthrough.mp4)

### Captioned section gallery

Click a screenshot to view it at full size. Each image contains an actual synthetic-dashboard capture and a separate explanatory caption band. A synthetic-data disclosure remains visible in every image.

| Section | What it shows |
|---|---|
| [Overview](docs/screenshots/tour-overview.jpg) | Source identity, session controls and invented market metrics |
| [Five-minute chart](docs/screenshots/tour-session-map.jpg) | Full-width completed candles and the latest-observed-close badge |
| [One-minute chart](docs/screenshots/tour-chart-1m.jpg) | More display detail without changing the analytical input interval |
| [Playbook & EMA](docs/screenshots/tour-playbook-ema.jpg) | Current/previous detections and the separate later-retest check |
| [Premium & gamma](docs/screenshots/tour-premium-gamma-ema.jpg) | Premium behavior and explicitly assumed exposure context |
| [Gamma ladder](docs/screenshots/tour-gamma-ladder.jpg) | Signed exposure proxy, included strike pairs and partial-coverage limits |
| [Open-interest ladder](docs/screenshots/tour-oi-ladder.jpg) | Unsigned call, total and put inventory |
| [Options laboratory](docs/screenshots/tour-options-laboratory.jpg) | Editable legs and educational expiration payoff |
| [Chain explorer](docs/screenshots/tour-chain.jpg) | Quotes, Greeks, IV and open interest with measurement limitations |
| [Network & news context](docs/screenshots/tour-network.jpg) | Descriptive sector relationships and qualitative news relevance |

<details>
<summary>Five-minute price chart</summary>

![Five-minute completed candles and latest-observed-close badge — synthetic demo with a separate caption band](docs/screenshots/tour-session-map.jpg)

</details>

<details>
<summary>One-minute price chart</summary>

![One-minute chart detail — synthetic demo with a separate caption band](docs/screenshots/tour-chart-1m.jpg)

</details>

<details>
<summary>Playbook detections and EMA retests</summary>

![Playbook detections and separate EMA confirmation — synthetic demo with a separate caption band](docs/screenshots/tour-playbook-ema.jpg)

</details>

<details>
<summary>Premium behavior and gamma proxy</summary>

![Premium behavior and assumed gamma proxy — synthetic demo with a separate caption band](docs/screenshots/tour-premium-gamma-ema.jpg)

</details>

<details>
<summary>Gamma exposure ladder</summary>

![Gamma exposure proxy and included-pair coverage — synthetic demo with a separate caption band](docs/screenshots/tour-gamma-ladder.jpg)

</details>

<details>
<summary>Open-interest ladder</summary>

![Unsigned open-interest ladder — synthetic demo with a separate caption band](docs/screenshots/tour-oi-ladder.jpg)

</details>

<details>
<summary>Options payoff laboratory</summary>

![Educational expiration-payoff laboratory — synthetic demo with a separate caption band](docs/screenshots/tour-options-laboratory.jpg)

</details>

<details>
<summary>Same-expiry chain explorer</summary>

![Same-expiry chain and measurement limitations — synthetic demo with a separate caption band](docs/screenshots/tour-chain.jpg)

</details>

<details>
<summary>Market network and news context</summary>

![Descriptive market connections and qualitative news relevance — synthetic demo with a separate caption band](docs/screenshots/tour-network.jpg)

</details>

## Kindle books

Both books are now available on Amazon Kindle:

- [**0DTE Options Decoded**](https://www.amazon.com/dp/B0HLTVJ6L5) — the practical guide to SPX trading, the Greeks, and machine intelligence.
- [**0DTE Options Engineered**](https://www.amazon.com/dp/B0HLTVB1JX) — the mathematical and code-focused companion.

## Start the dashboard

Requires **Node 22.18 or newer**. Node 24 is also supported. From this directory:

```sh
git clone https://github.com/hlyall/spx-0dte-options-analysis-ml.git
cd spx-0dte-options-analysis-ml
npm ci
npm start
```

Open **http://127.0.0.1:8787**. The app listens on loopback by default. Its code, configuration, archive and port are independent of any other dashboard. There are no brokerage order or account-management methods.

The default view attempts the enabled public sources. Choose **Synthetic demo** to explore the complete interface without credentials; its invented bars, quotes and Greeks are labeled. A failed real feed never silently becomes synthetic data.

## Included features

- Full-width SPX candlestick chart, 5-minute default with a 1-minute switch, a prominent latest-observed-close badge, and completed-bar historical playback.
- Reused, inspectable market-structure and premium-behavior calculations.
- Current and previous detected playbook, EMA retest observations and reversal attention.
- Descriptive range states: inside, gap above, gap below, upper extension, lower extension and two-sided expansion.
- Option-chain tables, a declared gamma proxy, a descending-strike Gamma/OI ladder, and a multi-leg expiration-payoff laboratory.
- Eleven-sector context, oil/yield observations and rule-based news routing.
- Optional frozen model bundles with explicit validity and input-quality checks.
- Source identity, observation times, delays, availability and capability limits; retained observations are explicitly held during failed refreshes or view changes.
- Shared provider plugins and a separate resumable historical downloader.

See the [dashboard documentation](docs/dashboard.md) for feature parity, calendar configuration, model loading and migration boundaries. A feature can be present in code while remaining unavailable until its data or model requirements are met. The compact companion is not a pixel-for-pixel copy of the private application.

## Free and optional connections

| Connection | Default | Coverage |
|---|---|---|
| Yahoo chart | Enabled | Best-effort stock/index bars; precise delivery delay is unknown |
| Stooq | Enabled | Daily bars; access may be blocked by the provider |
| FRED | Enabled | Daily ten-year Treasury yield; not intraday TNX |
| Federal Reserve RSS | Enabled | Official Fed releases; not comprehensive company news |
| Theta Terminal v3 | Optional | Entitled index/stock/option data and bounded option history |
| Tradier | Optional | Account/token-dependent data; sandbox delays and restrictions apply |

No included no-key source guarantees a usable SPX option chain or historical intraday chain archive. Those real-data panels remain unavailable until an appropriate connection is supplied. There is no claim of a complete free consolidated feed.

The default configuration is `config/providers.default.json`. A private `config/providers.json`, `SPX_FEED_CONFIG`, or supported environment variables can supply your connections. Example:

```sh
THETA_BASE_URL=http://127.0.0.1:25503/v3 npm start
```

This reads an already-running, user-configured terminal. It does not launch or modify it. See [feed capabilities and plugin contract](docs/feeds.md). Provider terms and exchange entitlements still apply; MIT does not license their data for redistribution.

## Historical downloader

The downloader runs independently of the dashboard:

```sh
npm run providers
npm run download -- --kind bars --symbols SPX,SPY --date 2026-09-30 --interval 1m
```

Dates above demonstrate syntax. Choose a date supported by your provider's current lookback. Files go to the ignored `data/downloads/` directory with request manifests, timestamps, hashes and resumable status. Existing downloads are checked before being skipped. Provider failures stay recorded as unavailable.

To download one historical option contract using an entitled Theta connection:

```sh
THETA_BASE_URL=http://127.0.0.1:25503/v3 npm run download -- \
  --provider theta --kind option-history --symbol SPXW \
  --date 2026-09-30 --expiration 2026-09-30 \
  --strike 7700 --right CALL --interval 1m
```

This is a bounded example, not a recommended trade or a claim that the contract is currently available. Snapshots cannot be backdated into an invented historical chain. [Downloader and archive documentation](docs/downloader.md) covers source selection, resumption, return codes and replay constraints.

## 0DTE Options Decoded

[Available on Amazon Kindle](https://www.amazon.com/dp/B0HLTVJ6L5).

*A Practical Guide to SPX Trading, the Greeks, and Machine Intelligence* · With SPY Market Context

This beginner and intermediate volume explains contract mechanics, Greeks, defined-risk structures, execution and how to interpret analytical tools. The research reports negative and inconclusive findings as well as implementation lessons; the experimental network additions did not establish an options-trading edge.

The books and portable dashboard use descriptive range and candidate names.
Source-inspired ideas remain attributed in the references; the names do not
claim a newly invented trading method.

## Develop and verify

```sh
npm test
npm run typecheck
npm run build
```

Tests use synthetic fixtures. Network probes are separate because outside providers can be delayed, unavailable or entitled differently. GitHub Actions checks the code on Node 22 and 24. See [contribution guidance](CONTRIBUTING.md) and [security boundaries](SECURITY.md).

```text
apps/dashboard/       Local server, interface and reusable analysis engines
packages/market-data/ Provider contract, adapters, normalization and archive reader
tools/downloader/     Independent historical command-line tool
config/               Credential-free defaults and calendar examples
companion/examples/   MIT-licensed mathematics and data-contract examples
docs/                 Capability, provenance, migration and verification notes
```

## 0DTE Options Engineered

[Available on Amazon Kindle](https://www.amazon.com/dp/B0HLTVB1JX).

*The Mathematics, Code, and Models Behind SPX Trading Analytics* · With SPY Market Context

The technical companion explains the implementation, mathematical models, data contracts, replay, missing-input inference and research evaluation. Its [executable examples](companion/examples/) are included here under MIT. Run them with `npm run test:examples`; the full manuscript and original book figures are distributed separately.

## License and publication scope

Software copyright © 2026 Harmohit Lyall, [MIT License](LICENSE). The manuscripts and original book figures retain their separate copyright and are not included in this code repository. Third-party source books, screenshots, licensed market records, credentials and private account data are not included. See [NOTICE](NOTICE).

This is a local research application. Publishing its source does not host a dashboard or market-data service. Experimental forecasts are research outputs, not proven trading returns.
