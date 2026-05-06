import path from "node:path";
import { getMarketSnapshot } from "./dataFetchers/getMarketSnapshot.ts";
import { getMarketEvents } from "./dataFetchers/getMarketEvents.ts";
import { buildMarketReport } from "./analyzer/buildMarketReport.ts";
import { renderMarkdownReport } from "./reportGenerator/renderMarkdownReport.ts";
import { ensureDir, writeJsonFile, writeTextFile } from "../../shared/utils/file.ts";
import { formatDateKey } from "../../shared/utils/date.ts";
import type { DataMode, SavedReport } from "../../shared/types/market.ts";

export interface RunMarketAgentOptions {
  date?: Date;
  outputDir?: string;
}

function getDataMode(): DataMode {
  return process.env.MARKET_AGENT_DATA_MODE === "live" ? "live" : "mock";
}

export async function runMarketAgent(options: RunMarketAgentOptions = {}): Promise<SavedReport> {
  const targetDate = options.date ?? new Date();
  const snapshot = await getMarketSnapshot(targetDate);
  const events = await getMarketEvents({ reportDate: targetDate, snapshot });
  const report = buildMarketReport(snapshot, events, getDataMode());
  const markdown = renderMarkdownReport(report);
  const slug = `${formatDateKey(targetDate)}-market-intelligence`;
  const outputDir = path.resolve(options.outputDir ?? process.env.REPORT_OUTPUT_DIR ?? "reports/daily");
  const markdownPath = path.join(outputDir, `${slug}.md`);
  const jsonPath = path.join(outputDir, `${slug}.json`);

  await ensureDir(outputDir);
  await writeTextFile(markdownPath, markdown);
  await writeJsonFile(jsonPath, report);

  return {
    slug,
    markdown,
    report,
    markdownPath,
    jsonPath
  };
}
