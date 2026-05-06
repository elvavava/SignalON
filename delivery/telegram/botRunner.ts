import path from "node:path";
import { answerQuestion } from "../../agents/marketAgent/conversation/answerQuestion.ts";
import type { MarketReport } from "../../shared/types/market.ts";
import { ensureDir, findLatestJsonFile, readJsonFile, writeJsonFile } from "../../shared/utils/file.ts";
import { getTelegramUpdates, sendTelegramChatMessage, type TelegramMessage } from "./api.ts";

interface TelegramBotState {
  lastUpdateId: number;
}

const STATE_PATH = path.resolve(process.env.REPORT_OUTPUT_DIR ?? "reports/daily", "..", "runtime", "telegram-bot-state.json");

async function readState(): Promise<TelegramBotState> {
  try {
    return await readJsonFile<TelegramBotState>(STATE_PATH);
  } catch {
    return { lastUpdateId: 0 };
  }
}

async function writeState(state: TelegramBotState): Promise<void> {
  await ensureDir(path.dirname(STATE_PATH));
  await writeJsonFile(STATE_PATH, state);
}

async function loadLatestReport(): Promise<MarketReport> {
  const reportDir = path.resolve(process.env.REPORT_OUTPUT_DIR ?? "reports/daily");
  const latestReportPath = await findLatestJsonFile(reportDir);

  if (!latestReportPath) {
    throw new Error(`No saved report context found in ${reportDir}. Generate a report first.`);
  }

  return readJsonFile<MarketReport>(latestReportPath);
}

function buildHelpText(report: MarketReport): string {
  return [
    "I can answer follow-up questions about the latest market report.",
    `Current report date: ${report.reportDate}.`,
    "",
    "Try asking:",
    "- Why did the market move today?",
    "- Why do higher Treasury yields hurt tech stocks?",
    "- What's signal vs noise today?",
    "- What should I watch next?",
    "- How does this affect Big Tech or crypto?",
    "- NVDA 现在多少钱？",
    "- 为什么 Capital One 今天跌了？"
  ].join("\n");
}

function buildReportSummary(report: MarketReport): string {
  return [
    `Latest report: ${report.reportDate}`,
    `Main driver: ${report.mainDriver.headline}`,
    report.mainDriver.explanation,
    "",
    `Takeaway: ${report.takeaway}`
  ].join("\n");
}

async function respondToMessage(message: TelegramMessage): Promise<string | null> {
  const text = message.text?.trim();

  if (!text) {
    return "Send me a text question about the latest market report.";
  }

  const report = await loadLatestReport();

  if (text === "/start" || text === "/help") {
    return buildHelpText(report);
  }

  if (text === "/report") {
    return buildReportSummary(report);
  }

  return answerQuestion(text, report);
}

export interface RunTelegramBotOptions {
  once?: boolean;
  skipExistingOnBoot?: boolean;
}

export async function runTelegramBot(options: RunTelegramBotOptions = {}): Promise<void> {
  const once = options.once ?? false;
  const skipExistingOnBoot = options.skipExistingOnBoot ?? true;
  let state = await readState();

  if (state.lastUpdateId === 0 && !once && skipExistingOnBoot) {
    const existingUpdates = await getTelegramUpdates();

    if (existingUpdates.length > 0) {
      state.lastUpdateId = Math.max(...existingUpdates.map((update) => update.update_id));
      await writeState(state);
      console.log(`Skipped ${existingUpdates.length} existing update(s). Bot is now waiting for new messages.`);
    }
  }

  while (true) {
    const updates = await getTelegramUpdates(state.lastUpdateId > 0 ? state.lastUpdateId + 1 : undefined, once ? 0 : 30);

    for (const update of updates) {
      const message = update.message ?? update.channel_post;

      if (!message) {
        state.lastUpdateId = update.update_id;
        continue;
      }

      const reply = await respondToMessage(message);

      if (reply) {
        const result = await sendTelegramChatMessage(message.chat.id, reply, {
          threadId: message.message_thread_id,
          replyToMessageId: message.message_id
        });

        console.log(`Replied to update ${update.update_id}: ${result}`);
      }

      state.lastUpdateId = update.update_id;
      await writeState(state);
    }

    if (once) {
      return;
    }
  }
}
