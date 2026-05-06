import { runMarketAgent } from "../agents/marketAgent/index.ts";
import { sendTelegramReport } from "../delivery/telegram/sendTelegramReport.ts";
import { parseOptionalDateArg } from "../shared/utils/date.ts";
import { sendReportEmail } from "../delivery/email/sendReportEmail.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

function getDateFlag(): string | undefined {
  const dateArg = process.argv.slice(2).find((arg) => arg.startsWith("--date="));
  return dateArg?.split("=")[1];
}

function shouldEmail(): boolean {
  return process.argv.slice(2).includes("--email");
}

function shouldTelegram(): boolean {
  return process.argv.slice(2).includes("--telegram");
}

async function main(): Promise<void> {
  const report = await runMarketAgent({
    date: parseOptionalDateArg(getDateFlag())
  });

  console.log(`Saved markdown report: ${report.markdownPath}`);
  console.log(`Saved report context: ${report.jsonPath}`);

  if (shouldEmail()) {
    const emailResult = await sendReportEmail(
      `Daily Market Intelligence - ${report.report.reportDate}`,
      report.markdown
    );

    console.log(`Email delivery: ${emailResult.reason}`);
  } else {
    console.log("Email delivery: skipped. Use --email to send the report if env vars are configured.");
  }

  if (shouldTelegram()) {
    const telegramResult = await sendTelegramReport(report.report);
    console.log(`Telegram delivery: ${telegramResult}`);
  } else {
    console.log("Telegram delivery: skipped. Use --telegram to send the report if env vars are configured.");
  }
}

await main();
