import React from 'react';
import { View, Text, TextInput, StyleSheet, ViewStyle, TextInputProps , StyleProp } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../src/theme/ThemeContext';

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: 'DMSans_600SemiBold',
    marginBottom: 6,
  },
  inputField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
    fontSize: 16,
  },
});

export const Card = ({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) => {
  const { colors } = useTheme();
  return (
  <View style={[styles.card, { backgroundColor: colors.cardBackground, shadowColor: colors.black }, style]}>
    {children}
  </View>
)};

export const TextInputField = ({
  placeholder,
  value,
  onChangeText,
  icon,
  secureTextEntry = false,
  label,
  style,
  ...props
}: {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  icon?: string;
  secureTextEntry?: boolean;
  label?: string;
  style?: StyleProp<ViewStyle>;
} & TextInputProps) => {
  const { colors, isDark } = useTheme();
  return (
  <View style={[styles.inputContainer, style]}>
    {label && <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{label}</Text>}
    <View style={[styles.inputField, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
      {icon && (
        <MaterialIcons
          name={icon as any}
          size={18}
          color={colors.textSecondary}
          style={styles.inputIcon}
        />
      )}
      <TextInput
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        style={[styles.input, { paddingLeft: icon ? 40 : 14, color: colors.textMain }]}
        placeholderTextColor={colors.textSecondary}
        {...props}
      />
    </View>
  </View>
)};
