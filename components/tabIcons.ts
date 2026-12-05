import type { Ionicons } from '@expo/vector-icons';

type IconName = keyof typeof Ionicons.glyphMap;

// Ícone [ativo, inativo] de cada aba: cheio quando selecionada, contorno quando não (como no Instagram).
export const TAB_ICONS: Record<string, [IconName, IconName]> = {
  index: ['home', 'home-outline'],
  search: ['search', 'search-outline'],
  'post-job': ['add-circle', 'add-circle-outline'],
  favorites: ['heart', 'heart-outline'],
  profile: ['person-circle', 'person-circle-outline'],
  admin: ['stats-chart', 'stats-chart-outline'],
};

export const TAB_LABELS: Record<string, string> = {
  index: 'Início',
  search: 'Buscar vagas',
  'post-job': 'Publicar vaga',
  favorites: 'Favoritos',
  profile: 'Perfil',
  admin: 'Painel admin',
};
