import { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, getDocs } from 'firebase/firestore';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { db, auth } from '../../src/services/firebaseConfig';
import { buscarVagasComCache, calcularTempoRelativo, VagaExterna } from '../../src/services/vagasExternas';
import { VagaInterna, vagaAberta, resumoVaga } from '../../src/services/vagasInternas';
import { detectarPais } from '../../src/services/paises';
import { salvarFavorito, removerFavorito, buscarFavoritos } from '../../src/services/favoritos';
import { FilterChip, TextInputField } from '../../components/ui';
import { AppHeader } from '../../components/AppHeader';
import { CountryPicker } from '../../components/CountryPicker';
import { useTheme } from '../../src/theme/ThemeContext';
import { useIsDesktop } from '../../hooks/useLayout';

// Formato único para as duas listas (do mundo e exclusivas)
type Item = {
  id: string;
  titulo: string;
  empresa: string;
  detalhe: string;
  pais: string;
  tags: string[];
  tempo: string;
  exclusiva: boolean;
  aberta: boolean;
  fonte?: string;
  link?: string;
};

const GRUPOS: { chave: 'modalidade' | 'contrato' | 'nivel'; rotulo: string; opcoes: string[] }[] = [
  { chave: 'modalidade', rotulo: 'Modalidade', opcoes: ['Remoto', 'Híbrido', 'Presencial'] },
  { chave: 'contrato', rotulo: 'Contrato', opcoes: ['CLT', 'PJ', 'Freelance', 'Estágio', 'Tempo integral'] },
  { chave: 'nivel', rotulo: 'Nível', opcoes: ['Júnior', 'Pleno', 'Sênior', 'Liderança'] },
];

const TODOS = 'Todos os países';

function deExterna(v: VagaExterna): Item {
  return {
    id: v.id, titulo: v.titulo, empresa: v.empresa, detalhe: v.local, pais: v.pais, tags: v.tags,
    tempo: v.tempoPostagem, exclusiva: false, aberta: true, fonte: v.fonte, link: v.link,
  };
}

function deInterna(v: VagaInterna): Item {
  const pais = v.pais ? detectarPais(v.pais, v.pais) : 'Brasil';
  return {
    id: v.id, titulo: v.titulo, empresa: v.empresa, detalhe: resumoVaga(v) || pais, pais,
    tags: [v.modalidade, v.contrato, v.nivel].filter(Boolean) as string[],
    tempo: v.criadoEm ? calcularTempoRelativo(v.criadoEm) : '', exclusiva: true, aberta: vagaAberta(v),
  };
}

export default function SearchScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const isDesktop = useIsDesktop();
  const params = useLocalSearchParams<{ aba?: string }>();
  const [aba, setAba] = useState<'externas' | 'internas'>(params.aba === 'internas' ? 'internas' : 'externas');
  const [texto, setTexto] = useState('');
  const [pais, setPais] = useState(TODOS);
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [externas, setExternas] = useState<Item[]>([]);
  const [internas, setInternas] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [favoritos, setFavoritos] = useState<Record<string, string>>({});
  const [salvandoFav, setSalvandoFav] = useState<string | null>(null);
  const userId = auth.currentUser?.uid;

  // Atalhos da Início ("Ver todas" das exclusivas) abrem direto na aba certa
  useEffect(() => {
    if (params.aba === 'internas' || params.aba === 'externas') setAba(params.aba);
  }, [params.aba]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, 'vagas'));
        const lista = snap.docs
          .map((d) => deInterna({ id: d.id, ...d.data() } as VagaInterna))
          .sort((a, b) => Number(b.aberta) - Number(a.aberta)); // encerradas no fim
        setInternas(lista);
      } catch (e) {
        console.log('Erro vagas exclusivas:', e);
      }
      try {
        setExternas((await buscarVagasComCache()).map(deExterna));
      } catch (e) {
        console.log('Erro vagas do mundo:', e);
      }
      if (userId) {
        try {
          const mapa: Record<string, string> = {};
          (await buscarFavoritos(userId)).forEach((f) => (mapa[f.vagaId] = f.id!));
          setFavoritos(mapa);
        } catch {}
      }
      setLoading(false);
    })();
  }, []);

  // Ao trocar de aba, o país escolhido pode não existir na outra lista
  useEffect(() => setPais(TODOS), [aba]);

  const base = aba === 'externas' ? externas : internas;

  // Países presentes na lista atual, do mais comum ao menos comum
  const paises = useMemo(() => {
    const contagem: Record<string, number> = {};
    base.forEach((v) => (contagem[v.pais] = (contagem[v.pais] || 0) + 1));
    return Object.entries(contagem).sort((a, b) => b[1] - a[1]);
  }, [base]);

  const resultado = useMemo(() => {
    const termo = texto.trim().toLowerCase();
    return base.filter((v) => {
      if (pais !== TODOS && v.pais !== pais) return false;
      if (termo && !`${v.titulo} ${v.empresa} ${v.detalhe} ${v.tags.join(' ')}`.toLowerCase().includes(termo)) return false;
      return Object.values(filtros).every((f) => !f || v.tags.includes(f));
    });
  }, [base, texto, pais, filtros]);

  const qtdFiltros = Object.values(filtros).filter(Boolean).length;

  const alternarFavorito = async (v: Item) => {
    if (!userId) return router.push('/login');
    setSalvandoFav(v.id);
    try {
      if (favoritos[v.id]) {
        await removerFavorito(favoritos[v.id]);
        setFavoritos((p) => {
          const n = { ...p };
          delete n[v.id];
          return n;
        });
      } else {
        await salvarFavorito({ userId, vagaId: v.id, titulo: v.titulo, empresa: v.empresa, fonte: v.fonte || 'TechConnect', link: v.link });
        const mapa: Record<string, string> = {};
        (await buscarFavoritos(userId)).forEach((f) => (mapa[f.vagaId] = f.id!));
        setFavoritos(mapa);
      }
    } finally {
      setSalvandoFav(null);
    }
  };

  const cabecalho = (
    <View>
      <AppHeader title="Buscar vagas" subtitle="Filtre por país, modalidade, contrato e nível." />

      <View style={styles.searchRow}>
        <View style={{ flex: 1 }}>
          <TextInputField placeholder="Cargo, empresa ou tecnologia" icon="search" value={texto} onChangeText={setTexto} style={{ marginBottom: 0 }} />
        </View>
        <Pressable
          onPress={() => setMostrarFiltros(!mostrarFiltros)}
          accessibilityLabel="Mostrar filtros"
          style={[styles.filterBtn, { backgroundColor: mostrarFiltros || qtdFiltros ? colors.textPrimary : colors.cardBackground, borderColor: colors.border }]}
        >
          <Ionicons name="options-outline" size={20} color={mostrarFiltros || qtdFiltros ? colors.background : colors.textPrimary} />
          {qtdFiltros > 0 && <Text style={[styles.filterCount, { color: colors.background }]}>{qtdFiltros}</Text>}
        </Pressable>
      </View>

      {mostrarFiltros && (
        <View style={[styles.filterPanel, { backgroundColor: colors.cardBackground }]}>
          {GRUPOS.map((g) => (
            <View key={g.chave} style={{ marginBottom: 8 }}>
              <Text style={[styles.filterLabel, { color: colors.textSecondary }]}>{g.rotulo}</Text>
              <View style={styles.chips}>
                {g.opcoes.map((op) => (
                  <FilterChip
                    key={op}
                    label={op}
                    active={filtros[g.chave] === op}
                    onPress={() => setFiltros((f) => ({ ...f, [g.chave]: f[g.chave] === op ? '' : op }))}
                  />
                ))}
              </View>
            </View>
          ))}
          {qtdFiltros > 0 && (
            <Pressable onPress={() => setFiltros({})}>
              <Text style={[styles.clear, { color: colors.brandText }]}>Limpar filtros</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={[styles.segmented, { backgroundColor: colors.fill }]}>
        {(['externas', 'internas'] as const).map((op) => (
          <Pressable key={op} onPress={() => setAba(op)} style={[styles.segment, aba === op && [styles.segmentActive, { backgroundColor: colors.cardBackground }]]}>
            <Text style={[styles.segmentText, { color: colors.textPrimary }, aba === op && styles.segmentTextActive]}>
              {op === 'externas' ? `Do mundo (${externas.length})` : `Exclusivas (${internas.filter((v) => v.aberta).length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      {paises.length > 1 && (
        <CountryPicker valor={pais} todos={TODOS} opcoes={paises} total={base.length} onChange={setPais} />
      )}

      <Text style={[styles.counter, { color: colors.textSecondary }]}>
        {loading ? 'Carregando vagas…' : `${resultado.length} vaga${resultado.length === 1 ? '' : 's'}`}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        key={isDesktop ? 'grade' : 'lista'}
        numColumns={isDesktop ? 2 : 1}
        columnWrapperStyle={isDesktop ? { gap: 12 } : undefined}
        data={loading ? [] : resultado}
        keyExtractor={(v) => v.id}
        ListHeaderComponent={cabecalho}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.textSecondary} style={{ marginTop: 40 }} />
          ) : (
            <View style={[styles.empty, { backgroundColor: colors.cardBackground }]}>
              <Ionicons name="search-outline" size={28} color={colors.textTertiary} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Nenhuma vaga com esses filtros</Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Tente outro país, outra palavra ou limpe os filtros.</Text>
            </View>
          )
        }
        renderItem={({ item: v }) => (
          <Pressable
            onPress={() => router.push(v.exclusiva ? `/job/${v.id}` : `/job/${v.id}?fonte=${v.fonte || ''}`)}
            style={({ pressed, hovered }: any) => [
              styles.item,
              isDesktop && { flex: 1 },
              { backgroundColor: hovered ? colors.fill : colors.cardBackground, opacity: pressed ? 0.7 : v.aberta ? 1 : 0.6 },
            ]}
          >
            <View style={styles.itemTop}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.itemTitle, { color: colors.textPrimary }]} numberOfLines={2}>{v.titulo}</Text>
                {v.exclusiva && <Text style={[styles.itemMeta, { color: colors.textSecondary }]} numberOfLines={1}>{v.empresa || 'Empresa confidencial'}</Text>}
                <Text style={[styles.itemMeta, { color: colors.textSecondary }]} numberOfLines={1}>{v.detalhe}</Text>
              </View>
              <Pressable onPress={() => alternarFavorito(v)} disabled={salvandoFav === v.id} hitSlop={10} accessibilityLabel="Salvar nos favoritos">
                <Ionicons name={favoritos[v.id] ? 'heart' : 'heart-outline'} size={22} color={favoritos[v.id] ? colors.danger : colors.textTertiary} />
              </Pressable>
            </View>
            <View style={styles.itemBottom}>
              {!v.aberta && <Badge texto="Encerrada" />}
              {v.exclusiva && v.aberta && <Badge texto="Exclusiva" destaque />}
              {v.tags.slice(0, 3).map((t) => <Badge key={t} texto={t} />)}
              <Text style={[styles.itemTime, { color: colors.textTertiary }]}>{v.tempo}</Text>
            </View>
          </Pressable>
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

function Badge({ texto, destaque }: { texto: string; destaque?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: destaque ? colors.primaryLight : colors.fill }]}>
      <Text style={[styles.badgeText, { color: destaque ? colors.brandText : colors.textSecondary }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingBottom: 48, gap: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  filterBtn: { height: 48, minWidth: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  filterCount: { fontSize: 14, fontFamily: 'DMSans_700Bold' },
  filterPanel: { borderRadius: 16, padding: 16, paddingBottom: 8, marginBottom: 12 },
  filterLabel: { fontSize: 13, fontFamily: 'DMSans_600SemiBold', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  clear: { fontSize: 14, fontFamily: 'DMSans_600SemiBold', paddingVertical: 8 },
  segmented: { flexDirection: 'row', borderRadius: 10, padding: 2, marginBottom: 12 },
  segment: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segmentActive: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segmentText: { fontSize: 14, fontFamily: 'DMSans_500Medium' },
  segmentTextActive: { fontFamily: 'DMSans_700Bold' },
  counter: { fontSize: 13, fontFamily: 'DMSans_400Regular', marginBottom: 12 },
  item: { borderRadius: 16, padding: 16 },
  itemTop: { flexDirection: 'row', gap: 12 },
  itemTitle: { fontSize: 16, lineHeight: 21, fontFamily: 'DMSans_700Bold', marginBottom: 4 },
  itemMeta: { fontSize: 14, lineHeight: 19, fontFamily: 'DMSans_400Regular' },
  itemBottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 12 },
  itemTime: { fontSize: 12, fontFamily: 'DMSans_400Regular', marginLeft: 'auto' },
  badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 12, fontFamily: 'DMSans_600SemiBold' },
  empty: { borderRadius: 16, padding: 24, alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 16, fontFamily: 'DMSans_700Bold' },
  emptyText: { fontSize: 14, fontFamily: 'DMSans_400Regular', textAlign: 'center' },
});
