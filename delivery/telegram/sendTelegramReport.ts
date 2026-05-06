import type { MarketReport } from "../../shared/types/market.ts";
import { renderTelegramReport } from "./renderTelegramReport.ts";
import { sendTelegramMessage } from "./sendTelegramMessage.ts";

export async function sendTelegramReport(report: MarketReport): Promise<string> {
  const message = renderTelegramReport(report);
  return sendTelegramMessage(message);
}
