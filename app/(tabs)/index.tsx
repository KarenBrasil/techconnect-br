import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db, auth } from '../../src/services/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { buscarVagasComCache, calcularTempoRelativo } from '../../src/services/vagasExternas';
import { useRouter } from 'expo-router';
import { COLORS, Card, Tag, FilterChip } from '../../components/ui';
import { BrandLogo } from '../../components/BrandLogo';
import { useTheme } from '../../src/theme/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState('');
  const [vagasGlobais, setVagasGlobais] = useState<any[]>([]);
  const [vagasLocais, setVagasLocais] = useState<any[]>([]);
  const [totalVagas, setTotalVagas] = useState(0);
  const [loading, setLoading] = useState(true);
  const { colors, isDark } = useTheme();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && user.displayName) {
        setUserName(user.displayName.split(' ')[0]);
      }
      carregarDados(user);
    });
    return () => unsubscribe();
  }, []);

  const carregarDados = async (user: any) => {
    setLoading(true);
    try {
      const externas = await buscarVagasComCache();
      setTotalVagas(externas.length);

      const globais = externas.slice(0, 5).map((v) => ({
        id: v.id,
        titulo: v.titulo,
        empresa: v.empresa,
        data: v.tempoPostagem,
        tipo: 'global',
        fonte: v.fonte,
      }));

      const q = query(collection(db, 'vagas'), orderBy('criadoEm', 'desc'), limit(10));
      const snapInternas = await getDocs(q);
      const locaisDb = snapInternas.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          titulo: data.titulo,
          empresa: data.empresa,
          data: data.criadoEm ? calcularTempoRelativo(data.criadoEm) : 'Hoje',
          tipo: 'local',
        };
      });

      setVagasGlobais(globais);
      setVagasLocais(locaisDb.slice(0, 10));
    } catch (e) {
      console.log('Erro ao carregar dados da Home', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 24 }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <BrandLogo />
        </View>
        <View style={[styles.header, { alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: colors.textMain }]}>Olá, {userName || 'Visitante'}!</Text>
            <Text style={[styles.subGreeting, { color: colors.textSecondary }]}>Pronta para dar o próximo passo?</Text>
          </View>
        </View>

        {/* Featured Banner & Total */}
        <Card style={[styles.banner, { backgroundColor: colors.primary }]}>
          <View style={styles.bannerContent}>
            <View>
              <Text style={[styles.bannerTitle, { color: colors.primaryDark }]}>🚀 {totalVagas}+ Vagas Globais</Text>
              <Text style={[styles.bannerSub, { color: colors.primaryDark }]}>Agregadas em tempo real para você</Text>
            </View>
            <MaterialIcons name="public" size={28} color={isDark ? colors.background : COLORS.surface} />
          </View>
        </Card>

        {loading ? (
          <ActivityIndicator color={colors.primary} size="large" style={{ marginVertical: 40 }} />
        ) : (
          <>
            {/* Vagas Globais Section */}
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Vagas Globais</Text>
              <TouchableOpacity onPress={() => router.push('/search')}>
                <Text style={[styles.viewAll, { color: colors.accent }]}>Ver todas →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.vagasList}>
              {vagasGlobais.map((vaga) => (
                <TouchableOpacity key={vaga.id} onPress={() => router.push(`/job/${vaga.id}?fonte=${vaga.fonte || ''}`)}>
                  <Card style={styles.vagaListItem}>
                    <View style={styles.vagaListContent}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.vagaListTitle, { color: colors.textMain }]} numberOfLines={1}>{vaga.titulo}</Text>
                        <Text style={[styles.vagaListCompany, { color: colors.textSecondary }]} numberOfLines={1}>{vaga.empresa || 'Confidencial'}</Text>
                      </View>
                      <MaterialIcons name="chevron-right" size={24} color={colors.textSecondary} />
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </View>

            {/* Vagas TechConnect Section */}
            <View style={[styles.sectionHeader, { marginTop: 12 }]}>
              <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Vagas TechConnect</Text>
              <Tag label="Exclusivo" variant="green" />
            </View>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 16 }}>Publicadas pela nossa comunidade.</Text>

            {vagasLocais.length === 0 && (
              <Card style={{ padding: 20, marginBottom: 16 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', fontFamily: 'DMSans_800ExtraBold', color: colors.textMain, marginBottom: 8 }}>
                  Seja a primeira pessoa a publicar uma vaga aqui
                </Text>
                <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginBottom: 6 }}>
                  1. Entre com sua conta (e-mail ou Google).
                </Text>
                <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginBottom: 6 }}>
                  2. Abra a aba "Publicar" e preencha título, empresa, tipo de contrato e descrição.
                </Text>
                <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginBottom: 6 }}>
                  3. Informe um contato (e-mail ou link) para os candidatos falarem com você.
                </Text>
                <Text style={{ fontSize: 13, lineHeight: 20, color: colors.textSecondary, marginBottom: 14 }}>
                  4. Pronto: a vaga aparece aqui para toda a comunidade. Você pode editar ou excluir quando quiser.
                </Text>
                <TouchableOpacity
                  onPress={() => router.push('/post-job')}
                  style={{ backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' }}
                >
                  <Text style={{ color: isDark ? colors.background : COLORS.surface, fontWeight: '700' }}>Publicar uma vaga</Text>
                </TouchableOpacity>
              </Card>
            )}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.vagasScroll}>
              {vagasLocais.map((vaga) => (
                <TouchableOpacity key={vaga.id} onPress={() => router.push(`/job/${vaga.id}`)} activeOpacity={0.8}>
                  <Card style={styles.vagaCard}>
                    <View style={styles.vagaHeader}>
                      <View style={[styles.companylconBox, { backgroundColor: colors.primary }]}>
                        <Text style={[styles.companyIcon, { color: isDark ? colors.background : COLORS.surface }]}>{(vaga.empresa || 'C').charAt(0).toUpperCase()}</Text>
                      </View>
                      <MaterialIcons name="favorite-border" size={20} color={colors.textSecondary} />
                    </View>

                    <Text style={[styles.vagaTitle, { color: colors.textMain }]} numberOfLines={2}>{vaga.titulo}</Text>
                    <Text style={[styles.vagaCompany, { color: colors.textSecondary }]}>{vaga.empresa || 'Confidencial'}</Text>

                    <View style={styles.vagaFooter}>
                      <Text style={[styles.vagaTime, { color: colors.textSecondary }]}>{vaga.data}</Text>
                      <Tag label="Comunidade" variant="gray" />
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'DMSans_800ExtraBold',
    color: COLORS.textMain,
  },
  subGreeting: {
    fontSize: 13,
    fontFamily: 'DMSans_500Medium',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    position: 'absolute',
    top: 8,
    right: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'DMSans_500Medium',
    marginHorizontal: 12,
  },
  banner: {
    marginBottom: 28,
  },
  bannerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    fontFamily: 'DMSans_800ExtraBold',
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  bannerSub: {
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: COLORS.primaryDark,
    opacity: 0.8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    fontFamily: 'DMSans_800ExtraBold',
    color: COLORS.textMain,
  },
  viewAll: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'DMSans_600SemiBold',
    color: COLORS.accent,
  },
  vagasScroll: {
    marginBottom: 28,
  },
  vagaCard: {
    width: 160,
    padding: 12,
    marginRight: 12,
  },
  vagaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  companylconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  companyIcon: {
    color: COLORS.surface,
    fontWeight: '800',
    fontFamily: 'DMSans_800ExtraBold',
    fontSize: 14,
  },
  vagaTitle: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: 'DMSans_800ExtraBold',
    color: COLORS.textMain,
    marginBottom: 4,
  },
  vagaCompany: {
    fontSize: 11,
    fontFamily: 'DMSans_500Medium',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  vagaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vagaTime: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  vagasList: {
    gap: 12,
  },
  vagaListItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  vagaListContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vagaListTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: 'DMSans_800ExtraBold',
    color: COLORS.textMain,
    marginBottom: 4,
  },
  vagaListCompany: {
    fontSize: 12,
    fontFamily: 'DMSans_500Medium',
    color: COLORS.textSecondary,
  },
});
