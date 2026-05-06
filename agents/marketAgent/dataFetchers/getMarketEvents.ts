import { fetchJson } from "../../../shared/utils/http.ts";
import type { DataMode, MarketEvent, MarketSnapshot } from "../../../shared/types/market.ts";
import { getMockMarketEvents } from "./mockData.ts";

interface NewsApiSource {
  name?: string | null;
}

interface NewsApiArticle {
  source?: NewsApiSource;
  title: string;
  description: string | null;
  publishedAt: string;
  url?: string;
}

interface NewsApiResponse {
  articles?: NewsApiArticle[];
}

interface MarketEventsOptions {
  reportDate: Date;
  snapshot: MarketSnapshot;
}

function getDataMode(): DataMode {
  return process.env.MARKET_AGENT_DATA_MODE === "live" ? "live" : "mock";
}

const TARGET_NEWS_DOMAINS = [
  "reuters.com",
  "bloomberg.com",
  "wsj.com",
  "cnbc.com",
  "finance.yahoo.com",
  "marketwatch.com",
  "barrons.com",
  "ft.com",
  "apnews.com",
  "investing.com"
].join(",");

const REQUIRED_MARKET_PATTERNS = [
  /\bfederal reserve\b/i,
  /\bfed\b/i,
  /\btreasury\b/i,
  /\byields?\b/i,
  /\bcpi\b/i,
  /\bpce\b/i,
  /\binflation\b/i,
  /\bpayrolls?\b/i,
  /\bjobs? report\b/i,
  /\bs&p 500\b/i,
  /\bnasdaq\b/i,
  /\bdow\b/i,
  /\bstocks?\b/i,
  /\bwall street\b/i,
  /\boil\b/i,
  /\bcrude\b/i,
  /\bopec\b/i,
  /\bearnings?\b/i,
  /\bguidance\b/i,
  /\bnvidia\b/i,
  /\bmicrosoft\b/i,
  /\bapple\b/i,
  /\bamazon\b/i,
  /\bmeta\b/i,
  /\balphabet\b/i,
  /\bsemiconductor\b/i,
  /\bchip\b/i,
  /\bbitcoin\b/i,
  /\bethereum\b/i,
  /\bcrypto\b/i
];

const NOISE_PATTERNS = [
  /\bindia\b/i,
  /\bindian\b/i,
  /\bsensex\b/i,
  /\bnifty\b/i,
  /\brupee\b/i,
  /\bngx\b/i,
  /\bfii\b/i,
  /\bfederal bank\b/i,
  /\bpartisan\b/i,
  /\bgerrymandering\b/i,
  /\bbreitbart\b/i,
  /\bnigeria\b/i
];

function getAsset(snapshot: MarketSnapshot, symbol: string) {
  return snapshot.assets.find((asset) => asset.symbol === symbol);
}

function classifyArticle(text: string): Pick<MarketEvent, "category" | "affectedAssets" | "likelyDuration" | "signalStrength" | "whyMarketCares" | "causalChain" | "watchNext"> {
  const normalized = text.toLowerCase();

  if (/(fed|treasury|yield|inflation|cpi|pce|jobs|payroll|rate cut)/.test(normalized)) {
    return {
      category: "rates",
      affectedAssets: ["Big Tech", "AI/Semiconductor stocks", "Bonds", "USD"],
      likelyDuration: "multi-week",
      signalStrength: "high",
      whyMarketCares: "This changes the market's view on rates and liquidity, which usually has the biggest effect on valuations across stocks, bonds, and the dollar.",
      causalChain: ["Macro data or Fed signal shifts", "Rate-cut expectations reprice", "Treasury yields move", "Risk assets adjust"],
      watchNext: ["CPI", "PCE inflation", "jobs report", "Fed speeches"]
    };
  }

  if (/(oil|crude|middle east|opec|shipping|energy)/.test(normalized)) {
    return {
      category: "commodity",
      affectedAssets: ["Oil", "Small caps", "Gold", "USD", "Bonds"],
      likelyDuration: "few days",
      signalStrength: "medium",
      whyMarketCares: "Energy shocks can feed back into inflation expectations, which then spill into rates, margins, and broad market sentiment.",
      causalChain: ["Energy headline hits supply expectations", "Oil price moves", "Inflation worries change", "Risk appetite adjusts"],
      watchNext: ["crude inventory data", "OPEC headlines", "shipping costs"]
    };
  }

  if (/(earnings|guidance|cloud|semiconductor|chip|ai|nvidia|microsoft|amazon|meta)/.test(normalized)) {
    return {
      category: "earnings",
      affectedAssets: ["AI/Semiconductor stocks", "Big Tech", "Nasdaq"],
      likelyDuration: "few days",
      signalStrength: "medium",
      whyMarketCares: "This helps investors judge whether the growth and AI spending story is still strong enough to justify elevated valuations.",
      causalChain: ["Company update changes expectations", "AI/growth narrative is repriced", "Semis and mega-cap tech react"],
      watchNext: ["earnings calendar", "capex guidance", "semiconductor demand commentary"]
    };
  }

  if (/(bitcoin|btc|ethereum|eth|crypto|etf)/.test(normalized)) {
    return {
      category: "crypto",
      affectedAssets: ["BTC", "ETH", "crypto-linked equities"],
      likelyDuration: "intraday",
      signalStrength: "low",
      whyMarketCares: "Crypto matters when it reflects broader risk appetite, but on most days it is secondary unless flows or regulation become the main macro story.",
      causalChain: ["Crypto-specific flow or regulatory news", "Sentiment shifts", "High-beta risk assets react"],
      watchNext: ["ETF flow data", "crypto regulation headlines", "options positioning"]
    };
  }

  return {
    category: "sentiment",
    affectedAssets: ["S&P 500", "Nasdaq", "Dow"],
    likelyDuration: "intraday",
    signalStrength: "low",
    whyMarketCares: "This may move sentiment for a session, but it usually does not change the broader macro picture by itself.",
    causalChain: ["Headline hits", "Short-term positioning shifts", "Market digests whether it is real signal"],
    watchNext: ["follow-through in yields", "broader index reaction", "next macro catalyst"]
  };
}

function importanceFromCategory(category: MarketEvent["category"]): number {
  switch (category) {
    case "rates":
      return 92;
    case "earnings":
      return 72;
    case "commodity":
      return 68;
    case "crypto":
      return 44;
    default:
      return 38;
  }
}

function isMarketRelevantArticle(article: NewsApiArticle): boolean {
  const text = `${article.title} ${article.description ?? ""} ${article.source?.name ?? ""}`;

  if (NOISE_PATTERNS.some((pattern) => pattern.test(text))) {
    return false;
  }

  return REQUIRED_MARKET_PATTERNS.some((pattern) => pattern.test(text));
}

function scoreArticle(article: NewsApiArticle, snapshot: MarketSnapshot): number {
  const text = `${article.title} ${article.description ?? ""}`.toLowerCase();
  const classification = classifyArticle(text);
  let score = importanceFromCategory(classification.category);
  const tenYear = getAsset(snapshot, "US10Y");
  const oil = getAsset(snapshot, "WTI");
  const nasdaq = getAsset(snapshot, "IXIC");

  if (/\bs&p 500\b|\bnasdaq\b|\bdow\b|\bwall street\b/.test(text)) {
    score += 10;
  }

  if (/\bfederal reserve\b|\bfed\b|\btreasury\b|\byields?\b|\binflation\b|\bcpi\b|\bpce\b/.test(text)) {
    score += 12;
  }

  if (/\boil\b|\bcrude\b|\bopec\b|\bhormuz\b/.test(text) && Math.abs(oil?.changePercent ?? 0) >= 1) {
    score += 8;
  }

  if (/\bearnings?\b|\bguidance\b|\bnvidia\b|\bsemiconductor\b|\bai\b/.test(text) && Math.abs(nasdaq?.changePercent ?? 0) >= 0.75) {
    score += 6;
  }

  if (Math.abs(tenYear?.change ?? 0) >= 0.04 && /\byields?\b|\btreasury\b|\brate cut\b/.test(text)) {
    score += 6;
  }

  if (article.source?.name && /Reuters|Bloomberg|CNBC|Wall Street Journal|Financial Times|Associated Press|Yahoo/i.test(article.source.name)) {
    score += 4;
  }

  return score;
}

function toEvent(article: NewsApiArticle, index: number, snapshot: MarketSnapshot): MarketEvent {
  const classification = classifyArticle(`${article.title} ${article.description ?? ""}`);

  return {
    id: `news-${index}`,
    headline: article.title,
    simpleSummary: article.description ?? "Market participants reacted to this headline even though the source summary was limited.",
    whyMarketCares: classification.whyMarketCares,
    affectedAssets: classification.affectedAssets,
    likelyDuration: classification.likelyDuration,
    signalStrength: classification.signalStrength,
    importanceScore: scoreArticle(article, snapshot),
    category: classification.category,
    causalChain: classification.causalChain,
    watchNext: classification.watchNext
  };
}

async function fetchLiveNewsEvents(reportDate: Date, snapshot: MarketSnapshot): Promise<MarketEvent[]> {
  const apiKey = process.env.NEWS_API_KEY;

  if (!apiKey) {
    return [];
  }

  const url = new URL("https://newsapi.org/v2/everything");
  const lookbackDays = Number(process.env.NEWS_LOOKBACK_DAYS ?? "2");
  const startDate = new Date(reportDate);
  startDate.setUTCDate(startDate.getUTCDate() - lookbackDays);

  url.searchParams.set("q", '(Federal Reserve OR Treasury yields OR 10-year yield OR inflation OR CPI OR PCE OR jobs report OR payrolls OR earnings OR oil OR crude OR OPEC OR S&P 500 OR Nasdaq OR Dow OR Nvidia OR Microsoft OR Apple OR Amazon OR Meta OR semiconductor OR AI OR bitcoin OR ethereum OR crypto) NOT (India OR Indian OR Sensex OR Nifty OR rupee OR Nigeria OR NGX)');
  url.searchParams.set("domains", TARGET_NEWS_DOMAINS);
  url.searchParams.set("language", "en");
  url.searchParams.set("searchIn", "title,description");
  url.searchParams.set("sortBy", "publishedAt");
  url.searchParams.set("pageSize", "25");
  url.searchParams.set("from", startDate.toISOString().slice(0, 10));
  url.searchParams.set("to", reportDate.toISOString().slice(0, 10));
  url.searchParams.set("apiKey", apiKey);

  const response = await fetchJson<NewsApiResponse>(url);
  const uniqueTitles = new Set<string>();

  return (response.articles ?? [])
    .filter((article) => article.title && !article.title.includes("[Removed]"))
    .filter((article) => isMarketRelevantArticle(article))
    .filter((article) => {
      if (uniqueTitles.has(article.title)) {
        return false;
      }

      uniqueTitles.add(article.title);
      return true;
    })
    .map((article, index) => toEvent(article, index, snapshot))
    .sort((left, right) => right.importanceScore - left.importanceScore);
}

function buildFallbackLiveEvent(snapshot: MarketSnapshot): MarketEvent {
  const twoYear = snapshot.assets.find((asset) => asset.symbol === "US2Y");
  const tenYear = snapshot.assets.find((asset) => asset.symbol === "US10Y");
  const spx = snapshot.assets.find((asset) => asset.symbol === "SPX");
  const yieldsHigher = Boolean((twoYear?.change ?? 0) > 0 || (tenYear?.change ?? 0) > 0);
  const equitiesWeaker = Boolean((spx?.change ?? 0) < 0);

  if (yieldsHigher && equitiesWeaker) {
    return {
      id: "fallback-rates",
      headline: "Treasury yields moved higher and pressured stocks",
      simpleSummary: "Even without a clean single headline, the tape suggests rates were the main force markets were reacting to.",
      whyMarketCares: "When yields rise, stocks with expensive valuations lose support first and bonds fall at the same time.",
      affectedAssets: ["Big Tech", "Bonds", "USD"],
      likelyDuration: "few days",
      signalStrength: "high",
      importanceScore: 85,
      category: "rates",
      causalChain: ["Rates rise", "Financial conditions tighten", "Valuation pressure hits growth assets"],
      watchNext: ["CPI", "jobs report", "Fed speeches"]
    };
  }

  return {
    id: "fallback-noise",
    headline: "Markets moved, but no single clean headline dominated the session",
    simpleSummary: "The move looked more like positioning and a mix of smaller catalysts than one decisive new macro signal.",
    whyMarketCares: "This matters less than a real macro reset because it can fade quickly if the next hard data point points the other way.",
    affectedAssets: ["S&P 500", "Nasdaq", "Bonds"],
    likelyDuration: "intraday",
    signalStrength: "low",
    importanceScore: 35,
    category: "sentiment",
    causalChain: ["Positioning shifts", "Cross-asset moves follow", "Traders wait for harder data"],
    watchNext: ["next macro release", "bond market follow-through"]
  };
}

function buildDerivedSnapshotEvents(snapshot: MarketSnapshot): MarketEvent[] {
  const spx = getAsset(snapshot, "SPX");
  const nasdaq = getAsset(snapshot, "IXIC");
  const twoYear = getAsset(snapshot, "US2Y");
  const tenYear = getAsset(snapshot, "US10Y");
  const oil = getAsset(snapshot, "WTI");
  const btc = getAsset(snapshot, "BTC");

  const derived: MarketEvent[] = [];

  if (twoYear && tenYear && (Math.abs(twoYear.change) >= 0.04 || Math.abs(tenYear.change) >= 0.04)) {
    derived.push({
      id: "derived-rates",
      headline: "Treasury yields made a meaningful move and reset the market tone",
      simpleSummary: "Bond yields moved enough to matter, which usually means investors are repricing growth, inflation, or the Fed path.",
      whyMarketCares: "When yields move hard, they affect stock valuations, financing conditions, and the dollar all at once.",
      affectedAssets: ["Big Tech", "Bonds", "USD", "Small caps"],
      likelyDuration: "few days",
      signalStrength: "high",
      importanceScore: 88,
      category: "rates",
      causalChain: ["Treasury yields move", "Financial conditions shift", "Stocks and bonds reprice"],
      watchNext: ["CPI", "PCE inflation", "Fed speeches", "jobs report"]
    });
  }

  if (oil && Math.abs(oil.changePercent ?? 0) >= 1) {
    derived.push({
      id: "derived-oil",
      headline: "Oil's move kept inflation risk on the market's radar",
      simpleSummary: "Crude moved enough to matter, which can quickly feed back into inflation expectations and overall risk appetite.",
      whyMarketCares: "Oil spikes can tighten the macro backdrop by pushing inflation fears higher and making rate cuts harder to price in.",
      affectedAssets: ["Oil", "Small caps", "Bonds", "Gold"],
      likelyDuration: "few days",
      signalStrength: "medium",
      importanceScore: 72,
      category: "commodity",
      causalChain: ["Oil moves sharply", "Inflation worries change", "Rate-sensitive assets react"],
      watchNext: ["crude inventory data", "OPEC headlines", "shipping disruptions"]
    });
  }

  if (nasdaq && spx && Math.abs((nasdaq.changePercent ?? 0) - (spx.changePercent ?? 0)) >= 0.35) {
    const techLeading = (nasdaq.changePercent ?? 0) > (spx.changePercent ?? 0);
    derived.push({
      id: "derived-tech-leadership",
      headline: techLeading ? "Tech leadership stood out inside the broader market" : "Tech lagged the broader tape as investors rotated elsewhere",
      simpleSummary: techLeading
        ? "Nasdaq outperformed the S&P 500, suggesting growth and AI-linked names carried more of the market's momentum."
        : "Nasdaq underperformed the S&P 500, suggesting investors were less willing to pay up for long-duration growth exposure.",
      whyMarketCares: "The relative performance of tech versus the rest of the market is often one of the cleanest tells about risk appetite and rate sensitivity.",
      affectedAssets: ["Big Tech", "AI/Semiconductor stocks", "Nasdaq"],
      likelyDuration: "few days",
      signalStrength: "medium",
      importanceScore: 70,
      category: "earnings",
      causalChain: ["Leadership shifts inside equities", "Investors reveal risk preference", "Growth-sensitive sectors reprice"],
      watchNext: ["mega-cap earnings", "AI capex commentary", "Treasury yields"]
    });
  }

  if (btc && Math.abs(btc.changePercent ?? 0) >= 1) {
    derived.push({
      id: "derived-crypto",
      headline: "Crypto moved enough to confirm the market's risk appetite signal",
      simpleSummary: "Bitcoin made a large enough move to matter, reinforcing the tone set by broader liquidity and sentiment.",
      whyMarketCares: "Crypto is often a useful read on how aggressive investors are willing to be with risk capital.",
      affectedAssets: ["BTC", "ETH", "crypto-linked equities"],
      likelyDuration: "intraday",
      signalStrength: "low",
      importanceScore: 42,
      category: "crypto",
      causalChain: ["Risk appetite shifts", "Crypto responds quickly", "Speculative sentiment becomes clearer"],
      watchNext: ["ETF flow data", "options positioning", "liquidity conditions"]
    });
  }

  return derived;
}

export async function getMarketEvents(options: MarketEventsOptions): Promise<MarketEvent[]> {
  const dataMode = getDataMode();

  if (dataMode !== "live") {
    return getMockMarketEvents();
  }

  const liveEvents = await fetchLiveNewsEvents(options.reportDate, options.snapshot).catch(() => []);
  const derivedEvents = buildDerivedSnapshotEvents(options.snapshot);

  if (liveEvents.length >= 3) {
    return liveEvents.slice(0, 3);
  }

  const usedHeadlines = new Set(liveEvents.map((event) => event.headline));
  const combined = [...liveEvents];

  for (const event of derivedEvents) {
    if (!usedHeadlines.has(event.headline)) {
      combined.push(event);
      usedHeadlines.add(event.headline);
    }
  }

  if (combined.length >= 3) {
    return combined.sort((left, right) => right.importanceScore - left.importanceScore).slice(0, 3);
  }

  return [
    ...combined,
    buildFallbackLiveEvent(options.snapshot)
  ].sort((left, right) => right.importanceScore - left.importanceScore).slice(0, 3);
}
