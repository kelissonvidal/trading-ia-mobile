import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useWalletStore, getTotalUSDT, getAllocatedAmount } from '../../store/walletStore';
import { theme, formatUSDT, formatBRL } from '../../utils/theme';

export default function WalletScreen() {
  const wallet = useWalletStore();
  const [usdtBrlRate, setUsdtBrlRate] = useState(5.5);
  const [isEditing, setIsEditing] = useState(false);

  // Valores temporários durante edição
  const [tempValues, setTempValues] = useState({
    usdtFree: wallet.usdtFree.toString(),
    ethFree: wallet.ethFree.toString(),
    allocationPercent: wallet.allocationPercent.toString(),
    entrySplit: wallet.entrySplit.join(','),
    tpSplit: wallet.tpSplit.join(','),
    feePercent: wallet.feePercent.toString(),
  });

  useEffect(() => {
    wallet.loadWallet();
    // TODO: Fetch real USDT/BRL rate from Binance
    fetchUsdtBrlRate();
  }, []);

  const fetchUsdtBrlRate = async () => {
    try {
      // Implementar fetch real da Binance
      setUsdtBrlRate(5.5);
    } catch (error) {
      console.error('Error fetching USDT/BRL:', error);
    }
  };

  const handleStartEdit = () => {
    setTempValues({
      usdtFree: wallet.usdtFree.toString(),
      ethFree: wallet.ethFree.toString(),
      allocationPercent: wallet.allocationPercent.toString(),
      entrySplit: wallet.entrySplit.join(','),
      tpSplit: wallet.tpSplit.join(','),
      feePercent: wallet.feePercent.toString(),
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      // Validação
      const usdtFree = parseFloat(tempValues.usdtFree);
      const ethFree = parseFloat(tempValues.ethFree);
      const allocationPercent = parseFloat(tempValues.allocationPercent);
      const feePercent = parseFloat(tempValues.feePercent);
      
      const entrySplit = tempValues.entrySplit
        .split(',')
        .map(v => parseFloat(v.trim()))
        .filter(v => !isNaN(v));
      
      const tpSplit = tempValues.tpSplit
        .split(',')
        .map(v => parseFloat(v.trim()))
        .filter(v => !isNaN(v));

      if (isNaN(usdtFree) || isNaN(ethFree) || isNaN(allocationPercent) || isNaN(feePercent)) {
        Alert.alert('Erro', 'Valores inválidos');
        return;
      }

      if (entrySplit.length !== 3 || tpSplit.length !== 3) {
        Alert.alert('Erro', 'Splits devem ter 3 valores separados por vírgula');
        return;
      }

      // Atualiza store
      wallet.setUsdtFree(usdtFree);
      wallet.setEthFree(ethFree);
      wallet.setAllocationPercent(allocationPercent);
      wallet.setEntrySplit(entrySplit as [number, number, number]);
      wallet.setTpSplit(tpSplit as [number, number, number]);
      wallet.setFeePercent(feePercent);

      await wallet.saveWallet();
      setIsEditing(false);
      Alert.alert('Sucesso', 'Carteira salva!');
    } catch (error) {
      Alert.alert('Erro', 'Falha ao salvar carteira');
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const totalUSDT = getTotalUSDT(wallet);
  const allocatedAmount = getAllocatedAmount(wallet);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Carteira</Text>
        <View style={styles.badges}>
          <View style={styles.badge}>
            <Text style={styles.badgeLabel}>USDT/BRL:</Text>
            <Text style={styles.badgeValue}>{usdtBrlRate.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {/* Resumo Total */}
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Total USDT</Text>
            <Text style={styles.kpiValue}>{formatUSDT(totalUSDT)}</Text>
            <Text style={styles.kpiSubtext}>{formatBRL(totalUSDT, usdtBrlRate)}</Text>
          </View>
          <View style={styles.kpi}>
            <Text style={styles.kpiLabel}>Alocado</Text>
            <Text style={[styles.kpiValue, { color: theme.colors.accent }]}>
              {formatUSDT(allocatedAmount)}
            </Text>
            <Text style={styles.kpiSubtext}>{wallet.allocationPercent}% da banca</Text>
          </View>
        </View>
      </View>

      {/* Saldos USDT */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>USDT</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Livre</Text>
          <TextInput
            style={styles.input}
            value={isEditing ? tempValues.usdtFree : wallet.usdtFree.toFixed(2)}
            onChangeText={(text) => setTempValues({ ...tempValues, usdtFree: text })}
            keyboardType="numeric"
            editable={isEditing}
          />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Em operação</Text>
          <TextInput
            style={[styles.input, styles.inputDisabled]}
            value={wallet.usdtInOperation.toFixed(2)}
            editable={false}
          />
        </View>
      </View>

      {/* Saldos ETH */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ETH</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Livre</Text>
          <TextInput
            style={styles.input}
            value={isEditing ? tempValues.ethFree : wallet.ethFree.toFixed(6)}
            onChangeText={(text) => setTempValues({ ...tempValues, ethFree: text })}
            keyboardType="numeric"
            editable={isEditing}
          />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Em operação</Text>
          <TextInput
            style={[styles.input, styles.inputDisabled]}
            value={wallet.ethInOperation.toFixed(6)}
            editable={false}
          />
        </View>
      </View>

      {/* Configurações */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Configurações</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>% da banca para operação</Text>
          <TextInput
            style={styles.input}
            value={isEditing ? tempValues.allocationPercent : wallet.allocationPercent.toString()}
            onChangeText={(text) => setTempValues({ ...tempValues, allocationPercent: text })}
            keyboardType="numeric"
            editable={isEditing}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Split de entrada (E1, E2, E3)</Text>
          <TextInput
            style={styles.input}
            value={isEditing ? tempValues.entrySplit : wallet.entrySplit.join(', ')}
            onChangeText={(text) => setTempValues({ ...tempValues, entrySplit: text })}
            placeholder="25, 50, 25"
            editable={isEditing}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Split de Take Profit (%)</Text>
          <TextInput
            style={styles.input}
            value={isEditing ? tempValues.tpSplit : wallet.tpSplit.join(', ')}
            onChangeText={(text) => setTempValues({ ...tempValues, tpSplit: text })}
            placeholder="40, 40, 20"
            editable={isEditing}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Taxa da corretora (%)</Text>
          <TextInput
            style={styles.input}
            value={isEditing ? tempValues.feePercent : wallet.feePercent.toString()}
            onChangeText={(text) => setTempValues({ ...tempValues, feePercent: text })}
            keyboardType="numeric"
            editable={isEditing}
          />
        </View>
      </View>

      {/* Status das Ordens */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status das Ordens</Text>
        <View style={styles.row}>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>TPs Armados</Text>
            <Text style={[styles.statusValue, wallet.tpsArmed && styles.statusActive]}>
              {wallet.tpsArmed ? 'SIM' : 'NÃO'}
            </Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>STOP Armado</Text>
            <Text style={[styles.statusValue, wallet.stopArmed && styles.statusActive]}>
              {wallet.stopArmed ? 'SIM' : 'NÃO'}
            </Text>
          </View>
        </View>
      </View>

      {/* Botões de Ação */}
      <View style={styles.actions}>
        {!isEditing ? (
          <TouchableOpacity style={styles.button} onPress={handleStartEdit}>
            <Text style={styles.buttonText}>Editar Carteira</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.row}>
            <TouchableOpacity 
              style={[styles.button, styles.buttonPrimary]} 
              onPress={handleSave}
            >
              <Text style={[styles.buttonText, styles.buttonPrimaryText]}>Salvar</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.button, styles.buttonGhost]} 
              onPress={handleCancel}
            >
              <Text style={styles.buttonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Text style={styles.hint}>
        Dados salvos localmente no dispositivo
      </Text>
    </ScrollView>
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
  header: {
    marginBottom: theme.spacing.lg,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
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
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  kpi: {
    flex: 1,
  },
  kpiLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  kpiValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  kpiSubtext: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textDim,
  },
  inputGroup: {
    marginBottom: theme.spacing.md,
  },
  inputLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  input: {
    height: 42,
    backgroundColor: theme.colors.inputBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.sm,
    fontSize: theme.fontSize.base,
    color: theme.colors.text,
  },
  inputDisabled: {
    opacity: 0.6,
  },
  statusItem: {
    flex: 1,
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  statusValue: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.textDim,
  },
  statusActive: {
    color: theme.colors.accent,
  },
  actions: {
    marginTop: theme.spacing.md,
  },
  button: {
    height: 48,
    backgroundColor: theme.colors.elevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  buttonPrimary: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
    flex: 1,
  },
  buttonGhost: {
    backgroundColor: 'transparent',
    flex: 1,
  },
  buttonText: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
  },
  buttonPrimaryText: {
    color: theme.colors.bg,
  },
  hint: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textDim,
    textAlign: 'center',
    marginTop: theme.spacing.md,
  },
});