import axios from 'axios';
import { Candle, TradePlan, AnalyzeResponse } from '../types';

const BACKEND_URL = 'https://kelisson-trading-ia-backend.onrender.com';

const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface AnalyzeRequest {
  symbol: string;
  tf: string;
  candles?: Candle[];
  context: {
    allocPct: number;
    riskPct: number;
    split: [number, number, number];
  };
  account_id: string;
}

// Health check
export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await api.get('/');
    return response.data?.ok === true;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
};

// Analyze trading plan
export const analyzeTradePlan = async (
  symbol: string,
  tf: string,
  candles: Candle[],
  split: [number, number, number] = [25, 50, 25]
): Promise<AnalyzeResponse> => {
  try {
    const payload: AnalyzeRequest = {
      symbol,
      tf,
      candles,
      context: {
        allocPct: 1,
        riskPct: 1,
        split,
      },
      account_id: 'kelisson',
    };

    const response = await api.post<AnalyzeResponse>('/analyze', payload);
    
    if (!response.data || !response.data.ok) {
      throw new Error('Invalid response from backend');
    }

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
        'Falha ao analisar. Usando fallback local.'
      );
    }
    
    throw error;
  }
};

// Retry wrapper for flaky backend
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
      return await analyzeTradePlan(symbol, tf, candles, split);
    } catch (error) {
      lastError = error as Error;
      
      if (i < maxRetries) {
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
      }
    }
  }
  
  throw lastError || new Error('Analysis failed after retries');
};

export default api;