import type { MarketReport } from "../../../shared/types/market.ts";
import { answerStockQuestion } from "./answerStockQuestion.ts";
import { findWatchlistStock } from "./watchlist.ts";

function findImpact(report: MarketReport, keyword: string): string | null {
  const match = report.impactMap.find((item) => item.assetGroup.toLowerCase().includes(keyword));
  return match ? `${match.assetGroup}: ${match.explanation}` : null;
}

function containsChinese(text: string): boolean {
  return /[\u4e00-\u9fff]/.test(text);
}

export async function answerQuestion(question: string, report: MarketReport): Promise<string> {
  const normalized = question.trim().toLowerCase();
  const wantsChinese = containsChinese(question);

  if (!normalized) {
    return wantsChinese
      ? "你可以继续问我和最新市场日报有关的问题。"
      : "Ask a follow-up question about the latest market report.";
  }

  const stock = findWatchlistStock(question);

  if (stock) {
    const stockAnswer = await answerStockQuestion(question, report, stock);

    if (stockAnswer) {
      return stockAnswer;
    }
  }

  if (
    (normalized.includes("why") && normalized.includes("yield") && normalized.includes("tech"))
    || ((question.includes("为什么") || question.includes("为何")) && (question.includes("收益率") || question.includes("国债")) && (question.includes("科技") || question.includes("tech")))
  ) {
    if (wantsChinese) {
      return [
        "更高的国债收益率通常会压制科技股，因为很多科技公司的估值依赖于未来很远时期的利润。",
        "当收益率上升时，投资者从更安全的资产比如美债里就能拿到更高回报，因此他们不愿意再为远期增长支付那么高的溢价。",
        `放到今天这份报告里，核心原因是：${report.mainDriver.explanation}`
      ].join("");
    }

    return [
      "Higher Treasury yields usually hurt tech stocks because a lot of tech valuations depend on profits expected far out in the future.",
      "When yields rise, investors can get more return from safer assets like Treasuries, so they become less willing to pay a premium for distant growth.",
      `In today's report, that mattered because ${report.mainDriver.explanation.toLowerCase()}`
    ].join(" ");
  }

  if (
    normalized.includes("main driver")
    || normalized.includes("why did the market move")
    || normalized.includes("what moved the market")
    || question.includes("为什么市场")
    || question.includes("市场为什么")
    || question.includes("今天市场")
    || question.includes("市场主因")
  ) {
    return wantsChinese
      ? `${report.mainDriver.headline}。简单说就是：${report.mainDriver.explanation}`
      : `${report.mainDriver.headline}. In plain English: ${report.mainDriver.explanation}`;
  }

  if (
    (normalized.includes("signal") && normalized.includes("noise"))
    || (question.includes("信号") && question.includes("噪音"))
  ) {
    const signals = report.signalVsNoise.filter((item) => item.classification === "signal").map((item) => item.headline);
    const noise = report.signalVsNoise.filter((item) => item.classification === "noise").map((item) => item.headline);

    return wantsChinese
      ? `今天最重要的信号是：${signals.join("；")}。主要噪音是：${noise.join("；") || "一些没有改变大方向的短线波动或情绪噪音"}。`
      : `The main signal today was ${signals.join("; ")}. The main noise item was ${noise.join("; ") || "limited short-term flow chatter that did not change the bigger macro story"}.`;
  }

  if (
    normalized.includes("watch next")
    || normalized.includes("what should i watch")
    || question.includes("接下来")
    || question.includes("关注什么")
    || question.includes("看什么")
  ) {
    return wantsChinese
      ? `接下来最值得盯的是：${report.watchNext.join("、")}。这些会告诉你，今天“利率更高更久”的叙事是在继续强化，还是开始降温。`
      : `The next things that matter most are ${report.watchNext.join(", ")}. Those will tell you whether today's higher-for-longer rate narrative keeps strengthening or starts to fade.`;
  }

  if (normalized.includes("big tech") || question.includes("大科技") || question.includes("科技股")) {
    const impact = findImpact(report, "big tech");
    return impact
      ? (wantsChinese ? `大科技方面：${impact.split(": ").slice(1).join(": ")}` : impact)
      : (wantsChinese ? "最新报告里没有单独点出大科技。" : "Big Tech was not called out explicitly in the latest report.");
  }

  if (
    normalized.includes("semiconductor")
    || normalized.includes("semi")
    || normalized.includes("ai stocks")
    || question.includes("半导体")
    || question.includes("芯片")
    || question.includes("ai股")
  ) {
    const impact = findImpact(report, "ai/semiconductor");
    return impact
      ? (wantsChinese ? `AI/半导体方面：${impact.split(": ").slice(1).join(": ")}` : impact)
      : (wantsChinese ? "最新报告里没有单独点出 AI 或半导体。" : "AI and semiconductor stocks were not called out explicitly in the latest report.");
  }

  if (normalized.includes("bank") || question.includes("银行")) {
    const impact = findImpact(report, "banks");
    return impact
      ? (wantsChinese ? `银行方面：${impact.split(": ").slice(1).join(": ")}` : impact)
      : (wantsChinese ? "最新报告里没有单独点出银行板块。" : "Banks were not called out explicitly in the latest report.");
  }

  if (
    normalized.includes("crypto")
    || normalized.includes("bitcoin")
    || normalized.includes("btc")
    || normalized.includes("eth")
    || question.includes("加密")
    || question.includes("比特币")
    || question.includes("以太坊")
  ) {
    const impact = findImpact(report, "crypto");
    return impact
      ? (wantsChinese ? `加密资产方面：${impact.split(": ").slice(1).join(": ")}` : impact)
      : (wantsChinese ? "最新报告里没有单独点出加密资产。" : "Crypto was not called out explicitly in the latest report.");
  }

  if (normalized.includes("bond") || normalized.includes("treasury") || question.includes("债券") || question.includes("美债")) {
    const impact = findImpact(report, "bonds");
    return impact
      ? (wantsChinese ? `债券方面：${impact.split(": ").slice(1).join(": ")}` : impact)
      : (wantsChinese ? "最新报告里没有单独点出债券。" : "Bonds were not called out explicitly in the latest report.");
  }

  if (wantsChinese) {
    return [
      `简短回答是：${report.takeaway}`,
      "如果你想问得更具体一点，可以继续问：市场主因、国债收益率、科技股、半导体、银行、加密、债券、信号vs噪音，或者接下来该关注什么。"
    ].join("");
  }

  return [
    `The short version is: ${report.takeaway}`,
    `If you want a more specific answer, ask about the main driver, yields, Big Tech, semis, banks, crypto, bonds, signal vs noise, or what to watch next.`
  ].join(" ");
}
