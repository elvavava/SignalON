import path from "node:path";
import { answerQuestion } from "../agents/marketAgent/conversation/answerQuestion.ts";
import type { MarketReport } from "../shared/types/market.ts";
import { findLatestJsonFile, readJsonFile } from "../shared/utils/file.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

async function main(): Promise<void> {
  const question = process.argv.slice(2).join(" ").trim();

  if (!question) {
    throw new Error("Usage: npm run ask:report -- \"Why do higher Treasury yields hurt tech stocks?\"");
  }

  const reportDir = path.resolve(process.env.REPORT_OUTPUT_DIR ?? "reports/daily");
  const latestReportPath = await findLatestJsonFile(reportDir);

  if (!latestReportPath) {
    throw new Error(`No saved report context found in ${reportDir}. Generate a report first.`);
  }

  const report = await readJsonFile<MarketReport>(latestReportPath);
  const answer = await answerQuestion(question, report);

  console.log(answer);
}

await main();
