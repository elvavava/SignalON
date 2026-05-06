import type { AssetSnapshot, MarketEvent, MarketReport } from "../../../shared/types/market.ts";

function formatValue(asset: AssetSnapshot): string {
  if (asset.unit === "yield") {
    return `${asset.value.toFixed(2)}%`;
  }

  if (asset.value >= 1000) {
    return asset.value.toLocaleString("en-US", { maximumFractionDigits: 1 });
  }

  return asset.value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function formatChange(asset: AssetSnapshot): string {
  if (asset.unit === "yield") {
    const basisPoints = Math.round(asset.change * 100);
    return `${basisPoints > 0 ? "+" : ""}${basisPoints} bps`;
  }

  const sign = asset.change > 0 ? "+" : "";
  const percent = asset.changePercent !== undefined ? ` (${asset.changePercent > 0 ? "+" : ""}${asset.changePercent.toFixed(2)}%)` : "";

  return `${sign}${asset.change.toLocaleString("en-US", { maximumFractionDigits: 2 })}${percent}`;
}

function renderSnapshotTable(report: MarketReport): string {
  const rows = report.snapshot.assets
    .map((asset) => `| ${asset.name} | ${formatValue(asset)} | ${formatChange(asset)} |`)
    .join("\n");

  return [
    "| Asset | Level | Move |",
    "| --- | ---: | ---: |",
    rows
  ].join("\n");
}

function renderEvent(event: MarketEvent, index: number): string {
  return [
    `${index}. **${event.headline}**`,
    `   - Simple summary: ${event.simpleSummary}`,
    `   - Why market cares: ${event.whyMarketCares}`,
    `   - Affected assets/sectors: ${event.affectedAssets.join(", ")}`,
    `   - Likely duration: ${event.likelyDuration}`,
    `   - Signal strength: ${event.signalStrength}`
  ].join("\n");
}

export function renderMarkdownReport(report: MarketReport): string {
  const causalChain = report.mainDriver.causalChain.join(" -> ");
  const topEvents = report.topEvents.map((event, index) => renderEvent(event, index + 1)).join("\n\n");
  const impactMap = report.impactMap
    .map((item) => `- **${item.assetGroup}** (${item.direction}): ${item.explanation}`)
    .join("\n");
  const signalVsNoise = report.signalVsNoise
    .map((item) => `- **${item.headline}** -> ${item.classification.toUpperCase()}: ${item.reason}`)
    .join("\n");
  const watchNext = report.watchNext.map((item) => `- ${item}`).join("\n");

  return `# Daily Market Intelligence Report

- Report date: ${report.reportDate}
- Generated at: ${report.generatedAt}
- Data mode: ${report.dataMode}

## 1. Market Snapshot

${renderSnapshotTable(report)}

## 2. Today's Main Market Driver

**${report.mainDriver.headline}**

${report.mainDriver.explanation}

Causal chain:
${causalChain}

## 3. Top 3 Market-Moving Events

${topEvents}

## 4. Impact Map

${impactMap}

## 5. Signal vs Noise

${signalVsNoise}

## 6. What To Watch Next

${watchNext}

## 7. Plain-English Takeaway

${report.takeaway}
`;
}
