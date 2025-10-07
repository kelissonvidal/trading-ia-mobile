import axios from 'axios';
import { Candle, TF_TO_BINANCE, Timeframe } from '../types';

const BINANCE_BASE = 'https://api.binance.com';

const binanceApi = axios.create({
  baseURL: BINANCE_BASE,
  timeout: 10000,
});

// Fetch klines (candles)
export const fetchKlines = async (
  symbol: string,
  timeframe: Timeframe,
  limit: number = 400
): Promise<Candle[]> => {
  try {
    const interval = TF_TO_BINANCE[timeframe];
    const response = await binanceApi.get('/api/v3/klines', {
      params: {
        symbol,
        interval,
        limit,
      },
    });

    return response.data.map((k: any[]) => ({
      time: Math.floor(k[0] / 1000), // Convert to seconds
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5]),
    }));
  } catch (error) {
    console.error('Error fetching klines:', error);
    throw new Error('Falha ao buscar dados de velas');
  }
};

// Fetch current price
export const fetchCurrentPrice = async (symbol: string): Promise<number> => {
  try {
    const response = await binanceApi.get('/api/v3/ticker/price', {
      params: { symbol },
    });
    return parseFloat(response.data.price);
  } catch (error) {
    console.error('Error fetching price:', error);
    throw new Error('Falha ao buscar preço atual');
  }
};

// Fetch book ticker (bid/ask)
export const fetchBookTicker = async (symbol: string): Promise<{
  bid: number;
  ask: number;
  last: number;
}> => {
  try {
    const response = await binanceApi.get('/api/v3/ticker/bookTicker', {
      params: { symbol },
    });
    
    const bid = parseFloat(response.data.bidPrice);
    const ask = parseFloat(response.data.askPrice);
    
    return {
      bid,
      ask,
      last: (bid + ask) / 2,
    };
  } catch (error) {
    // Fallback to simple price
    const price = await fetchCurrentPrice(symbol);
    return {
      bid: price,
      ask: price,
      last: price,
    };
  }
};

// Fetch USDT/BRL rate
export const fetchUsdtBrlRate = async (): Promise<number> => {
  try {
    const response = await binanceApi.get('/api/v3/ticker/price', {
      params: { symbol: 'USDTBRL' },
    });
    return parseFloat(response.data.price);
  } catch (error) {
    console.error('Error fetching USDT/BRL:', error);
    return 5.5; // Fallback rate
  }
};

// Check if symbol is valid
export const isValidSymbol = async (symbol: string): Promise<boolean> => {
  try {
    await fetchCurrentPrice(symbol);
    return true;
  } catch {
    return false;
  }
};

export default binanceApi;