import axios from 'axios';
import { Candle, TradePlan, AnalyzeResponse } from '../types';
import { analyzeMarketContext, formatForBackend, MarketContext } from './technicalAnalysis';

const BACKEND_URL = 'http://192.168.2.112:3001';

const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: 45000, // Increased timeout for enhanced analysis
  headers: {
    'Content-Type': 'application/json',
  },
});

interface EnhancedAnalyzeRequest {
  symbol: string;
  tf: string;
  candles: Candle[];

  // Original context
  context: {
    allocPct: number;
    riskPct: number;
    split: [number, number, number];

    // NEW: Technical analysis from frontend
    technicalContext?: any;
    technicalIndicators: any;
    signals: any;
    quality: string;
    confluences: number;
    warnings: string[];
  };

  count_id: string;
}

// =====================================================
// HEALTH CHECK
// =====================================================

export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await api.get('/');
    return response.data?.ok === true;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
};

// =====================================================
// ENHANCED ANALYSIS WITH TECHNICAL CONTEXT
// =====================================================

export const analyzeTradePlan = async (
  symbol: string,
  tf: string,
  candles: Candle[],
  split: [number, number, number] = [25, 50, 25]
): Promise<AnalyzeResponse> => {
  try {
    // STEP 1: Analyze technicals locally first
    console.log('🔍 Analyzing technical indicators...');
    const marketContext = analyzeMarketContext(candles);
    
    // STEP 2: Check quality before sending to backend
const quality = marketContext.quality.toLowerCase();
if (quality === 'poor' || quality === 'ruim') {
      console.warn('⚠️ Poor market quality detected');
    }
    
    // STEP 3: Format technical data for backend
    const technicalContext = formatForBackend(marketContext);
    
    // STEP 4: Prepare enhanced payload
    const payload: EnhancedAnalyzeRequest = {
    symbol,
    tf,
    candles,
    context: {
      allocPct: 1,
      riskPct: 1,
      split: [25, 50, 25],
      technicalContext,
      technicalIndicators: technicalContext.technicalIndicators,
      signals: technicalContext.signals,
      quality: technicalContext.quality,
      confluences: technicalContext.confluences,
      warnings: technicalContext.warnings,
    },
  
    account_id: 'kelisson',
  };

    console.log('📤 Sending enhanced analysis request to backend...');
    console.log(`   • Confluences: ${marketContext.confluences}`);
    console.log(`   • Quality: ${marketContext.quality}`);
    console.log(`   • Trend: ${marketContext.indicators.trend}`);
    console.log(`   • Warnings: ${marketContext.warnings.length}`);
    
    const response = await api.post<AnalyzeResponse>('/analyze', payload);
    
    if (!response.data || !response.data.ok) {
      throw new Error('Invalid response from backend');
    }

    console.log('✅ Backend analysis complete');
    return response.data;
    
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('Backend analyze error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      
      throw new Error(
        error.response?.data?.detail || 
        'Falha ao analisar. Tente novamente.'
      );
    }
    
    throw error;
  }
};

// =====================================================
// RETRY WRAPPER WITH ENHANCED LOGGING
// =====================================================

export const analyzeWithRetry = async (
  symbol: string,
  tf: string,
  candles: Candle[],
  split: [number, number, number] = [25, 50, 25],
  maxRetries: number = 2
): Promise<AnalyzeResponse> => {
  let lastError: Error | null = null;
  
  for (let i = 0; i <= maxRetries; i++) {
    try {
      console.log(`🚀 Attempt ${i + 1}/${maxRetries + 1}`);
      return await analyzeTradePlan(symbol, tf, candles, split);
      
    } catch (error) {
      lastError = error as Error;
      
      console.error(`❌ Attempt ${i + 1} failed:`, lastError.message);
      
      if (i < maxRetries) {
        const waitTime = 1000 * Math.pow(2, i);
        console.log(`⏳ Waiting ${waitTime}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }
  
  console.error('💥 All attempts failed');
  throw lastError || new Error('Analysis failed after retries');
};

// =====================================================
// NEW: LOCAL FALLBACK (If backend fails)
// =====================================================

export const generateLocalFallback = (
  symbol: string,
  tf: string,
  candles: Candle[],
  split: [number, number, number]
): AnalyzeResponse => {
  console.log('🔄 Generating local fallback analysis...');
  
  const marketContext = analyzeMarketContext(candles);
  const { indicators, signals } = marketContext;
  
  // Simple rule-based suggestion
  const currentPrice = indicators.currentPrice;
  const atr = indicators.atr14;
  
  // Entry points based on support levels and EMAs
  const E1 = Math.min(indicators.ema21, indicators.pivotPoints.s1);
  const E2 = Math.min(indicators.ema50, indicators.pivotPoints.s2);
  const E3 = indicators.pivotPoints.s3;
  
  // Take profits based on resistance and Fibonacci
  const TP1 = Math.max(indicators.pivotPoints.r1, indicators.ema9);
  const TP2 = indicators.pivotPoints.r2;
  const TP3 = indicators.pivotPoints.r3;
  
  // Stop loss based on ATR and pivot
  const stop = currentPrice - (atr * 1.5);
  
  // Calculate Risk:Reward
  const avgEntry = (E1 + E2 + E3) / 3;
  const risk = avgEntry - stop;
  const RR1 = (TP1 - avgEntry) / risk;
  const RR2 = (TP2 - avgEntry) / risk;
  const RR3 = (TP3 - avgEntry) / risk;
  
  // Confidence based on confluences and quality
  let confidence = 50;
  // Mapear qualidade (aceitar português e inglês)
  const quality = marketContext.quality.toLowerCase();
  
  if (quality === 'excellent' || quality === 'excelente') confidence = 85;
  else if (quality === 'good' || quality === 'boa') confidence = 70;
  else if (quality === 'fair' || quality === 'razoável') confidence = 55;
  else if (quality === 'poor' || quality === 'ruim') confidence = 40;
  
  const rationale = `
⚠️ FALLBACK LOCAL (Backend indisponível)

Tendência: ${indicators.trend.toUpperCase()} (${indicators.trendStrength.toFixed(0)}%)
Volatilidade: ${indicators.volatility.toUpperCase()}

Sinais Bullish: ${signals.bullish.length}
${signals.bullish.map(s => `• ${s}`).join('\n')}

Sinais Bearish: ${signals.bearish.length}
${signals.bearish.map(s => `• ${s}`).join('\n')}

RSI: ${indicators.rsi14.toFixed(2)}
MACD: ${indicators.macd.histogram > 0 ? 'Positivo' : 'Negativo'}

Avisos:
${marketContext.warnings.map(w => `${w}`).join('\n')}
  `.trim();
  
  return {
    ok: true,
    source: 'rules-fallback',
    baseline: {
      lastClose: currentPrice,
      ema50: indicators.ema50,
      ema200: indicators.ema200,
      atr14: indicators.atr14,
      slopePct: indicators.priceChangePercent,
      trend: (indicators.trend === 'bullish' || indicators.trend === 'alta') ? 'up' : (indicators.trend === 'bearish' || indicators.trend === 'baixa') ? 'down' : 'flat',
    },
    suggestion: {
      E1,
      E2,
      E3,
      TP1,
      TP2,
      TP3,
      stop,
      RR1,
      RR2,
      RR3,
      confidence,
      rationale,
      trend: (indicators.trend === 'bullish' || indicators.trend === 'alta') ? 'up' : (indicators.trend === 'bearish' || indicators.trend === 'baixa') ? 'down' : 'flat',
    },
  };
};

// =====================================================
// NEW: Analyze with automatic fallback
// =====================================================

export const analyzeWithFallback = async (
  symbol: string,
  tf: string,
  candles: Candle[],
  split: [number, number, number] = [25, 50, 25]
): Promise<AnalyzeResponse> => {
  try {
    // Try backend first
    return await analyzeWithRetry(symbol, tf, candles, split, 1);
  } catch (error) {
    console.warn('Backend failed, using local fallback');
    // If backend fails, use local analysis
    return generateLocalFallback(symbol, tf, candles, split);
  }
};

// =====================================================
// EXPORT MARKET CONTEXT FOR UI
// =====================================================

export const getMarketContext = (candles: Candle[]): MarketContext => {
  return analyzeMarketContext(candles);
};

export default api;