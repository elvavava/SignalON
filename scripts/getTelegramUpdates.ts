import { getTelegramUpdates, type TelegramMessage } from "../delivery/telegram/api.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

async function main(): Promise<void> {
  const updates = (await getTelegramUpdates())
    .map((update) => update.message ?? update.channel_post)
    .filter((message): message is TelegramMessage => Boolean(message));

  if (updates.length === 0) {
    console.log("No updates found. Send your bot a message first, then rerun this command.");
    return;
  }

  for (const message of updates) {
    const chatLabel = message.chat.title
      ?? message.chat.username
      ?? [message.chat.first_name, message.chat.last_name].filter(Boolean).join(" ")
      ?? "Unknown chat";

    console.log([
      `chat_id=${message.chat.id}`,
      `chat_type=${message.chat.type}`,
      `thread_id=${message.message_thread_id ?? "none"}`,
      `label=${chatLabel}`
    ].join(" | "));
  }
}

await main();
