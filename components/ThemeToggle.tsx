import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../src/theme/ThemeContext';

// Botão de sol/lua para alternar entre modo claro e escuro.
// "withLabel" mostra o texto ao lado (usado no menu lateral do computador).
export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { isDark, setThemeMode, colors } = useTheme();
  const proximo = isDark ? 'light' : 'dark';
  const rotulo = isDark ? 'Modo claro' : 'Modo escuro';

  return (
    <Pressable
      onPress={() => setThemeMode(proximo)}
      accessibilityRole="button"
      accessibilityLabel={`Mudar para ${rotulo.toLowerCase()}`}
      hitSlop={8}
      style={({ pressed, hovered }: any) => [
        withLabel ? styles.row : [styles.round, { backgroundColor: colors.fill }],
        withLabel && hovered && { backgroundColor: colors.fill },
        pressed && { opacity: 0.6 },
      ]}
    >
      <View style={styles.iconBox}>
        <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={withLabel ? 24 : 18} color={colors.textPrimary} />
      </View>
      {withLabel && <Text style={[styles.label, { color: colors.textPrimary }]}>{rotulo}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  iconBox: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, fontFamily: 'DMSans_500Medium' },
});
