// src/theme/colors.ts
// TechConnect Design System v3: inspirado nas interfaces da Apple.
// Fundo cinza-claro, cartões brancos, texto quase preto e uma única cor de destaque (o verde da marca).
// Os nomes das chaves foram mantidos para não quebrar as telas existentes.

export const lightColors = {
  // Fundos
  background: '#F5F5F7',
  cardBackground: '#FFFFFF',
  tabBackground: '#FFFFFF',
  elevated: '#FFFFFF',
  fill: '#E8E8ED', // fundo de campos, chips e botões secundários

  // Marca: verde-limão para preenchimentos, verde escuro para textos e ícones ativos
  primary: '#7AE04A',
  primaryDark: '#1D4D0A', // texto sobre o verde-limão
  primaryLight: 'rgba(122, 224, 74, 0.16)',
  brandText: '#2E8B1E', // verde legível sobre fundo claro

  // "secondary" e "accent" agora seguem a marca: uma cor de destaque só
  secondary: '#2E8B1E',
  secondaryLight: 'rgba(46, 139, 30, 0.10)',

  // Ilustrações
  illustrationGreen: '#1DB886',
  illustrationGray: '#C8C8C8',

  // Texto
  textPrimary: '#1D1D1F',
  textSecondary: '#6E6E73',
  textTertiary: '#A1A1A6',
  textInverse: '#FFFFFF',

  // Interface
  border: '#E5E5EA',
  separator: 'rgba(60, 60, 67, 0.12)',
  danger: '#FF3B30',
  success: '#34C759',

  // Navegação
  tabActive: '#1D1D1F',
  tabInactive: '#8E8E93',

  // Apelidos de compatibilidade
  bg: '#F5F5F7',
  surface: '#FFFFFF',
  textMain: '#1D1D1F',
  textLight: '#FFFFFF',
  accent: '#2E8B1E',
  error: '#FF3B30',
  warning: '#FF9F0A',
  white: '#FFFFFF',
  black: '#000000',
};

export const darkColors: typeof lightColors = {
  background: '#000000',
  cardBackground: '#1C1C1E',
  tabBackground: '#000000',
  elevated: '#2C2C2E',
  fill: '#2C2C2E',

  primary: '#7AE04A',
  primaryDark: '#1D4D0A',
  primaryLight: 'rgba(122, 224, 74, 0.18)',
  brandText: '#8BE85E',

  secondary: '#8BE85E',
  secondaryLight: 'rgba(139, 232, 94, 0.14)',

  illustrationGreen: '#1DB886',
  illustrationGray: '#555566',

  textPrimary: '#F5F5F7',
  textSecondary: '#98989D',
  textTertiary: '#636366',
  textInverse: '#000000',

  border: '#38383A',
  separator: 'rgba(84, 84, 88, 0.6)',
  danger: '#FF453A',
  success: '#30D158',

  tabActive: '#F5F5F7',
  tabInactive: '#8E8E93',

  bg: '#000000',
  surface: '#1C1C1E',
  textMain: '#F5F5F7',
  textLight: '#FFFFFF',
  accent: '#8BE85E',
  error: '#FF453A',
  warning: '#FFD60A',
  white: '#FFFFFF',
  black: '#000000',
};

export type ThemeColors = typeof lightColors;
