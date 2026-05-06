import type { AssetSnapshot, MarketReport } from "../../shared/types/market.ts";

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

export function renderTelegramReport(report: MarketReport): string {
  const snapshotLines = report.snapshot.assets
    .map((asset) => `- ${asset.name}: ${formatValue(asset)} | ${formatChange(asset)}`)
    .join("\n");
  const topEvents = report.topEvents
    .map((event, index) => [
      `${index + 1}. ${event.headline}`,
      `Summary: ${event.simpleSummary}`,
      `Why it matters: ${event.whyMarketCares}`,
      `Affected: ${event.affectedAssets.join(", ")}`,
      `Duration: ${event.likelyDuration} | Signal: ${event.signalStrength}`
    ].join("\n"))
    .join("\n\n");
  const signalVsNoise = report.signalVsNoise
    .map((item) => `- ${item.headline}: ${item.classification.toUpperCase()} - ${item.reason}`)
    .join("\n");
  const watchNext = report.watchNext.map((item) => `- ${item}`).join("\n");

  return [
    `Daily Market Intelligence Report`,
    `Date: ${report.reportDate}`,
    `Data mode: ${report.dataMode}`,
    ``,
    `1. Market Snapshot`,
    snapshotLines,
    ``,
    `2. Main Market Driver`,
    report.mainDriver.headline,
    report.mainDriver.explanation,
    `Causal chain: ${report.mainDriver.causalChain.join(" -> ")}`,
    ``,
    `3. Top Market-Moving Events`,
    topEvents,
    ``,
    `4. Signal vs Noise`,
    signalVsNoise,
    ``,
    `5. What To Watch Next`,
    watchNext,
    ``,
    `6. Plain-English Takeaway`,
    report.takeaway
  ].join("\n");
}
