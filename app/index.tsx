import { View, Text, StyleSheet, StatusBar, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IlluOnboarding } from '../assets/illustrations';
import { PrimaryButton } from '../components/ui';
import { BrandLogo } from '../components/BrandLogo';
import { AuthShell } from '../components/AuthShell';
import { useTheme } from '../src/theme/ThemeContext';
import { useIsDesktop } from '../hooks/useLayout';

export default function Index() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const isDesktop = useIsDesktop();

  return (
    <AuthShell>
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 24 }]}>
        <StatusBar translucent backgroundColor="transparent" barStyle={isDark ? 'light-content' : 'dark-content'} />

        {!isDesktop && (
          <>
            <View style={styles.logo}>
              <BrandLogo size={22} />
            </View>
            <View style={styles.illustrationWrapper}>
              <IlluOnboarding width={260} height={230} />
            </View>
          </>
        )}

        <View style={[styles.bottomContent, isDesktop && styles.bottomDesktop]}>
          <Text style={[styles.title, isDesktop && styles.titleDesktop, { color: colors.textPrimary }]}>
            Sua próxima vaga em tecnologia começa aqui.
          </Text>
          <Text style={[styles.subtitle, isDesktop && styles.leftAligned, { color: colors.textSecondary }]}>
            Vagas do Brasil e do mundo, reunidas em um só app, mais vagas exclusivas de recrutadores e empresas.
          </Text>

          <View style={styles.actions}>
            <PrimaryButton label="Criar conta grátis" onPress={() => router.push('/register')} />
            <TouchableOpacity style={styles.ghostButton} onPress={() => router.push('/login')}>
              <Text style={[styles.ghostButtonText, { color: colors.brandText }]}>Já tenho uma conta</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  logo: {
    alignItems: 'center',
  },
  illustrationWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  bottomContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  bottomDesktop: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: 12,
  },
  titleDesktop: {
    fontSize: 34,
    lineHeight: 40,
    textAlign: 'left',
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'DMSans_400Regular',
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 32,
  },
  leftAligned: {
    textAlign: 'left',
  },
  actions: {
    gap: 8,
    width: '100%',
  },
  ghostButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    width: '100%',
  },
  ghostButtonText: {
    fontSize: 16,
    fontFamily: 'DMSans_600SemiBold',
  },
});
