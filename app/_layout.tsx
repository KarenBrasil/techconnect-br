import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { 
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold
} from '@expo-google-fonts/dm-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

import { registrarAcesso } from '../src/services/metricas';


export const unstable_settings = {
  initialRouteName: 'index',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) {
      console.warn("Erro ao carregar fontes:", error);
      // Evitamos dar throw error aqui para não causar tela preta em produção
    }
  }, [error]);

  useEffect(() => {
    registrarAcesso();
  }, []);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded && !error) {
    return null;
  }

  return <RootLayoutNav />;
}

import { View, Platform, StyleSheet } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { useRouter, useSegments } from 'expo-router';
import { ThemeProvider as CustomThemeProvider, useTheme } from '../src/theme/ThemeContext';
import { LanguageProvider } from '../src/theme/LanguageContext';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Head from 'expo-router/head';
import { useIsDesktop } from '../hooks/useLayout';

function RootLayoutNav() {
  return (
    <SafeAreaProvider>
      <Head>
        <title>TechConnect | Vagas de tecnologia em um só lugar</title>
      </Head>
      <CustomThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </LanguageProvider>
      </CustomThemeProvider>
    </SafeAreaProvider>
  );
}

// Moldura do app: aplica o tema (claro/escuro) à navegação e ao fundo da página.
// No computador o app ocupa a tela inteira; em telas web médias fica numa coluna central.
function AppShell() {
  const { colors, isDark } = useTheme();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.body.style.backgroundColor = colors.background;
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    }
  }, [colors.background, isDark]);

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: colors.background, card: colors.cardBackground, text: colors.textPrimary, border: colors.border, primary: colors.brandText },
  };

  return (
    <ThemeProvider value={navTheme}>
      <View
        style={[
          styles.webContainer,
          Platform.OS === 'web' && !isDesktop && styles.webColumn,
          { backgroundColor: colors.background },
        ]}
      >
        <ProtectedLayout />
      </View>
    </ThemeProvider>
  );
}

function ProtectedLayout() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === 'login' || segments[0] === 'register' || segments[0] === 'forgot-password';
    const isProtected = segments[0] === '(tabs)' || segments[0] === 'job';
    
    // Só conta como logado quem já confirmou o e-mail (a conta admin é exceção, como no login)
    const adminEmail = process.env.EXPO_PUBLIC_ADMIN_EMAIL || 'ass.karenm@gmail.com';
    const logado = !!user && (user.emailVerified || user.email === adminEmail);

    if (!logado && isProtected) {
      // Se não estiver logado e tentar acessar área restrita, manda pro login
      router.replace('/login');
    } else if (logado && inAuthGroup) {
      // Se estiver logado e tentar acessar login/register, manda pras abas
      router.replace('/(tabs)');
    }
  }, [user, isLoading, segments]);

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="register" options={{ headerShown: false }} />
      <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="job/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="feedback" options={{ headerShown: false }} />
      <Stack.Screen name="ajuda" options={{ headerShown: false }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    width: '100%',
  },
  webColumn: {
    maxWidth: 560,
    marginHorizontal: 'auto',
  },
});
