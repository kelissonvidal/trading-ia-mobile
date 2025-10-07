import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface WalletState {
  // Saldos
  usdtFree: number;
  usdtInOperation: number;
  ethFree: number;
  ethInOperation: number;
  
  // Configurações
  allocationPercent: number;
  entrySplit: [number, number, number];
  tpSplit: [number, number, number];
  feePercent: number;
  
  // Estados das ordens
  tpsArmed: boolean;
  stopArmed: boolean;
  execAtLevel: boolean;
  
  // Actions
  setUsdtFree: (value: number) => void;
  setUsdtInOperation: (value: number) => void;
  setEthFree: (value: number) => void;
  setEthInOperation: (value: number) => void;
  setAllocationPercent: (value: number) => void;
  setEntrySplit: (split: [number, number, number]) => void;
  setTpSplit: (split: [number, number, number]) => void;
  setFeePercent: (value: number) => void;
  toggleTps: () => void;
  toggleStop: () => void;
  toggleExecAtLevel: () => void;
  
  // Operações
  reserveUSDT: (amount: number) => void;
  releaseUSDT: (amount: number) => void;
  reserveETH: (amount: number) => void;
  releaseETH: (amount: number) => void;
  consumeETH: (amount: number) => void;
  
  // Persistência
  saveWallet: () => Promise<void>;
  loadWallet: () => Promise<void>;
  resetWallet: () => void;
}

const WALLET_KEY = '@trading_ia:wallet';

const initialState = {
  usdtFree: 1000,
  usdtInOperation: 0,
  ethFree: 0,
  ethInOperation: 0,
  allocationPercent: 100,
  entrySplit: [25, 50, 25] as [number, number, number],
  tpSplit: [40, 40, 20] as [number, number, number],
  feePercent: 0.1,
  tpsArmed: false,
  stopArmed: false,
  execAtLevel: false,
};

export const useWalletStore = create<WalletState>((set, get) => ({
  ...initialState,
  
  setUsdtFree: (value) => set({ usdtFree: value }),
  setUsdtInOperation: (value) => set({ usdtInOperation: value }),
  setEthFree: (value) => set({ ethFree: value }),
  setEthInOperation: (value) => set({ ethInOperation: value }),
  setAllocationPercent: (value) => set({ allocationPercent: value }),
  setEntrySplit: (split) => set({ entrySplit: split }),
  setTpSplit: (split) => set({ tpSplit: split }),
  setFeePercent: (value) => set({ feePercent: value }),
  
  toggleTps: () => set((state) => ({ tpsArmed: !state.tpsArmed })),
  toggleStop: () => set((state) => ({ stopArmed: !state.stopArmed })),
  toggleExecAtLevel: () => set((state) => ({ execAtLevel: !state.execAtLevel })),
  
  reserveUSDT: (amount) => set((state) => ({
    usdtFree: Math.max(0, state.usdtFree - amount),
    usdtInOperation: state.usdtInOperation + amount,
  })),
  
  releaseUSDT: (amount) => set((state) => ({
    usdtFree: state.usdtFree + amount,
    usdtInOperation: Math.max(0, state.usdtInOperation - amount),
  })),
  
  reserveETH: (amount) => set((state) => ({
    ethFree: Math.max(0, state.ethFree - amount),
    ethInOperation: state.ethInOperation + amount,
  })),
  
  releaseETH: (amount) => set((state) => ({
    ethFree: state.ethFree + amount,
    ethInOperation: Math.max(0, state.ethInOperation - amount),
  })),
  
  consumeETH: (amount) => set((state) => ({
    ethInOperation: Math.max(0, state.ethInOperation - amount),
  })),
  
  saveWallet: async () => {
    const state = get();
    const data = {
      usdtFree: state.usdtFree,
      usdtInOperation: state.usdtInOperation,
      ethFree: state.ethFree,
      ethInOperation: state.ethInOperation,
      allocationPercent: state.allocationPercent,
      entrySplit: state.entrySplit,
      tpSplit: state.tpSplit,
      feePercent: state.feePercent,
      tpsArmed: state.tpsArmed,
      stopArmed: state.stopArmed,
      execAtLevel: state.execAtLevel,
    };
    await AsyncStorage.setItem(WALLET_KEY, JSON.stringify(data));
  },
  
  loadWallet: async () => {
    try {
      const data = await AsyncStorage.getItem(WALLET_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        set(parsed);
      }
    } catch (error) {
      console.error('Error loading wallet:', error);
    }
  },
  
  resetWallet: () => set(initialState),
}));

// Helpers
export const getTotalUSDT = (state: WalletState) => 
  state.usdtFree + state.usdtInOperation;

export const getAllocatedAmount = (state: WalletState) => {
  const total = getTotalUSDT(state);
  return (total * state.allocationPercent) / 100;
};

export const getEntrySplitAmounts = (state: WalletState): [number, number, number] => {
  const allocated = getAllocatedAmount(state);
  const sum = state.entrySplit.reduce((a, b) => a + b, 0) || 100;
  return [
    (allocated * state.entrySplit[0]) / sum,
    (allocated * state.entrySplit[1]) / sum,
    (allocated * state.entrySplit[2]) / sum,
  ];
};