import { useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../src/theme/ThemeContext';

// Caixa de seleção de país com busca: abre uma lista que dá para filtrar digitando.
type Props = {
  valor: string;                       // país escolhido ou o rótulo de "todos"
  todos: string;                       // rótulo da opção "Todos os países"
  opcoes: [string, number][];          // [nome, quantidade de vagas]
  total: number;
  onChange: (pais: string) => void;
};

const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function CountryPicker({ valor, todos, opcoes, total, onChange }: Props) {
  const { colors } = useTheme();
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');

  const filtradas = useMemo(() => {
    const t = normalizar(busca.trim());
    return t ? opcoes.filter(([nome]) => normalizar(nome).includes(t)) : opcoes;
  }, [opcoes, busca]);

  const escolher = (p: string) => {
    onChange(p);
    setAberto(false);
    setBusca('');
  };

  const Linha = ({ nome, qtd }: { nome: string; qtd: number }) => {
    const ativo = valor === nome;
    return (
      <Pressable
        onPress={() => escolher(nome)}
        style={({ hovered }: any) => [styles.opcao, { backgroundColor: hovered ? colors.fill : 'transparent' }]}
      >
        <Text style={[styles.opcaoTexto, { color: colors.textPrimary }, ativo && styles.opcaoAtiva]} numberOfLines={1}>{nome}</Text>
        <Text style={[styles.qtd, { color: colors.textTertiary }]}>{qtd}</Text>
        <View style={{ width: 22, alignItems: 'flex-end' }}>
          {ativo && <Ionicons name="checkmark" size={18} color={colors.brandText} />}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setAberto(!aberto)}
        accessibilityLabel="Escolher país"
        style={[styles.campo, { backgroundColor: colors.cardBackground, borderColor: aberto ? colors.textPrimary : colors.border }]}
      >
        <Ionicons name="globe-outline" size={18} color={colors.textSecondary} />
        <Text style={[styles.campoTexto, { color: colors.textPrimary }]} numberOfLines={1}>{valor}</Text>
        {valor !== todos && (
          <Pressable onPress={() => escolher(todos)} hitSlop={8} accessibilityLabel="Limpar país">
            <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
          </Pressable>
        )}
        <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
      </Pressable>

      {aberto && (
        <View style={[styles.painel, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
          <View style={[styles.busca, { backgroundColor: colors.fill }]}>
            <Ionicons name="search" size={16} color={colors.textTertiary} />
            <TextInput
              autoFocus
              value={busca}
              onChangeText={setBusca}
              placeholder="Pesquisar país ou região"
              placeholderTextColor={colors.textTertiary}
              style={[styles.buscaInput, { color: colors.textPrimary }, { outlineStyle: 'none' } as any]}
            />
          </View>
          <ScrollView style={styles.lista} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {!busca && <Linha nome={todos} qtd={total} />}
            {filtradas.map(([nome, qtd]) => <Linha key={nome} nome={nome} qtd={qtd} />)}
            {filtradas.length === 0 && (
              <Text style={[styles.vazio, { color: colors.textSecondary }]}>Nenhum país encontrado.</Text>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  campo: { height: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  campoTexto: { flex: 1, fontSize: 15, fontFamily: 'DMSans_500Medium' },
  painel: { marginTop: 6, borderRadius: 12, borderWidth: 1, padding: 8 },
  busca: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 10, height: 40, marginBottom: 6 },
  buscaInput: { flex: 1, fontSize: 15, fontFamily: 'DMSans_400Regular', height: 40 },
  lista: { maxHeight: 280 },
  opcao: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 10, borderRadius: 8, gap: 8 },
  opcaoTexto: { flex: 1, fontSize: 15, fontFamily: 'DMSans_400Regular' },
  opcaoAtiva: { fontFamily: 'DMSans_700Bold' },
  qtd: { fontSize: 13, fontFamily: 'DMSans_400Regular' },
  vazio: { fontSize: 14, fontFamily: 'DMSans_400Regular', padding: 12, textAlign: 'center' },
});
