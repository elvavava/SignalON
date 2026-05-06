import { getTelegramConfig, sendTelegramChatMessage } from "./api.ts";

export async function sendTelegramMessage(text: string): Promise<string> {
  const config = getTelegramConfig();

  if (!config?.chatId) {
    return "Telegram env vars are not fully configured.";
  }

  return sendTelegramChatMessage(config.chatId, text, { threadId: config.threadId });
}
