import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useWalletStore, getTotalUSDT } from '../../store/walletStore';
import { theme, formatUSDT, formatBRL } from '../../utils/theme';
import { checkBackendHealth } from '../../services/backend';
import { fetchUsdtBrlRate, fetchCurrentPrice } from '../../services/binance';

export default function DashboardScreen() {
  const wallet = useWalletStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Estado de preços e status
  const [ethPrice, setEthPrice] = useState<number | null>(null);
  const [usdtBrlRate, setUsdtBrlRate] = useState<number>(5.5);
  const [backendStatus, setBackendStatus] = useState<'ok' | 'error' | 'loading'>('loading');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      await wallet.loadWallet();
      await Promise.all([
        loadPrices(),
        checkBackend(),
      ]);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPrices = async () => {
    try {
      const [eth, brl] = await Promise.all([
        fetchCurrentPrice('ETHUSDT'),
        fetchUsdtBrlRate(),
      ]);
      setEthPrice(eth);
      setUsdtBrlRate(brl);
    } catch (error) {
      console.error('Error loading prices:', error);
    }
  };

  const checkBackend = async () => {
    try {
      const isOk = await checkBackendHealth();
      setBackendStatus(isOk ? 'ok' : 'error');
    } catch {
      setBackendStatus('error');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const totalUSDT = getTotalUSDT(wallet);
  const totalBRL = totalUSDT * usdtBrlRate;
  const ethValue = wallet.ethFree * (ethPrice || 0);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.accent} />
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.accent}
        />
      }
    >
      {/* Header com Status */}
      <View style={styles.header}>
        <Text style={styles.title}>Trading IA</Text>
        <View style={styles.statusRow}>
          <StatusBadge label="Backend" status={backendStatus} />
          <View style={styles.badge}>
            <Text style={styles.badgeLabel}>USDT/BRL:</Text>
            <Text style={styles.badgeValue}>{usdtBrlRate.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {/* Portfolio Total */}
      <View style={[styles.card, styles.portfolioCard]}>
        <Text style={styles.cardTitle}>Portfolio Total</Text>
        <Text style={styles.portfolioValue}>{formatUSDT(totalUSDT)}</Text>
        <Text style={styles.portfolioSubtext}>{formatBRL(totalUSDT, usdtBrlRate)}</Text>
        
        <View style={styles.separator} />
        
        <View style={styles.row}>
          <View style={styles.miniKpi}>
            <Text style={styles.miniLabel}>Livre</Text>
            <Text style={styles.miniValue}>{formatUSDT(wallet.usdtFree)}</Text>
          </View>
          <View style={styles.miniKpi}>
            <Text style={styles.miniLabel}>Em Operação</Text>
            <Text style={[styles.miniValue, { color: theme.colors.accent }]}>
              {formatUSDT(wallet.usdtInOperation)}
            </Text>
          </View>
        </View>
      </View>

      {/* Preços Atuais */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Mercado</Text>
        <TouchableOpacity style={styles.priceItem}>
          <View>
            <Text style={styles.priceSymbol}>ETH/USDT</Text>
            <Text style={styles.priceLabel}>Ethereum</Text>
          </View>
          <View style={styles.priceRight}>
            <Text style={styles.priceValue}>
              {ethPrice ? `$${ethPrice.toFixed(2)}` : '—'}
            </Text>
            {wallet.ethFree > 0 && (
              <Text style={styles.priceSubtext}>
                {formatUSDT(ethValue)}
              </Text>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Ações Rápidas</Text>
        <View style={styles.actionsGrid}>
          <QuickActionButton
            title="Ver Carteira"
            icon="💰"
            onPress={() => {/* Navigate to wallet */}}
          />
          <QuickActionButton
            title="Gerar Plano"
            icon="🤖"
            onPress={() => {/* Navigate to trade */}}
          />
          <QuickActionButton
            title="Gráfico"
            icon="📈"
            onPress={() => {/* Navigate to chart */}}
          />
          <QuickActionButton
            title="Histórico"
            icon="📋"
            onPress={() => {/* Navigate to history */}}
          />
        </View>
      </View>

      {/* Status das Ordens */}
      {(wallet.tpsArmed || wallet.stopArmed) && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ordens Ativas</Text>
          <View style={styles.ordersStatus}>
            {wallet.tpsArmed && (
              <View style={[styles.ordersBadge, styles.ordersActive]}>
                <Text style={styles.ordersText}>✓ TPs Armados</Text>
              </View>
            )}
            {wallet.stopArmed && (
              <View style={[styles.ordersBadge, styles.ordersWarning]}>
                <Text style={styles.ordersText}>⚠ STOP Armado</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Info */}
      <Text style={styles.footer}>
        Puxe para atualizar • Última atualização: agora
      </Text>
    </ScrollView>
  );
}

// Status Badge Component
function StatusBadge({ 
  label, 
  status 
}: { 
  label: string; 
  status: 'ok' | 'error' | 'loading' 
}) {
  const statusColors = {
    ok: theme.colors.success,
    error: theme.colors.danger,
    loading: theme.colors.warning,
  };

  return (
    <View style={styles.badge}>
      <Text style={styles.badgeLabel}>{label}:</Text>
      <Text style={[styles.badgeValue, { color: statusColors[status] }]}>
        {status === 'loading' ? '...' : status.toUpperCase()}
      </Text>
    </View>
  );
}

// Quick Action Button
function QuickActionButton({
  title,
  icon,
  onPress,
}: {
  title: string;
  icon: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.actionButton} onPress={onPress}>
      <Text style={styles.actionIcon}>{icon}</Text>
      <Text style={styles.actionText}>{title}</Text>
    </TouchableOpacity>
  );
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
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  loadingText: {
    color: theme.colors.textMuted,
    fontSize: theme.fontSize.md,
  },
  header: {
    marginBottom: theme.spacing.lg,
  },
  title: {
    fontSize: theme.fontSize.xxl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  badgeLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  badgeValue: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.bold,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  portfolioCard: {
    backgroundColor: theme.colors.elevated,
    borderColor: theme.colors.accent,
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.sm,
  },
  portfolioValue: {
    fontSize: 32,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  portfolioSubtext: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textMuted,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  miniKpi: {
    flex: 1,
  },
  miniLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  miniValue: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  priceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  priceSymbol: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  priceLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  priceRight: {
    alignItems: 'flex-end',
  },
  priceValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  priceSubtext: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  actionButton: {
    flex: 1,
    minWidth: '47%',
    aspectRatio: 1.5,
    backgroundColor: theme.colors.elevated,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  actionIcon: {
    fontSize: 32,
  },
  actionText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  ordersStatus: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  ordersBadge: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
  },
  ordersActive: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderColor: theme.colors.success,
  },
  ordersWarning: {
    backgroundColor: 'rgba(246, 70, 93, 0.1)',
    borderColor: theme.colors.danger,
  },
  ordersText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    fontWeight: theme.fontWeight.medium,
  },
  footer: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textDim,
    textAlign: 'center',
    marginTop: theme.spacing.md,
  },
});