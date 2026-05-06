import { readFileSync } from "node:fs";
import path from "node:path";

let loaded = false;

function parseEnvLine(line: string): [string, string] | null {
  const trimmed = line.trim();

  if (!trimmed || trimmed.startsWith("#")) {
    return null;
  }

  const separatorIndex = trimmed.indexOf("=");

  if (separatorIndex === -1) {
    return null;
  }

  const key = trimmed.slice(0, separatorIndex).trim();
  let value = trimmed.slice(separatorIndex + 1).trim();

  if (
    (value.startsWith("\"") && value.endsWith("\""))
    || (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }

  return [key, value];
}

export function loadOptionalEnv(): void {
  if (loaded) {
    return;
  }

  loaded = true;

  const envPath = path.resolve(process.cwd(), ".env");

  try {
    const content = readFileSync(envPath, "utf8");

    for (const line of content.split(/\r?\n/)) {
      const entry = parseEnvLine(line);

      if (!entry) {
        continue;
      }

      const [key, value] = entry;

      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  } catch {
    // `.env` is optional in cloud deployments where env vars are injected by the platform.
  }
}
