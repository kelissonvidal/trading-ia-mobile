import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { theme, formatDate } from '../../utils/theme';
import { useOrdersStore, Order, OrderStatus } from '../../store/ordersStore';
import { useWalletStore } from '../../store/walletStore';

export default function HistoryScreen() {
  const orders = useOrdersStore();
  const wallet = useWalletStore();
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');

  useEffect(() => {
    orders.loadOrders();
  }, []);

  const filteredOrders =
    filter === 'all'
      ? orders.orders
      : orders.orders.filter((o) => o.status === filter);

  const sortedOrders = [...filteredOrders].sort((a, b) => b.createdAt - a.createdAt);

  const handleExecute = (order: Order) => {
    Alert.prompt(
      'Registrar Execução Real',
      `${order.kind} - ${order.symbol}\n\nPlanejado: $${order.plannedPrice.toFixed(2)}\nQuantidade: ${order.plannedQuantity.toFixed(6)}\n\nDigite o preço REAL executado na Bybit:`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Próximo',
          onPress: (priceStr?: string) => {
            const price = parseFloat(priceStr || '0');
            if (price <= 0) {
              Alert.alert('Erro', 'Preço inválido');
              return;
            }

            Alert.prompt(
              'Quantidade Real',
              `Digite a quantidade real executada:`,
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Próximo',
                  onPress: (qtyStr?: string) => {
                    const qty = parseFloat(qtyStr || '0');
                    if (qty <= 0) {
                      Alert.alert('Erro', 'Quantidade inválida');
                      return;
                    }

                    Alert.prompt(
                      'Taxa (opcional)',
                      `Digite a taxa cobrada (USDT):`,
                      [
                        { text: 'Pular', onPress: () => finishExecution(order, price, qty, 0) },
                        {
                          text: 'Confirmar',
                          onPress: (feeStr?: string) => {
                            const fee = parseFloat(feeStr || '0');
                            finishExecution(order, price, qty, fee);
                          },
                        },
                      ],
                      'plain-text',
                      '0'
                    );
                  },
                },
              ],
              'plain-text',
              order.plannedQuantity.toFixed(6)
            );
          },
        },
      ],
      'plain-text',
      order.plannedPrice.toFixed(2)
    );
  };

  const finishExecution = (order: Order, price: number, qty: number, fee: number) => {
    orders.executeOrder(order.id, price, qty, fee);
    
    // Atualizar carteira
    const usdtSpent = order.plannedUsdt;
    wallet.setUsdtInOperation(wallet.usdtInOperation - usdtSpent);
    wallet.setEthFree(wallet.ethFree + qty);
    wallet.saveWallet();

    Alert.alert(
      'Executado!',
      `${order.kind} registrado:\nPreço: $${price.toFixed(2)}\nQtd: ${qty.toFixed(6)} ETH\nTotal: $${(price * qty).toFixed(2)}`
    );
  };

  const handleCancel = (order: Order) => {
    Alert.alert(
      'Cancelar Ordem',
      `Tem certeza que deseja cancelar ${order.kind}?`,
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Cancelar',
          style: 'destructive',
          onPress: () => {
  // Devolver USDT para carteira
  wallet.setUsdtInOperation(wallet.usdtInOperation - order.plannedUsdt);
  wallet.setUsdtFree(wallet.usdtFree + order.plannedUsdt);
  wallet.saveWallet();

  // Cancelar ordem
  orders.cancelOrder(order.id);
            
            Alert.alert('Cancelado', `${order.kind} foi cancelado e valores devolvidos`);
          },
        },
      ]
    );
  };

  const handleMarkTP = (order: Order, tp: 'TP1' | 'TP2' | 'TP3') => {
  const tpPrice = tp === 'TP1' ? order.tp1 : tp === 'TP2' ? order.tp2 : order.tp3;
  if (!tpPrice) return;
  
  const profit = calculateTPProfit(order, tpPrice);
  
  Alert.alert(
    'Marcar Take Profit',
    `Confirma que ${tp} foi atingido?\n\nPreço: $${tpPrice.toFixed(2)}\nLucro: $${profit.toFixed(2)}`,
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        onPress: () => {
          const currentHits = order.tpHits || [];
          const updateData: any = {
            tpHits: [...currentHits, tp],
          };
          
          // Salvar o lucro do TP específico
          if (tp === 'TP1') updateData.tp1Profit = profit;
          if (tp === 'TP2') updateData.tp2Profit = profit;
          if (tp === 'TP3') updateData.tp3Profit = profit;
          
          // Calcular lucro total
          const currentTotal = order.totalProfit || 0;
          updateData.totalProfit = currentTotal + profit;
          
          orders.updateOrder(order.id, updateData);
          Alert.alert('✓ Sucesso', `${tp} marcado!\nLucro: $${profit.toFixed(2)}`);
        },
      },
    ]
  );
};

const handleMarkSL = (order: Order) => {
  const loss = calculateSLLoss(order);
  
  Alert.alert(
    'Marcar Stop Loss',
    `Confirma que o Stop Loss foi atingido?\n\nPreço: $${order.stopLoss?.toFixed(2)}\nPerda: -$${loss.toFixed(2)}`,
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Confirmar',
        style: 'destructive',
        onPress: () => {
          orders.updateOrder(order.id, {
            slHit: true,
            slLoss: loss,
            totalProfit: (order.totalProfit || 0) - loss,
          });
          Alert.alert('Stop Loss', `SL atingido.\nPerda: -$${loss.toFixed(2)}`);
        },
      },
    ]
  );
};

const calculateTPProfit = (order: Order, tpPrice: number) => {
  if (!order.executedQuantity || !order.executedPrice) return 0;
  
  // Lucro = (Preço TP - Preço Entrada) * Quantidade
  const profit = (tpPrice - order.executedPrice) * order.executedQuantity;
  return profit;
};

const calculateSLLoss = (order: Order) => {
  if (!order.executedQuantity || !order.executedPrice || !order.stopLoss) return 0;
  
  // Perda = (Preço Entrada - Preço SL) * Quantidade
  const loss = (order.executedPrice - order.stopLoss) * order.executedQuantity;
  return loss;
};

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'armed':
        return theme.colors.accent;
      case 'executed':
        return theme.colors.success;
      case 'canceled':
        return theme.colors.textMuted;
    }
  };

  const getStatusText = (status: OrderStatus) => {
    switch (status) {
      case 'armed':
        return 'Armado';
      case 'executed':
        return 'Executado';
      case 'canceled':
        return 'Cancelado';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Histórico de Ordens</Text>
      </View>

      {/* Filters */}
      <View style={styles.filters}>
        {(['all', 'armed', 'executed', 'canceled'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterButton, filter === f && styles.filterButtonActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'all' ? 'Todas' : getStatusText(f)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Orders List */}
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {sortedOrders.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>Nenhuma ordem encontrada</Text>
          </View>
        ) : (
          sortedOrders.map((order) => (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderKind}>{order.kind}</Text>
                  <Text style={styles.orderSymbol}>
                    {order.symbol} • {order.timeframe}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(order.status)}</Text>
                </View>
              </View>

              <View style={styles.orderBody}>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Planejado:</Text>
                  <Text style={styles.priceValue}>${order.plannedPrice.toFixed(2)}</Text>
                </View>

                {order.executedPrice && (
                  <View style={styles.priceRow}>
                    <Text style={styles.priceLabel}>Executado:</Text>
                    <Text style={[styles.priceValue, styles.executedPrice]}>
                      ${order.executedPrice.toFixed(2)}
                    </Text>
                  </View>
                )}

                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Quantidade:</Text>
                  <Text style={styles.priceValue}>
                    {order.executedQuantity
                      ? order.executedQuantity.toFixed(6)
                      : order.plannedQuantity.toFixed(6)}{' '}
                    ETH
                  </Text>
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Total:</Text>
                  <Text style={styles.priceValue}>
                    $
                    {order.executedUsdt
                      ? order.executedUsdt.toFixed(2)
                      : order.plannedUsdt.toFixed(2)}{' '}
                    USDT
                  </Text>
                </View>

                {/* Take Profits e Stop Loss */}
{(order.tp1 || order.tp2 || order.tp3 || order.stopLoss) && (
  <View style={styles.tpSlSection}>
    <Text style={styles.tpSlTitle}>Alvos:</Text>
    
    {order.tp1 && (
  <View style={styles.tpRow}>
    <View style={{ flex: 1 }}>
      <Text style={[styles.tpLabel, order.tpHits?.includes('TP1') && styles.tpHit]}>
        TP1: ${order.tp1.toFixed(2)}
      </Text>
      {order.tp1Profit && (
        <Text style={styles.profitText}>+${order.tp1Profit.toFixed(2)}</Text>
      )}
    </View>
    {order.tpHits?.includes('TP1') ? (
      <Text style={styles.checkmark}>✓</Text>
    ) : order.status === 'executed' && (
      <TouchableOpacity 
        style={styles.tpButton}
        onPress={() => handleMarkTP(order, 'TP1')}
      >
        <Text style={styles.tpButtonText}>Marcar</Text>
      </TouchableOpacity>
    )}
  </View>
)}
    
    {order.tp2 && (
  <View style={styles.tpRow}>
    <View style={{ flex: 1 }}>
      <Text style={[styles.tpLabel, order.tpHits?.includes('TP2') && styles.tpHit]}>
        TP2: ${order.tp2.toFixed(2)}
      </Text>
      {order.tp2Profit && (
        <Text style={styles.profitText}>+${order.tp2Profit.toFixed(2)}</Text>
      )}
    </View>
    {order.tpHits?.includes('TP2') ? (
      <Text style={styles.checkmark}>✓</Text>
    ) : order.status === 'executed' && (
      <TouchableOpacity 
        style={styles.tpButton}
        onPress={() => handleMarkTP(order, 'TP2')}
      >
        <Text style={styles.tpButtonText}>Marcar</Text>
      </TouchableOpacity>
    )}
  </View>
)}
    
    {order.tp3 && (
  <View style={styles.tpRow}>
    <View style={{ flex: 1 }}>
      <Text style={[styles.tpLabel, order.tpHits?.includes('TP3') && styles.tpHit]}>
        TP3: ${order.tp3.toFixed(2)}
      </Text>
      {order.tp3Profit && (
        <Text style={styles.profitText}>+${order.tp3Profit.toFixed(2)}</Text>
      )}
    </View>
    {order.tpHits?.includes('TP3') ? (
      <Text style={styles.checkmark}>✓</Text>
    ) : order.status === 'executed' && (
      <TouchableOpacity 
        style={styles.tpButton}
        onPress={() => handleMarkTP(order, 'TP3')}
      >
        <Text style={styles.tpButtonText}>Marcar</Text>
      </TouchableOpacity>
    )}
  </View>
)}
    
    {order.stopLoss && (
  <View style={styles.tpRow}>
    <View style={{ flex: 1 }}>
      <Text style={[styles.slLabel, order.slHit && styles.slHit]}>
        SL: ${order.stopLoss.toFixed(2)}
      </Text>
      {order.slLoss && (
        <Text style={styles.lossText}>-${order.slLoss.toFixed(2)}</Text>
      )}
    </View>
    {order.slHit ? (
      <Text style={styles.xmark}>✗</Text>
    ) : order.status === 'executed' && (
      <TouchableOpacity 
        style={styles.slButton}
        onPress={() => handleMarkSL(order)}
      >
        <Text style={styles.slButtonText}>Marcar SL</Text>
      </TouchableOpacity>
    )}
  </View>  
)}
{/* Lucro Total */}
          {order.totalProfit !== undefined && order.totalProfit !== 0 && (
            <View style={styles.totalProfitRow}>
              <Text style={styles.totalProfitLabel}>Lucro Total:</Text>
              <Text style={[
                styles.totalProfitValue, 
                order.totalProfit > 0 ? styles.profitPositive : styles.profitNegative
              ]}>
                {order.totalProfit > 0 ? '+' : ''}${order.totalProfit.toFixed(2)}
              </Text>
            </View>
          )}
        </View>
        )}

        <Text style={styles.orderDate}></Text>
              </View>

              <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>

              {order.status === 'armed' && (
                <View style={styles.orderActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.executeBtn]}
                    onPress={() => handleExecute(order)}
                  >
                    <Text style={styles.actionBtnText}>Marcar como Executado</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.cancelBtn]}
                    onPress={() => handleCancel(order)}
                  >
                    <Text style={[styles.actionBtnText, styles.cancelBtnText]}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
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
  flexWrap: 'wrap',
  gap: 10,
  paddingHorizontal: theme.spacing.md,
  marginBottom: 20,
},
  filterButton: {
  paddingHorizontal: 20,
  paddingVertical: 8,
  borderRadius: 20,
  backgroundColor: theme.colors.surface,
  minWidth: 80,
  height: 36,  // ← ADICIONE ESTA LINHA
  alignItems: 'center',
  justifyContent: 'center',
},
  filterButtonActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  filterText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontWeight: '600' as any,
  },
  filterTextActive: {
    color: theme.colors.bg,
    fontWeight: '700' as any,
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: theme.spacing.md,
    paddingTop: 0,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl * 2,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textMuted,
  },
  orderCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  orderKind: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700' as any,
    color: theme.colors.text,
  },
  orderSymbol: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.pill,
  },
  statusText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '700' as any,
    color: theme.colors.bg,
  },
  orderBody: {
    marginBottom: theme.spacing.sm,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  priceLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  priceValue: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600' as any,
    color: theme.colors.text,
  },
  executedPrice: {
    color: theme.colors.success,
  },
  orderDate: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textDim,
    marginTop: theme.spacing.xs,
  },
  orderActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  actionBtn: {
    flex: 1,
    height: 36,
    borderRadius: theme.borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  executeBtn: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    borderColor: theme.colors.border,
  },
  actionBtnText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600' as any,
    color: theme.colors.bg,
  },
  cancelBtnText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
  },
  
  // Estilos para TP/SL
  tpSlSection: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  tpSlTitle: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600' as any,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  tpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  tpLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
  },
  tpHit: {
    color: theme.colors.success,
    fontWeight: '600' as any,
  },
  slLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
  },
  slHit: {
    color: theme.colors.danger,
    fontWeight: '600' as any,
  },
  checkmark: {
    fontSize: theme.fontSize.md,
    color: theme.colors.success,
  },
  xmark: {
    fontSize: theme.fontSize.md,
    color: theme.colors.danger,
  },
  tpButton: {
    backgroundColor: theme.colors.success,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tpButtonText: {
    fontSize: theme.fontSize.xs,
    color: '#fff',
    fontWeight: '600' as any,
  },
  slButton: {
    backgroundColor: theme.colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  slButtonText: {
    fontSize: theme.fontSize.xs,
    color: '#fff',
    fontWeight: '600' as any,
  },
  profitText: {
  fontSize: theme.fontSize.xs,
  color: theme.colors.success,
  fontWeight: '600' as any,
  marginTop: 2,
},
lossText: {
  fontSize: theme.fontSize.xs,
  color: theme.colors.danger,
  fontWeight: '600' as any,
  marginTop: 2,
},
totalProfitRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginTop: theme.spacing.md,
  paddingTop: theme.spacing.sm,
  borderTopWidth: 1,
  borderTopColor: theme.colors.border,
},
totalProfitLabel: {
  fontSize: theme.fontSize.md,
  fontWeight: '600' as any,
  color: theme.colors.text,
},
totalProfitValue: {
  fontSize: theme.fontSize.md,
  fontWeight: '700' as any,
},
profitPositive: {
  color: theme.colors.success,
},
profitNegative: {
  color: theme.colors.danger,
},
});