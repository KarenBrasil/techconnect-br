import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../src/theme/ThemeContext';

type Props = {
  titulo: string;
  empresa?: string;
  detalhe?: string; // ex.: "Remoto · Alemanha" ou "há 2 h"
  exclusiva?: boolean;
  onPress: () => void;
};

// Linha de vaga no estilo de lista da Apple: inicial da empresa, título, empresa e detalhe, seta à direita.
export function JobRow({ titulo, empresa, detalhe, exclusiva, onPress }: Props) {
  const { colors } = useTheme();
  const inicial = ((exclusiva && empresa) || titulo || '?').trim().charAt(0).toUpperCase();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed, hovered }: any) => [
        styles.row,
        { backgroundColor: colors.cardBackground },
        hovered && { backgroundColor: colors.fill },
        pressed && { opacity: 0.7 },
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: exclusiva ? colors.primaryLight : colors.fill }]}>
        <Text style={[styles.avatarText, { color: exclusiva ? colors.brandText : colors.textSecondary }]}>{inicial}</Text>
      </View>
      <View style={styles.texts}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
          {titulo}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
          {[exclusiva ? empresa || 'Empresa confidencial' : null, detalhe].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
    fontFamily: 'DMSans_600SemiBold',
  },
  meta: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: 'DMSans_400Regular',
    marginTop: 2,
  },
});
