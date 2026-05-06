import { fetchJson } from "../../../shared/utils/http.ts";

interface AlphaVantageGlobalQuote {
  "01. symbol"?: string;
  "05. price"?: string;
  "09. change"?: string;
  "10. change percent"?: string;
  "07. latest trading day"?: string;
  "08. previous close"?: string;
}

interface AlphaVantageQuoteResponse {
  "Global Quote"?: AlphaVantageGlobalQuote;
  Information?: string;
  Note?: string;
}

interface AlphaVantageFeedItem {
  title?: string;
  summary?: string;
  source?: string;
  time_published?: string;
  overall_sentiment_score?: number | string;
  overall_sentiment_label?: string;
}

interface AlphaVantageNewsResponse {
  feed?: AlphaVantageFeedItem[];
  Information?: string;
  Note?: string;
}

export interface StockQuote {
  symbol: string;
  latestTradingDay: string;
  price: number;
  change: number;
  changePercent: number;
  previousClose?: number;
}

export interface StockCatalyst {
  title: string;
  summary: string;
  source?: string;
  sentimentLabel?: string;
  publishedAt?: string;
}

function requireAlphaVantageKey(): string {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

  if (!apiKey) {
    throw new Error("Missing ALPHA_VANTAGE_API_KEY in .env");
  }

  return apiKey;
}

function toNumber(rawValue: string | undefined): number | null {
  if (!rawValue) {
    return null;
  }

  const cleaned = rawValue.replace("%", "").trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeSentimentLabel(rawValue: string | undefined): string | undefined {
  if (!rawValue) {
    return undefined;
  }

  return rawValue.toLowerCase().replaceAll("_", " ");
}

export async function getStockQuote(symbol: string): Promise<StockQuote | null> {
  const apiKey = requireAlphaVantageKey();
  const url = new URL("https://www.alphavantage.co/query");
  url.searchParams.set("function", "GLOBAL_QUOTE");
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("apikey", apiKey);

  const response = await fetchJson<AlphaVantageQuoteResponse>(url);
  const quote = response["Global Quote"];

  if (!quote) {
    return null;
  }

  const price = toNumber(quote["05. price"]);
  const change = toNumber(quote["09. change"]);
  const changePercent = toNumber(quote["10. change percent"]);
  const latestTradingDay = quote["07. latest trading day"];

  if (price === null || change === null || changePercent === null || !latestTradingDay) {
    return null;
  }

  return {
    symbol: quote["01. symbol"] ?? symbol,
    latestTradingDay,
    price,
    change,
    changePercent,
    previousClose: toNumber(quote["08. previous close"]) ?? undefined
  };
}

export async function getStockCatalysts(symbol: string): Promise<StockCatalyst[]> {
  const apiKey = requireAlphaVantageKey();
  const url = new URL("https://www.alphavantage.co/query");
  url.searchParams.set("function", "NEWS_SENTIMENT");
  url.searchParams.set("tickers", symbol);
  url.searchParams.set("topics", "financial_markets,technology,earnings,economy_macro,economy_monetary,energy_transportation");
  url.searchParams.set("sort", "RELEVANCE");
  url.searchParams.set("limit", "5");
  url.searchParams.set("apikey", apiKey);

  const response = await fetchJson<AlphaVantageNewsResponse>(url);

  return (response.feed ?? [])
    .filter((item) => item.title)
    .map((item) => ({
      title: item.title ?? "",
      summary: item.summary ?? "The article did not include a summary.",
      source: item.source,
      sentimentLabel: normalizeSentimentLabel(item.overall_sentiment_label),
      publishedAt: item.time_published
    }));
}
