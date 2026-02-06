
export type AssetType = 'STOCK' | 'FIAT' | 'CRYPTO';

export interface SpeculatorEstimation {
  timeframe: string;
  projectedChangePercent: number;
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  confidenceScore: number;
  keyDriver: string;
}

export interface InvestorObjective {
  horizon: 'SHORT_TERM' | 'MID_TERM' | 'LONG_TERM';
  label: string; // e.g. "1-3 MONTHS"
  outlook: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  summary: string;
  keyInstitutions: string[]; // e.g. ["Goldman Sachs", "Morgan Stanley"]
}

export interface HistoricalPoint {
  label: string;
  price: number; 
}

export interface DividendRecord {
  date: string;
  amount: string;
  type: string; 
}

export interface AnalystRatings {
  buy: number;
  hold: number;
  sell: number;
  strongBuy: number;
  strongSell: number;
  consensus: string;
  totalAnalysts: number;
}

export interface TechnicalLevels {
  s1: number;
  s2: number;
  r1: number;
  r2: number;
  pivot: number;
}

export interface StrategicInsight {
  bullCase: string[];
  bearCase: string[];
  executionVerdict: string;
}

export interface UnitEconomics {
  ltv: string; // e.g. "$1,200"
  cac: string; // e.g. "$350"
  ratio: number; // e.g. 3.4
  churnRate: string; // e.g. "5%"
  paybackPeriod: string; // e.g. "14 Months"
  summary: string;
}

export interface AssetAnalysis {
  symbol: string;
  name: string;
  assetType: AssetType;
  currentPrice: number;
  currency: string;
  change: number;
  changePercent: number;
  exchange: string; 
  sector?: string; 
  marketStatus?: string; // New field for "Open", "Closed", "After Hours"
  lastUpdated?: string;
  forecastAlert: {
    signal: 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';
    headline: string;
    details: string;
    probability: number;
    timeframe: string;
  };
  analystRatings?: AnalystRatings;
  speculatorEstimations: SpeculatorEstimation[];
  investorObjectives?: InvestorObjective[]; 
  technicalLevels?: TechnicalLevels; 
  strategicInsight?: StrategicInsight; 
  unitEconomics?: UnitEconomics; // New LTV analysis field
  dividendHistory?: DividendRecord[]; 
  fundamentals: {
    marketCap: string;
    peRatio?: string;
    dividendYield?: string;
    eps?: string;
    fiftyTwoWeekHigh: number | string;
    fiftyTwoWeekLow: number | string;
  };
  historicalData: {
    oneWeek: { points: HistoricalPoint[]; periodSummary?: string };
    oneMonth: { points: HistoricalPoint[]; periodSummary?: string };
    sixMonths: { points: HistoricalPoint[]; periodSummary?: string };
    oneYear: { points: HistoricalPoint[]; periodSummary?: string };
  };
  summary: string;
  sources?: { title: string; uri: string }[];
}

export interface CompetitorProfile {
  name: string;
  tier: 'INSTITUTIONAL' | 'RETAIL' | 'HYBRID';
  strengths: string[];
  weaknesses: string[];
  pricePoint: string;
}

export interface FeatureComparison {
  feature: string;
  aispotonStatus: string;
  competitorBenchmark: string;
  status: 'AHEAD' | 'PARITY' | 'LAGGING';
}

export interface StrategicRecommendation {
  area: string;
  action: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  effort: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CompetitorAnalysisData {
  summary: string;
  competitors: CompetitorProfile[];
  featureMatrix: FeatureComparison[];
  recommendations: StrategicRecommendation[];
  updatedAt: string;
}

// --- User & History Types ---

export interface SubscriptionDetails {
  status: 'INACTIVE' | 'ACTIVE' | 'EXPIRED'; // INACTIVE (Never paid), ACTIVE (Time remaining), EXPIRED (Month over)
  billingCycleStart: number; // Timestamp of when the $39 was paid
  sessionStartedAt: number; // The exact time usage session began for accuracy
  initialMinutes: number; // Total minutes available at session start
  minutesRemaining: number; // Current calculated balance
  planType: 'BASE' | 'OVERAGE';
}

export interface User {
  id: string;
  email: string;
  name: string;
  joinedAt: number;
  subscription: SubscriptionDetails;
}

export interface UserHistoryItem {
  id: string;
  userId: string;
  type: 'ANALYSIS_SAVE' | 'TRADE_EXECUTION' | 'SUBSCRIPTION_PAYMENT';
  symbol: string;
  assetType: string;
  timestamp: number;
  details: string;
  platformFee: number; // Simulated accumulated payment
  dataSnapshot?: AssetAnalysis; // Optional snapshot for restoring view
}

export interface MarketCacheItem {
  date: string; // YYYY-MM-DD
  price: number;
}
