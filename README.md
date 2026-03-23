# PREDICT0 TWIN v3

**The Ultimate Autonomous Prediction Market Trading Bot**

Twin Turbine Engine powered by Zer0 Advisor EdgeScore Intelligence + 9 Proven 2026 Winning Bot Models.

> ⚠️ **PAPER-TRADING SIMULATION ONLY** — No real money. No real orders. No private keys. No financial advice.

---

## Architecture

### Twin Turbine Engine

```
┌─────────────────────────────────────────────────────────────────┐
│                    SIMULATION TURBINE (every 4h)                │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Arbitrage   │  │  Momentum    │  │  Copy & Whale        │  │
│  │  Agent       │  │  Agent       │  │  Agent               │  │
│  │  Models 1,2  │  │  Model 3     │  │  Model 4             │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  New Market  │  │  Research    │  │  Longshot & Event    │  │
│  │  Agent       │  │  Agent       │  │  Agent               │  │
│  │  Models 6,7  │  │  All 9       │  │  Models 5,8,9        │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │              │
│         └─────────────────┼──────────────────────┘              │
│                           ▼                                     │
│              ┌─────────────────────────┐                        │
│              │      ORCHESTRATOR       │                        │
│              │  • Dedup (strategy_hash)│                        │
│              │  • Monte Carlo backtest │                        │
│              │  • Sharpe scoring       │                        │
│              │  • >65% win-rate filter │                        │
│              └────────────┬────────────┘                        │
└───────────────────────────┼─────────────────────────────────────┘
                            │ Approved strategies
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     LIVE TURBINE (every 30-60s)                 │
│                                                                 │
│              ┌─────────────────────────┐                        │
│              │    EXECUTION AGENT      │                        │
│              │  • EdgeScore ≥65 check  │                        │
│              │  • Risk manager check   │                        │
│              │  • Paper mock fills     │                        │
│              │  • Position management  │                        │
│              └────────────┬────────────┘                        │
│                           │                                     │
│                           ▼                                     │
│              ┌─────────────────────────┐                        │
│              │   ADAPTIVE LEARNING     │◄──── Bidirectional     │
│              │  • Gradient adjustment  │      feedback loop     │
│              │  • Weight evolution     │                        │
│              └─────────────────────────┘                        │
└─────────────────────────────────────────────────────────────────┘
```

### EdgeScore Engine (Zer0 Advisor Intelligence)

8 weighted sub-factors scored 0–100, aggregated via the exact PRD formula:

| Factor | Weight | Meaning |
|--------|--------|---------|
| V_score (Volume Health) | 0.15 | Bet authenticity & acceleration |
| L_score (Liquidity Depth) | 0.15 | Order-book depth & slippage |
| T_score (Market Structure) | 0.15 | Resolution certainty & time-to-expiry |
| SW_score (Smart Money Flow) | 0.15 | High-win-rate wallet activity |
| SC_score (Manipulation Risk) | 0.10 | Whale/wash-trade detection (inverse) |
| D_score (Creator Trust) | 0.10 | Platform history & resolution trust |
| C_score (Community Sentiment) | 0.10 | X buzz, trends, news sentiment |
| TX_score (Transaction Flow) | 0.10 | Unique bettors & bot ratio |

### Risk Tiers

| EdgeScore | Tier | Action | Max Size |
|-----------|------|--------|----------|
| 90–100 | 💎 BLUE-CHIP | Aggressive Buy | 5% bankroll |
| 75–89 | ✅ LOW-RISK | Buy | 3% bankroll |
| 60–74 | ⚡ MID-RISK | Moderate Buy | 2% bankroll |
| 45–59 | ⚠️ HIGH-RISK | Small Buy | 1% bankroll |
| 30–44 | 🔴 DANGER ZONE | Watch Only | 0% |
| 0–29 | 💀 LIKELY TRAP | Avoid | 0% |

### 9 Winning Bot Models

1. **Sum-to-One Arbitrage** — YES + NO ≠ 1.0
2. **Temporal/Latency Arbitrage** — Cross-platform price discrepancy
3. **Dip/Cheap-Side Momentum** — Mean reversion with volume confirmation
4. **Copy-Trading Smart Money** — Mirror high-PNL wallets
5. **Reverse-Consensus** — Fade extreme crowd positioning
6. **Market-Making Liquidity Farming** — Provide liquidity in wide-spread markets
7. **Information/Logical Arbitrage** — Exploit logical pricing inconsistencies
8. **Longshot Low-Prob Hunter** — Asymmetric payoff opportunities
9. **Structured Event Models** — Binary event probability modeling

---

## Safety Rules (100% Enforced)

- ✅ **PAPER MODE DEFAULT** — Hard-coded `true`. Cannot be overridden.
- ✅ **Max 2% bankroll per trade** — Enforced by Risk Manager.
- ✅ **$100 daily loss limit** — Automatic halt when reached.
- ✅ **Panic button** — Immediate halt with confirmation modal.
- ✅ **No private keys** — Zero signing logic in any file.
- ✅ **No real orders** — Mock fills only, virtual bankroll.

---

## Tech Stack

- **Framework:** Next.js 14 App Router + TypeScript
- **Styling:** Tailwind CSS + custom dark theme
- **Database:** Supabase (PostgreSQL)
- **Markets:** Polymarket Gamma API + Kalshi REST (read-only)
- **Momentum:** Binance + CoinGecko APIs
- **Deployment:** Vercel (with Cron Jobs)

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variables
cp .env.example .env.local

# 3. Set up Supabase (run migration SQL from src/lib/supabase/client.ts)

# 4. Run development server
npm run dev

# 5. Open dashboard
open http://localhost:3000
```

---

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/markets` | GET | All markets with EdgeScore analysis |
| `/api/trades` | GET | Paper-trade positions & bankroll |
| `/api/agents` | GET | Agent status & learning metrics |
| `/api/panic` | GET/POST | Panic button state & toggle |
| `/api/cron/simulation` | GET | Trigger Simulation Turbine |
| `/api/cron/live` | GET | Trigger Live Turbine position update |

---

## License

For educational and simulation purposes only. Not financial advice.
