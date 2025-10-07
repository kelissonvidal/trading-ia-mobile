import { create } from 'zustand';
import { TradePlan } from '../types';

interface TradeState {
  symbol: string;
  timeframe: string;
  plan: TradePlan | null;
  isGenerating: boolean;
  
  setSymbol: (symbol: string) => void;
  setTimeframe: (tf: string) => void;
  setPlan: (plan: TradePlan | null) => void;
  setGenerating: (loading: boolean) => void;
  clearPlan: () => void;
}

export const useTradeStore = create<TradeState>((set) => ({
  symbol: 'ETHUSDT',
  timeframe: '1h',
  plan: null,
  isGenerating: false,
  
  setSymbol: (symbol) => set({ symbol }),
  setTimeframe: (tf) => set({ timeframe: tf }),
  setPlan: (plan) => set({ plan }),
  setGenerating: (loading) => set({ isGenerating: loading }),
  clearPlan: () => set({ plan: null }),
}));