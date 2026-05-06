import { runTelegramBot } from "../delivery/telegram/botRunner.ts";
import { loadOptionalEnv } from "../shared/utils/loadEnv.ts";

loadOptionalEnv();

const once = process.argv.slice(2).includes("--once");
await runTelegramBot({ once });
