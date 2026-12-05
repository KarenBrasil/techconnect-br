import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useRouter } from 'expo-router';
import { db, auth } from '../../src/services/firebaseConfig';
import { buscarVagasComCache, calcularTempoRelativo } from '../../src/services/vagasExternas';
import { useTheme } from '../../src/theme/ThemeContext';
import { AppHeader } from '../../components/AppHeader';
import { JobRow } from '../../components/JobRow';
import { useIsDesktop } from '../../hooks/useLayout';

type VagaResumo = { id: string; titulo: string; empresa: string; detalhe: string; fonte?: string };

const COMO_FUNCIONA: { icone: keyof typeof Ionicons.glyphMap; titulo: string; texto: string }[] = [
  {
    icone: 'globe-outline',
    titulo: 'Vagas do mundo todo',
    texto: 'Reunimos vagas de tecnologia do GitHub Brasil, Remotive, RemoteOK e Arbeitnow, atualizadas várias vezes ao dia.',
  },
  {
    icone: 'open-outline',
    titulo: 'Você se candidata no site original',
    texto: 'O TechConnect não recebe currículos. Ao abrir uma vaga, você vai direto para o anúncio de quem publicou.',
  },
  {
    icone: 'star-outline',
    titulo: 'Vagas exclusivas',
    texto: 'Recrutadores e empresas publicam vagas aqui mesmo, com contato direto. Elas só existem no TechConnect.',
  },
  {
    icone: 'heart-outline',
    titulo: 'Salve para depois',
    texto: 'Toque no coração de uma vaga para guardá-la em Favoritos.',
  },
];

export default function Home() {
  const router = useRouter();
  const { colors } = useTheme();
  const isDesktop = useIsDesktop();
  const [userName, setUserName] = useState('');
  const [globais, setGlobais] = useState<VagaResumo[]>([]);
  const [exclusivas, setExclusivas] = useState<VagaResumo[]>([]);
  const [totalGlobais, setTotalGlobais] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUserName(user?.displayName ? user.displayName.split(' ')[0] : '');
      carregarDados();
    });
    return () => unsubscribe();
  }, []);

  const carregarDados = async () => {
    setLoading(true);
    try {
      const externas = await buscarVagasComCache();
      setTotalGlobais(externas.length);
      setGlobais(
        externas.slice(0, 6).map((v) => ({
          id: v.id,
          titulo: v.titulo,
          empresa: v.empresa,
          detalhe: [v.local, v.tempoPostagem].filter(Boolean).join(' · '),
          fonte: v.fonte,
        }))
      );

      const snap = await getDocs(query(collection(db, 'vagas'), orderBy('criadoEm', 'desc'), limit(12)));
      const abertas = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as any) }))
        .filter((v) => v.status !== 'encerrada')
        .slice(0, 6)
        .map((v) => ({
          id: v.id,
          titulo: v.titulo,
          empresa: v.empresa,
          detalhe: v.criadoEm ? calcularTempoRelativo(v.criadoEm) : '',
        }));
      setExclusivas(abertas);
    } catch (e) {
      console.log('Erro ao carregar dados da Home', e);
    } finally {
      setLoading(false);
    }
  };

  const grade = isDesktop ? styles.grid : styles.list;
  const itemGrade = isDesktop ? styles.gridItem : undefined;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <AppHeader
        title={userName ? `Olá, ${userName}` : 'Olá!'}
        subtitle="Vagas de tecnologia do Brasil e do mundo em um só lugar."
      />

      {/* Números */}
      <View style={styles.stats}>
        <Stat valor={loading ? '–' : String(totalGlobais)} rotulo="vagas do mundo todo" onPress={() => router.push('/search')} />
        <Stat valor={loading ? '–' : String(exclusivas.length)} rotulo="vagas exclusivas abertas" onPress={() => router.push('/search?aba=internas')} />
      </View>

      {/* Como funciona */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Como funciona</Text>
      <View style={[styles.howCard, { backgroundColor: colors.cardBackground }, isDesktop && styles.howCardDesktop]}>
        {COMO_FUNCIONA.map((item, i) => (
          <View
            key={item.titulo}
            style={[
              styles.howItem,
              isDesktop && styles.howItemDesktop,
              !isDesktop && i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
            ]}
          >
            <View style={[styles.howIcon, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name={item.icone} size={20} color={colors.brandText} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.howTitle, { color: colors.textPrimary }]}>{item.titulo}</Text>
              <Text style={[styles.howText, { color: colors.textSecondary }]}>{item.texto}</Text>
            </View>
          </View>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.textSecondary} style={{ marginVertical: 40 }} />
      ) : (
        <>
          {/* Exclusivas */}
          <SectionHeader
            titulo="Exclusivas de recrutadores e empresas"
            acao={exclusivas.length > 0 ? 'Ver todas' : undefined}
            onAcao={() => router.push('/search?aba=internas')}
          />
          {exclusivas.length === 0 ? (
            <View style={[styles.hint, { backgroundColor: colors.cardBackground }]}>
              <Ionicons name="briefcase-outline" size={20} color={colors.textSecondary} />
              <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                Recrutadores e empresas podem divulgar vagas pela aba{' '}
                <Text style={{ color: colors.brandText, fontFamily: 'DMSans_600SemiBold' }} onPress={() => router.push('/post-job')}>
                  Publicar vaga
                </Text>
                .
              </Text>
            </View>
          ) : (
            <View style={grade}>
              {exclusivas.map((v) => (
                <View key={v.id} style={itemGrade}>
                  <JobRow titulo={v.titulo} empresa={v.empresa} detalhe={v.detalhe} exclusiva onPress={() => router.push(`/job/${v.id}`)} />
                </View>
              ))}
            </View>
          )}

          {/* Globais */}
          <SectionHeader titulo="Recentes no mundo" acao="Ver todas" onAcao={() => router.push('/search')} />
          <View style={grade}>
            {globais.map((v) => (
              <View key={v.id} style={itemGrade}>
                <JobRow
                  titulo={v.titulo}
                  empresa={v.empresa}
                  detalhe={v.detalhe}
                  onPress={() => router.push(`/job/${v.id}?fonte=${v.fonte || ''}`)}
                />
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Stat({ valor, rotulo, onPress }: { valor: string; rotulo: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed, hovered }: any) => [
        styles.stat,
        { backgroundColor: colors.cardBackground },
        hovered && { backgroundColor: colors.fill },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.statValue, { color: colors.textPrimary }]}>{valor}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={2}>
        {rotulo}
      </Text>
    </Pressable>
  );
}

function SectionHeader({ titulo, acao, onAcao }: { titulo: string; acao?: string; onAcao?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, styles.sectionTitleInline, { color: colors.textPrimary }]} numberOfLines={2}>
        {titulo}
      </Text>
      {acao && (
        <Pressable onPress={onAcao} hitSlop={8}>
          <Text style={[styles.sectionAction, { color: colors.brandText }]}>{acao}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 48,
  },
  stats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  stat: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  statValue: {
    fontSize: 28,
    lineHeight: 32,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: 'DMSans_400Regular',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 32,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  sectionTitleInline: {
    flex: 1,
    marginBottom: 0,
  },
  sectionAction: {
    fontSize: 15,
    fontFamily: 'DMSans_500Medium',
  },
  howCard: {
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  howCardDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 8,
  },
  howItem: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
  },
  howItemDesktop: {
    width: '50%',
    paddingRight: 24,
  },
  howIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  howTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontFamily: 'DMSans_600SemiBold',
  },
  howText: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'DMSans_400Regular',
    marginTop: 2,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    padding: 16,
  },
  hintText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'DMSans_400Regular',
  },
  list: {
    gap: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridItem: {
    width: 'calc(50% - 4px)' as any,
  },
});
