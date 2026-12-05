import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';

const styles = StyleSheet.create({
  tag: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  tagText: {
    fontSize: 12,
    fontFamily: 'DMSans_600SemiBold',
  },
  chip: {
    borderRadius: 100,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    fontSize: 14,
    fontFamily: 'DMSans_500Medium',
  },
  chipActiveText: {
    fontWeight: '700',
  },
});

const TAG_COLORS = {
  green: { bg: '#EDFBE3', text: '#1E5E06' },
  purple: { bg: '#EDE9FE', text: '#7C3AED' },
  gray: { bg: '#F0F0F5', text: '#555566' },
};

export const Tag = ({
  label,
  variant = 'gray',
}: {
  label: string;
  variant?: 'green' | 'purple' | 'gray';
}) => {
  const { isDark, colors: themeColors } = useTheme();
  
  // Adapt tag colors for dark mode
  const getTagColors = () => {
    if (variant === 'green') return { bg: isDark ? 'rgba(30, 94, 6, 0.2)' : '#EDFBE3', text: isDark ? '#4ADE80' : '#1E5E06' };
    if (variant === 'purple') return { bg: themeColors.primaryLight, text: themeColors.brandText };
    return { bg: themeColors.fill, text: themeColors.textSecondary };
  };
  
  const colors = getTagColors();

  return (
    <View style={[styles.tag, { backgroundColor: colors.bg }]}>
      <Text style={[styles.tagText, { color: colors.text }]}>{label}</Text>
    </View>
  );
};

export const FilterChip = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) => {
  const { colors, isDark } = useTheme();
  return (
  <TouchableOpacity
    style={[
      styles.chip,
      { backgroundColor: colors.cardBackground, borderColor: colors.border },
      active && {
        backgroundColor: colors.textPrimary,
        borderColor: colors.textPrimary,
      },
    ]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[styles.chipText, { color: active ? colors.background : colors.textPrimary }, active && styles.chipActiveText]}>
      {label}
    </Text>
  </TouchableOpacity>
)};
