// Perguntas da avaliação do TechConnect, usadas pela página /feedback e pelo painel admin.
// IMPORTANTE: o "id" de cada pergunta e a ordem das opções/motivos já respondidos não podem mudar,
// senão as respostas antigas guardadas no Firestore passam a ser lidas errado.
// Para melhorar uma pergunta: ajuste o texto, acrescente opções NO FIM ou crie uma pergunta com id novo.

export const LINK_AVALIACAO = 'https://techconnect-br.vercel.app/feedback';

export type TipoPergunta = 'single' | 'scale+reason' | 'nps';

export interface Pergunta {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  type: TipoPergunta;
  options?: { label: string }[];
  scaleLabel?: string[];
  reasons?: string[];
  open?: string;
  metrica?: string; // nome curto usado nos gráficos do painel (só para perguntas com nota)
}

export interface RespostaEscala { scale?: number; reasons: number[]; openText?: string }
export interface RespostaNps { score?: number; openText?: string }

const P: Record<number, Pergunta> = {
  1: {
    id: 1, tag: 'PERFIL', title: 'Qual é o seu perfil?', subtitle: 'Escolha a opção que mais combina com você hoje.', type: 'single',
    options: [
      { label: 'Profissional de tecnologia (dev, dados, infra, produto…)' },
      { label: 'Estudante de tecnologia' },
      { label: 'Profissional de RH ou recrutamento' },
      { label: 'Estou buscando emprego ativamente' },
      { label: 'Nenhuma das anteriores' },
      { label: 'Represento uma empresa que contrata' },
    ],
  },
  11: {
    id: 11, tag: 'APARELHO', title: 'Em qual aparelho você usou o TechConnect?', subtitle: 'Se usou nos dois, marque a última opção.', type: 'single',
    options: [{ label: 'Celular' }, { label: 'Computador ou notebook' }, { label: 'Tablet' }, { label: 'Celular e computador' }],
  },
  13: {
    id: 13, tag: 'ENTENDIMENTO', title: 'Ficou claro como o TechConnect funciona?',
    subtitle: 'O app reúne vagas do mundo todo e, ao se candidatar, leva você ao site original da vaga.', type: 'single',
    options: [
      { label: 'Sim, entendi logo na tela inicial' },
      { label: 'Entendi depois de usar um pouco' },
      { label: 'Achei que me candidataria dentro do app' },
      { label: 'Não entendi para que serve' },
    ],
  },
  2: {
    id: 2, tag: 'VISUAL', title: 'O que achou da aparência do app?', subtitle: 'Pense em organização, cores, leitura dos textos e tamanho das letras.',
    type: 'scale+reason', metrica: 'Visual', scaleLabel: ['Muito ruim', 'Ruim', 'Regular', 'Bom', 'Excelente'],
    reasons: [
      'Visual limpo e organizado',
      'Cores agradáveis e coerentes',
      'Informações confusas ou mal distribuídas',
      'Falta consistência visual',
      'Design genérico, sem identidade',
      'Textos cortados ou saindo do lugar',
      'Letras pequenas ou difíceis de ler',
      'Modo escuro ficou bom',
      'Modo escuro com problemas',
    ],
    open: 'Alguma tela ficou estranha? Qual?',
  },
  3: {
    id: 3, tag: 'NAVEGAÇÃO', title: 'Foi fácil achar o que você procurava?', subtitle: 'Pense em ir de Início para Buscar, Publicar, Favoritos e Perfil.',
    type: 'scale+reason', metrica: 'Navegação', scaleLabel: ['Muito difícil', 'Difícil', 'Neutro', 'Fácil', 'Muito fácil'],
    reasons: [
      'Fácil de entender onde estou',
      'Ícones e rótulos claros',
      'Fiquei perdido em algum momento',
      'Faltam indicações visuais',
      'Estrutura pouco lógica',
      'Não achei como voltar de uma tela',
      'Senti falta de nomes nos ícones',
    ],
    open: 'Em que momento você não soube o que fazer?',
  },
  4: {
    id: 4, tag: 'BUSCA E FILTROS', title: 'A busca e os filtros ajudaram a achar vagas para você?',
    subtitle: 'Filtros de país, modalidade (remoto, híbrido, presencial), contrato e nível.',
    type: 'scale+reason', metrica: 'Busca', scaleLabel: ['Não ajudaram', 'Pouco', 'Mais ou menos', 'Ajudaram', 'Ajudaram muito'],
    reasons: [
      'Resultados combinaram com meu perfil',
      'Filtros são suficientes',
      'Faltam filtros importantes',
      'Resultados irrelevantes ou desatualizados',
      'A busca não funcionou como esperado',
      'O filtro de países foi útil',
      'Faltou filtro por salário',
      'Faltou filtro por tecnologia',
    ],
    open: 'Que filtro faria diferença para você?',
  },
  5: {
    id: 5, tag: 'VAGAS DO MUNDO', title: 'As vagas do mundo pareceram boas e atualizadas?',
    subtitle: 'São vagas reais de outros sites, com título no idioma original e informações básicas em português.',
    type: 'scale+reason', metrica: 'Vagas', scaleLabel: ['Muito ruins', 'Ruins', 'Regulares', 'Boas', 'Excelentes'],
    reasons: [
      'Variedade de fontes é um diferencial',
      'Vagas parecem atualizadas',
      'Muitas vagas duplicadas ou desatualizadas',
      'Poucas opções para o meu perfil',
      'Centralizar tudo num lugar é prático',
      'Gostei de ver vagas de outros países',
      'Título em outro idioma atrapalhou',
      'País ou modalidade estavam errados',
    ],
    open: 'Alguma vaga mostrou informação errada?',
  },
  12: {
    id: 12, tag: 'VAGAS EXCLUSIVAS', title: 'O que achou das vagas exclusivas de recrutadores e empresas?',
    subtitle: 'São vagas publicadas direto no TechConnect, com status de aberta ou encerrada.',
    type: 'scale+reason', metrica: 'Exclusivas', scaleLabel: ['Muito ruim', 'Ruim', 'Regular', 'Bom', 'Excelente'],
    reasons: [
      'Publicar uma vaga foi fácil',
      'O formulário pede as informações certas',
      'O formulário é longo demais',
      'Gostei de poder marcar a vaga como encerrada',
      'Ainda há poucas vagas exclusivas',
      'Não testei publicar',
    ],
    open: 'O que faltou para publicar ou encontrar vagas exclusivas?',
  },
  6: {
    id: 6, tag: 'FAVORITOS', title: 'Salvar vagas nos favoritos funcionou?', subtitle: 'Toque no coração de uma vaga e veja se ela aparece na aba Favoritos.', type: 'single',
    options: [
      { label: 'Funcionou perfeitamente' },
      { label: 'Funcionou, mas com lentidão ou algo estranho' },
      { label: 'Não funcionou como esperado' },
      { label: 'Não testei essa função' },
    ],
  },
  7: {
    id: 7, tag: 'CANDIDATURA', title: 'Como foi chegar até a candidatura?',
    subtitle: 'Nas vagas do mundo, o app abre o site original. Nas exclusivas, mostra o e-mail, WhatsApp ou link do recrutador.',
    type: 'scale+reason', metrica: 'Candidatura', scaleLabel: ['Péssimo', 'Ruim', 'Regular', 'Bom', 'Ótimo'],
    reasons: [
      'Contato direto agiliza o processo',
      'Prefiro um formulário padrão',
      'Falta acompanhar minhas candidaturas',
      'WhatsApp/e-mail é mais acessível',
      'Não me senti seguro com essa abordagem',
      'O botão de candidatura estava fácil de achar',
      'O link da vaga original não abriu',
    ],
    open: 'Como seria o jeito ideal de se candidatar?',
  },
  8: {
    id: 8, tag: 'VELOCIDADE', title: 'O app foi rápido?', subtitle: 'Pense no tempo para abrir as telas e carregar as vagas.', type: 'single',
    options: [
      { label: 'Rápido, sem esperas' },
      { label: 'Aceitável, pequenas esperas que não atrapalham' },
      { label: 'Lento, as esperas atrapalham' },
      { label: 'Muito lento, quase não dá para usar' },
    ],
  },
  9: {
    id: 9, tag: 'UTILIDADE', title: 'O TechConnect resolve um problema real de quem busca vaga em tecnologia?',
    subtitle: 'Pense se você usaria no dia a dia da sua busca.',
    type: 'scale+reason', metrica: 'Utilidade', scaleLabel: ['Não resolve', 'Pouco', 'Em parte', 'Resolve bem', 'Resolve muito bem'],
    reasons: [
      'Centralizar vagas economiza tempo',
      'Já existem ferramentas melhores',
      'Boa ideia, mas precisa evoluir',
      'Útil para quem está em busca ativa',
      'O problema é real e relevante',
      'Gostaria de receber alertas de vagas novas',
    ],
    open: 'O que falta para você usar toda semana?',
  },
  10: {
    id: 10, tag: 'RECOMENDAÇÃO', title: 'De 0 a 10, quanto você recomendaria o TechConnect a um amigo?',
    subtitle: '0 é "nunca recomendaria" e 10 é "recomendaria com certeza".', type: 'nps',
    open: 'Quer deixar um comentário final ou sugestão?',
  },
};

// Ordem em que as perguntas aparecem para quem responde
export const PERGUNTAS: Pergunta[] = [1, 11, 13, 2, 3, 4, 5, 12, 6, 7, 8, 9, 10].map((id) => P[id]);

export const PERGUNTA = P;
