import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { PageShell } from '../components/PageShell';
import { useTheme } from '../src/theme/ThemeContext';

// Central de ajuda: perguntas frequentes e o caminho para avaliar o app.
const DUVIDAS: { pergunta: string; resposta: string }[] = [
  {
    pergunta: 'O que é o TechConnect?',
    resposta: 'Um lugar só para encontrar vagas de tecnologia. Reunimos vagas reais de vários sites do mundo todo e também vagas exclusivas, publicadas aqui por recrutadores e empresas.',
  },
  {
    pergunta: 'Eu me candidato dentro do app?',
    resposta: 'Não. Nas vagas do mundo, o botão "Ver vaga completa" abre o site original, onde você se candidata. Nas vagas exclusivas, aparece o contato de quem publicou (e-mail, WhatsApp ou link).',
  },
  {
    pergunta: 'O que são vagas exclusivas?',
    resposta: 'Vagas publicadas direto no TechConnect por recrutadores e empresas. Elas só existem aqui e mostram se ainda estão abertas ou se já foram encerradas.',
  },
  {
    pergunta: 'Por que o título de algumas vagas está em outro idioma?',
    resposta: 'Mantemos o título original para você reconhecer a vaga no site de origem. País, modalidade, contrato e data aparecem sempre em português.',
  },
  {
    pergunta: 'Como filtro por país?',
    resposta: 'Na aba Buscar vagas, toque na caixa "Todos os países", digite o nome do país e escolha. Os filtros de modalidade, contrato e nível ficam no botão ao lado da busca.',
  },
  {
    pergunta: 'Como publico uma vaga?',
    resposta: 'Entre na sua conta, abra "Publicar vaga" e preencha o formulário. Você pode editar a vaga depois em "Minhas vagas".',
  },
  {
    pergunta: 'Como aviso que a vaga foi preenchida?',
    resposta: 'Em "Publicar vaga" > "Minhas vagas", toque em "Encerrar vaga". Ela continua visível, marcada como encerrada, e você pode reabrir quando quiser.',
  },
  {
    pergunta: 'Como salvo uma vaga para ver depois?',
    resposta: 'Toque no coração da vaga. Ela fica guardada na aba Favoritos.',
  },
  {
    pergunta: 'Como troco entre modo claro e escuro?',
    resposta: 'Toque no ícone de sol ou lua no topo da tela (no computador, fica no fim do menu lateral).',
  },
];

export default function AjudaScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [aberta, setAberta] = useState<number | null>(0);

  return (
    <PageShell>
      <Text style={[styles.h1, { color: colors.textPrimary }]}>Ajuda e feedback</Text>
      <Text style={[styles.lead, { color: colors.textSecondary }]}>Tire suas dúvidas ou conte o que achou do TechConnect.</Text>

      <Pressable
        onPress={() => router.push('/feedback')}
        style={({ pressed, hovered }: any) => [styles.cta, { backgroundColor: hovered ? colors.primaryLight : colors.cardBackground, opacity: pressed ? 0.7 : 1 }]}
      >
        <View style={[styles.ctaIcon, { backgroundColor: colors.primaryLight }]}>
          <Ionicons name="chatbubble-ellipses" size={22} color={colors.brandText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.ctaTitle, { color: colors.textPrimary }]}>Avaliar o TechConnect</Text>
          <Text style={[styles.ctaText, { color: colors.textSecondary }]}>13 perguntas rápidas, cerca de 4 minutos. Anônimo.</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      </Pressable>

      <Text style={[styles.section, { color: colors.textSecondary }]}>PERGUNTAS FREQUENTES</Text>
      <View style={[styles.group, { backgroundColor: colors.cardBackground }]}>
        {DUVIDAS.map((d, i) => {
          const open = aberta === i;
          return (
            <View key={d.pergunta} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator }}>
              <Pressable onPress={() => setAberta(open ? null : i)} style={styles.q} accessibilityRole="button">
                <Text style={[styles.qText, { color: colors.textPrimary }]}>{d.pergunta}</Text>
                <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textTertiary} />
              </Pressable>
              {open && <Text style={[styles.a, { color: colors.textSecondary }]}>{d.resposta}</Text>}
            </View>
          );
        })}
      </View>
    </PageShell>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 32, lineHeight: 38, fontFamily: 'DMSans_700Bold', letterSpacing: -0.6, marginBottom: 6 },
  lead: { fontSize: 16, lineHeight: 23, fontFamily: 'DMSans_400Regular', marginBottom: 24 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, padding: 16, marginBottom: 32 },
  ctaIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ctaTitle: { fontSize: 17, fontFamily: 'DMSans_700Bold', marginBottom: 2 },
  ctaText: { fontSize: 14, lineHeight: 19, fontFamily: 'DMSans_400Regular' },
  section: { fontSize: 12, fontFamily: 'DMSans_600SemiBold', letterSpacing: 0.6, marginBottom: 8, marginLeft: 4 },
  group: { borderRadius: 16, overflow: 'hidden' },
  q: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  qText: { flex: 1, fontSize: 16, lineHeight: 21, fontFamily: 'DMSans_600SemiBold' },
  a: { fontSize: 15, lineHeight: 22, fontFamily: 'DMSans_400Regular', paddingHorizontal: 16, paddingBottom: 16, marginTop: -4 },
});
