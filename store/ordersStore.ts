import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type OrderStatus = 'armed' | 'executed' | 'canceled';
export type OrderKind = 'E1' | 'E2' | 'E3' | 'TP1' | 'TP2' | 'TP3' | 'STOP';

export interface Order {
  id: string;
  symbol: string;
  timeframe: string;
  kind: OrderKind;
  
  // Preços planejados (IA)
  plannedPrice: number;
  plannedQuantity: number;
  plannedUsdt: number;
  
  // Preços executados (realidade Bybit)
  executedPrice?: number;
  executedQuantity?: number;
  executedUsdt?: number;
  executedFee?: number;
  
  status: OrderStatus;
  createdAt: number;
  executedAt?: number;
  canceledAt?: number;
  
  note?: string;

  // Take Profit e Stop Loss
  tp1?: number;
  tp2?: number;
  tp3?: number;
  stopLoss?: number;
  tpHits?: ('TP1' | 'TP2' | 'TP3')[];
  slHit?: boolean;
}

interface OrdersState {
  orders: Order[];
  
  addOrder: (order: Omit<Order, 'id' | 'createdAt'>) => void;
  updateOrder: (id: string, updates: Partial<Order>) => void;
  executeOrder: (id: string, executedPrice: number, executedQuantity: number, executedFee: number) => void;
  cancelOrder: (id: string) => void;
  cancelAllOrders: () => void;
  
  getOrdersByStatus: (status: OrderStatus) => Order[];
  getOrdersBySymbol: (symbol: string) => Order[];
  
  saveOrders: () => Promise<void>;
  loadOrders: () => Promise<void>;
  clearOrders: () => void;
}

const ORDERS_KEY = '@trading_ia:orders';

export const useOrdersStore = create<OrdersState>((set, get) => ({
  orders: [],
  
  addOrder: (orderData) => {
    const order: Order = {
      ...orderData,
      id: `ord_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
      status: 'armed',
    };
    
    set((state) => ({
      orders: [...state.orders, order],
    }));
    
    get().saveOrders();
  },
  
  updateOrder: (id, updates) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === id ? { ...o, ...updates } : o
      ),
    }));
    get().saveOrders();
  },
  
  executeOrder: (id, executedPrice, executedQuantity, executedFee) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === id
          ? {
              ...o,
              status: 'executed' as OrderStatus,
              executedPrice,
              executedQuantity,
              executedUsdt: executedPrice * executedQuantity,
              executedFee,
              executedAt: Date.now(),
            }
          : o
      ),
    }));
    get().saveOrders();
  },
  
  cancelOrder: (id) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === id
          ? { ...o, status: 'canceled' as OrderStatus, canceledAt: Date.now() }
          : o
      ),
    }));
    get().saveOrders();
  },
  
  cancelAllOrders: () => {
    const now = Date.now();
    set((state) => ({
      orders: state.orders.map((o) =>
        o.status === 'armed'
          ? { ...o, status: 'canceled' as OrderStatus, canceledAt: now }
          : o
      ),
    }));
    get().saveOrders();
  },
  
  getOrdersByStatus: (status) => {
    return get().orders.filter((o) => o.status === status);
  },
  
  getOrdersBySymbol: (symbol) => {
    return get().orders.filter((o) => o.symbol === symbol);
  },
  
  saveOrders: async () => {
    try {
      const state = get();
      await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(state.orders));
    } catch (error) {
      console.error('Error saving orders:', error);
    }
  },
  
  loadOrders: async () => {
    try {
      const data = await AsyncStorage.getItem(ORDERS_KEY);
      if (data) {
        const orders = JSON.parse(data);
        set({ orders });
      }
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  },
  
  clearOrders: () => {
    set({ orders: [] });
    AsyncStorage.removeItem(ORDERS_KEY);
  },
}));