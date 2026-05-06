import type {
  DataMode,
  ImpactItem,
  MainDriver,
  MarketEvent,
  MarketReport,
  MarketSnapshot,
  SignalNoiseItem
} from "../../../shared/types/market.ts";
import { formatDateKey } from "../../../shared/utils/date.ts";

const IMPACT_GROUPS = [
  "Big Tech",
  "AI/Semiconductor stocks",
  "Banks",
  "Small caps",
  "Crypto",
  "Bonds",
  "USD",
  "Gold"
] as const;

function buildMainDriver(topEvent: MarketEvent): MainDriver {
  const explanationByCategory: Record<MarketEvent["category"], string> = {
    rates:
      "The market mostly traded around one idea: investors repriced the Fed path and Treasury yields, which then spilled into stocks, bonds, and the dollar.",
    macro:
      "The market mostly traded around one macro message: a new data point changed expectations for growth, inflation, or Fed timing, and the rest of the market adjusted around that.",
    earnings:
      "The market mostly traded around one company-level message: earnings or guidance shifted confidence in future growth, especially in leadership stocks.",
    commodity:
      "The market mostly traded around one inflation-sensitive force: commodity moves changed the market's view on costs, inflation pressure, and risk appetite.",
    crypto:
      "The market mostly traded around a risk-sentiment story: crypto reacted as a high-beta extension of broader liquidity and positioning.",
    sentiment:
      "The market mostly traded around short-term positioning rather than a deep structural shift, so investors focused on whether the move would actually get follow-through."
  };

  return {
    headline: topEvent.headline,
    explanation: explanationByCategory[topEvent.category],
    causalChain: topEvent.causalChain
  };
}

function buildImpactMap(events: MarketEvent[]): ImpactItem[] {
  const topHeadline = events[0]?.headline ?? "";
  const hasRatesPressure = events.some((event) => event.category === "rates");
  const hasOilPressure = events.some((event) => event.category === "commodity");
  const hasAIBuffer = events.some((event) => event.category === "earnings");

  return IMPACT_GROUPS.map((group) => {
    switch (group) {
      case "Big Tech":
        return {
          assetGroup: group,
          direction: hasRatesPressure ? "negative" : "mixed",
          explanation: hasRatesPressure
            ? `Higher Treasury yields reduced support for long-duration growth names, so Big Tech faced valuation pressure even though fundamentals remain solid. Main driver: ${topHeadline}.`
            : "Big Tech was mixed because no single macro force clearly dominated its valuation outlook."
        };
      case "AI/Semiconductor stocks":
        return {
          assetGroup: group,
          direction: hasAIBuffer && hasRatesPressure ? "mixed" : "negative",
          explanation: hasAIBuffer && hasRatesPressure
            ? "Higher yields capped upside, but healthy cloud and capex commentary kept the AI demand story alive, so semis held up better than the broader Nasdaq."
            : "These names usually feel the most pressure when rates rise because investors are paying up for future growth."
        };
      case "Banks":
        return {
          assetGroup: group,
          direction: hasRatesPressure ? "mixed" : "neutral",
          explanation: hasRatesPressure
            ? "Banks can benefit from higher yields in principle, but that support is offset when markets start worrying that tighter financial conditions will slow future loan demand."
            : "Banks did not have a strong standalone driver today."
        };
      case "Small caps":
        return {
          assetGroup: group,
          direction: hasRatesPressure || hasOilPressure ? "negative" : "mixed",
          explanation: hasRatesPressure || hasOilPressure
            ? "Small caps are more rate-sensitive and more exposed to financing stress, so rising yields and higher energy costs are usually a bad combination."
            : "Small caps were not the center of the story, but they remain more fragile than mega caps."
        };
      case "Crypto":
        return {
          assetGroup: group,
          direction: hasRatesPressure ? "negative" : "mixed",
          explanation: hasRatesPressure
            ? "Crypto traded like a risk asset: when yields rise and liquidity expectations get tighter, investors usually become less aggressive in speculative positions."
            : "Crypto mostly followed its own flows rather than broad macro."
        };
      case "Bonds":
        return {
          assetGroup: group,
          direction: hasRatesPressure ? "negative" : "neutral",
          explanation: hasRatesPressure
            ? "Bond prices fell because yields moved higher as investors repriced the odds of near-term Fed cuts."
            : "Treasuries were not under major pressure today."
        };
      case "USD":
        return {
          assetGroup: group,
          direction: hasRatesPressure ? "positive" : "neutral",
          explanation: hasRatesPressure
            ? "A higher-rate-for-longer Fed path tends to support the dollar because US yields become relatively more attractive."
            : "The dollar lacked a strong directional macro catalyst."
        };
      case "Gold":
        return {
          assetGroup: group,
          direction: hasRatesPressure && hasOilPressure ? "mixed" : "negative",
          explanation: hasRatesPressure && hasOilPressure
            ? "Gold faced pressure from a stronger dollar and higher real yields, but geopolitical and inflation hedging demand limited the downside."
            : "Gold usually struggles when real yields rise because it does not pay income."
        };
    }
  });
}

function buildSignalVsNoise(events: MarketEvent[]): SignalNoiseItem[] {
  return events.map((event) => ({
    headline: event.headline,
    classification:
      event.signalStrength === "high" || event.likelyDuration === "multi-week" || event.likelyDuration === "long-term"
        ? "signal"
        : event.signalStrength === "low"
          ? "noise"
          : "signal",
    reason:
      event.signalStrength === "high"
        ? "This likely matters beyond today because it changes the market's rate and growth expectations."
        : event.signalStrength === "low"
          ? "This influenced sentiment, but it did not change the bigger market narrative."
          : "This matters, but mostly as a secondary force around the main macro driver."
  }));
}

function buildWatchNext(events: MarketEvent[]): string[] {
  const ordered = events.flatMap((event) => event.watchNext);
  const seen = new Set<string>();

  return ordered.filter((item) => {
    if (seen.has(item)) {
      return false;
    }

    seen.add(item);
    return true;
  }).slice(0, 6);
}

function buildTakeaway(mainDriver: MainDriver, events: MarketEvent[]): string {
  const topCategory = events[0]?.category;

  if (topCategory === "rates" || topCategory === "macro") {
    return `Today was mostly a rates story. ${mainDriver.explanation} That means the most important thing to watch next is whether incoming inflation and labor data keep validating the higher-for-longer view or start to cool it down.`;
  }

  if (topCategory === "earnings") {
    return `Today was mostly an earnings-and-expectations story. ${mainDriver.explanation} What matters next is whether upcoming results confirm that this was a real trend change instead of a one-day reaction.`;
  }

  if (topCategory === "commodity") {
    return `Today was mostly an inflation-sensitive commodity story. ${mainDriver.explanation} What matters next is whether the commodity move keeps feeding into yields and broader risk sentiment.`;
  }

  if (topCategory === "crypto") {
    return `Today was mostly a crypto-and-risk-appetite story. ${mainDriver.explanation} What matters next is whether broader macro conditions keep reinforcing that move.`;
  }

  return `Today was mostly a positioning story. ${mainDriver.explanation} What matters next is whether the next hard data point turns this into real signal or lets it fade.`;
}

export function buildMarketReport(snapshot: MarketSnapshot, events: MarketEvent[], dataMode: DataMode): MarketReport {
  const sortedEvents = [...events].sort((left, right) => right.importanceScore - left.importanceScore);
  const topEvents = sortedEvents.slice(0, 3);
  const mainDriver = buildMainDriver(topEvents[0]);

  return {
    reportDate: formatDateKey(new Date(snapshot.asOf)),
    generatedAt: new Date().toISOString(),
    dataMode,
    snapshot,
    mainDriver,
    topEvents,
    impactMap: buildImpactMap(topEvents),
    signalVsNoise: buildSignalVsNoise(sortedEvents),
    watchNext: buildWatchNext(sortedEvents),
    takeaway: buildTakeaway(mainDriver, topEvents)
  };
}
