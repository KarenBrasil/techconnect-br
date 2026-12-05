import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../src/theme/ThemeContext';
import { useIsDesktop } from '../hooks/useLayout';

type Props = {
  title: string;
  subtitle?: string;
  right?: ReactNode; // ação extra ao lado do título (ex.: botão de filtro)
};

// Cabeçalho padrão das abas.
// Celular: barra fina com a logo à esquerda e o botão de tema à direita (como no Instagram),
// seguida do título grande da tela (como nos apps da Apple).
// Computador: a logo e o tema ficam no menu lateral, então aqui aparece só o título.
export function AppHeader({ title, subtitle, right }: Props) {
  const { colors } = useTheme();
  const isDesktop = useIsDesktop();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={{ paddingTop: isDesktop ? 40 : insets.top + 8 }}>
      {!isDesktop && (
        <View style={styles.topBar}>
          <BrandLogo size={18} />
          <View style={styles.actions}>
            <Pressable
              onPress={() => router.push('/ajuda')}
              accessibilityLabel="Ajuda e feedback"
              hitSlop={6}
              style={[styles.help, { backgroundColor: colors.fill }]}
            >
              <Ionicons name="help" size={20} color={colors.textPrimary} />
            </Pressable>
            <ThemeToggle />
          </View>
        </View>
      )}
      <View style={styles.titleRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.title, isDesktop && styles.titleDesktop, { color: colors.textPrimary }]} numberOfLines={2}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={2}>
              {subtitle}
            </Text>
          )}
        </View>
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  help: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginBottom: 20,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -0.6,
  },
  titleDesktop: {
    fontSize: 36,
    lineHeight: 42,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    fontFamily: 'DMSans_400Regular',
    marginTop: 4,
  },
});
