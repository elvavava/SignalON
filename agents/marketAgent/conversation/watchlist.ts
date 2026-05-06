export interface WatchlistStock {
  symbol: string;
  name: string;
  aliases: string[];
}

export const WATCHLIST_STOCKS: WatchlistStock[] = [
  { symbol: "AAPL", name: "Apple", aliases: ["aapl", "apple"] },
  { symbol: "MSFT", name: "Microsoft", aliases: ["msft", "microsoft"] },
  { symbol: "NVDA", name: "NVIDIA", aliases: ["nvda", "nvidia", "英伟达"] },
  { symbol: "TSLA", name: "Tesla", aliases: ["tsla", "tesla", "特斯拉"] },
  { symbol: "META", name: "Meta", aliases: ["meta", "facebook"] },
  { symbol: "AMZN", name: "Amazon", aliases: ["amzn", "amazon", "亚马逊"] },
  { symbol: "GOOGL", name: "Alphabet", aliases: ["googl", "google", "alphabet", "谷歌"] },
  { symbol: "COIN", name: "Coinbase", aliases: ["coinbase"] },
  { symbol: "MSTR", name: "MicroStrategy", aliases: ["mstr", "microstrategy", "strategy"] },
  { symbol: "BE", name: "Bloom Energy", aliases: ["bloom energy", "bloom"] },
  { symbol: "SNDK", name: "SanDisk", aliases: ["sndk", "sandisk", "闪迪"] },
  { symbol: "COF", name: "Capital One", aliases: ["cof", "capital one"] }
];

export function findWatchlistStock(question: string): WatchlistStock | null {
  const normalized = question.trim().toLowerCase();

  const matched = WATCHLIST_STOCKS.find((stock) =>
    new RegExp(`(^|[^A-Za-z])\\$?${stock.symbol}([^A-Za-z]|$)`, "i").test(question)
    || stock.aliases.some((alias) => normalized.includes(alias.toLowerCase()))
  );

  return matched ?? null;
}
