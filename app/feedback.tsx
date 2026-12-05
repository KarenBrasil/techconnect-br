import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, TextInput, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, addDoc, serverTimestamp, doc, setDoc, increment } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { db } from '../src/services/firebaseConfig';
import { PERGUNTAS } from '../src/services/avaliacao';
import { PageShell } from '../components/PageShell';
import { useTheme } from '../src/theme/ThemeContext';

// Avaliação do app (link público: techconnect-br.vercel.app/feedback).
// Salva o progresso a cada pergunta, para o painel admin ver também quem parou no meio.
export default function AvaliacaoScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [iniciado, setIniciado] = useState(false);
  const [passo, setPasso] = useState(0);
  const [respostas, setRespostas] = useState<Record<number, any>>({});
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState('');
  const [docId, setDocId] = useState<string | null>(null);

  useEffect(() => {
    setDoc(doc(db, 'avaliacoes_stats', 'metrics'), { visits: increment(1) }, { merge: true }).catch(() => {});
  }, []);

  const total = PERGUNTAS.length;
  const q = PERGUNTAS[passo];
  const resp = respostas[q.id];
  const responder = (v: any) => setRespostas((p) => ({ ...p, [q.id]: v }));

  const podeSeguir = (() => {
    if (resp === undefined || resp === null) return false;
    if (q.type === 'single') return typeof resp === 'number';
    if (q.type === 'scale+reason') return typeof resp.scale === 'number';
    if (q.type === 'nps') return typeof resp.score === 'number';
    return false;
  })();

  const iniciar = async () => {
    setIniciado(true);
    try {
      const ref = await addDoc(collection(db, 'avaliacoes'), {
        status: 'started', lastStep: 0, plataforma: Platform.OS, versao: 2, criadoEm: serverTimestamp(),
      });
      setDocId(ref.id);
    } catch (e) {
      console.log('Erro ao iniciar avaliação:', e);
    }
  };

  const proxima = async () => {
    if (passo < total - 1) {
      if (docId) {
        setDoc(doc(db, 'avaliacoes', docId), { respostas, lastStep: passo + 1, status: 'in_progress', atualizadoEm: serverTimestamp() }, { merge: true }).catch(() => {});
      }
      setPasso(passo + 1);
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      const dados = { respostas, status: 'completed', versao: 2, atualizadoEm: serverTimestamp() };
      if (docId) await setDoc(doc(db, 'avaliacoes', docId), dados, { merge: true });
      else await addDoc(collection(db, 'avaliacoes'), { ...dados, plataforma: Platform.OS, criadoEm: serverTimestamp() });
      setSucesso(true);
    } catch (e) {
      console.error('Erro ao enviar avaliação:', e);
      setErro('Não foi possível enviar agora. Verifique sua internet e tente de novo.');
    } finally {
      setEnviando(false);
    }
  };

  const voltar = () => (passo > 0 ? setPasso(passo - 1) : setIniciado(false));

  // ── Partes da pergunta ──
  const Opcao = ({ ativo, onPress, children, radio }: { ativo: boolean; onPress: () => void; children: string; radio?: boolean }) => (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [
        styles.opcao,
        { backgroundColor: ativo ? colors.primaryLight : hovered ? colors.fill : colors.cardBackground, borderColor: ativo ? colors.brandText : 'transparent' },
      ]}
    >
      {radio && (
        <View style={[styles.radio, { borderColor: ativo ? colors.brandText : colors.textTertiary }]}>
          {ativo && <View style={[styles.radioDot, { backgroundColor: colors.brandText }]} />}
        </View>
      )}
      <Text style={[styles.opcaoTexto, { color: colors.textPrimary }, ativo && { fontFamily: 'DMSans_700Bold' }]}>{children}</Text>
    </Pressable>
  );

  // Chamado como função (não como <Componente/>) para o campo não perder o foco a cada letra
  const campoTexto = (valor: string | undefined, onChange: (t: string) => void) => (
    <TextInput
      style={[styles.texto, { backgroundColor: colors.cardBackground, color: colors.textPrimary }, { outlineStyle: 'none' } as any]}
      placeholder={`${q.open} (opcional)`}
      placeholderTextColor={colors.textTertiary}
      multiline
      value={valor}
      onChangeText={onChange}
    />
  );

  const renderPergunta = () => {
    if (q.type === 'single') {
      return (
        <View style={{ gap: 8 }}>
          {q.options!.map((o, i) => (
            <Opcao key={i} radio ativo={resp === i} onPress={() => responder(i)}>{o.label}</Opcao>
          ))}
        </View>
      );
    }
    if (q.type === 'scale+reason') {
      const r = resp || { scale: undefined, reasons: [], openText: '' };
      return (
        <View>
          <View style={styles.escala}>
            {[0, 1, 2, 3, 4].map((i) => {
              const ativo = r.scale === i;
              return (
                <Pressable key={i} onPress={() => responder({ ...r, scale: i })}
                  style={[styles.nota, { backgroundColor: ativo ? colors.textPrimary : colors.cardBackground }]}>
                  <Text style={[styles.notaNum, { color: ativo ? colors.background : colors.textPrimary }]}>{i + 1}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.limites}>
            <Text style={[styles.limite, { color: colors.textSecondary }]}>{q.scaleLabel![0]}</Text>
            <Text style={[styles.limite, { color: colors.textSecondary }]}>{q.scaleLabel![4]}</Text>
          </View>
          {typeof r.scale === 'number' && (
            <>
              <Text style={[styles.subtitulo, { color: colors.textPrimary }]}>O que pesou na sua nota? <Text style={{ color: colors.textTertiary, fontFamily: 'DMSans_400Regular' }}>(marque quantas quiser)</Text></Text>
              <View style={styles.chips}>
                {q.reasons!.map((txt, i) => {
                  const ativo = r.reasons.includes(i);
                  return (
                    <Pressable key={i}
                      onPress={() => responder({ ...r, reasons: ativo ? r.reasons.filter((x: number) => x !== i) : [...r.reasons, i] })}
                      style={[styles.chip, { backgroundColor: ativo ? colors.textPrimary : colors.cardBackground }]}>
                      <Text style={[styles.chipTexto, { color: ativo ? colors.background : colors.textPrimary }]}>{txt}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {campoTexto(r.openText, (t) => responder({ ...r, openText: t }))}
            </>
          )}
        </View>
      );
    }
    const r = resp || { score: undefined, openText: '' };
    return (
      <View>
        <View style={styles.nps}>
          {Array.from({ length: 11 }, (_, v) => {
            const ativo = r.score === v;
            const cor = v <= 6 ? colors.danger : v <= 8 ? colors.warning : colors.success;
            return (
              <Pressable key={v} onPress={() => responder({ ...r, score: v })}
                style={[styles.npsBox, { backgroundColor: ativo ? cor : colors.cardBackground }]}>
                <Text style={[styles.npsNum, { color: ativo ? '#FFFFFF' : colors.textPrimary }]}>{v}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.limites}>
          <Text style={[styles.limite, { color: colors.textSecondary }]}>Nunca recomendaria</Text>
          <Text style={[styles.limite, { color: colors.textSecondary }]}>Recomendaria com certeza</Text>
        </View>
        {typeof r.score === 'number' && campoTexto(r.openText, (t) => responder({ ...r, openText: t }))}
      </View>
    );
  };

  // ── Telas ──
  if (sucesso) {
    return (
      <PageShell maxWidth={600}>
        <View style={styles.fim}>
          <Ionicons name="checkmark-circle" size={72} color={colors.brandText} />
          <Text style={[styles.h1, { color: colors.textPrimary, textAlign: 'center' }]}>Obrigada pela avaliação!</Text>
          <Text style={[styles.lead, { color: colors.textSecondary, textAlign: 'center' }]}>Suas respostas foram enviadas e vão ajudar a melhorar o TechConnect.</Text>
          <Pressable onPress={() => router.replace('/')} style={[styles.botao, { backgroundColor: colors.textPrimary, alignSelf: 'stretch' }]}>
            <Text style={[styles.botaoTexto, { color: colors.background }]}>Voltar para o app</Text>
          </Pressable>
        </View>
      </PageShell>
    );
  }

  if (!iniciado) {
    const passos: [any, string][] = [
      ['person-add-outline', 'Crie uma conta grátis no TechConnect'],
      ['search-outline', 'Busque vagas e use os filtros, incluindo o de país'],
      ['heart-outline', 'Salve ao menos uma vaga nos favoritos'],
      ['add-circle-outline', 'Se for recrutador(a), publique uma vaga de teste'],
      ['chatbubble-outline', 'Volte aqui e responda'],
    ];
    return (
      <PageShell maxWidth={600}>
        <Text style={[styles.kicker, { color: colors.brandText }]}>AVALIAÇÃO</Text>
        <Text style={[styles.h1, { color: colors.textPrimary }]}>Conte o que achou do TechConnect</Text>
        <Text style={[styles.lead, { color: colors.textSecondary }]}>Responda com base no que você viu usando o app. Não existe resposta certa ou errada.</Text>
        <View style={styles.pills}>
          {[`${total} perguntas`, 'Cerca de 4 minutos', 'Anônima'].map((t) => (
            <View key={t} style={[styles.pill, { backgroundColor: colors.fill }]}>
              <Text style={[styles.pillTexto, { color: colors.textSecondary }]}>{t}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.secao, { color: colors.textSecondary }]}>ANTES DE RESPONDER</Text>
        <View style={[styles.grupo, { backgroundColor: colors.cardBackground }]}>
          {passos.map(([icone, txt], i) => (
            <View key={txt} style={[styles.passo, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator }]}>
              <Ionicons name={icone} size={20} color={colors.brandText} />
              <Text style={[styles.passoTexto, { color: colors.textPrimary }]}>{txt}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={() => router.replace('/')} style={[styles.botao, styles.botaoSec, { borderColor: colors.border }]}>
          <Text style={[styles.botaoTexto, { color: colors.textPrimary }]}>Abrir o app primeiro</Text>
        </Pressable>
        <Pressable onPress={iniciar} style={[styles.botao, { backgroundColor: colors.textPrimary }]}>
          <Text style={[styles.botaoTexto, { color: colors.background }]}>Já usei o app, quero responder</Text>
        </Pressable>
      </PageShell>
    );
  }

  return (
    <PageShell maxWidth={600}>
      <View style={styles.progressoLinha}>
        <Text style={[styles.contador, { color: colors.textSecondary }]}>Pergunta {passo + 1} de {total}</Text>
        <Text style={[styles.contador, { color: colors.brandText }]}>{q.tag}</Text>
      </View>
      <View style={[styles.barra, { backgroundColor: colors.fill }]}>
        <View style={[styles.barraCheia, { width: `${((passo + 1) / total) * 100}%`, backgroundColor: colors.accent }]} />
      </View>

      <Text style={[styles.h2, { color: colors.textPrimary }]}>{q.title}</Text>
      <Text style={[styles.lead, { color: colors.textSecondary }]}>{q.subtitle}</Text>

      <View style={{ marginBottom: 28 }}>{renderPergunta()}</View>

      {!!erro && <Text style={[styles.erro, { color: colors.danger }]}>{erro}</Text>}

      <View style={styles.rodape}>
        <Pressable onPress={voltar} style={[styles.botao, styles.botaoSec, { flex: 1, borderColor: colors.border, marginBottom: 0 }]}>
          <Text style={[styles.botaoTexto, { color: colors.textPrimary }]}>Voltar</Text>
        </Pressable>
        <Pressable onPress={proxima} disabled={!podeSeguir || enviando}
          style={[styles.botao, { flex: 2, marginBottom: 0, backgroundColor: podeSeguir ? colors.textPrimary : colors.fill }]}>
          {enviando ? <ActivityIndicator color={colors.background} /> : (
            <Text style={[styles.botaoTexto, { color: podeSeguir ? colors.background : colors.textTertiary }]}>
              {passo === total - 1 ? 'Enviar avaliação' : 'Próxima'}
            </Text>
          )}
        </Pressable>
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  kicker: { fontSize: 12, fontFamily: 'DMSans_700Bold', letterSpacing: 0.8, marginBottom: 8 },
  h1: { fontSize: 32, lineHeight: 38, fontFamily: 'DMSans_700Bold', letterSpacing: -0.6, marginBottom: 8 },
  h2: { fontSize: 24, lineHeight: 30, fontFamily: 'DMSans_700Bold', letterSpacing: -0.4, marginBottom: 6 },
  lead: { fontSize: 16, lineHeight: 23, fontFamily: 'DMSans_400Regular', marginBottom: 20 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 28 },
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  pillTexto: { fontSize: 13, fontFamily: 'DMSans_600SemiBold' },
  secao: { fontSize: 12, fontFamily: 'DMSans_600SemiBold', letterSpacing: 0.6, marginBottom: 8, marginLeft: 4 },
  grupo: { borderRadius: 16, marginBottom: 24, overflow: 'hidden' },
  passo: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  passoTexto: { flex: 1, fontSize: 15, lineHeight: 21, fontFamily: 'DMSans_400Regular' },
  botao: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10, paddingHorizontal: 16 },
  botaoSec: { borderWidth: 1 },
  botaoTexto: { fontSize: 16, fontFamily: 'DMSans_700Bold' },
  progressoLinha: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  contador: { fontSize: 13, fontFamily: 'DMSans_600SemiBold' },
  barra: { height: 4, borderRadius: 2, marginBottom: 28, overflow: 'hidden' },
  barraCheia: { height: '100%', borderRadius: 2 },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 14 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  opcaoTexto: { flex: 1, fontSize: 15, lineHeight: 21, fontFamily: 'DMSans_400Regular' },
  escala: { flexDirection: 'row', gap: 8 },
  nota: { flex: 1, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  notaNum: { fontSize: 18, fontFamily: 'DMSans_700Bold' },
  limites: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  limite: { fontSize: 12, fontFamily: 'DMSans_500Medium' },
  subtitulo: { fontSize: 15, fontFamily: 'DMSans_700Bold', marginTop: 24, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  chipTexto: { fontSize: 14, fontFamily: 'DMSans_500Medium' },
  texto: { borderRadius: 12, padding: 14, marginTop: 16, minHeight: 96, fontSize: 15, fontFamily: 'DMSans_400Regular', textAlignVertical: 'top' },
  nps: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  npsBox: { flexGrow: 1, flexBasis: 40, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  npsNum: { fontSize: 15, fontFamily: 'DMSans_700Bold' },
  erro: { fontSize: 14, fontFamily: 'DMSans_500Medium', marginBottom: 12 },
  rodape: { flexDirection: 'row', gap: 10 },
  fim: { alignItems: 'center', gap: 8, paddingTop: 40 },
});
