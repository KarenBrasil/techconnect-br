import { useState, useEffect, ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, query, where } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useRouter } from 'expo-router';
import { isAdminUser } from '../../src/services/admin';
import { db, auth } from '../../src/services/firebaseConfig';
import { OPCOES, VagaInterna, StatusVaga, resumoVaga, vagaAberta, linkDeContato } from '../../src/services/vagasInternas';
import { PrimaryButton, TextInputField, FilterChip } from '../../components/ui';
import { AppHeader } from '../../components/AppHeader';
import { CustomAlert } from '../../components/CustomAlert';
import { useTheme } from '../../src/theme/ThemeContext';

const FORM_VAZIO = {
  titulo: '',
  empresa: '',
  anunciante: OPCOES.anunciante[0],
  area: '',
  nivel: '',
  contrato: '',
  modalidade: '',
  cidade: '',
  pais: 'Brasil',
  salario: '',
  descricao: '',
  requisitos: '',
  linguagens: '',
  beneficios: '',
  contato: '',
  status: 'aberta' as StatusVaga,
};
type Form = typeof FORM_VAZIO;

const lista = (texto: string) => texto.split(',').map((t) => t.trim()).filter(Boolean);

export default function PostJob() {
  const router = useRouter();
  const { colors } = useTheme();
  const [usuario, setUsuario] = useState<User | null>(auth.currentUser);
  const [aba, setAba] = useState<'nova' | 'minhas'>('nova');
  const [form, setForm] = useState<Form>(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState<Partial<Record<keyof Form, string>>>({});
  const [minhas, setMinhas] = useState<VagaInterna[]>([]);
  const [carregandoMinhas, setCarregandoMinhas] = useState(false);
  const [alterandoId, setAlterandoId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ titulo: string; mensagem: string; tipo: 'success' | 'error' } | null>(null);
  const [excluir, setExcluir] = useState<VagaInterna | null>(null);

  useEffect(() => onAuthStateChanged(auth, setUsuario), []);

  const carregarMinhas = async () => {
    if (!usuario) return setMinhas([]);
    setCarregandoMinhas(true);
    try {
      // A admin vê todas as vagas; as demais pessoas, só as que publicaram.
      const ref = collection(db, 'vagas');
      const snap = await getDocs(isAdminUser(usuario) ? ref : query(ref, where('autorId', '==', usuario.uid)));
      const vagas = snap.docs.map((d) => ({ id: d.id, ...d.data() } as VagaInterna));
      setMinhas(vagas.sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || '')));
    } catch (e) {
      console.log('Erro ao carregar vagas:', e);
    } finally {
      setCarregandoMinhas(false);
    }
  };

  useEffect(() => {
    carregarMinhas();
  }, [usuario]);

  const set = <K extends keyof Form>(campo: K, valor: Form[K]) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }));
  };

  const limpar = () => {
    setForm(FORM_VAZIO);
    setEditandoId(null);
    setErros({});
  };

  const editar = (v: VagaInterna) => {
    setForm({
      titulo: v.titulo || '',
      empresa: v.empresa === 'Não informado' ? '' : v.empresa || '',
      anunciante: v.anunciante || OPCOES.anunciante[0],
      area: v.area || '',
      nivel: v.nivel || '',
      contrato: v.contrato === 'Não informado' ? '' : v.contrato || '',
      modalidade: v.modalidade || '',
      cidade: v.cidade || '',
      pais: v.pais || 'Brasil',
      salario: v.salario === 'A combinar' ? '' : v.salario || '',
      descricao: v.descricao || '',
      requisitos: (v.requisitos || []).join(', '),
      linguagens: (v.linguagens || []).join(', '),
      beneficios: (v.beneficios || []).join(', '),
      contato: v.contato || '',
      status: v.status || 'aberta',
    });
    setEditandoId(v.id);
    setErros({});
    setAba('nova');
  };

  const validar = () => {
    const e: typeof erros = {};
    if (!form.titulo.trim()) e.titulo = 'Informe o cargo.';
    if (!form.empresa.trim()) e.empresa = 'Informe a empresa (ou "Confidencial").';
    if (!form.contrato) e.contrato = 'Escolha o tipo de contrato.';
    if (!form.modalidade) e.modalidade = 'Escolha a modalidade.';
    if (form.modalidade && form.modalidade !== 'Remoto' && !form.cidade.trim()) e.cidade = 'Informe a cidade.';
    if (form.descricao.trim().length < 30) e.descricao = 'Descreva a vaga com pelo menos 30 caracteres.';
    if (!linkDeContato(form.contato)) e.contato = 'Use um e-mail, um WhatsApp com DDD ou um link (https://...).';
    setErros(e);
    return Object.keys(e).length === 0;
  };

  const publicar = async () => {
    if (!usuario) return;
    if (!validar()) {
      setAviso({ titulo: 'Faltam algumas informações', mensagem: 'Confira os campos marcados em vermelho.', tipo: 'error' });
      return;
    }
    setSalvando(true);
    try {
      const dados = {
        titulo: form.titulo.trim(),
        empresa: form.empresa.trim(),
        anunciante: form.anunciante,
        area: form.area,
        nivel: form.nivel,
        contrato: form.contrato,
        modalidade: form.modalidade,
        cidade: form.modalidade === 'Remoto' ? '' : form.cidade.trim(),
        pais: form.pais.trim() || 'Brasil',
        salario: form.salario.trim() || 'A combinar',
        descricao: form.descricao.trim(),
        requisitos: lista(form.requisitos),
        linguagens: lista(form.linguagens),
        beneficios: lista(form.beneficios),
        contato: form.contato.trim(),
        status: form.status,
        atualizadoEm: new Date().toISOString(),
      };
      if (editandoId) {
        await updateDoc(doc(db, 'vagas', editandoId), dados);
        setAviso({ titulo: 'Vaga atualizada', mensagem: 'As alterações já aparecem para todo mundo.', tipo: 'success' });
      } else {
        await addDoc(collection(db, 'vagas'), {
          ...dados,
          autorId: usuario.uid,
          autorEmail: usuario.email || '',
          criadoEm: new Date().toISOString(),
        });
        setAviso({ titulo: 'Vaga publicada', mensagem: 'Ela já aparece em Exclusivas. Você pode encerrar ou editar em "Minhas vagas".', tipo: 'success' });
      }
      limpar();
      await carregarMinhas();
      setAba('minhas');
    } catch (error: any) {
      setAviso({ titulo: 'Não foi possível salvar', mensagem: error?.message || 'Tente de novo em instantes.', tipo: 'error' });
    } finally {
      setSalvando(false);
    }
  };

  const alternarStatus = async (v: VagaInterna) => {
    const novo: StatusVaga = vagaAberta(v) ? 'encerrada' : 'aberta';
    setAlterandoId(v.id);
    try {
      await updateDoc(doc(db, 'vagas', v.id), { status: novo, atualizadoEm: new Date().toISOString() });
      setMinhas((prev) => prev.map((x) => (x.id === v.id ? { ...x, status: novo } : x)));
    } catch (e: any) {
      setAviso({ titulo: 'Não foi possível mudar o status', mensagem: e?.message || 'Tente de novo.', tipo: 'error' });
    } finally {
      setAlterandoId(null);
    }
  };

  const confirmarExclusao = async () => {
    if (!excluir) return;
    const alvo = excluir;
    setExcluir(null);
    setAlterandoId(alvo.id);
    try {
      await deleteDoc(doc(db, 'vagas', alvo.id));
      setMinhas((prev) => prev.filter((v) => v.id !== alvo.id));
    } catch (e: any) {
      setAviso({ titulo: 'Não foi possível excluir', mensagem: e?.message || 'Tente de novo.', tipo: 'error' });
    } finally {
      setAlterandoId(null);
    }
  };

  const abertas = minhas.filter(vagaAberta).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <AppHeader
          title="Publicar vaga"
          subtitle="Para recrutadores e empresas divulgarem vagas de tecnologia com contato direto."
        />

        {!usuario ? (
          <View style={[styles.card, { backgroundColor: colors.cardBackground }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Entre para publicar</Text>
            <Text style={[styles.help, { color: colors.textSecondary }]}>
              Só quem tem conta pode publicar, para você conseguir editar e encerrar a vaga depois.
            </Text>
            <PrimaryButton label="Entrar" onPress={() => router.push('/login')} style={{ marginTop: 16 }} />
          </View>
        ) : (
          <>
            {/* Alternador no estilo Apple */}
            <View style={[styles.segmented, { backgroundColor: colors.fill }]}>
              {(['nova', 'minhas'] as const).map((op) => (
                <Pressable
                  key={op}
                  onPress={() => setAba(op)}
                  style={[styles.segment, aba === op && [styles.segmentActive, { backgroundColor: colors.cardBackground }]]}
                >
                  <Text style={[styles.segmentText, { color: colors.textPrimary }, aba === op && styles.segmentTextActive]}>
                    {op === 'nova' ? (editandoId ? 'Editando vaga' : 'Nova vaga') : `Minhas vagas${minhas.length ? ` (${minhas.length})` : ''}`}
                  </Text>
                </Pressable>
              ))}
            </View>

            {aba === 'nova' ? (
              <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <Secao titulo="Sobre a vaga">
                  <TextInputField label="Cargo *" placeholder="Ex.: Pessoa desenvolvedora front-end" value={form.titulo} onChangeText={(t) => set('titulo', t)} />
                  <Erro texto={erros.titulo} />
                  <TextInputField label="Empresa *" placeholder='Nome da empresa ou "Confidencial"' value={form.empresa} onChangeText={(t) => set('empresa', t)} />
                  <Erro texto={erros.empresa} />
                  <Escolha rotulo="Quem está publicando" opcoes={OPCOES.anunciante} valor={form.anunciante} onChange={(v) => set('anunciante', v)} />
                  <Escolha rotulo="Área" opcoes={OPCOES.area} valor={form.area} onChange={(v) => set('area', v)} />
                  <Escolha rotulo="Nível" opcoes={OPCOES.nivel} valor={form.nivel} onChange={(v) => set('nivel', v)} />
                </Secao>

                <Secao titulo="Contrato e local">
                  <Escolha rotulo="Tipo de contrato *" opcoes={OPCOES.contrato} valor={form.contrato} onChange={(v) => set('contrato', v)} erro={erros.contrato} />
                  <Escolha rotulo="Modalidade *" opcoes={OPCOES.modalidade} valor={form.modalidade} onChange={(v) => set('modalidade', v)} erro={erros.modalidade} />
                  {form.modalidade !== 'Remoto' && (
                    <>
                      <TextInputField label="Cidade" placeholder="Ex.: São Paulo, SP" value={form.cidade} onChangeText={(t) => set('cidade', t)} />
                      <Erro texto={erros.cidade} />
                    </>
                  )}
                  <TextInputField label="País" placeholder="Brasil" value={form.pais} onChangeText={(t) => set('pais', t)} />
                  <TextInputField label="Salário ou faixa" placeholder="Ex.: R$ 6.000 a R$ 8.000 (vazio = A combinar)" value={form.salario} onChangeText={(t) => set('salario', t)} />
                </Secao>

                <Secao titulo="Detalhes">
                  <Text style={[styles.label, { color: colors.textPrimary }]}>Descrição *</Text>
                  <TextInput
                    placeholder="O que a pessoa vai fazer, como é o time e o que torna a vaga interessante."
                    value={form.descricao}
                    onChangeText={(t) => set('descricao', t)}
                    multiline
                    style={[styles.textarea, { backgroundColor: colors.cardBackground, borderColor: erros.descricao ? colors.danger : colors.border, color: colors.textPrimary }]}
                    placeholderTextColor={colors.textTertiary}
                  />
                  <Erro texto={erros.descricao} />
                  <TextInputField label="Requisitos (separados por vírgula)" placeholder="Ex.: 2 anos com React, inglês intermediário" value={form.requisitos} onChangeText={(t) => set('requisitos', t)} />
                  <TextInputField label="Tecnologias (separadas por vírgula)" placeholder="Ex.: TypeScript, Node.js, AWS" value={form.linguagens} onChangeText={(t) => set('linguagens', t)} />
                  <TextInputField label="Benefícios (separados por vírgula)" placeholder="Ex.: Vale-refeição, plano de saúde, auxílio home office" value={form.beneficios} onChangeText={(t) => set('beneficios', t)} />
                </Secao>

                <Secao titulo="Como se candidatar">
                  <TextInputField label="Contato *" placeholder="E-mail, WhatsApp com DDD ou link de inscrição" value={form.contato} onChangeText={(t) => set('contato', t)} autoCapitalize="none" />
                  <Erro texto={erros.contato} />
                  <Text style={[styles.help, { color: colors.textSecondary }]}>
                    Quem se interessar fala direto com você por esse contato. O TechConnect não recebe currículos.
                  </Text>
                </Secao>

                {editandoId && (
                  <Secao titulo="Status">
                    <Escolha
                      rotulo="A vaga está"
                      opcoes={['Aberta', 'Encerrada']}
                      valor={form.status === 'aberta' ? 'Aberta' : 'Encerrada'}
                      onChange={(v) => set('status', v === 'Aberta' ? 'aberta' : 'encerrada')}
                    />
                  </Secao>
                )}

                <PrimaryButton
                  label={salvando ? 'Salvando…' : editandoId ? 'Salvar alterações' : 'Publicar vaga'}
                  onPress={publicar}
                  disabled={salvando}
                  style={{ marginTop: 8 }}
                />
                {editandoId && (
                  <Pressable onPress={limpar} style={styles.linkButton}>
                    <Text style={[styles.linkButtonText, { color: colors.brandText }]}>Cancelar edição</Text>
                  </Pressable>
                )}
              </KeyboardAvoidingView>
            ) : carregandoMinhas ? (
              <ActivityIndicator color={colors.textSecondary} style={{ marginTop: 40 }} />
            ) : minhas.length === 0 ? (
              <View style={[styles.card, { backgroundColor: colors.cardBackground, alignItems: 'center' }]}>
                <Ionicons name="briefcase-outline" size={32} color={colors.textTertiary} />
                <Text style={[styles.cardTitle, { color: colors.textPrimary, marginTop: 8 }]}>Nenhuma vaga publicada</Text>
                <Text style={[styles.help, { color: colors.textSecondary, textAlign: 'center' }]}>
                  As vagas que você publicar aparecem aqui para editar, encerrar ou excluir.
                </Text>
              </View>
            ) : (
              <>
                <Text style={[styles.help, { color: colors.textSecondary, marginBottom: 12 }]}>
                  {abertas} aberta{abertas === 1 ? '' : 's'} · {minhas.length - abertas} encerrada{minhas.length - abertas === 1 ? '' : 's'}.
                  Encerre a vaga quando ela for preenchida: ela sai da Início e aparece como encerrada na busca.
                </Text>
                {minhas.map((v) => {
                  const aberta = vagaAberta(v);
                  const ocupado = alterandoId === v.id;
                  return (
                    <View key={v.id} style={[styles.card, { backgroundColor: colors.cardBackground, marginBottom: 12 }]}>
                      <View style={styles.vagaTop}>
                        <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => router.push(`/job/${v.id}`)}>
                          <Text style={[styles.cardTitle, { color: colors.textPrimary }]} numberOfLines={2}>{v.titulo}</Text>
                          <Text style={[styles.help, { color: colors.textSecondary }]} numberOfLines={1}>
                            {[v.empresa, resumoVaga(v)].filter(Boolean).join(' · ')}
                          </Text>
                        </Pressable>
                        <View style={[styles.pill, { backgroundColor: aberta ? colors.primaryLight : colors.fill }]}>
                          <View style={[styles.dot, { backgroundColor: aberta ? colors.success : colors.textTertiary }]} />
                          <Text style={[styles.pillText, { color: aberta ? colors.brandText : colors.textSecondary }]}>
                            {aberta ? 'Aberta' : 'Encerrada'}
                          </Text>
                        </View>
                      </View>
                      <View style={[styles.actions, { borderTopColor: colors.separator }]}>
                        <Acao icone={aberta ? 'pause-circle-outline' : 'play-circle-outline'} texto={aberta ? 'Encerrar vaga' : 'Reabrir vaga'} onPress={() => alternarStatus(v)} disabled={ocupado} />
                        <Acao icone="create-outline" texto="Editar" onPress={() => editar(v)} disabled={ocupado} />
                        <Acao icone="trash-outline" texto="Excluir" perigo onPress={() => setExcluir(v)} disabled={ocupado} />
                      </View>
                    </View>
                  );
                })}
              </>
            )}
          </>
        )}
      </ScrollView>

      <CustomAlert
        visible={!!aviso}
        title={aviso?.titulo || ''}
        message={aviso?.mensagem || ''}
        type={aviso?.tipo}
        onClose={() => setAviso(null)}
      />
      <CustomAlert
        visible={!!excluir}
        title="Excluir esta vaga?"
        message={`"${excluir?.titulo || ''}" será apagada para sempre. Se ela só foi preenchida, prefira "Encerrar vaga".`}
        type="warning"
        showCancel
        confirmText="Excluir"
        onClose={() => setExcluir(null)}
        onConfirm={confirmarExclusao}
      />
    </View>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={styles.secao}>
      <Text style={[styles.secaoTitulo, { color: colors.textSecondary }]}>{titulo.toUpperCase()}</Text>
      <View style={[styles.card, { backgroundColor: colors.cardBackground }]}>{children}</View>
    </View>
  );
}

function Escolha({ rotulo, opcoes, valor, onChange, erro }: { rotulo: string; opcoes: string[]; valor: string; onChange: (v: string) => void; erro?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>{rotulo}</Text>
      <View style={styles.chips}>
        {opcoes.map((op) => (
          <FilterChip key={op} label={op} active={valor === op} onPress={() => onChange(valor === op ? '' : op)} />
        ))}
      </View>
      <Erro texto={erro} />
    </View>
  );
}

function Erro({ texto }: { texto?: string }) {
  const { colors } = useTheme();
  if (!texto) return null;
  return <Text style={[styles.erro, { color: colors.danger }]}>{texto}</Text>;
}

function Acao({ icone, texto, onPress, disabled, perigo }: { icone: keyof typeof Ionicons.glyphMap; texto: string; onPress: () => void; disabled?: boolean; perigo?: boolean }) {
  const { colors } = useTheme();
  const cor = perigo ? colors.danger : colors.textPrimary;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.acao, (pressed || disabled) && { opacity: 0.5 }]}>
      <Ionicons name={icone} size={18} color={cor} />
      <Text style={[styles.acaoTexto, { color: cor }]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 48 },
  segmented: { flexDirection: 'row', borderRadius: 10, padding: 2, marginBottom: 20 },
  segment: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segmentActive: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segmentText: { fontSize: 14, fontFamily: 'DMSans_500Medium' },
  segmentTextActive: { fontFamily: 'DMSans_700Bold' },
  secao: { marginBottom: 20 },
  secaoTitulo: { fontSize: 12, fontFamily: 'DMSans_600SemiBold', letterSpacing: 0.5, marginBottom: 8, marginLeft: 4 },
  card: { borderRadius: 16, padding: 16 },
  cardTitle: { fontSize: 16, lineHeight: 21, fontFamily: 'DMSans_700Bold' },
  label: { fontSize: 13, fontFamily: 'DMSans_600SemiBold', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  help: { fontSize: 14, lineHeight: 20, fontFamily: 'DMSans_400Regular', marginTop: 4 },
  erro: { fontSize: 13, fontFamily: 'DMSans_500Medium', marginTop: -8, marginBottom: 12 },
  textarea: {
    minHeight: 140,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: 'DMSans_400Regular',
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  linkButton: { alignItems: 'center', paddingVertical: 14 },
  linkButtonText: { fontSize: 15, fontFamily: 'DMSans_600SemiBold' },
  vagaTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontSize: 12, fontFamily: 'DMSans_600SemiBold' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 14, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  acao: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 8 },
  acaoTexto: { fontSize: 14, fontFamily: 'DMSans_500Medium' },
});
