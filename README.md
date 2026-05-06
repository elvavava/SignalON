# Daily Market Intelligence Agent

AI-powered daily market intelligence for retail investors.

This project is intentionally not a generic headline summarizer. The current MVP focuses on one vertical slice:

- generate a daily market intelligence report
- save it as Markdown
- support follow-up Q&A based on the generated report
- optionally deliver the report by email

## Current MVP

Only the `marketAgent` is implemented right now.

Future agents are kept as placeholders:

- `agents/aiCommunityAgent`
- `agents/personalRelevanceAgent`

## Project Structure

```text
agents/
  marketAgent/
    dataFetchers/
    analyzer/
    reportGenerator/
    conversation/
  aiCommunityAgent/
  personalRelevanceAgent/
shared/
  types/
  utils/
  llm/
delivery/
  email/
  telegram/
scheduler/
reports/
```

## Requirements

- Node.js 24+
- npm 11+

This repo uses Node's native TypeScript stripping for runtime scripts, so the MVP can run without a build step.

## Setup

1. Install dependencies for optional type-checking:

```bash
npm install
```

2. Copy the example environment file:

```bash
cp .env.example .env
```

3. Optional: fill in email delivery variables if you want automatic email sending.

4. If you want real data instead of mock data, set:

```bash
MARKET_AGENT_DATA_MODE=live
FRED_API_KEY=your_fred_key
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
NEWS_API_KEY=your_newsapi_key
```

Minimum viable live setup:

- `FRED_API_KEY` for indices, yields, VIX, oil, BTC, ETH
- `NEWS_API_KEY` for market-moving headlines
- `ALPHA_VANTAGE_API_KEY` is currently used for spot gold and is optional

## Run Locally

Generate a report manually:

```bash
npm run generate:report
```

Generate a report and try email delivery:

```bash
node --env-file=.env --experimental-strip-types scripts/generateReport.ts --email
```

Generate a report and send it to Telegram:

```bash
node --env-file=.env --experimental-strip-types scripts/generateReport.ts --telegram
```

Generate a report for a specific date:

```bash
node --env-file=.env --experimental-strip-types scripts/generateReport.ts --date=2026-05-05
```

Ask a follow-up question against the latest generated report:

```bash
npm run ask:report -- "Why do higher Treasury yields hurt tech stocks?"
```

Trigger the scheduled entrypoint manually:

```bash
npm run schedule:daily
```

Send a Telegram test message:

```bash
npm run test:telegram -- "Hello from the market agent"
```

Send the latest saved report to Telegram:

```bash
npm run send:telegram:report
```

Look up Telegram chat IDs after messaging your bot:

```bash
npm run telegram:updates
```

Run the Telegram Q&A bot:

```bash
npm run telegram:bot
```

## Always-On Deployment

If you run the bot only on your laptop, then yes: your computer has to stay on for the Telegram bot to keep replying.

If you want the bot to work while your laptop is off, deploy it to a cloud service.

For the current MVP, the safest deployment shape is:

- one always-on Railway service
- inside that service:
  - the Telegram bot runs continuously
  - a built-in daily scheduler generates the report and sends delivery

This is simpler than splitting the bot and the cron job into two services because the bot needs access to the latest generated report context for Q&A. Two separate Railway services do not share local files by default.

Relevant docs:

- [Railway start command](https://docs.railway.com/deployments/start-command)
- [Railway cron jobs](https://docs.railway.com/reference/cron-jobs)

### Railway Setup

1. Push this repo to GitHub
2. In Railway, create a new project from that GitHub repo
3. Create one persistent service from this repo
4. Set its start command to:

```bash
npm start
```

5. Add the required variables to that service:

- `MARKET_AGENT_DATA_MODE`
- `REPORT_OUTPUT_DIR`
- `FRED_API_KEY`
- `ALPHA_VANTAGE_API_KEY`
- `NEWS_API_KEY`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `TELEGRAM_MESSAGE_THREAD_ID` if needed
- `DAILY_REPORT_TIMEZONE=America/New_York`
- `DAILY_REPORT_HOUR=8`
- `DAILY_REPORT_MINUTE=0`
- `GENERATE_REPORT_ON_BOOT=true`
- `SEND_REPORT_ON_BOOT=false`
- email variables only if you want email delivery

6. Deploy the service

The service will:

- keep the Telegram Q&A bot online
- generate a report once on boot if none exists
- automatically send the daily report every morning based on the New York schedule above

### What Runs Where

- `npm start`: always-on cloud service with bot + built-in daily scheduler
- `npm run telegram:bot`: bot only
- `npm run schedule:daily`: one-off daily report generation + Telegram/email delivery

## Output

- Markdown reports are written to `reports/daily/`
- A matching JSON context file is written beside each report for follow-up Q&A
- A checked-in example report lives at `reports/sample-market-intelligence-report.md`

## Email Delivery

Email delivery is optional.

If these environment variables are set, the scheduler will attempt to send the report using Resend:

- `EMAIL_PROVIDER=resend`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `EMAIL_TO`

If they are missing, the system falls back to local file output only.

## Telegram Delivery

Telegram delivery is optional.

To test it, set these environment variables:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `TELEGRAM_MESSAGE_THREAD_ID` optional, only if you are sending into a topic

If you don't know your chat ID yet:

1. Create a bot with `@BotFather`
2. Send your bot a message in Telegram
3. Run:

```bash
npm run telegram:updates
```

4. Copy the `chat_id` into `.env`

Then run:

```bash
npm run test:telegram -- "Hello from the market agent"
```

To test follow-up Q&A in Telegram:

1. Generate a report first
2. Run `npm run telegram:bot`
3. Ask the bot a question like `Why did the market move today?`

Supported helper commands:

- `/start`
- `/help`
- `/report`

## Data Sources

The MVP supports both:

- `mock` mode
- `live` mode

Live mode currently pulls from:

- [FRED](https://fred.stlouisfed.org/docs/api/fred/series_observations.html) for indices, rates, VIX, dollar index, oil, BTC, ETH
- [Alpha Vantage](https://www.alphavantage.co/documentation/) for gold
- [NewsAPI](https://newsapi.org/docs/endpoints/everything) for market-moving headlines

The codebase is structured so future integrations can plug into:

- Yahoo Finance
- Alpha Vantage
- FRED
- NewsAPI
- Tavily

Look for `TODO` comments in fetchers and delivery modules for the intended integration points.

## Scheduling Notes

The `scheduler/runDaily.ts` entrypoint is designed so it can later be called by:

- GitHub Actions
- Vercel Cron
- Railway Cron

## Important Product Boundary

This is not a trading bot.

It is a market understanding and intelligence system meant to help retail investors build intuition.
