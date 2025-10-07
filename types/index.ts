// Candle data
export interface Candle {
  time: number; // Unix timestamp
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Trading plan from backend
export interface TradePlan {
  E1: number;
  E2: number;
  E3: number;
  stop: number;
  TP1: number;
  TP2: number;
  TP3: number;
  RR1: number;
  RR2: number;
  RR3: number;
  confidence: number;
  rationale: string;
  trend?: 'up' | 'down' | 'flat';
}

// Order types
export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'ENTRY-LIMIT' | 'TAKE-PROFIT' | 'STOP' | 'CANCEL' | 'AMEND';
export type OrderStatus = 'placed' | 'executed' | 'canceled' | 'amended';
export type EntryKind = 'E1' | 'E2' | 'E3';
export type TPKind = 'TP1' | 'TP2' | 'TP3';
export type OrderKind = EntryKind | TPKind | 'STOP';

// Order/Trade structure
export interface Order {
  id: string;
  parentId?: string;
  kind: OrderKind;
  symbol: string;
  tf: string;
  side: OrderSide;
  type: OrderType;
  price: number;
  qtyUsdt?: number;
  qtyCrypto?: number;
  status: OrderStatus;
  ts: number; // timestamp
  triggerDir?: 'up' | 'down' | 'touch';
  triggerMode?: 'cross' | 'touch';
  note?: string;
}

// Firebase trade record
export interface TradeRecord {
  uid: string;
  symbol: string;
  tf: string;
  type: OrderType;
  side: OrderSide;
  price: number;
  qty_usdt: number;
  qty_crypto: number;
  status: OrderStatus;
  ts: number;
  parentId?: string;
  entryKind?: EntryKind;
  tpKind?: TPKind;
  old_price?: number;
  new_price?: number;
}

// Aggregated order for history display
export interface AggregatedOrder {
  parentId: string | null;
  legacy: boolean;
  symbol: string;
  tf: string;
  side: OrderSide;
  placedTs: number | null;
  placedPrice: number | null;
  qty_usdt: number;
  status: 'Armado' | 'Executado' | 'Cancelado';
  executedTs: number | null;
  execPrice: number | null;
  qty_crypto: number;
  lastEventTs: number;
}

// P&L calculation
export interface PnLStats {
  totalTrades: number;
  realizedUSDT: number;
  realizedBRL: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  largestWin: number;
  largestLoss: number;
}

// Baseline data from backend
export interface Baseline {
  lastClose: number;
  ema50: number;
  ema200: number;
  atr14: number;
  slopePct: number;
  trend: 'up' | 'down' | 'flat';
}

// Backend response
export interface AnalyzeResponse {
  ok: boolean;
  source: 'gpt-4o-mini' | 'rules-fallback';
  baseline: Baseline;
  suggestion: TradePlan;
}

// Timeframes
export type Timeframe = '5m' | '15m' | '30m' | '1h' | '4h' | 'D' | 'W';

export const TIMEFRAMES: Timeframe[] = ['5m', '15m', '30m', '1h', '4h', 'D', 'W'];

export const TF_TO_BINANCE: Record<Timeframe, string> = {
  '5m': '5m',
  '15m': '15m',
  '30m': '30m',
  '1h': '1h',
  '4h': '4h',
  'D': '1d',
  'W': '1w',
};

// Symbol config
export interface SymbolConfig {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  pricePrecision: number;
  quantityPrecision: number;
}

export const DEFAULT_SYMBOLS: SymbolConfig[] = [
  {
    symbol: 'ETHUSDT',
    baseAsset: 'ETH',
    quoteAsset: 'USDT',
    pricePrecision: 2,
    quantityPrecision: 6,
  },
  {
    symbol: 'BTCUSDT',
    baseAsset: 'BTC',
    quoteAsset: 'USDT',
    pricePrecision: 2,
    quantityPrecision: 8,
  },
];