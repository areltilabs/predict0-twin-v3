# PREDICT0 TWIN v3 — Launch Guide

## Pre-Launch Checklist

### 1. Environment Setup

```bash
# Clone and install
git clone <your-repo>
cd predict0-twin-v3
npm install

# Copy env template
cp .env.example .env.local
```

### 2. Supabase Configuration

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the migration SQL:
   - Open `src/lib/supabase/client.ts`
   - Copy the `MIGRATION_SQL` string
   - Paste and run in the SQL Editor
3. Copy your credentials to `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` — from Settings → API
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — from Settings → API
   - `SUPABASE_SERVICE_ROLE_KEY` — from Settings → API (keep secret!)

### 3. API Keys (Optional — Mocks Work Without Them)

The system works fully with mock data out of the box. Add these for live market data:

- **Polymarket:** No API key needed (Gamma API is public)
- **Kalshi:** Get API key from [kalshi.com/developers](https://kalshi.com)
- **X/Twitter:** Bearer token from [developer.twitter.com](https://developer.twitter.com) (for sentiment)
- **CoinGecko:** Public API, no key needed (rate-limited)
- **Binance:** Public API, no key needed

### 4. Local Development

```bash
# Start dev server
npm run dev

# Dashboard at http://localhost:3000

# Test API endpoints:
curl http://localhost:3000/api/markets
curl http://localhost:3000/api/trades
curl http://localhost:3000/api/agents
curl http://localhost:3000/api/panic

# Trigger simulation manually:
curl http://localhost:3000/api/cron/simulation

# Trigger live position update:
curl http://localhost:3000/api/cron/live
```

### 5. Type Checking

```bash
npm run type-check
```

---

## Deployment to Vercel

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "PREDICT0 TWIN v3 — initial deployment"
git remote add origin <your-github-repo>
git push -u origin main
```

### Step 2: Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and import your GitHub repo
2. Set framework preset to **Next.js**
3. Add all environment variables from `.env.local`
4. Deploy

### Step 3: Configure Cron Jobs

The `vercel.json` file already includes cron configuration:
- **Simulation Turbine:** Every 4 hours (`0 */4 * * *`)
- **Live Turbine:** Every 1 minute (`*/1 * * * *`)

> Note: Vercel Hobby plan supports up to 2 cron jobs. Pro plan supports more frequent intervals.

Set the `CRON_SECRET` environment variable in Vercel for security.

### Step 4: Verify

1. Visit your deployed URL — dashboard should load with mock data
2. Check Vercel logs for cron execution
3. Monitor the Agent Activity Log on the dashboard

---

## Architecture Reference

### File Structure

```
predict0-twin-v3/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout with fonts
│   ├── page.tsx                  # Main dashboard
│   ├── globals.css               # Tailwind + custom styles
│   ├── components/
│   │   ├── ui/
│   │   │   ├── TierBadge.tsx     # Risk tier badges
│   │   │   ├── EdgeScoreBar.tsx  # Animated progress bars
│   │   │   ├── PanicButton.tsx   # Emergency halt button
│   │   │   ├── AdvisorNotes.tsx  # Collapsible Zer0 notes
│   │   │   └── StatCard.tsx      # Dashboard stat cards
│   │   ├── tables/
│   │   │   ├── EdgeScoreTable.tsx    # Main EdgeScore rankings
│   │   │   ├── PositionsTable.tsx    # Paper positions
│   │   │   └── AgentLogTable.tsx     # Agent activity log
│   │   └── charts/               # (Future: PnL charts)
│   └── api/
│       ├── markets/route.ts      # EdgeScore for all markets
│       ├── trades/route.ts       # Paper-trade positions
│       ├── agents/route.ts       # Agent status & learning
│       ├── panic/route.ts        # Panic button API
│       └── cron/
│           ├── simulation/route.ts   # Simulation Turbine (4h)
│           └── live/route.ts         # Live Turbine (30-60s)
├── src/
│   ├── lib/
│   │   ├── types.ts              # All TypeScript types
│   │   ├── config.ts             # Global configuration
│   │   ├── edgeScore/
│   │   │   ├── engine.ts         # Core EdgeScore computation
│   │   │   └── factors.ts        # 8 factor calculators
│   │   ├── risk/
│   │   │   └── riskManager.ts    # Safety rules enforcement
│   │   ├── learning/
│   │   │   └── adaptiveWeights.ts    # Gradient weight adjustment
│   │   ├── supabase/
│   │   │   └── client.ts         # DB client + migration SQL
│   │   ├── polymarket/
│   │   │   └── client.ts         # Polymarket Gamma API client
│   │   ├── kalshi/
│   │   │   └── client.ts         # Kalshi REST API client
│   │   ├── gamma/
│   │   │   └── client.ts         # Binance/CoinGecko momentum
│   │   └── utils/
│   │       ├── hash.ts           # Strategy deduplication
│   │       └── clamp.ts          # Numeric clamping
│   ├── agents/
│   │   ├── simulation/
│   │   │   ├── Orchestrator.ts       # Brain: MC backtest + dedup
│   │   │   ├── ArbitrageAgent.ts     # Models 1, 2
│   │   │   ├── MomentumAgent.ts      # Model 3
│   │   │   ├── CopyWhaleAgent.ts     # Model 4
│   │   │   ├── NewMarketAgent.ts     # Models 6, 7
│   │   │   ├── ResearchAgent.ts      # All 9 models (consensus)
│   │   │   └── LongshotEventAgent.ts # Models 5, 8, 9
│   │   └── live/
│   │       └── ExecutionAgent.ts     # Paper execution only
│   └── models/
│       └── botModels.ts          # All 9 winning bot models
├── docs/
│   └── launch-guide.md           # This file
├── .env.example                  # Environment variable template
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── next.config.js
├── vercel.json                   # Cron job configuration
└── README.md
```

### Data Flow

```
Polymarket Gamma API ─┐
                      ├──► Factor Computation ──► EdgeScore Engine ──► Risk Tier
Kalshi REST API ──────┘                                                  │
                                                                         ▼
Binance/CoinGecko ──► Momentum Signals ──► 6 Simulation Agents ──► Orchestrator
                                                                         │
                                                                    MC Backtest
                                                                    + Dedup
                                                                    + Sharpe
                                                                         │
                                                                  >65% win-rate
                                                                         │
                                                                         ▼
                                                              Execution Agent
                                                              (paper fills)
                                                                         │
                                                                         ▼
                                                              Adaptive Learning
                                                              (weight updates)
```

---

## Safety Architecture

The entire codebase is designed with defense-in-depth safety:

1. **`PAPER_MODE = true as const`** — TypeScript `const` assertion, cannot be reassigned
2. **Risk Manager** — Validates every trade against 6 rules before execution
3. **Panic Button** — Global halt accessible from UI and API
4. **Daily Loss Limit** — Auto-halt at $100 daily loss
5. **Position Size Cap** — Max 2% bankroll per trade, enforced at multiple layers
6. **No Signing Logic** — Zero private key handling anywhere in the codebase
7. **No Real Execution Path** — `executePaperTrade()` only modifies virtual state
8. **Confirmation UI** — "Live mode" still runs paper-only with explicit modal

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Dashboard shows no markets | Mock data should load automatically. Check console for errors. |
| Cron not running | Verify `CRON_SECRET` matches in Vercel env and `vercel.json` config. |
| TypeScript errors | Run `npm run type-check` and fix any issues. |
| Supabase connection fails | Check URL and keys in `.env.local`. Migration SQL must be run first. |
| API returns 500 | Check Vercel function logs. Most likely a missing env variable. |

---

**Built with extreme caution. Simulation only. No real money. No financial advice.**
