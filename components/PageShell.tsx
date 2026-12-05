import { ReactNode } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../src/theme/ThemeContext';

// Moldura das páginas avulsas (Ajuda, Avaliação): barra com "Voltar", logo e botão de tema,
// e o conteúdo numa coluna central confortável de ler, no celular e no computador.
export function PageShell({ children, maxWidth = 680 }: { children: ReactNode; maxWidth?: number }) {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const voltar = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.bar, { paddingTop: insets.top + 8, borderBottomColor: colors.separator, backgroundColor: colors.background }]}>
        <View style={[styles.barInner, { maxWidth }]}>
          <Pressable onPress={voltar} hitSlop={8} style={styles.back} accessibilityLabel="Voltar">
            <Ionicons name="chevron-back" size={22} color={colors.brandText} />
            <Text style={[styles.backText, { color: colors.brandText }]}>Voltar</Text>
          </Pressable>
          <BrandLogo size={18} />
          <View style={styles.right}><ThemeToggle /></View>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.col, { maxWidth }]}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 8, paddingHorizontal: 20 },
  barInner: { width: '100%', alignSelf: 'center', height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { flexDirection: 'row', alignItems: 'center', width: 96 },
  backText: { fontSize: 16, fontFamily: 'DMSans_500Medium' },
  right: { width: 96, alignItems: 'flex-end' },
  scroll: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 64 },
  col: { width: '100%', alignSelf: 'center' },
});
