import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { theme, formatUSDT } from '../../utils/theme';
import { useTradeStore } from '../../store/tradeStore';
import { useWalletStore, getEntrySplitAmounts } from '../../store/walletStore';
import { useOrdersStore } from '../../store/ordersStore';
import { fetchKlines } from '../../services/binance';
import { analyzeWithRetry } from '../../services/backend';
import { TIMEFRAMES, Timeframe } from '../../types';

export default function TradeScreen() {
  const trade = useTradeStore();
  const wallet = useWalletStore();
  const [selectedTf, setSelectedTf] = useState<Timeframe>('1h');
  const orders = useOrdersStore();
const [executeModalVisible, setExecuteModalVisible] = useState(false);
const [selectedOrder, setSelectedOrder] = useState<any>(null);

const handleArmEntry = (kind: 'E1' | 'E2' | 'E3') => {
  if (!trade.plan) {
    Alert.alert('Erro', 'Gere um plano primeiro');
    return;
  }

  const prices = { E1: trade.plan.E1, E2: trade.plan.E2, E3: trade.plan.E3 };
  const splitAmounts = getEntrySplitAmounts(wallet);
  const index = kind === 'E1' ? 0 : kind === 'E2' ? 1 : 2;
  const plannedUsdt = splitAmounts[index];
  const plannedPrice = prices[kind];
  const plannedQty = plannedUsdt / plannedPrice;

  // SALVAR A ORDEM
orders.addOrder({
  symbol: trade.symbol,
  timeframe: trade.timeframe,
  kind,
  plannedPrice,
  plannedQuantity: plannedQty,
  plannedUsdt,
  status: 'armed',
  tp1: trade.plan.TP1,        // ← NOVO
  tp2: trade.plan.TP2,        // ← NOVO
  tp3: trade.plan.TP3,        // ← NOVO
  stopLoss: trade.plan.stop,  // ← NOVO
  tpHits: [],                 // ← NOVO (array vazio inicialmente)
  slHit: false,               // ← NOVO
});

// Reservar USDT na carteira
wallet.setUsdtFree(wallet.usdtFree - plannedUsdt);
wallet.setUsdtInOperation(wallet.usdtInOperation + plannedUsdt);
wallet.saveWallet();

Alert.alert('Sucesso', `${kind} armado!\n$${plannedPrice.toFixed(2)} • ${plannedQty.toFixed(6)} ETH`);
};

  const handleGeneratePlan = async () => {
    try {
      trade.setGenerating(true);
      
      // Buscar candles
      const candles = await fetchKlines(trade.symbol, selectedTf, 400);
      
      // Análise IA
      const response = await analyzeWithRetry(
        trade.symbol,
        selectedTf,
        candles,
        wallet.entrySplit as [number, number, number]
      );
      
      trade.setPlan(response.suggestion);
      trade.setTimeframe(selectedTf);
      Alert.alert('Sucesso', 'Plano gerado pela IA!');
      
    } catch (error) {
      Alert.alert('Erro', 'Falha ao gerar plano. Usando fallback local.');
      console.error(error);
    } finally {
      trade.setGenerating(false);
    }
  };

  const amounts = getEntrySplitAmounts(wallet);
  const plan = trade.plan;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Plano de Trade</Text>
        <Text style={styles.subtitle}>{trade.symbol}</Text>
      </View>

      {/* Timeframe Selection */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Selecionar Timeframe</Text>
        <View style={styles.tfGrid}>
          {TIMEFRAMES.map((tf) => (
            <TouchableOpacity
              key={tf}
              style={[
                styles.tfButton,
                selectedTf === tf && styles.tfButtonActive,
              ]}
              onPress={() => setSelectedTf(tf)}
            >
              <Text
                style={[
                  styles.tfText,
                  selectedTf === tf && styles.tfTextActive,
                ]}
              >
                {tf}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Generate Button */}
      <TouchableOpacity
        style={[styles.generateButton, trade.isGenerating && styles.buttonDisabled]}
        onPress={handleGeneratePlan}
        disabled={trade.isGenerating}
      >
        {trade.isGenerating ? (
          <ActivityIndicator color={theme.colors.bg} />
        ) : (
          <Text style={styles.generateButtonText}>🤖 Gerar Plano com IA</Text>
        )}
      </TouchableOpacity>

      {/* Plan Display */}
      {plan && (
        <>
          {/* Confidence Score */}
          <View style={styles.card}>
            <View style={styles.scoreHeader}>
              <Text style={styles.cardTitle}>Confiança da IA</Text>
              <View style={[styles.scoreBadge, getScoreColor(plan.confidence)]}>
                <Text style={styles.scoreText}>{plan.confidence}/100</Text>
              </View>
            </View>
            <View style={styles.scoreBar}>
              <View
                style={[
                  styles.scoreBarFill,
                  { width: `${plan.confidence}%` },
                  getScoreColor(plan.confidence),
                ]}
              />
            </View>
            {plan.rationale && (
              <Text style={styles.rationale}>{plan.rationale}</Text>
            )}
          </View>

          {/* Entry Points */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pontos de Entrada</Text>
            <View style={styles.planGrid}>
              <PlanItem label="E1" value={plan.E1} amount={amounts[0]} />
              <PlanItem label="E2" value={plan.E2} amount={amounts[1]} />
              <PlanItem label="E3" value={plan.E3} amount={amounts[2]} />
            </View>
          </View>

          {/* Take Profits */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Take Profits</Text>
            <View style={styles.planGrid}>
              <PlanItem label="TP1" value={plan.TP1} rr={plan.RR1} />
              <PlanItem label="TP2" value={plan.TP2} rr={plan.RR2} />
              <PlanItem label="TP3" value={plan.TP3} rr={plan.RR3} />
            </View>
          </View>

          {/* Stop Loss */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Stop Loss</Text>
            <View style={styles.stopBox}>
              <Text style={styles.stopLabel}>STOP</Text>
              <Text style={styles.stopValue}>${plan.stop.toFixed(2)}</Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsCard}>
  <Text style={styles.cardTitle}>Armar Ordens</Text>
  <Text style={styles.actionsHint}>
    Arme aqui e execute na Bybit. Depois volte para registrar os valores reais.
  </Text>
  <View style={styles.actionButtons}>
    <TouchableOpacity 
      style={styles.actionButton} 
      onPress={() => handleArmEntry('E1')}
    >
      <Text style={styles.actionButtonText}>Armar E1</Text>
    </TouchableOpacity>
    <TouchableOpacity 
      style={styles.actionButton}
      onPress={() => handleArmEntry('E2')}
    >
      <Text style={styles.actionButtonText}>Armar E2</Text>
    </TouchableOpacity>
    <TouchableOpacity 
      style={styles.actionButton}
      onPress={() => handleArmEntry('E3')}
    >
      <Text style={styles.actionButtonText}>Armar E3</Text>
    </TouchableOpacity>
  </View>
</View>
        </>
      )}

      {!plan && !trade.isGenerating && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyText}>
            Selecione um timeframe e gere um plano de trade
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function PlanItem({
  label,
  value,
  amount,
  rr,
}: {
  label: string;
  value: number;
  amount?: number;
  rr?: number;
}) {
  return (
    <View style={styles.planItem}>
      <Text style={styles.planLabel}>{label}</Text>
      <Text style={styles.planValue}>${value.toFixed(2)}</Text>
      {amount !== undefined && (
        <Text style={styles.planAmount}>{formatUSDT(amount)}</Text>
      )}
      {rr !== undefined && (
        <Text style={styles.planRR}>R:R {rr.toFixed(2)}</Text>
      )}
    </View>
  );
}

function getScoreColor(score: number) {
  if (score >= 75) return { backgroundColor: theme.colors.success };
  if (score >= 60) return { backgroundColor: theme.colors.accent };
  if (score >= 40) return { backgroundColor: theme.colors.warning };
  return { backgroundColor: theme.colors.danger };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  header: {
    marginBottom: theme.spacing.lg,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: '700' as any,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textMuted,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700' as any,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  tfGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  tfButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.elevated,
  },
  tfButtonActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  tfText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontWeight: '600' as any,
  },
  tfTextActive: {
    color: theme.colors.bg,
    fontWeight: '700' as any,
  },
  generateButton: {
    height: 56,
    backgroundColor: theme.colors.accent,
    borderRadius: theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700' as any,
    color: theme.colors.bg,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  scoreBadge: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.pill,
  },
  scoreText: {
    fontSize: theme.fontSize.md,
    fontWeight: '700' as any,
    color: theme.colors.text,
  },
  scoreBar: {
    height: 8,
    backgroundColor: theme.colors.elevated,
    borderRadius: theme.borderRadius.pill,
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: theme.borderRadius.pill,
  },
  rationale: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    lineHeight: 20,
  },
  planGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  planItem: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: theme.colors.elevated,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  planLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  planValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700' as any,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  planAmount: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.accent,
  },
  planRR: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.success,
  },
  stopBox: {
    backgroundColor: theme.colors.elevated,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 2,
    borderColor: theme.colors.danger,
    alignItems: 'center',
  },
  stopLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  stopValue: {
    fontSize: theme.fontSize.xxl,
    fontWeight: '700' as any,
    color: theme.colors.danger,
  },
  actionsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionsHint: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionButton: {
    flex: 1,
    height: 44,
    backgroundColor: theme.colors.elevated,
    borderRadius: theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    opacity: 0.5,
  },
  actionButtonText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontWeight: '700' as any,
  },
  emptyState: {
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
    textAlign: 'center',
  },
});