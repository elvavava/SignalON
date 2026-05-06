import { sendTelegramMessage } from "../delivery/telegram/sendTelegramMessage.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

async function main(): Promise<void> {
  const customMessage = process.argv.slice(2).join(" ").trim();
  const message = customMessage || "Telegram test from Daily Market Intelligence Agent.";
  const result = await sendTelegramMessage(message);

  console.log(result);
}

await main();
