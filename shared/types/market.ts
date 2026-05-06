export type DataMode = "mock" | "live";
export type MarketDuration = "intraday" | "few days" | "multi-week" | "long-term";
export type SignalStrength = "high" | "medium" | "low";
export type ImpactDirection = "positive" | "negative" | "mixed" | "neutral";

export interface AssetSnapshot {
  name: string;
  symbol: string;
  value: number;
  change: number;
  changePercent?: number;
  unit: "index" | "yield" | "currency" | "commodity" | "crypto" | "volatility";
}

export interface MarketSnapshot {
  asOf: string;
  assets: AssetSnapshot[];
}

export interface MarketEvent {
  id: string;
  headline: string;
  simpleSummary: string;
  whyMarketCares: string;
  affectedAssets: string[];
  likelyDuration: MarketDuration;
  signalStrength: SignalStrength;
  importanceScore: number;
  category: "macro" | "rates" | "earnings" | "commodity" | "crypto" | "sentiment";
  causalChain: string[];
  watchNext: string[];
}

export interface MainDriver {
  headline: string;
  explanation: string;
  causalChain: string[];
}

export interface ImpactItem {
  assetGroup: string;
  direction: ImpactDirection;
  explanation: string;
}

export interface SignalNoiseItem {
  headline: string;
  classification: "signal" | "noise";
  reason: string;
}

export interface MarketReport {
  reportDate: string;
  generatedAt: string;
  dataMode: DataMode;
  snapshot: MarketSnapshot;
  mainDriver: MainDriver;
  topEvents: MarketEvent[];
  impactMap: ImpactItem[];
  signalVsNoise: SignalNoiseItem[];
  watchNext: string[];
  takeaway: string;
}

export interface SavedReport {
  slug: string;
  markdown: string;
  report: MarketReport;
  markdownPath: string;
  jsonPath: string;
}
