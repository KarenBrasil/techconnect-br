import { Platform, useWindowDimensions } from 'react-native';

// A partir desta largura a versão web usa o layout de computador
// (menu lateral, conteúdo largo e listas em colunas).
export const DESKTOP_BREAKPOINT = 1024;
export const SIDEBAR_WIDTH = 244;

export function useIsDesktop() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_BREAKPOINT;
}

// Espaçamento lateral para centralizar o conteúdo numa largura máxima,
// descontando o menu lateral.
export function useContentPadding(maxWidth: number) {
  const { width } = useWindowDimensions();
  const available = width - SIDEBAR_WIDTH;
  return Math.max((available - maxWidth) / 2, 40);
}
