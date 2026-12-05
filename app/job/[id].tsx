import { useState, useEffect, ReactNode } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../../src/services/firebaseConfig';
import { buscarVagasComCache } from '../../src/services/vagasExternas';
import { traduzirParaPortugues } from '../../src/services/traducao';
import { VagaInterna, vagaAberta, linkDeContato } from '../../src/services/vagasInternas';
import { salvarFavorito, removerFavorito, buscarFavoritos } from '../../src/services/favoritos';
import { PrimaryButton } from '../../components/ui';
import { useTheme } from '../../src/theme/ThemeContext';
import { useIsDesktop } from '../../hooks/useLayout';

// Prefixos que identificam vagas externas (não estão no Firestore)
const PREFIXOS_EXTERNOS = ['github-', 'remotive-', 'remoteok-', 'arbeit-', 'jooble-', 'infojobs-'];
const isVagaExterna = (id: string) => PREFIXOS_EXTERNOS.some((p) => id.startsWith(p));

type Detalhe = {
  id: string;
  titulo: string;
  empresa: string;
  descricao: string;
  info: { icone: keyof typeof Ionicons.glyphMap; rotulo: string; valor: string }[];
  requisitos: string[];
  linguagens: string[];
  beneficios: string[];
  destaques: string[];
  tags: string[];
  aberta: boolean;
  exclusiva: boolean;
  anunciante?: string;
  fonte?: string;
  link?: string;
  contato?: string;
};

export default function JobDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const isDesktop = useIsDesktop();
  const [vaga, setVaga] = useState<Detalhe | null>(null);
  const [loading, setLoading] = useState(true);
  const [favoritoId, setFavoritoId] = useState<string | null>(null);
  const [salvandoFav, setSalvandoFav] = useState(false);
  const [traduzindo, setTraduzindo] = useState(false);
  const userId = auth.currentUser?.uid;

  useEffect(() => {
    if (id) carregar(id);
  }, [id]);

  useEffect(() => {
    if (vaga && userId) verificarFavorito();
  }, [vaga, userId]);

  // Vagas do mundo: traduz o pequeno resumo para português ao abrir
  useEffect(() => {
    if (!vaga || vaga.exclusiva || !vaga.descricao) return;
    let ativo = true;
    setTraduzindo(true);
    traduzirParaPortugues(`${vaga.id}_${vaga.descricao.length}`, [vaga.descricao])
      .then(([t]) => ativo && t && setVaga((v) => v && { ...v, descricao: t }))
      .finally(() => ativo && setTraduzindo(false));
    return () => { ativo = false; };
  }, [vaga?.id]);

  const verificarFavorito = async () => {
    if (!userId) return;
    try {
      const fav = (await buscarFavoritos(userId)).find((f) => f.vagaId === id);
      setFavoritoId(fav?.id || null);
    } catch {}
  };

  const carregar = async (vagaId: string) => {
    try {
      if (isVagaExterna(vagaId)) {
        const v = (await buscarVagasComCache()).find((x) => x.id === vagaId);
        if (v) {
          setVaga({
            id: v.id,
            titulo: v.titulo,
            empresa: v.empresa,
            descricao: v.descricao,
            info: [
              { icone: 'location-outline', rotulo: 'Local', valor: v.local },
              { icone: 'time-outline', rotulo: 'Publicada', valor: v.tempoPostagem },
            ],
            destaques: [...v.tags, ...(v.destaques || [])],
            requisitos: [],
            linguagens: v.tecnologias || [],
            beneficios: [],
            tags: [],
            aberta: true,
            exclusiva: false,
            fonte: v.fonte,
            link: v.link,
          });
        }
      } else {
        const snap = await getDoc(doc(db, 'vagas', vagaId));
        if (snap.exists()) {
          const d = { id: snap.id, ...snap.data() } as VagaInterna;
          const local = d.modalidade === 'Remoto' ? `Remoto · ${d.pais || 'Brasil'}` : [d.cidade, d.pais].filter(Boolean).join(', ');
          setVaga({
            id: d.id,
            titulo: d.titulo,
            empresa: d.empresa,
            descricao: d.descricao,
            info: [
              { icone: 'location-outline', rotulo: 'Local', valor: local },
              { icone: 'laptop-outline', rotulo: 'Modalidade', valor: d.modalidade || '' },
              { icone: 'document-text-outline', rotulo: 'Contrato', valor: d.contrato && d.contrato !== 'Não informado' ? d.contrato : '' },
              { icone: 'trending-up-outline', rotulo: 'Nível', valor: d.nivel || '' },
              { icone: 'cash-outline', rotulo: 'Salário', valor: d.salario || 'A combinar' },
              { icone: 'grid-outline', rotulo: 'Área', valor: d.area || '' },
              { icone: 'calendar-outline', rotulo: 'Publicada em', valor: d.criadoEm ? new Date(d.criadoEm).toLocaleDateString('pt-BR') : '' },
            ].filter((i) => i.valor) as Detalhe['info'],
            requisitos: d.requisitos || [],
            linguagens: d.linguagens || [],
            beneficios: d.beneficios || [],
            destaques: [],
            tags: [],
            aberta: vagaAberta(d),
            exclusiva: true,
            anunciante: d.anunciante,
            contato: d.contato || '',
          });
        }
      }
    } catch (e) {
      console.log('Erro ao carregar vaga:', e);
    } finally {
      setLoading(false);
    }
  };

  const alternarFavorito = async () => {
    if (!userId) return router.push('/login');
    if (!vaga) return;
    setSalvandoFav(true);
    try {
      if (favoritoId) {
        await removerFavorito(favoritoId);
        setFavoritoId(null);
      } else {
        await salvarFavorito({ userId, vagaId: vaga.id, titulo: vaga.titulo, empresa: vaga.empresa || '', fonte: vaga.fonte || 'TechConnect', link: vaga.link });
        await verificarFavorito();
      }
    } finally {
      setSalvandoFav(false);
    }
  };

  const voltar = () => (router.canGoBack() ? router.back() : router.replace('/search'));

  if (loading || !vaga) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        {loading ? (
          <ActivityIndicator color={colors.textSecondary} />
        ) : (
          <>
            <Ionicons name="alert-circle-outline" size={40} color={colors.textTertiary} />
            <Text style={[styles.h2, { color: colors.textPrimary }]}>Vaga não encontrada</Text>
            <Text style={[styles.body, { color: colors.textSecondary, textAlign: 'center' }]}>Ela pode ter sido removida pela fonte ou por quem publicou.</Text>
            <PrimaryButton label="Voltar para a busca" onPress={() => router.replace('/search')} style={{ marginTop: 12 }} />
          </>
        )}
      </View>
    );
  }

  const contato = vaga.contato ? linkDeContato(vaga.contato) : null;
  const urlCandidatura = vaga.exclusiva ? contato : vaga.link;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Barra superior */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8, backgroundColor: colors.background, borderBottomColor: colors.separator }]}>
        <View style={[styles.topInner, isDesktop && styles.reading]}>
          <Pressable onPress={voltar} hitSlop={10} style={styles.topBtn} accessibilityLabel="Voltar">
            <Ionicons name="chevron-back" size={24} color={colors.brandText} />
            <Text style={[styles.topBtnText, { color: colors.brandText }]}>Voltar</Text>
          </Pressable>
          <Pressable onPress={alternarFavorito} disabled={salvandoFav} hitSlop={10} accessibilityLabel="Salvar nos favoritos">
            <Ionicons name={favoritoId ? 'heart' : 'heart-outline'} size={24} color={favoritoId ? colors.danger : colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, isDesktop && styles.reading]}>
        {!vaga.aberta && (
          <View style={[styles.banner, { backgroundColor: colors.fill }]}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.body, { color: colors.textSecondary, flex: 1 }]}>Esta vaga foi encerrada por quem publicou e não recebe mais candidaturas.</Text>
          </View>
        )}

        <Text style={[styles.kicker, { color: vaga.exclusiva ? colors.brandText : colors.textSecondary }]}>
          {vaga.exclusiva ? `Vaga exclusiva${vaga.anunciante ? ` · ${vaga.anunciante}` : ''}` : 'Vaga do mundo'}
        </Text>
        <Text style={[styles.h1, { color: colors.textPrimary }]}>{vaga.titulo}</Text>
        {vaga.exclusiva && <Text style={[styles.company, { color: colors.textSecondary }]}>{vaga.empresa || 'Empresa confidencial'}</Text>}

        {vaga.tags.length > 0 && (
          <View style={styles.tags}>
            {vaga.tags.map((t) => (
              <View key={t} style={[styles.tag, { backgroundColor: colors.fill }]}>
                <Text style={[styles.tagText, { color: colors.textSecondary }]}>{t}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.group, { backgroundColor: colors.cardBackground }]}>
          {vaga.info.map((i, idx) => (
            <View key={i.rotulo} style={[styles.infoRow, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator }]}>
              <Ionicons name={i.icone} size={18} color={colors.textSecondary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{i.rotulo}</Text>
              <Text style={[styles.infoValue, { color: colors.textPrimary }]} numberOfLines={2}>{i.valor}</Text>
            </View>
          ))}
        </View>

        {!!vaga.descricao && (
          <Bloco titulo="Sobre a vaga">
            <Text style={[styles.body, { color: colors.textPrimary }]}>{vaga.descricao}</Text>
          </Bloco>
        )}

        {vaga.destaques.length > 0 && <Etiquetas titulo="Destaques" itens={vaga.destaques} />}
        {vaga.linguagens.length > 0 && <Etiquetas titulo="Tecnologias" itens={vaga.linguagens} />}
        {vaga.requisitos.length > 0 && <Lista titulo="Requisitos" itens={vaga.requisitos} />}
        {vaga.beneficios.length > 0 && <Lista titulo="Benefícios" itens={vaga.beneficios} />}

        {traduzindo && (
          <View style={styles.traduzindo}>
            <ActivityIndicator size="small" color={colors.textTertiary} />
            <Text style={[styles.note, { color: colors.textTertiary, marginTop: 0 }]}>Traduzindo para português…</Text>
          </View>
        )}

        {!!urlCandidatura && vaga.aberta && (
          <PrimaryButton label="Candidatar agora" icon="open-in-new" onPress={() => Linking.openURL(urlCandidatura)} style={{ marginTop: 32 }} />
        )}
      </ScrollView>
    </View>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginTop: 28 }}>
      <Text style={[styles.h2, { color: colors.textPrimary }]}>{titulo}</Text>
      {children}
    </View>
  );
}

function Etiquetas({ titulo, itens }: { titulo: string; itens: string[] }) {
  const { colors } = useTheme();
  return (
    <Bloco titulo={titulo}>
      <View style={styles.tags}>
        {itens.map((t) => (
          <View key={t} style={[styles.chip, { backgroundColor: colors.cardBackground }]}>
            <Text style={[styles.chipText, { color: colors.textPrimary }]}>{t}</Text>
          </View>
        ))}
      </View>
    </Bloco>
  );
}

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  const { colors } = useTheme();
  return (
    <Bloco titulo={titulo}>
      {itens.map((item) => (
        <View key={item} style={styles.bulletRow}>
          <Text style={[styles.body, { color: colors.brandText }]}>•</Text>
          <Text style={[styles.body, { color: colors.textPrimary, flex: 1 }]}>{item}</Text>
        </View>
      ))}
    </Bloco>
  );
}

const styles = StyleSheet.create({
  chip: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 14, fontFamily: 'DMSans_500Medium' },
  traduzindo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  topBar: { borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 8, paddingHorizontal: 12 },
  topInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' },
  topBtn: { flexDirection: 'row', alignItems: 'center' },
  topBtnText: { fontSize: 17, fontFamily: 'DMSans_400Regular' },
  reading: { maxWidth: 760, width: '100%', alignSelf: 'center' },
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 48 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, marginBottom: 20 },
  kicker: { fontSize: 13, fontFamily: 'DMSans_600SemiBold', marginBottom: 6 },
  h1: { fontSize: 28, lineHeight: 34, fontFamily: 'DMSans_700Bold', letterSpacing: -0.5 },
  company: { fontSize: 17, lineHeight: 23, fontFamily: 'DMSans_400Regular', marginTop: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  tag: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  tagText: { fontSize: 13, fontFamily: 'DMSans_600SemiBold' },
  group: { borderRadius: 16, paddingHorizontal: 16, marginTop: 24 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 },
  infoLabel: { fontSize: 15, fontFamily: 'DMSans_400Regular', width: 120 },
  infoValue: { flex: 1, fontSize: 15, fontFamily: 'DMSans_500Medium', textAlign: 'right' },
  h2: { fontSize: 20, lineHeight: 26, fontFamily: 'DMSans_700Bold', marginBottom: 8 },
  body: { fontSize: 16, lineHeight: 24, fontFamily: 'DMSans_400Regular' },
  note: { fontSize: 13, lineHeight: 19, fontFamily: 'DMSans_400Regular', marginTop: 10 },
  bulletRow: { flexDirection: 'row', gap: 10 },
});
