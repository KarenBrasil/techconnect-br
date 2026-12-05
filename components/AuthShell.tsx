import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { IlluNetworking } from '../assets/illustrations';
import { useTheme } from '../src/theme/ThemeContext';
import { useIsDesktop } from '../hooks/useLayout';

// Moldura das telas de entrada (boas-vindas, login, cadastro, senha).
// Computador: tela dividida, com a apresentação do app à esquerda e o formulário à direita.
// Celular: só o conteúdo, com o botão de tema no canto.
export function AuthShell({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const isDesktop = useIsDesktop();

  if (!isDesktop) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={styles.mobileToggle}>
          <ThemeToggle />
        </View>
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.split, { backgroundColor: colors.background }]}>
      <View style={[styles.brandPanel, { backgroundColor: colors.cardBackground, borderRightColor: colors.border }]}>
        <BrandLogo size={24} />
        <View style={styles.brandMiddle}>
          <IlluNetworking width={340} height={300} />
          <Text style={[styles.headline, { color: colors.textPrimary }]}>
            Vagas de tecnologia do mundo todo, em um só lugar.
          </Text>
          <Text style={[styles.lead, { color: colors.textSecondary }]}>
            Reunimos oportunidades de várias fontes e vagas exclusivas publicadas por recrutadores e empresas.
          </Text>
        </View>
        <Text style={[styles.small, { color: colors.textTertiary }]}>TechConnect · por Karen Brasil</Text>
      </View>

      <View style={styles.formPanel}>
        <View style={styles.desktopToggle}>
          <ThemeToggle />
        </View>
        <View style={styles.formInner}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mobileToggle: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
  },
  split: {
    flex: 1,
    flexDirection: 'row',
  },
  brandPanel: {
    width: '46%',
    maxWidth: 640,
    paddingHorizontal: 56,
    paddingVertical: 44,
    borderRightWidth: StyleSheet.hairlineWidth,
    justifyContent: 'space-between',
  },
  brandMiddle: {
    gap: 16,
    alignItems: 'flex-start',
  },
  headline: {
    fontSize: 40,
    lineHeight: 46,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -1,
    marginTop: 24,
  },
  lead: {
    fontSize: 17,
    lineHeight: 25,
    fontFamily: 'DMSans_400Regular',
    maxWidth: 460,
  },
  small: {
    fontSize: 13,
    fontFamily: 'DMSans_400Regular',
  },
  formPanel: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopToggle: {
    position: 'absolute',
    top: 24,
    right: 24,
    zIndex: 10,
  },
  formInner: {
    width: '100%',
    maxWidth: 440,
    flex: 1,
  },
});
