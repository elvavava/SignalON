# Telegram Delivery

Current MVP support:

- send a plain-text Telegram message using the Bot API
- test delivery with `scripts/testTelegram.ts`
- inspect recent bot updates with `scripts/getTelegramUpdates.ts`

Required env vars:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

Optional env var:

- `TELEGRAM_MESSAGE_THREAD_ID`

Future scope:

- send the daily report to Telegram
- support short summary plus link to full Markdown report
