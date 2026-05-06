import { runMarketAgent } from "../agents/marketAgent/index.ts";
import { sendReportEmail } from "../delivery/email/sendReportEmail.ts";
import { sendTelegramReport } from "../delivery/telegram/sendTelegramReport.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

async function main(): Promise<void> {
  const report = await runMarketAgent();
  const subject = `Daily Market Intelligence - ${report.report.reportDate}`;
  const emailResult = await sendReportEmail(subject, report.markdown);
  const telegramResult = await sendTelegramReport(report.report);

  console.log(`Daily run complete: ${report.markdownPath}`);
  console.log(`Email delivery: ${emailResult.reason}`);
  console.log(`Telegram delivery: ${telegramResult}`);
}

await main();
