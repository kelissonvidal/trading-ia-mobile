import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../../utils/theme';

export default function ChartScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Gráfico - Em breve</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    color: theme.colors.text,
    fontSize: theme.fontSize.lg,
  },
});