import path from "node:path";
import { sendTelegramReport } from "../delivery/telegram/sendTelegramReport.ts";
import type { MarketReport } from "../shared/types/market.ts";
import { findLatestJsonFile, readJsonFile } from "../shared/utils/file.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

async function main(): Promise<void> {
  const reportDir = path.resolve(process.env.REPORT_OUTPUT_DIR ?? "reports/daily");
  const latestReportPath = await findLatestJsonFile(reportDir);

  if (!latestReportPath) {
    throw new Error(`No saved report context found in ${reportDir}. Generate a report first.`);
  }

  const report = await readJsonFile<MarketReport>(latestReportPath);
  const result = await sendTelegramReport(report);

  console.log(result);
}

await main();
