import { isAdminUser } from '../../src/services/admin';
import { useState, useEffect } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import { auth } from '../../src/services/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { useTheme } from '../../src/theme/ThemeContext';
import { useContentPadding, useIsDesktop } from '../../hooks/useLayout';
import { DesktopSidebar } from '../../components/DesktopSidebar';
import { TAB_ICONS, TAB_LABELS } from '../../components/tabIcons';

// Larguras máximas do conteúdo no computador.
const LARGURA_LISTAS = 1080;
const LARGURA_FORMULARIOS = 720;

export default function TabLayout() {
  const [isAdmin, setIsAdmin] = useState(false);
  const { colors } = useTheme();
  const isDesktop = useIsDesktop();
  const paddingListas = useContentPadding(LARGURA_LISTAS);
  const paddingFormularios = useContentPadding(LARGURA_FORMULARIOS);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setIsAdmin(isAdminUser(user));
    });
    return unsubscribe;
  }, []);

  const icone = (nome: string) => ({ focused, color }: { focused: boolean; color: string }) => (
    <Ionicons name={TAB_ICONS[nome][focused ? 0 : 1]} size={26} color={color} />
  );

  // Celular: barra simples no rodapé, só com ícones (como no Instagram).
  const mobileOptions = {
    tabBarShowLabel: false,
    tabBarActiveTintColor: colors.tabActive,
    tabBarInactiveTintColor: colors.tabActive,
    tabBarStyle: {
      backgroundColor: colors.tabBackground,
      borderTopColor: colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      elevation: 0,
      shadowOpacity: 0,
    },
    sceneStyle: { backgroundColor: colors.background },
  };

  // Computador: menu lateral próprio e conteúdo centralizado.
  const desktopOptions = {
    tabBarPosition: 'left' as const,
    sceneStyle: { backgroundColor: colors.background, paddingHorizontal: paddingListas },
  };

  const larguraFormulario = isDesktop
    ? { sceneStyle: { backgroundColor: colors.background, paddingHorizontal: paddingFormularios } }
    : {};

  return (
    <Tabs
      tabBar={isDesktop ? (props) => <DesktopSidebar {...props} isAdmin={isAdmin} /> : undefined}
      screenOptions={{
        headerShown: false,
        ...(isDesktop ? desktopOptions : mobileOptions),
      }}
    >
      <Tabs.Screen name="index" options={{ title: TAB_LABELS.index, tabBarIcon: icone('index') }} />
      <Tabs.Screen name="search" options={{ title: TAB_LABELS.search, tabBarIcon: icone('search') }} />
      <Tabs.Screen
        name="post-job"
        options={{ title: TAB_LABELS['post-job'], tabBarIcon: icone('post-job'), ...larguraFormulario }}
      />
      <Tabs.Screen name="favorites" options={{ title: TAB_LABELS.favorites, tabBarIcon: icone('favorites') }} />
      <Tabs.Screen
        name="profile"
        options={{ title: TAB_LABELS.profile, tabBarIcon: icone('profile'), ...larguraFormulario }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: TAB_LABELS.admin,
          tabBarIcon: icone('admin'),
          href: isAdmin ? '/admin' : null,
        }}
      />
    </Tabs>
  );
}
