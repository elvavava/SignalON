import type { MarketReport } from "../../../shared/types/market.ts";
import { getStockCatalysts, getStockQuote } from "../dataFetchers/getStockIntelligence.ts";
import type { WatchlistStock } from "./watchlist.ts";

function containsChinese(text: string): boolean {
  return /[\u4e00-\u9fff]/.test(text);
}

function formatSignedNumber(value: number, digits = 2): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(digits)}`;
}

function formatPlainNumber(value: number, digits = 2): string {
  return Math.abs(value).toFixed(digits);
}

function isPriceQuestion(question: string): boolean {
  const normalized = question.toLowerCase();

  return (
    normalized.includes("price")
    || normalized.includes("quote")
    || normalized.includes("how much")
    || normalized.includes("trading at")
    || question.includes("多少钱")
    || question.includes("价格")
    || question.includes("股价")
    || question.includes("现在多少")
    || question.includes("涨了多少")
    || question.includes("跌了多少")
  );
}

function isMoveWhyQuestion(question: string): boolean {
  const normalized = question.toLowerCase();

  return (
    normalized.includes("why")
    || normalized.includes("what happened")
    || normalized.includes("why is")
    || normalized.includes("why did")
    || normalized.includes("up")
    || normalized.includes("down")
    || question.includes("为什么")
    || question.includes("涨")
    || question.includes("跌")
    || question.includes("怎么了")
  );
}

function formatCatalystList(catalysts: Awaited<ReturnType<typeof getStockCatalysts>>, wantsChinese: boolean): string {
  return catalysts.slice(0, 2).map((item, index) => {
    if (wantsChinese) {
      return `${index + 1}. ${item.title}。${item.summary}`;
    }

    return `${index + 1}. ${item.title}. ${item.summary}`;
  }).join(wantsChinese ? "" : " ");
}

function formatMarketBackdrop(report: MarketReport, wantsChinese: boolean): string {
  if (!wantsChinese) {
    return report.mainDriver.explanation;
  }

  if (report.mainDriver.headline.toLowerCase().includes("treasury yields") || report.mainDriver.headline.toLowerCase().includes("yield")) {
    return "今天更大的市场背景仍然是利率在主导，投资者在重新定价美联储路径和国债收益率，所以股票、债券和美元都受到了联动影响。";
  }

  if (report.mainDriver.headline.toLowerCase().includes("oil")) {
    return "今天更大的市场背景是油价和通胀担忧在影响风险偏好，所以很多资产不是单独走，而是在跟宏观情绪联动。";
  }

  return `今天的大盘背景是：${report.mainDriver.headline}。${report.mainDriver.explanation}`;
}

export async function answerStockQuestion(
  question: string,
  report: MarketReport,
  stock: WatchlistStock
): Promise<string | null> {
  if (!isPriceQuestion(question) && !isMoveWhyQuestion(question)) {
    return null;
  }

  const wantsChinese = containsChinese(question);
  const quote = await getStockQuote(stock.symbol).catch(() => null);

  if (!quote) {
    return wantsChinese
      ? `我现在没有成功拿到 ${stock.name} (${stock.symbol}) 的最新报价。`
      : `I couldn't fetch the latest quote for ${stock.name} (${stock.symbol}) right now.`;
  }

  if (isPriceQuestion(question) && !isMoveWhyQuestion(question)) {
    return wantsChinese
      ? `${stock.name}（${quote.symbol}）最新可用报价是 ${quote.price.toFixed(2)}，相对前一交易日 ${formatSignedNumber(quote.change)}，涨跌幅 ${formatSignedNumber(quote.changePercent)}%。可用交易日期是 ${quote.latestTradingDay}。`
      : `${stock.name} (${quote.symbol}) is at ${quote.price.toFixed(2)}, ${formatSignedNumber(quote.change)} on the day (${formatSignedNumber(quote.changePercent)}%). Latest available trading day: ${quote.latestTradingDay}.`;
  }

  const catalysts = await getStockCatalysts(stock.symbol).catch(() => []);
  const marketBackdrop = formatMarketBackdrop(report, wantsChinese);
  const directionWord = quote.change > 0
    ? (wantsChinese ? "上涨" : "up")
    : quote.change < 0
      ? (wantsChinese ? "下跌" : "down")
      : (wantsChinese ? "基本持平" : "flat");

  if (catalysts.length === 0) {
    return wantsChinese
      ? `${stock.name}（${quote.symbol}）最新可用报价是 ${quote.price.toFixed(2)}，当日 ${directionWord} ${formatPlainNumber(quote.change)}，涨跌幅 ${formatSignedNumber(quote.changePercent)}%。我现在没有抓到足够直接的个股新闻，所以更稳妥的判断是：它可能更多是在跟随大盘、利率或板块情绪波动。今天的大背景是：${marketBackdrop}`
      : `${stock.name} (${quote.symbol}) is at ${quote.price.toFixed(2)} and is ${directionWord} ${formatPlainNumber(quote.change)} on the day (${formatSignedNumber(quote.changePercent)}%). I didn't find a strong single-stock catalyst, so the safer read is that it may be moving mostly with the broader market, rates, or sector sentiment. The market backdrop today was: ${marketBackdrop}`;
  }

  return wantsChinese
    ? `${stock.name}（${quote.symbol}）最新可用报价是 ${quote.price.toFixed(2)}，当日 ${directionWord} ${formatPlainNumber(quote.change)}，涨跌幅 ${formatSignedNumber(quote.changePercent)}%。如果问它今天为什么涨/跌，最可能的驱动有两个：${formatCatalystList(catalysts, true)}。另外还要叠加今天的大盘背景：${marketBackdrop}`
    : `${stock.name} (${quote.symbol}) is at ${quote.price.toFixed(2)} and is ${directionWord} ${formatPlainNumber(quote.change)} on the day (${formatSignedNumber(quote.changePercent)}%). The most likely drivers today are: ${formatCatalystList(catalysts, false)}. On top of that, today's broader market backdrop was: ${marketBackdrop}`;
}
