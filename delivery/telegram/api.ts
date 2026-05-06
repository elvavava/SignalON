export interface TelegramChat {
  id: number;
  type: string;
  title?: string;
  username?: string;
  first_name?: string;
  last_name?: string;
}

export interface TelegramMessage {
  message_id: number;
  message_thread_id?: number;
  chat: TelegramChat;
  text?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  channel_post?: TelegramMessage;
}

interface TelegramApiResponse<T> {
  ok: boolean;
  result?: T;
  description?: string;
}

interface TelegramMessageResult {
  message_id: number;
}

export function getTelegramConfig() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const threadId = process.env.TELEGRAM_MESSAGE_THREAD_ID;

  if (!botToken) {
    return null;
  }

  return {
    botToken,
    chatId,
    threadId: threadId ? Number(threadId) : undefined
  };
}

function chunkMessage(text: string, maxLength = 4096): string[] {
  if (text.length <= maxLength) {
    return [text];
  }

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > maxLength) {
    let splitIndex = remaining.lastIndexOf("\n", maxLength);

    if (splitIndex <= 0) {
      splitIndex = maxLength;
    }

    chunks.push(remaining.slice(0, splitIndex).trim());
    remaining = remaining.slice(splitIndex).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }

  return chunks;
}

export async function getTelegramUpdates(offset?: number, timeoutSeconds = 0): Promise<TelegramUpdate[]> {
  const config = getTelegramConfig();

  if (!config) {
    throw new Error("Missing TELEGRAM_BOT_TOKEN in .env");
  }

  const url = new URL(`https://api.telegram.org/bot${config.botToken}/getUpdates`);

  if (offset !== undefined) {
    url.searchParams.set("offset", String(offset));
  }

  if (timeoutSeconds > 0) {
    url.searchParams.set("timeout", String(timeoutSeconds));
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Telegram HTTP error: ${response.status} ${await response.text()}`);
  }

  const payload = await response.json() as TelegramApiResponse<TelegramUpdate[]>;

  if (!payload.ok) {
    throw new Error(`Telegram API error: ${payload.description ?? "Unknown error"}`);
  }

  return payload.result ?? [];
}

export async function sendTelegramChatMessage(
  chatId: number | string,
  text: string,
  options: { threadId?: number; replyToMessageId?: number } = {}
): Promise<string> {
  const config = getTelegramConfig();

  if (!config) {
    return "Telegram env vars are not fully configured.";
  }

  const chunks = chunkMessage(text);
  const endpoint = `https://api.telegram.org/bot${config.botToken}/sendMessage`;

  for (const [index, chunk] of chunks.entries()) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        chat_id: chatId,
        message_thread_id: options.threadId,
        reply_to_message_id: index === 0 ? options.replyToMessageId : undefined,
        text: chunk,
        disable_web_page_preview: true
      })
    });

    if (!response.ok) {
      const body = await response.text();
      return `Telegram HTTP error: ${response.status} ${body}`;
    }

    const payload = await response.json() as TelegramApiResponse<TelegramMessageResult>;

    if (!payload.ok) {
      return `Telegram API error: ${payload.description ?? "Unknown error"}`;
    }
  }

  return "Telegram message sent successfully.";
}
