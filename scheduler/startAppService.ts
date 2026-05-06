import path from "node:path";
import { runMarketAgent } from "../agents/marketAgent/index.ts";
import { sendReportEmail } from "../delivery/email/sendReportEmail.ts";
import { sendTelegramReport } from "../delivery/telegram/sendTelegramReport.ts";
import { runTelegramBot } from "../delivery/telegram/botRunner.ts";
import { findLatestJsonFile } from "../shared/utils/file.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

interface DailySchedulerState {
  lastRunDate: string | null;
}

const SCHEDULER_STATE_PATH = path.resolve(process.env.REPORT_OUTPUT_DIR ?? "reports/daily", "..", "runtime", "daily-scheduler-state.json");

function getSchedulerConfig() {
  return {
    hour: Number(process.env.DAILY_REPORT_HOUR ?? "8"),
    minute: Number(process.env.DAILY_REPORT_MINUTE ?? "0"),
    timeZone: process.env.DAILY_REPORT_TIMEZONE ?? "America/New_York",
    bootGenerate: process.env.GENERATE_REPORT_ON_BOOT !== "false",
    bootSend: process.env.SEND_REPORT_ON_BOOT === "true"
  };
}

async function readSchedulerState(): Promise<DailySchedulerState> {
  try {
    const { readJsonFile } = await import("../shared/utils/file.ts");
    return await readJsonFile<DailySchedulerState>(SCHEDULER_STATE_PATH);
  } catch {
    return { lastRunDate: null };
  }
}

async function writeSchedulerState(state: DailySchedulerState): Promise<void> {
  const { ensureDir, writeJsonFile } = await import("../shared/utils/file.ts");
  await ensureDir(path.dirname(SCHEDULER_STATE_PATH));
  await writeJsonFile(SCHEDULER_STATE_PATH, state);
}

function getZonedParts(now: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  const parts = Object.fromEntries(
    formatter
      .formatToParts(now)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    minute: Number(parts.minute)
  };
}

async function runDailyReport(sendDelivery: boolean): Promise<string> {
  const report = await runMarketAgent();
  let emailResult = "skipped";
  let telegramResult = "skipped";

  if (sendDelivery) {
    const subject = `Daily Market Intelligence - ${report.report.reportDate}`;
    emailResult = (await sendReportEmail(subject, report.markdown)).reason;
    telegramResult = await sendTelegramReport(report.report);
  }

  console.log(`Daily report ready: ${report.markdownPath}`);
  console.log(`Email delivery: ${emailResult}`);
  console.log(`Telegram delivery: ${telegramResult}`);

  return report.report.reportDate;
}

async function ensureReportExistsOnBoot(): Promise<void> {
  if (!getSchedulerConfig().bootGenerate) {
    return;
  }

  const reportDir = path.resolve(process.env.REPORT_OUTPUT_DIR ?? "reports/daily");
  const existingReport = await findLatestJsonFile(reportDir);

  if (existingReport) {
    return;
  }

  console.log("No saved report found on boot. Generating one now.");
  const reportDate = await runDailyReport(getSchedulerConfig().bootSend);
  const state = await readSchedulerState();
  state.lastRunDate = reportDate;
  await writeSchedulerState(state);
}

async function startDailyScheduler(): Promise<void> {
  const config = getSchedulerConfig();
  console.log(`Daily scheduler armed for ${String(config.hour).padStart(2, "0")}:${String(config.minute).padStart(2, "0")} ${config.timeZone}`);

  setInterval(async () => {
    try {
      const state = await readSchedulerState();
      const parts = getZonedParts(new Date(), config.timeZone);

      if (parts.hour === config.hour && parts.minute === config.minute && state.lastRunDate !== parts.date) {
        console.log(`Scheduled run triggered for ${parts.date}`);
        const reportDate = await runDailyReport(true);
        state.lastRunDate = reportDate;
        await writeSchedulerState(state);
      }
    } catch (error) {
      console.error("Daily scheduler error:", error);
    }
  }, 30_000);
}

async function main(): Promise<void> {
  await ensureReportExistsOnBoot();
  await startDailyScheduler();
  await runTelegramBot();
}

await main();
