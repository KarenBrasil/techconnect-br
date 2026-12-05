import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../src/theme/ThemeContext';
import { SIDEBAR_WIDTH } from '../hooks/useLayout';
import { TAB_ICONS, TAB_LABELS } from './tabIcons';

// Menu lateral da versão para computador, no estilo do Instagram:
// logo no topo, itens com ícone + nome, e ajuda/tema no rodapé.
export function DesktopSidebar({ state, navigation, isAdmin }: BottomTabBarProps & { isAdmin: boolean }) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={[styles.sidebar, { backgroundColor: colors.tabBackground, borderRightColor: colors.border }]}>
      <View style={styles.logo}>
        <BrandLogo size={22} />
      </View>

      <View style={{ gap: 4 }}>
        {state.routes.map((route, index) => {
          if (!TAB_ICONS[route.name]) return null;
          if (route.name === 'admin' && !isAdmin) return null;
          const focused = state.index === index;
          const [ativo, inativo] = TAB_ICONS[route.name];

          return (
            <Pressable
              key={route.key}
              accessibilityRole="link"
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={({ hovered, pressed }: any) => [
                styles.item,
                (hovered || focused) && { backgroundColor: colors.fill },
                pressed && { opacity: 0.6 },
              ]}
            >
              <Ionicons name={focused ? ativo : inativo} size={24} color={colors.textPrimary} />
              <Text
                style={[
                  styles.label,
                  { color: colors.textPrimary, fontFamily: focused ? 'DMSans_700Bold' : 'DMSans_500Medium' },
                ]}
              >
                {TAB_LABELS[route.name]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={() => router.push('/ajuda')}
          style={({ hovered, pressed }: any) => [styles.item, hovered && { backgroundColor: colors.fill }, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="help-circle-outline" size={24} color={colors.textPrimary} />
          <Text style={[styles.label, { color: colors.textPrimary, fontFamily: 'DMSans_500Medium' }]}>Ajuda e feedback</Text>
        </Pressable>
        <ThemeToggle withLabel />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: SIDEBAR_WIDTH,
    height: '100%',
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingTop: 32,
    paddingBottom: 20,
  },
  logo: {
    paddingHorizontal: 12,
    marginBottom: 32,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  label: {
    fontSize: 15,
  },
  footer: {
    marginTop: 'auto',
    gap: 4,
  },
});
