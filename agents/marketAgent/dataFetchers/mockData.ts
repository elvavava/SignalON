import { formatDateKey } from "../../../shared/utils/date.ts";
import type { MarketEvent, MarketSnapshot } from "../../../shared/types/market.ts";

export function getMockMarketSnapshot(asOfDate: Date): MarketSnapshot {
  return {
    asOf: formatDateKey(asOfDate),
    assets: [
      { name: "S&P 500", symbol: "SPX", value: 5168.2, change: -46.3, changePercent: -0.89, unit: "index" },
      { name: "Nasdaq", symbol: "IXIC", value: 16210.4, change: -229.5, changePercent: -1.4, unit: "index" },
      { name: "Dow", symbol: "DJIA", value: 38795.8, change: -74.2, changePercent: -0.19, unit: "index" },
      { name: "VIX", symbol: "VIX", value: 16.8, change: 1.1, changePercent: 7.01, unit: "volatility" },
      { name: "2Y Treasury yield", symbol: "US2Y", value: 4.98, change: 0.11, unit: "yield" },
      { name: "10Y Treasury yield", symbol: "US10Y", value: 4.57, change: 0.09, unit: "yield" },
      { name: "Dollar index", symbol: "DXY", value: 105.1, change: 0.54, changePercent: 0.52, unit: "currency" },
      { name: "Gold", symbol: "XAU", value: 2308, change: -14.5, changePercent: -0.62, unit: "commodity" },
      { name: "Oil", symbol: "WTI", value: 79.4, change: 1.42, changePercent: 1.82, unit: "commodity" },
      { name: "BTC", symbol: "BTC", value: 63450, change: -510, changePercent: -0.8, unit: "crypto" },
      { name: "ETH", symbol: "ETH", value: 3110, change: -45, changePercent: -1.43, unit: "crypto" }
    ]
  };
}

export function getMockMarketEvents(): MarketEvent[] {
  return [
    {
      id: "rates-repricing",
      headline: "Hot services and wage data pushed Treasury yields higher",
      simpleSummary: "Fresh data suggested the economy is still running warm, which makes quick Fed rate cuts less likely.",
      whyMarketCares: "When rate cuts get delayed, borrowing costs stay higher for longer and investors become less willing to pay premium valuations for growth stocks.",
      affectedAssets: ["Big Tech", "AI/Semiconductor stocks", "Bonds", "USD"],
      likelyDuration: "multi-week",
      signalStrength: "high",
      importanceScore: 96,
      category: "rates",
      causalChain: [
        "Stronger economic data",
        "Fed may stay tighter for longer",
        "Treasury yields rise",
        "Growth-stock valuations compress"
      ],
      watchNext: ["CPI", "PCE inflation", "next jobs report", "Fed speakers"]
    },
    {
      id: "oil-inflation",
      headline: "Oil climbed on supply disruption fears, keeping inflation worries alive",
      simpleSummary: "Crude prices rose after shipping disruption headlines reminded traders that energy can still push inflation back up.",
      whyMarketCares: "Higher oil can bleed into transport and input costs, which makes the inflation story harder for the Fed and harder for rate-sensitive assets.",
      affectedAssets: ["Airlines", "Small caps", "Gold", "USD", "Bonds"],
      likelyDuration: "few days",
      signalStrength: "medium",
      importanceScore: 74,
      category: "commodity",
      causalChain: [
        "Supply disruption fears",
        "Oil prices rise",
        "Inflation concerns reappear",
        "Risk assets lose some support"
      ],
      watchNext: ["crude inventory data", "Middle East headlines", "shipping cost trends"]
    },
    {
      id: "earnings-buffer",
      headline: "Solid cloud spending commentary softened the blow for AI names",
      simpleSummary: "Management commentary from large tech and cloud players still pointed to healthy infrastructure demand, which prevented a deeper selloff in semis.",
      whyMarketCares: "It told investors that AI demand is still real even if higher yields are temporarily capping upside in the highest-multiple names.",
      affectedAssets: ["AI/Semiconductor stocks", "Big Tech", "Nasdaq"],
      likelyDuration: "few days",
      signalStrength: "medium",
      importanceScore: 67,
      category: "earnings",
      causalChain: [
        "Healthy cloud capex commentary",
        "AI demand narrative stays intact",
        "Semis hold up better than broader tech"
      ],
      watchNext: ["large-cap earnings", "AI capex guidance", "semiconductor bookings"]
    },
    {
      id: "crypto-flow",
      headline: "Bitcoin ETF flows stabilized, but crypto still traded like a risk asset",
      simpleSummary: "Crypto was not the main story, but it still leaned weaker as rates rose and broader risk appetite faded.",
      whyMarketCares: "It showed that crypto can still act like a high-beta extension of macro sentiment on a day when yields dominate the tape.",
      affectedAssets: ["BTC", "ETH", "crypto-linked equities"],
      likelyDuration: "intraday",
      signalStrength: "low",
      importanceScore: 39,
      category: "crypto",
      causalChain: [
        "ETF flows stabilize",
        "Higher yields pressure risk appetite",
        "Crypto stays range-bound to lower"
      ],
      watchNext: ["ETF flow data", "Bitcoin options positioning"]
    }
  ];
}
