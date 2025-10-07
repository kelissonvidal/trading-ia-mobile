import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { theme } from '../../utils/theme';
import { useOrdersStore } from '../../store/ordersStore';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Alert, Modal } from 'react-native';

type FilterPeriod = 'today' | 'week' | 'month' | 'custom' | 'all';

export default function DashboardScreen() {
  const orders = useOrdersStore();
  const [filter, setFilter] = useState<FilterPeriod>('all');
  const [symbolFilter, setSymbolFilter] = useState<string>('all');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customStartDate, setCustomStartDate] = useState<Date>(new Date());
  const [customEndDate, setCustomEndDate] = useState<Date>(new Date());
  const [isSelectingStartDate, setIsSelectingStartDate] = useState(true);

  // Filtrar ordens por período
  const filteredOrders = useMemo(() => {
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;
  
  return orders.orders.filter(order => {
    // Filtro por período
    let passesDateFilter = true;
    if (filter === 'today') {
      passesDateFilter = now - order.createdAt < oneDayMs;
    } else if (filter === 'week') {
      passesDateFilter = now - order.createdAt < 7 * oneDayMs;
    } else if (filter === 'month') {
      passesDateFilter = now - order.createdAt < 30 * oneDayMs;
    } else if (filter === 'custom') {
      const startMs = customStartDate.setHours(0, 0, 0, 0);
      const endMs = customEndDate.setHours(23, 59, 59, 999);
      passesDateFilter = order.createdAt >= startMs && order.createdAt <= endMs;
    }
    
    // Filtro por símbolo
    const passesSymbolFilter = symbolFilter === 'all' || order.symbol === symbolFilter;
    
    return passesDateFilter && passesSymbolFilter;
  });
}, [orders.orders, filter, symbolFilter, customStartDate, customEndDate]);

  // Calcular métricas
  const metrics = useMemo(() => {
    const executedOrders = filteredOrders.filter(o => o.status === 'executed');
    
    const totalProfit = executedOrders.reduce((sum, o) => sum + (o.totalProfit || 0), 0);
    const profitableCount = executedOrders.filter(o => (o.totalProfit || 0) > 0).length;
    const lossCount = executedOrders.filter(o => (o.totalProfit || 0) < 0).length;
    const winRate = executedOrders.length > 0 
      ? (profitableCount / executedOrders.length) * 100 
      : 0;
    
    const avgProfit = executedOrders.length > 0 
      ? totalProfit / executedOrders.length 
      : 0;

    const bestTrade = executedOrders.reduce((best, order) => {
      const profit = order.totalProfit || 0;
      return profit > (best?.totalProfit || 0) ? order : best;
    }, executedOrders[0]);

    const worstTrade = executedOrders.reduce((worst, order) => {
      const profit = order.totalProfit || 0;
      return profit < (worst?.totalProfit || 0) ? order : worst;
    }, executedOrders[0]);

    return {
      totalProfit,
      totalTrades: filteredOrders.length,
      executedTrades: executedOrders.length,
      profitableCount,
      lossCount,
      winRate,
      avgProfit,
      bestTrade,
      worstTrade,
    };
  }, [filteredOrders]);

  return (
    <>
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dashboard</Text>
      </View>

      {/* Filtros */}
<ScrollView 
  horizontal 
  showsHorizontalScrollIndicator={false}
  style={styles.filters}
  contentContainerStyle={{ gap: 10 }}
>
  {(['today', 'week', 'month', 'custom', 'all'] as FilterPeriod[]).map((period) => (
    <TouchableOpacity
      key={period}
      style={[styles.filterBtn, filter === period && styles.filterBtnActive]}
      onPress={() => {
        if (period === 'custom') {
          setShowDatePicker(true);
          setIsSelectingStartDate(true);
        }
        setFilter(period);
      }}
    >
      <Text style={[styles.filterText, filter === period && styles.filterTextActive]}>
        {period === 'today' ? 'Hoje' : 
         period === 'week' ? 'Semana' : 
         period === 'month' ? 'Mês' :
         period === 'custom' ? 'Customizado' : 'Tudo'}
      </Text>
    </TouchableOpacity>
  ))}
</ScrollView>

      {/* Filtro por Moeda */}
<View style={styles.filters}>
  <Text style={styles.filterTitle}>Moeda:</Text>
  {(['all', 'ETHUSDT', 'BTCUSDT'] as const).map((symbol) => (
    <TouchableOpacity
      key={symbol}
      style={[styles.filterBtn, symbolFilter === symbol && styles.filterBtnActive]}
      onPress={() => setSymbolFilter(symbol)}
    >
      <Text style={[styles.filterText, symbolFilter === symbol && styles.filterTextActive]}>
        {symbol === 'all' ? 'Todas' : symbol.replace('USDT', '')}
      </Text>
    </TouchableOpacity>
  ))}
</View>

      {/* Lucro Total */}
      <View style={styles.profitCard}>
        <Text style={styles.profitLabel}>Lucro/Perda Total</Text>
        <Text style={[
          styles.profitValue,
          metrics.totalProfit >= 0 ? styles.positive : styles.negative
        ]}>
          {metrics.totalProfit >= 0 ? '+' : ''}${metrics.totalProfit.toFixed(2)}
        </Text>
      </View>

      {/* Estatísticas */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{metrics.executedTrades}</Text>
          <Text style={styles.statLabel}>Trades</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={[styles.statValue, styles.positive]}>{metrics.profitableCount}</Text>
          <Text style={styles.statLabel}>Lucrativos</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={[styles.statValue, styles.negative]}>{metrics.lossCount}</Text>
          <Text style={styles.statLabel}>Perdas</Text>
        </View>
        
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{metrics.winRate.toFixed(1)}%</Text>
          <Text style={styles.statLabel}>Taxa Acerto</Text>
        </View>
      </View>

      {/* Melhor e Pior Trade */}
      {metrics.bestTrade && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Melhor Trade</Text>
          <View style={styles.tradeCard}>
            <Text style={styles.tradeSymbol}>{metrics.bestTrade.kind} - {metrics.bestTrade.symbol}</Text>
            <Text style={[styles.tradeProfit, styles.positive]}>
              +${(metrics.bestTrade.totalProfit || 0).toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      {metrics.worstTrade && metrics.worstTrade.totalProfit && metrics.worstTrade.totalProfit < 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pior Trade</Text>
          <View style={styles.tradeCard}>
            <Text style={styles.tradeSymbol}>{metrics.worstTrade.kind} - {metrics.worstTrade.symbol}</Text>
            <Text style={[styles.tradeProfit, styles.negative]}>
              ${(metrics.worstTrade.totalProfit || 0).toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      {/* Média */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Lucro Médio por Trade</Text>
        <Text style={[
          styles.avgValue,
          metrics.avgProfit >= 0 ? styles.positive : styles.negative
        ]}>
          {metrics.avgProfit >= 0 ? '+' : ''}${metrics.avgProfit.toFixed(2)}
        </Text>
      </View>
    </ScrollView>

    {/* Modal de Seleção de Data */}
    <Modal
      visible={showDatePicker}
      transparent
      animationType="fade"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>
            {isSelectingStartDate ? 'Data Início' : 'Data Fim'}
          </Text>
          
          <DateTimePicker
            value={isSelectingStartDate ? customStartDate : customEndDate}
            mode="date"
            display="spinner"
            themeVariant="light"
            textColor={theme.colors.text}
            onChange={(event, date) => {
  // Apenas atualiza o estado, não muda a tela automaticamente
  if (date) {
    if (isSelectingStartDate) {
      setCustomStartDate(date);
    } else {
      setCustomEndDate(date);
    }
  }
}}

          />
          <TouchableOpacity
            style={styles.modalButton}
            onPress={() => {
              if (isSelectingStartDate) {
                setIsSelectingStartDate(false);
              } else {
                setShowDatePicker(false);
                setIsSelectingStartDate(true);
              }
            }}
          >
            <Text style={styles.modalButtonText}>
              {isSelectingStartDate ? 'Próximo' : 'Concluir'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>  
    </Modal>
    </>
  );
  }

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  header: {
    padding: theme.spacing.md,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: '700' as any,
    color: theme.colors.text,
  },
  filters: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: theme.spacing.md,
    marginBottom: 20,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
  },
  filterBtnActive: {
    backgroundColor: theme.colors.accent,
  },
  filterText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
  },
  filterTextActive: {
    color: '#fff',
    fontWeight: '600' as any,
  },
  profitCard: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    marginBottom: 20,
  },
  profitLabel: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textMuted,
    marginBottom: 8,
  },
  profitValue: {
    fontSize: 32,
    fontWeight: '700' as any,
  },
  positive: {
    color: theme.colors.success,
  },
  negative: {
    color: theme.colors.danger,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: theme.spacing.md,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: '700' as any,
    color: theme.colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  section: {
    marginHorizontal: theme.spacing.md,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '600' as any,
    color: theme.colors.text,
    marginBottom: 8,
  },
  tradeCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tradeSymbol: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
  },
  tradeProfit: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700' as any,
  },
  avgValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: '700' as any,
    textAlign: 'center',
  },
  filterTitle: {
  fontSize: theme.fontSize.sm,
  color: theme.colors.textMuted,
  fontWeight: '600' as any,
  marginRight: 8,
  alignSelf: 'center',
},
modalOverlay: {
  flex: 1,
  backgroundColor: 'rgba(0,0,0,0.5)',
  justifyContent: 'center',
  alignItems: 'center',
},
modalContent: {
  backgroundColor: theme.colors.surface,
  borderRadius: theme.borderRadius.md,
  padding: theme.spacing.lg,
  width: '80%',
},
modalTitle: {
  fontSize: theme.fontSize.lg,
  fontWeight: '600' as any,
  color: theme.colors.text,
  marginBottom: theme.spacing.md,
  textAlign: 'center',
},
modalButton: {
  backgroundColor: theme.colors.accent,
  padding: theme.spacing.md,
  borderRadius: theme.borderRadius.md,
  marginTop: theme.spacing.md,
},
modalButtonText: {
  color: '#fff',
  fontSize: theme.fontSize.md,
  fontWeight: '600' as any,
  textAlign: 'center',
},
});