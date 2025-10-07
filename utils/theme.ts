// Design tokens baseado em Binance/Bybit
export const theme = {
  colors: {
    // Backgrounds
    bg: '#0B0E11',
    surface: '#0E1116',
    elevated: '#12171D',
    
    // Text
    text: '#EAECEF',
    textMuted: '#9DA3AE',
    textDim: '#6B7280',
    
    // Borders
    border: '#1E2329',
    borderActive: '#2A3139',
    
    // Brand
    accent: '#F0B90B',
    accentDark: '#D19E09',
    
    // Status
    success: '#22C55E',
    danger: '#F6465D',
    warning: '#F59E0B',
    info: '#3B82F6',
    
    // Chart
    candleUp: '#22C55E',
    candleDown: '#EF4444',
    
    // Specific
    pill: '#0C1118',
    inputBg: '#0B1016',
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
  
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    pill: 999,
  },
  
  fontSize: {
    xs: 11,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
  },
  
  fontWeight: {
    normal: '400',
    medium: '600',
    bold: '700',
  },
  
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 4,
    },
  },
};

export const layout = {
  screenPadding: theme.spacing.md,
  cardGap: theme.spacing.md,
  maxWidth: 920,
};

// Formatters
export const formatCurrency = (value: number, decimals: number = 2): string => {
  return value.toFixed(decimals);
};

export const formatPercent = (value: number): string => {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
};

export const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatUSDT = (value: number): string => {
  return `${formatCurrency(value)} USDT`;
};

export const formatBRL = (value: number, usdtRate: number): string => {
  const brl = value * usdtRate;
  return `R$ ${formatCurrency(brl, 2)}`;
};

// Type exports
export type Theme = typeof theme;
export type ThemeColors = typeof theme.colors;