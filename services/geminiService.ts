
import { GoogleGenAI, Type } from "@google/genai";
import { AssetAnalysis, AssetType, CompetitorAnalysisData } from "../types";
import { updateMarketCache, getMarketCache } from "./userService";

function findBalancedJson(text: string): string | null {
  const start = text.indexOf('{');
  if (start === -1) return null;
  let stack = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') stack++;
    else if (text[i] === '}') {
      stack--;
      if (stack === 0) return text.substring(start, i + 1);
    }
  }
  return null;
}

function extractJson(text: string): any {
  if (!text) throw new Error("Empty response from market engine.");
  try {
    return JSON.parse(text.trim());
  } catch (e) {
    const balanced = findBalancedJson(text);
    if (balanced) {
      try {
        return JSON.parse(balanced);
      } catch (innerError) {}
    }
    const cleaned = text.replace(/```json\n?|```/g, "").trim();
    try {
      const balancedCleaned = findBalancedJson(cleaned);
      return JSON.parse(balancedCleaned || cleaned);
    } catch (finalError) {
      throw new Error("Market data synchronization error.");
    }
  }
}

export async function analyzeAsset(symbol: string): Promise<AssetAnalysis> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Market Memory: Retrieve locally cached data for this symbol
  const localHistory = getMarketCache(symbol);

  const prompt = `Act as an institutional research terminal. Perform deep analysis for ticker: ${symbol}.
OBJECTIVE: Retrieve the LATEST REAL-WORLD market data via Google Search.

CRITICAL PRICING PROTOCOL (STRICT):
1. SEARCH: Query for "${symbol} stock price quote", "${symbol} technical analysis", and "${symbol} news".
2. TIME AUTHORITY: Trust the date/time found in the Google Search Results.
3. DATA POINTS:
   - Current Price, Change, % Change.
   - 52 Week High/Low.
   - Dividend Yield, Market Cap, PE Ratio.
   - EXACT Support & Resistance Levels (S1, S2, R1, R2, Pivot).
4. STRATEGIC INSIGHT:
   - Bull Case: 3 specific reasons to Buy.
   - Bear Case: 3 specific reasons to Sell.
   - Verdict: Final execution sentence.

UNIT ECONOMICS (For Operating Companies/Stocks):
   - Estimate Customer Lifetime Value (LTV).
   - Estimate Customer Acquisition Cost (CAC).
   - Calculate LTV/CAC Ratio.
   - Estimate Churn Rate and Payback Period.
   - If Crypto or Currency, return null for unit economics.

Speculator Objectives (High Frequency):
Generate exactly 5 speculator estimations for: "1 Day", "3 Days", "7 Days", "15 Days", "30 Days".

Investor Objectives (Strategic):
Short Term (1-3M), Mid Term (6-12M), Long Term (1-3Y).

Historical Data Construction:
Generate roughly 12 data points for "oneYear" representing the monthly closing price over the last 12 months based on your knowledge and search results.
Generate daily data points for "oneMonth" and "oneWeek".
ensure the 'points' arrays contain { label: string (date), price: number }.

Return JSON only.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        maxOutputTokens: 8192,
        thinkingConfig: { thinkingBudget: 1024 }, 
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            symbol: { type: Type.STRING },
            name: { type: Type.STRING },
            assetType: { type: Type.STRING, enum: ["STOCK", "FIAT", "CRYPTO"] },
            currentPrice: { type: Type.NUMBER },
            currency: { type: Type.STRING },
            change: { type: Type.NUMBER },
            changePercent: { type: Type.NUMBER },
            exchange: { type: Type.STRING },
            sector: { type: Type.STRING },
            marketStatus: { type: Type.STRING }, 
            analystRatings: {
              type: Type.OBJECT,
              properties: {
                buy: { type: Type.INTEGER }, hold: { type: Type.INTEGER }, sell: { type: Type.INTEGER },
                strongBuy: { type: Type.INTEGER }, strongSell: { type: Type.INTEGER },
                consensus: { type: Type.STRING }, totalAnalysts: { type: Type.INTEGER }
              }
            },
            technicalLevels: {
              type: Type.OBJECT,
              properties: {
                s1: { type: Type.NUMBER }, s2: { type: Type.NUMBER },
                r1: { type: Type.NUMBER }, r2: { type: Type.NUMBER },
                pivot: { type: Type.NUMBER }
              }
            },
            strategicInsight: {
              type: Type.OBJECT,
              properties: {
                bullCase: { type: Type.ARRAY, items: { type: Type.STRING } },
                bearCase: { type: Type.ARRAY, items: { type: Type.STRING } },
                executionVerdict: { type: Type.STRING }
              }
            },
            unitEconomics: {
              type: Type.OBJECT,
              properties: {
                ltv: { type: Type.STRING },
                cac: { type: Type.STRING },
                ratio: { type: Type.NUMBER },
                churnRate: { type: Type.STRING },
                paybackPeriod: { type: Type.STRING },
                summary: { type: Type.STRING }
              }
            },
            dividendHistory: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  amount: { type: Type.STRING },
                  type: { type: Type.STRING }
                }
              }
            },
            forecastAlert: {
              type: Type.OBJECT,
              properties: {
                signal: { type: Type.STRING, enum: ["STRONG_BUY", "BUY", "NEUTRAL", "SELL", "STRONG_SELL"] },
                headline: { type: Type.STRING },
                details: { type: Type.STRING },
                probability: { type: Type.NUMBER },
                timeframe: { type: Type.STRING }
              }
            },
            speculatorEstimations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeframe: { type: Type.STRING, enum: ["1 Day", "3 Days", "7 Days", "15 Days", "30 Days"] },
                  projectedChangePercent: { type: Type.NUMBER },
                  sentiment: { type: Type.STRING, enum: ["BULLISH", "BEARISH", "NEUTRAL"] },
                  confidenceScore: { type: Type.NUMBER },
                  keyDriver: { type: Type.STRING }
                }
              }
            },
            investorObjectives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  horizon: { type: Type.STRING, enum: ["SHORT_TERM", "MID_TERM", "LONG_TERM"] },
                  label: { type: Type.STRING },
                  outlook: { type: Type.STRING, enum: ["BULLISH", "BEARISH", "NEUTRAL"] },
                  summary: { type: Type.STRING },
                  keyInstitutions: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              }
            },
            fundamentals: {
              type: Type.OBJECT,
              properties: {
                marketCap: { type: Type.STRING }, peRatio: { type: Type.STRING },
                dividendYield: { type: Type.STRING }, eps: { type: Type.STRING },
                fiftyTwoWeekHigh: { type: Type.NUMBER }, fiftyTwoWeekLow: { type: Type.NUMBER }
              }
            },
            historicalData: {
              type: Type.OBJECT,
              properties: {
                oneWeek: { type: Type.OBJECT, properties: { points: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, price: { type: Type.NUMBER } } } } } },
                oneMonth: { type: Type.OBJECT, properties: { points: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, price: { type: Type.NUMBER } } } } } },
                sixMonths: { type: Type.OBJECT, properties: { points: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, price: { type: Type.NUMBER } } } } } },
                oneYear: { type: Type.OBJECT, properties: { points: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { label: { type: Type.STRING }, price: { type: Type.NUMBER } } } } } }
              }
            },
            summary: { type: Type.STRING }
          },
          required: ["symbol", "name", "currentPrice", "assetType", "forecastAlert", "speculatorEstimations", "fundamentals", "historicalData", "analystRatings", "technicalLevels", "strategicInsight"]
        }
      },
    });

    const rawJson = extractJson(response.text);
    const cleanSymbol = (rawJson.symbol || symbol.toUpperCase()).split(/[-_\s]/)[0].toUpperCase();

    // Create precise timestamp for "Exact time of retrieval"
    const retrievalTime = new Date().toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      timeZoneName: 'short' 
    });
    
    // Extract sources
    const sources: { title: string; uri: string }[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web && chunk.web.uri) {
          sources.push({
            title: chunk.web.title || new URL(chunk.web.uri).hostname,
            uri: chunk.web.uri
          });
        }
      });
    }

    // --- Market Memory Integration ---
    if (rawJson.currentPrice) {
      updateMarketCache(cleanSymbol, rawJson.currentPrice);
    }
    
    const data: AssetAnalysis = {
      symbol: cleanSymbol,
      name: rawJson.name || cleanSymbol,
      assetType: rawJson.assetType || 'STOCK',
      currentPrice: rawJson.currentPrice || 0,
      currency: rawJson.currency || 'USD',
      change: rawJson.change || 0,
      changePercent: rawJson.changePercent || 0,
      exchange: rawJson.exchange || 'INSTITUTIONAL FEED',
      sector: rawJson.sector || 'N/A',
      marketStatus: rawJson.marketStatus || 'Real-Time', 
      lastUpdated: retrievalTime, 
      summary: rawJson.summary || '',
      forecastAlert: rawJson.forecastAlert || { signal: 'NEUTRAL', headline: 'Syncing', details: '', probability: 0, timeframe: 'Short Term' },
      speculatorEstimations: rawJson.speculatorEstimations || [],
      investorObjectives: rawJson.investorObjectives || [],
      analystRatings: rawJson.analystRatings,
      technicalLevels: rawJson.technicalLevels, 
      strategicInsight: rawJson.strategicInsight, 
      unitEconomics: rawJson.unitEconomics, // New
      dividendHistory: rawJson.dividendHistory || [],
      fundamentals: {
        marketCap: rawJson.fundamentals?.marketCap || 'N/A',
        peRatio: rawJson.fundamentals?.peRatio || 'N/A',
        dividendYield: rawJson.fundamentals?.dividendYield || 'N/A',
        eps: rawJson.fundamentals?.eps || 'N/A',
        fiftyTwoWeekHigh: rawJson.fundamentals?.fiftyTwoWeekHigh || 0,
        fiftyTwoWeekLow: rawJson.fundamentals?.fiftyTwoWeekLow || 0,
      },
      historicalData: rawJson.historicalData || { oneWeek: { points: [] }, oneMonth: { points: [] }, sixMonths: { points: [] }, oneYear: { points: [] } },
      sources: sources.length > 0 ? sources : undefined
    };

    return data;
  } catch (error: any) {
    throw new Error(error.message || "Network Error.");
  }
}

export async function getCompetitorAnalysis(): Promise<CompetitorAnalysisData> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `
    Act as a Chief Product Strategy Officer.
    Analyze the competitive landscape for "AiSpotOn.pro".
    Context: AiSpotOn.pro is a web-based, AI-first institutional research terminal powered by Gemini, offering real-time synthesis, speculative projections, and voice interaction for Stocks, Crypto, and Fiat.
    
    Task:
    1. Identify 3 major competitors (e.g., Bloomberg Terminal, TradingView, Koyfin, Yahoo Finance).
    2. Compare their features against AiSpotOn.pro.
    3. Identify AiSpotOn's strengths and weaknesses relative to them.
    4. Provide strategic recommendations to improve AiSpotOn.
    
    Return the response in JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            updatedAt: { type: Type.STRING },
            competitors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  tier: { type: Type.STRING, enum: ['INSTITUTIONAL', 'RETAIL', 'HYBRID'] },
                  strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                  weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                  pricePoint: { type: Type.STRING }
                }
              }
            },
            featureMatrix: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  feature: { type: Type.STRING },
                  aispotonStatus: { type: Type.STRING },
                  competitorBenchmark: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ['AHEAD', 'PARITY', 'LAGGING'] }
                }
              }
            },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  area: { type: Type.STRING },
                  action: { type: Type.STRING },
                  impact: { type: Type.STRING, enum: ['HIGH', 'MEDIUM', 'LOW'] },
                  effort: { type: Type.STRING, enum: ['HIGH', 'MEDIUM', 'LOW'] }
                }
              }
            }
          },
          required: ['summary', 'competitors', 'featureMatrix', 'recommendations']
        }
      }
    });

    return extractJson(response.text);
  } catch (error: any) {
    throw new Error(error.message || "Failed to generate competitive analysis.");
  }
}
