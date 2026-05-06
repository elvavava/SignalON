import { formatDateKey } from "../../../shared/utils/date.ts";
import { fetchJson } from "../../../shared/utils/http.ts";
import type { AssetSnapshot, DataMode, MarketSnapshot } from "../../../shared/types/market.ts";
import { getMockMarketSnapshot } from "./mockData.ts";

interface FredObservation {
  date: string;
  value: string;
}

interface FredResponse {
  observations?: FredObservation[];
}

interface AlphaVantageGoldPoint {
  date?: string;
  price?: string;
  value?: string;
  close?: string;
}

interface AlphaVantageGoldResponse {
  data?: AlphaVantageGoldPoint[];
}

interface AssetSeriesConfig {
  asset: AssetSnapshot;
  fredSeriesId?: string;
}

const FRED_SERIES: AssetSeriesConfig[] = [
  { asset: { name: "S&P 500", symbol: "SPX", value: 0, change: 0, unit: "index" }, fredSeriesId: "SP500" },
  { asset: { name: "Nasdaq", symbol: "IXIC", value: 0, change: 0, unit: "index" }, fredSeriesId: "NASDAQCOM" },
  { asset: { name: "Dow", symbol: "DJIA", value: 0, change: 0, unit: "index" }, fredSeriesId: "DJIA" },
  { asset: { name: "VIX", symbol: "VIX", value: 0, change: 0, unit: "volatility" }, fredSeriesId: "VIXCLS" },
  { asset: { name: "2Y Treasury yield", symbol: "US2Y", value: 0, change: 0, unit: "yield" }, fredSeriesId: "DGS2" },
  { asset: { name: "10Y Treasury yield", symbol: "US10Y", value: 0, change: 0, unit: "yield" }, fredSeriesId: "DGS10" },
  { asset: { name: "Dollar index", symbol: "DXY", value: 0, change: 0, unit: "currency" }, fredSeriesId: "DTWEXBGS" },
  { asset: { name: "Oil", symbol: "WTI", value: 0, change: 0, unit: "commodity" }, fredSeriesId: "DCOILWTICO" },
  { asset: { name: "BTC", symbol: "BTC", value: 0, change: 0, unit: "crypto" }, fredSeriesId: "CBBTCUSD" },
  { asset: { name: "ETH", symbol: "ETH", value: 0, change: 0, unit: "crypto" }, fredSeriesId: "CBETHUSD" }
];

function getDataMode(): DataMode {
  return process.env.MARKET_AGENT_DATA_MODE === "live" ? "live" : "mock";
}

function toNumber(rawValue: string): number | null {
  if (!rawValue || rawValue === ".") {
    return null;
  }

  const parsed = Number(rawValue);
  return Number.isFinite(parsed) ? parsed : null;
}

function toAssetSnapshot(asset: AssetSnapshot, latest: number, previous: number): AssetSnapshot {
  const change = latest - previous;
  const changePercent = previous === 0 || asset.unit === "yield" ? undefined : (change / previous) * 100;

  return {
    ...asset,
    value: latest,
    change,
    changePercent
  };
}

async function fetchFredAsset(config: AssetSeriesConfig, fredApiKey: string): Promise<AssetSnapshot> {
  const url = new URL("https://api.stlouisfed.org/fred/series/observations");
  url.searchParams.set("series_id", config.fredSeriesId ?? "");
  url.searchParams.set("api_key", fredApiKey);
  url.searchParams.set("file_type", "json");
  url.searchParams.set("sort_order", "desc");
  url.searchParams.set("limit", "10");

  const response = await fetchJson<FredResponse>(url);
  const numericObservations = (response.observations ?? [])
    .map((item) => ({ date: item.date, value: toNumber(item.value) }))
    .filter((item): item is { date: string; value: number } => item.value !== null);

  if (numericObservations.length < 2) {
    throw new Error(`Not enough FRED observations for ${config.fredSeriesId}`);
  }

  return toAssetSnapshot(config.asset, numericObservations[0].value, numericObservations[1].value);
}

async function fetchGoldAsset(alphaVantageApiKey: string, fallback: AssetSnapshot): Promise<AssetSnapshot> {
  const url = new URL("https://www.alphavantage.co/query");
  url.searchParams.set("function", "GOLD_SILVER_HISTORY");
  url.searchParams.set("symbol", "GOLD");
  url.searchParams.set("interval", "daily");
  url.searchParams.set("apikey", alphaVantageApiKey);

  const response = await fetchJson<AlphaVantageGoldResponse>(url);
  const data = (response.data ?? [])
    .map((item) => ({
      value: toNumber(item.price ?? item.value ?? item.close ?? "")
    }))
    .filter((item): item is { value: number } => item.value !== null);

  if (data.length < 2) {
    throw new Error("Not enough Alpha Vantage gold observations");
  }

  return toAssetSnapshot(fallback, data[0].value, data[1].value);
}

export async function getMarketSnapshot(asOfDate: Date): Promise<MarketSnapshot> {
  const dataMode = getDataMode();
  const mockSnapshot = getMockMarketSnapshot(asOfDate);

  if (dataMode !== "live") {
    return mockSnapshot;
  }

  const fredApiKey = process.env.FRED_API_KEY;

  if (!fredApiKey) {
    return mockSnapshot;
  }

  const fetchedAssets = await Promise.all(
    FRED_SERIES.map(async (config, index) => {
      try {
        return await fetchFredAsset(config, fredApiKey);
      } catch {
        return mockSnapshot.assets[index];
      }
    })
  );

  const goldFallback = mockSnapshot.assets.find((asset) => asset.symbol === "XAU") ?? mockSnapshot.assets[7];
  let goldAsset = goldFallback;

  if (process.env.ALPHA_VANTAGE_API_KEY) {
    try {
      goldAsset = await fetchGoldAsset(process.env.ALPHA_VANTAGE_API_KEY, goldFallback);
    } catch {
      goldAsset = goldFallback;
    }
  }

  const fetchedBySymbol = new Map(fetchedAssets.map((asset) => [asset.symbol, asset]));
  const fallbackBySymbol = new Map(mockSnapshot.assets.map((asset) => [asset.symbol, asset]));
  const orderedSymbols = ["SPX", "IXIC", "DJIA", "VIX", "US2Y", "US10Y", "DXY", "XAU", "WTI", "BTC", "ETH"];

  return {
    asOf: formatDateKey(asOfDate),
    assets: orderedSymbols.map((symbol) => {
      if (symbol === "XAU") {
        return goldAsset;
      }

      return fetchedBySymbol.get(symbol) ?? fallbackBySymbol.get(symbol)!;
    })
  };
}
