import { Candle } from '../types';

// =====================================================
// INTERFACES
// =====================================================

export interface TechnicalIndicators {
  // Indicadores de Tendência
  ema9: number;
  ema21: number;
  ema50: number;
  ema200: number;
  
  // Indicadores de Momentum
  rsi14: number;
  rsi21: number;
  macd: {
    macd: number;
    signal: number;
    histogram: number;
  };
  
  // Indicadores de Volatilidade
  bollingerBands: {
    upper: number;
    middle: number;
    lower: number;
    bandwidth: number;
    percentB: number;
  };
  atr14: number;
  
  // Volume
  volumeMA: number;
  volumeRatio: number;

  // Novos Indicadores
  stochasticRSI: number;
  adx: number;
  obv: number;
  williamsR: number;
  cci: number;
  
  // Price Action
  currentPrice: number;
  priceChange24h: number;
  priceChangePercent: number;
  
  // Suporte e Resistência
  pivotPoints: {
    pivot: number;
    r1: number;
    r2: number;
    r3: number;
    s1: number;
    s2: number;
    s3: number;
  };
  
  // Estrutura de Mercado
  trend: 'alta' | 'baixa' | 'lateral';
  trendStrength: number; // 0-100
  volatility: 'baixa' | 'média' | 'alta';
  
  // Avançado
  fibonacci?: {
    level_0: number;
    level_236: number;
    level_382: number;
    level_500: number;
    level_618: number;
    level_786: number;
    level_1000: number;
  };
}

export interface MarketContext {
  indicators: TechnicalIndicators;
  signals: TradingSignals;
  confluences: number;
  quality: 'excelente' | 'boa' | 'razoável' | 'ruim';
  warnings: string[];
}

export interface TradingSignals {
  bullish: string[];
  bearish: string[];
  neutral: string[];
}

// =====================================================
// FUNÇÕES AUXILIARES
// =====================================================

function calculateSMA(data: number[], period: number): number {
  if (data.length < period) return data[data.length - 1] || 0;
  const slice = data.slice(-period);
  return slice.reduce((sum, val) => sum + val, 0) / period;
}

function calculateEMA(data: number[], period: number): number {
  if (data.length === 0) return 0;
  if (data.length < period) return calculateSMA(data, data.length);
  
  const multiplier = 2 / (period + 1);
  let ema = calculateSMA(data.slice(0, period), period);
  
  for (let i = period; i < data.length; i++) {
    ema = (data[i] - ema) * multiplier + ema;
  }
  
  return ema;
}

function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50;
  
  const changes: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }
  
  const recentChanges = changes.slice(-period);
  const gains = recentChanges.filter(c => c > 0);
  const losses = recentChanges.filter(c => c < 0).map(Math.abs);
  
  const avgGain = gains.length > 0 ? gains.reduce((a, b) => a + b, 0) / period : 0;
  const avgLoss = losses.length > 0 ? losses.reduce((a, b) => a + b, 0) / period : 0;
  
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function calculateMACD(prices: number[]): { macd: number; signal: number; histogram: number } {
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  const macd = ema12 - ema26;
  
  const macdValues: number[] = [];
  for (let i = 26; i <= prices.length; i++) {
    const slice = prices.slice(0, i);
    const e12 = calculateEMA(slice, 12);
    const e26 = calculateEMA(slice, 26);
    macdValues.push(e12 - e26);
  }
  
  const signal = calculateEMA(macdValues, 9);
  const histogram = macd - signal;
  
  return { macd, signal, histogram };
}

function calculateBollingerBands(prices: number[], period: number = 20, stdDev: number = 2) {
  const middle = calculateSMA(prices, period);
  const slice = prices.slice(-period);
  
  const squaredDiffs = slice.map(price => Math.pow(price - middle, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / period;
  const std = Math.sqrt(variance);
  
  const upper = middle + (std * stdDev);
  const lower = middle - (std * stdDev);
  const bandwidth = ((upper - lower) / middle) * 100;
  
  const currentPrice = prices[prices.length - 1];
  const percentB = (currentPrice - lower) / (upper - lower);
  
  return { upper, middle, lower, bandwidth, percentB };
}

function calculateATR(candles: Candle[], period: number = 14): number {
  if (candles.length < 2) return 0;
  
  const trueRanges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;
    
    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trueRanges.push(tr);
  }
  
  return calculateSMA(trueRanges, period);
}

function calculatePivotPoints(candle: Candle) {
  const pivot = (candle.high + candle.low + candle.close) / 3;
  
  return {
    pivot,
    r1: (2 * pivot) - candle.low,
    r2: pivot + (candle.high - candle.low),
    r3: candle.high + 2 * (pivot - candle.low),
    s1: (2 * pivot) - candle.high,
    s2: pivot - (candle.high - candle.low),
    s3: candle.low - 2 * (candle.high - pivot),
  };
}

function calculateFibonacci(candles: Candle[]): TechnicalIndicators['fibonacci'] {
  if (candles.length < 20) return undefined;
  
  const recentCandles = candles.slice(-50);
  const high = Math.max(...recentCandles.map(c => c.high));
  const low = Math.min(...recentCandles.map(c => c.low));
  const diff = high - low;
  
  return {
    level_0: high,
    level_236: high - (diff * 0.236),
    level_382: high - (diff * 0.382),
    level_500: high - (diff * 0.500),
    level_618: high - (diff * 0.618),
    level_786: high - (diff * 0.786),
    level_1000: low,
  };
}

function detectTrend(ema9: number, ema21: number, ema50: number, ema200: number): {
  trend: 'alta' | 'baixa' | 'lateral';
  strength: number;
} {
  let bullishSignals = 0;
  let bearishSignals = 0;
  
  if (ema9 > ema21) bullishSignals++;
  else bearishSignals++;
  
  if (ema21 > ema50) bullishSignals++;
  else bearishSignals++;
  
  if (ema50 > ema200) bullishSignals++;
  else bearishSignals++;
  
  const ema9Distance = ((ema9 - ema21) / ema21) * 100;
  if (Math.abs(ema9Distance) > 1) {
    if (ema9Distance > 0) bullishSignals++;
    else bearishSignals++;
  }
  
  const totalSignals = bullishSignals + bearishSignals;
  const strength = Math.max(bullishSignals, bearishSignals) / totalSignals * 100;
  
  if (bullishSignals > bearishSignals + 1) return { trend: 'alta', strength };
  if (bearishSignals > bullishSignals + 1) return { trend: 'baixa', strength };
  return { trend: 'lateral', strength: 50 };
}

function detectVolatility(atr: number, currentPrice: number): 'baixa' | 'média' | 'alta' {
  const atrPercent = (atr / currentPrice) * 100;
  
  if (atrPercent < 1.5) return 'baixa';
  if (atrPercent < 3) return 'média';
  return 'alta';
}

// =====================================================
// FUNÇÃO PRINCIPAL DE ANÁLISE
// =====================================================

export function analyzeTechnicals(candles: Candle[]): TechnicalIndicators {
  if (candles.length < 50) {
    throw new Error('Dados insuficientes: necessário pelo menos 50 candles para análise precisa');
  }
  
  const closes = candles.map(c => c.close);
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const volumes = candles.map(c => c.volume);
  
  const currentPrice = closes[closes.length - 1];
  const price24hAgo = closes[Math.max(0, closes.length - 24)];
  
  const ema9 = calculateEMA(closes, 9);
  const ema21 = calculateEMA(closes, 21);
  const ema50 = calculateEMA(closes, 50);
  const ema200 = calculateEMA(closes, 200);
  
  const rsi14 = calculateRSI(closes, 14);
  const rsi21 = calculateRSI(closes, 21);
  
  const macd = calculateMACD(closes);
  
  const bollingerBands = calculateBollingerBands(closes);
  
  const atr14 = calculateATR(candles);
  
  const volumeMA = calculateSMA(volumes, 20);
  const currentVolume = volumes[volumes.length - 1];
  const volumeRatio = currentVolume / volumeMA;

  // =====================================================
  // NOVOS INDICADORES
  // =====================================================

  // Stochastic RSI
const stochasticRSI = calculateStochasticRSI(closes, 14);

// ADX (Average Directional Index) - Força da tendência
const adx = calculateADX(candles, 14);

// OBV (On-Balance Volume)
const obv = calculateOBV(candles);

// Williams %R
const williamsR = calculateWilliamsR(candles, 14);

// CCI (Commodity Channel Index)
const cci = calculateCCI(candles, 20);
  
  const lastCandle = candles[candles.length - 1];
  const pivotPoints = calculatePivotPoints(lastCandle);
  
  const fibonacci = calculateFibonacci(candles);
  
  const { trend, strength } = detectTrend(ema9, ema21, ema50, ema200);
  
  const volatility = detectVolatility(atr14, currentPrice);
  
  return {
    ema9,
    ema21,
    ema50,
    ema200,
    rsi14,
    rsi21,
    macd,
    bollingerBands,
    atr14,
    volumeMA,
    volumeRatio,
    // Novos Indicadores
    stochasticRSI,
    adx,
    obv,
    williamsR,
    cci,

    currentPrice,
    priceChange24h: currentPrice - price24hAgo,
    priceChangePercent: ((currentPrice - price24hAgo) / price24hAgo) * 100,
    pivotPoints,
    trend,
    trendStrength: strength,
    volatility,
    fibonacci,
  };
}

// =====================================================
// DETECÇÃO DE SINAIS
// =====================================================

export function detectTradingSignals(indicators: TechnicalIndicators): TradingSignals {
  const bullish: string[] = [];
  const bearish: string[] = [];
  const neutral: string[] = [];
  
  // Sinais RSI
  if (indicators.rsi14 < 30) bullish.push('RSI sobrevendido (<30)');
  if (indicators.rsi14 > 70) bearish.push('RSI sobrecomprado (>70)');
  if (indicators.rsi14 >= 30 && indicators.rsi14 <= 70) neutral.push('RSI neutro');
  
  // Sinais MACD
  if (indicators.macd.histogram > 0 && indicators.macd.macd > indicators.macd.signal) {
    bullish.push('MACD cruzamento de alta');
  }
  if (indicators.macd.histogram < 0 && indicators.macd.macd < indicators.macd.signal) {
    bearish.push('MACD cruzamento de baixa');
  }
  
  // Bollinger Bands
  if (indicators.bollingerBands.percentB < 0.2) bullish.push('Preço próximo da banda inferior');
  if (indicators.bollingerBands.percentB > 0.8) bearish.push('Preço próximo da banda superior');
  
  // Alinhamento de EMAs
  if (indicators.ema9 > indicators.ema21 && indicators.ema21 > indicators.ema50) {
    bullish.push('Alinhamento de alta nas EMAs');
  }
  if (indicators.ema9 < indicators.ema21 && indicators.ema21 < indicators.ema50) {
    bearish.push('Alinhamento de baixa nas EMAs');
  }
  
  // Preço vs EMA200
  if (indicators.currentPrice > indicators.ema200) {
    bullish.push('Preço acima da EMA200 (tendência de alta)');
  } else {
    bearish.push('Preço abaixo da EMA200 (tendência de baixa)');
  }
  
  // Volume
  if (indicators.volumeRatio > 1.5) {
    bullish.push('Volume alto (1.5x a média)');
  } else if (indicators.volumeRatio < 0.5) {
    neutral.push('Volume baixo');
  }
  
  // Volatilidade
  if (indicators.volatility === 'alta') {
    neutral.push('Alta volatilidade - cautela recomendada');
  }
  
  return { bullish, bearish, neutral };
}

// =====================================================
// CONTEXTO DE MERCADO E AVALIAÇÃO DE QUALIDADE
// =====================================================

export function analyzeMarketContext(candles: Candle[]): MarketContext {
  const indicators = analyzeTechnicals(candles);
  const signals = detectTradingSignals(indicators);
  
  const bullishCount = signals.bullish.length;
  const bearishCount = signals.bearish.length;
  const totalSignals = bullishCount + bearishCount;
  
  const confluences = Math.max(bullishCount, bearishCount);
  
  let quality: MarketContext['quality'];
  if (confluences >= 5 && totalSignals >= 6) quality = 'excelente';
  else if (confluences >= 3 && totalSignals >= 4) quality = 'boa';
  else if (confluences >= 2) quality = 'razoável';
  else quality = 'ruim';
  
  const warnings: string[] = [];
  
  if (indicators.volatility === 'alta') {
    warnings.push('⚠️ Alta volatilidade detectada - stops mais largos recomendados');
  }
  
  if (indicators.volumeRatio < 0.5) {
    warnings.push('⚠️ Volume baixo - aguarde confirmação');
  }
  
  if (indicators.trend === 'lateral' && indicators.trendStrength < 60) {
    warnings.push('⚠️ Tendência fraca - condições irregulares de mercado');
  }
  
  if (Math.abs(indicators.rsi14 - 50) < 10) {
    warnings.push('⚠️ RSI neutro - sem momentum claro');
  }
  
  if (totalSignals < 3) {
    warnings.push('⚠️ Poucos sinais técnicos - setup de baixa confiança');
  }
  
  if (bullishCount > 0 && bearishCount > 0 && Math.abs(bullishCount - bearishCount) <= 1) {
    warnings.push('⚠️ Sinais conflitantes - evite operar');
  }
  
  return {
    indicators,
    signals,
    confluences,
    quality,
    warnings,
  };
}

// =====================================================
// UTILIDADE: Formatar para Backend
// =====================================================

export function formatForBackend(context: MarketContext) {
  return {
    technicalIndicators: {
      trend: context.indicators.trend,
      trendStrength: context.indicators.trendStrength,
      rsi14: context.indicators.rsi14,
      rsi21: context.indicators.rsi21,
      macd: context.indicators.macd,
      ema9: context.indicators.ema9,
      ema21: context.indicators.ema21,
      ema50: context.indicators.ema50,
      ema200: context.indicators.ema200,
      bollingerBands: context.indicators.bollingerBands,
      atr14: context.indicators.atr14,
      volatility: context.indicators.volatility,
      volumeRatio: context.indicators.volumeRatio,
      pivotPoints: context.indicators.pivotPoints,
      fibonacci: context.indicators.fibonacci,
    },
    signals: context.signals,
    quality: context.quality,
    confluences: context.confluences,
    warnings: context.warnings,
  };
}
// =====================================================
// FUNÇÕES AUXILIARES - NOVOS INDICADORES
// =====================================================

function calculateStochasticRSI(closes: number[], period: number = 14): number {
  if (closes.length < period + 1) return 50;
  
  const rsiValues: number[] = [];
  for (let i = period; i < closes.length; i++) {
    const slice = closes.slice(i - period, i + 1);
    rsiValues.push(calculateRSI(slice, period));
  }
  
  const recentRSI = rsiValues.slice(-period);
  const minRSI = Math.min(...recentRSI);
  const maxRSI = Math.max(...recentRSI);
  const currentRSI = rsiValues[rsiValues.length - 1];
  
  if (maxRSI === minRSI) return 50;
  return ((currentRSI - minRSI) / (maxRSI - minRSI)) * 100;
}

function calculateADX(candles: Candle[], period: number = 14): number {
  if (candles.length < period + 1) return 0;
  
  const recent = candles.slice(-period - 1);
  let plusDM = 0, minusDM = 0, tr = 0;
  
  for (let i = 1; i < recent.length; i++) {
    const high = recent[i].high;
    const low = recent[i].low;
    const prevHigh = recent[i - 1].high;
    const prevLow = recent[i - 1].low;
    const prevClose = recent[i - 1].close;
    
    const highDiff = high - prevHigh;
    const lowDiff = prevLow - low;
    
    plusDM += (highDiff > lowDiff && highDiff > 0) ? highDiff : 0;
    minusDM += (lowDiff > highDiff && lowDiff > 0) ? lowDiff : 0;
    
    const trueRange = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    tr += trueRange;
  }
  
  if (tr === 0) return 0;
  
  const plusDI = (plusDM / tr) * 100;
  const minusDI = (minusDM / tr) * 100;
  const dx = Math.abs(plusDI - minusDI) / (plusDI + minusDI) * 100;
  
  return dx;
}

function calculateOBV(candles: Candle[]): number {
  if (candles.length < 2) return 0;
  
  let obv = 0;
  for (let i = 1; i < candles.length; i++) {
    if (candles[i].close > candles[i - 1].close) {
      obv += candles[i].volume;
    } else if (candles[i].close < candles[i - 1].close) {
      obv -= candles[i].volume;
    }
  }
  
  return obv;
}

function calculateWilliamsR(candles: Candle[], period: number = 14): number {
  if (candles.length < period) return -50;
  
  const recent = candles.slice(-period);
  const high = Math.max(...recent.map(c => c.high));
  const low = Math.min(...recent.map(c => c.low));
  const close = recent[recent.length - 1].close;
  
  if (high === low) return -50;
  return ((high - close) / (high - low)) * -100;
}

function calculateCCI(candles: Candle[], period: number = 20): number {
  if (candles.length < period) return 0;
  
  const recent = candles.slice(-period);
  const typicalPrices = recent.map(c => (c.high + c.low + c.close) / 3);
  const sma = typicalPrices.reduce((a, b) => a + b, 0) / period;
  
  const meanDeviation = typicalPrices.reduce((sum, tp) => sum + Math.abs(tp - sma), 0) / period;
  
  if (meanDeviation === 0) return 0;
  
  const currentTP = typicalPrices[typicalPrices.length - 1];
  return (currentTP - sma) / (0.015 * meanDeviation);
}