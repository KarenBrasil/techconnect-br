import AsyncStorage from '@react-native-async-storage/async-storage';
import { detectarPais, ehPaisOuRegiao, QUALQUER_LUGAR, OUTROS } from './paises';

export interface VagaExterna {
  id: string;
  titulo: string;
  empresa: string;
  local: string;         // Texto pronto para exibir, em português (ex.: "Munich · Alemanha", "Remoto · Qualquer lugar")
  pais: string;          // País ou região em português, usado no filtro (ex.: "Alemanha", "Europa", "Qualquer lugar")
  link: string;
  fonte: string;
  descricao: string;
  tempoPostagem: string; // Ficará como "há X horas"
  tags: string[];        // Em português: modalidade (Remoto/Híbrido/Presencial), contrato (CLT/PJ/Tempo integral...) e nível
  dataOriginal: Date;
}

// Lista de termos que NÃO são cidades mas aparecem no campo "location" das APIs
const NAO_SAO_CIDADES = new Set([
  'greenhouse', 'lever', 'workday', 'bamboohr', 'kiavi', 'nava', 'pbc',
  'remote', 'anywhere', 'worldwide', 'global', 'n/a', 'tbd', 'various',
  'multiple', 'hybrid', 'flexible', 'see job description', 'see description',
]);

// Helper para converter data em tempo relativo ("há 5h", "há 2 dias")
export function calcularTempoRelativo(data: Date | string): string {
  try {
    const dataObj = typeof data === 'string' ? new Date(data) : data;
    if (isNaN(dataObj.getTime())) return 'recentemente';
    const agora = new Date();
    const diffMs = agora.getTime() - dataObj.getTime();
    if (diffMs < 0) return 'agora'; // Datas no futuro por fuso horário

    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 60) return `há ${diffMin} min`;
    const diffHoras = Math.floor(diffMin / 60);
    if (diffHoras < 24) return `há ${diffHoras} h`;
    const diffDias = Math.floor(diffHoras / 24);
    if (diffDias === 1) return 'há 1 dia';
    if (diffDias < 30) return `há ${diffDias} dias`;
    const diffMeses = Math.floor(diffDias / 30);
    if (diffMeses === 1) return 'há 1 mês';
    return `há ${diffMeses} meses`;
  } catch {
    return 'recentemente';
  }
}

// Monta o local para exibir: cidade como veio da fonte + país em português.
// Ex.: "Munich, Bavaria" → { local: "Munich · Alemanha", pais: "Alemanha" }
// "soNomeDePais": a fonte já é de um país (GitHub Brasil). Só trocamos de país se o texto
// citar outro país pelo nome; cidades homônimas ("Nova Lima") não contam.
function montarLocal(bruto: string, paisPadrao: string, remoto: boolean, soNomeDePais = false): { local: string; pais: string } {
  const texto = (bruto || '').trim();
  const citaPais = texto.split(/[,/|(\-–]/).some((parte) => ehPaisOuRegiao(parte));
  const pais = soNomeDePais && !citaPais ? paisPadrao : detectarPais(texto, paisPadrao);
  const primeiro = texto.split(/[,/|(\-–]/)[0].trim();
  const primeiroLower = primeiro.toLowerCase();
  const cidadeValida =
    primeiro.length >= 3 &&
    !NAO_SAO_CIDADES.has(primeiroLower) &&
    !ehPaisOuRegiao(primeiro) &&                          // "Germany" não é cidade: vira só "Alemanha"
    !/remote|remoto|anywhere|worldwide/i.test(primeiro);

  const partes: string[] = [];
  if (remoto) partes.push('Remoto');
  if (cidadeValida && !remoto) partes.push(primeiro);
  partes.push(pais === OUTROS && cidadeValida ? primeiro : pais);
  return { local: Array.from(new Set(partes)).join(' · '), pais };
}

// Extrai, em português, modalidade, contrato/jornada e nível a partir do texto da vaga.
function extrairTagsContrato(texto: string, labelsBase: string[] = []): string[] {
  const tags = new Set<string>();
  const lower = ` ${[texto, ...labelsBase].join(' ').toLowerCase().replace(/[_]/g, ' ')} `;

  // Modalidade
  if (/\b(remoto|remote|home office|fully remote)\b/.test(lower)) tags.add('Remoto');
  if (/(híbrido|hibrido|hybrid)/.test(lower)) tags.add('Híbrido');
  if (/\b(presencial|on-site|onsite|in office|vor ort)\b/.test(lower)) tags.add('Presencial');

  // Contrato e jornada
  if (/\bpj\b/.test(lower)) tags.add('PJ');
  if (/\bclt\b/.test(lower)) tags.add('CLT');
  if (/(freelance|freela|freelancer)/.test(lower)) tags.add('Freelance');
  if (/(estágio|estagio|intern\b|internship|praktikum|werkstudent|working student)/.test(lower)) tags.add('Estágio');
  if (/(full time|full-time|vollzeit)/.test(lower)) tags.add('Tempo integral');
  if (/(part time|part-time|teilzeit)/.test(lower)) tags.add('Meio período');
  if (/\b(contract|contractor|befristet)\b/.test(lower)) tags.add('Contrato temporário');

  // Nível
  if (/(júnior|junior|\bjr\b|entry level|berufseinsteiger)/.test(lower)) tags.add('Júnior');
  if (/(pleno|mid-level|mid level|intermediate)/.test(lower)) tags.add('Pleno');
  if (/(sênior|senior|\bsr\b|berufserfahren)/.test(lower)) tags.add('Sênior');
  if (/(\blead\b|head of|principal|staff\b|manager|director)/.test(lower)) tags.add('Liderança');

  return Array.from(tags).slice(0, 4);
}

// ==========================================
// MÓDULO DE TRADUÇÃO SIMPLES E RESUMO
// ==========================================
const DICIONARIO_BUSCA: Record<string, string> = {
  'desenvolvedor': 'developer',
  'engenheiro': 'engineer',
  'dados': 'data',
  'produto': 'product',
  'gerente': 'manager',
  'vendas': 'sales',
};

export function traduzirTermoDaBusca(termo: string): string {
  let novo = termo.toLowerCase();
  for (const [pt, en] of Object.entries(DICIONARIO_BUSCA)) {
    novo = novo.replace(new RegExp(`\\b${pt}\\b`, 'g'), en);
  }
  return novo;
}

// O título fica como o recrutador escreveu: traduzir palavra por palavra gerava
// misturas como "Staff Software Engenheiro". Só limpamos marcações e espaços.
function formatarTitulo(titulo: string): string {
  const limpo = (titulo || '').replace(/\[.*?\]/g, '').replace(/\s{2,}/g, ' ').replace(/^[\s\-–|:]+|[\s\-–|:]+$/g, '').trim();
  return limpo || (titulo || '').trim();
}

function resumirDescricaoHTML(html: string): string {
  if (!html) return '';
  // Algumas fontes mandam o HTML "escapado" (&lt;p&gt;): primeiro desfazemos isso, depois tiramos as tags
  const text = html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 600 ? text.substring(0, 600).trim() + '…' : text;
}
// ==========================================

// ──────────────────────────────────────────────────────────────────────────
// CACHE (AGORA COM ASYNCSTORAGE)
// ──────────────────────────────────────────────────────────────────────────
const CACHE_KEY = 'wc_vagas_externas_v4';
const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 horas

interface CacheEntry {
  timestamp: number;
  vagas: VagaExterna[];
}

async function lerCache(): Promise<VagaExterna[] | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    const agora = Date.now();
    if (agora - entry.timestamp > CACHE_TTL_MS) {
      await AsyncStorage.removeItem(CACHE_KEY);
      return null;
    }
    return entry.vagas.map(v => ({
      ...v,
      dataOriginal: new Date(v.dataOriginal),
      // Recalcula tempo relativo ao ler do cache para ficar atualizado
      tempoPostagem: calcularTempoRelativo(new Date(v.dataOriginal))
    }));
  } catch {
    return null;
  }
}

async function salvarCache(vagas: VagaExterna[]): Promise<void> {
  try {
    const entry: CacheEntry = { timestamp: Date.now(), vagas };
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch (e) {
    console.log('Erro ao salvar cache:', e);
  }
}

export async function limparCacheVagas(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {}
}

const reposGithub = [
  { url: 'https://api.github.com/repos/frontendbr/vagas/issues?state=open&sort=created&direction=desc&per_page=30' },
  { url: 'https://api.github.com/repos/backend-br/vagas/issues?state=open&sort=created&direction=desc&per_page=30' },
];

export const buscarVagasExternas = async (termo: string = ''): Promise<VagaExterna[]> => {
  const todas: VagaExterna[] = [];
  const tresMesesAtras = new Date();
  tresMesesAtras.setMonth(tresMesesAtras.getMonth() - 3);
  const termoTraduzidoBusca = termo ? traduzirTermoDaBusca(termo) : '';
  const termoBusca = termoTraduzidoBusca.toLowerCase().trim();

  // 1. GitHub BR
  for (const repo of reposGithub) {
    try {
      const response = await fetch(repo.url, { headers: { 'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'TechConnect' } });
      if (response.status === 403 || response.status === 429) continue;
      if (!response.ok) continue;
      const items = await response.json();

      const vagas = items.filter((i: any) => !i.pull_request && new Date(i.created_at) >= tresMesesAtras).map((item: any) => {
        let empresa = '';
        const matchEmpresa = item.title.match(/\[([^\]]+)\]/);
        if (matchEmpresa) {
          const candidato = matchEmpresa[1].trim();
          if (!['remoto', 'remote', 'híbrido', 'pj', 'clt', 'junior', 'pleno', 'senior'].includes(candidato.toLowerCase())) empresa = candidato;
        }

        const labels = item.labels ? item.labels.map((l: any) => l.name) : [];
        const tags = extrairTagsContrato(`${item.title} ${item.body || ''}`, labels);

        const matchLocal = (item.body || '').match(/(?:local|cidade|location)[:\s]+([^\n\r]+)/i);
        const { local, pais } = montarLocal(matchLocal ? matchLocal[1] : 'Brasil', 'Brasil', tags.includes('Remoto'), true);

        const dataOriginal = new Date(item.created_at);
        return {
          id: `github-${item.id}`,
          titulo: formatarTitulo(item.title),
          empresa,
          local,
          pais,
          link: item.html_url,
          fonte: 'GitHub BR',
          descricao: resumirDescricaoHTML(item.body || ''),
          tempoPostagem: calcularTempoRelativo(dataOriginal),
          tags,
          dataOriginal,
        };
      });
      todas.push(...vagas);
    } catch (e) { console.log('Erro GitHub:', e); }
  }

  // 2. Remotive
  try {
    const response = await fetch(`https://remotive.com/api/remote-jobs?limit=40`);
    if (response.ok) {
      const json = await response.json();
      const vagasRemotive = json.jobs.filter((i: any) => new Date(i.publication_date) >= tresMesesAtras).map((item: any) => {
        const { local, pais } = montarLocal(item.candidate_required_location || 'Worldwide', QUALQUER_LUGAR, true);
        const tags = extrairTagsContrato(`${item.title} ${item.job_type || ''}`);
        if (!tags.includes('Remoto')) tags.unshift('Remoto');
        const dataOriginal = new Date(item.publication_date);

        return {
          id: `remotive-${item.id}`,
          titulo: formatarTitulo(item.title),
          empresa: item.company_name || '',
          local,
          pais,
          link: item.url,
          fonte: 'Remotive',
          descricao: resumirDescricaoHTML(item.description || ''),
          tempoPostagem: calcularTempoRelativo(dataOriginal),
          tags: tags.slice(0, 4),
          dataOriginal
        };
      });
      todas.push(...vagasRemotive);
    }
  } catch (e) { console.log('Erro Remotive:', e); }

  // 3. RemoteOK
  try {
    const response = await fetch('https://remoteok.com/api', { headers: { 'User-Agent': 'TechConnect' } });
    if (response.ok) {
      const json = await response.json();
      const vagasRemoteOK = json.slice(1, 25).filter((i: any) => new Date(i.date) >= tresMesesAtras).map((item: any) => {
        const { local, pais } = montarLocal(item.location || 'Worldwide', QUALQUER_LUGAR, true);
        const tags = extrairTagsContrato(`${item.position || ''}`);
        if (!tags.includes('Remoto')) tags.unshift('Remoto');
        const dataOriginal = new Date(item.date);

        return {
          id: `remoteok-${item.id}`,
          titulo: formatarTitulo(item.position || ''),
          empresa: item.company || '',
          local,
          pais,
          link: item.url,
          fonte: 'RemoteOK',
          descricao: resumirDescricaoHTML(item.description || ''),
          tempoPostagem: calcularTempoRelativo(dataOriginal),
          tags: tags.slice(0, 4),
          dataOriginal
        };
      });
      todas.push(...vagasRemoteOK);
    }
  } catch (e) { console.log('Erro RemoteOK:', e); }

  // 4. Arbeitnow
  try {
    const response = await fetch('https://www.arbeitnow.com/api/job-board-api');
    if (response.ok) {
      const { data } = await response.json();
      const vagasArbeit = (data || []).map((item: any) => {
        const dataOriginal = item.created_at ? new Date(item.created_at * 1000) : new Date();
        const remoto = item.remote === true;
        const { local, pais } = montarLocal(item.location || '', 'Alemanha', remoto);
        const tags = extrairTagsContrato(`${item.title} ${remoto ? 'remote' : ''}`, item.job_types || []);
        return {
          id: `arbeit-${item.slug}`,
          titulo: formatarTitulo(item.title),
          empresa: item.company_name,
          local,
          pais,
          link: item.url,
          fonte: 'Arbeitnow',
          descricao: resumirDescricaoHTML(item.description || ''),
          tempoPostagem: calcularTempoRelativo(dataOriginal),
          tags,
          dataOriginal
        };
      });
      todas.push(...vagasArbeit);
    }
  } catch (e) { console.log('Erro Arbeitnow:', e); }

  // Filtro de termo (caso fornecido)
  const todasFiltradas = todas.filter(v => {
    if (!termoBusca) return true;
    const txt = `${v.titulo} ${v.empresa} ${v.local} ${v.tags.join(' ')}`.toLowerCase();
    return txt.includes(termoBusca);
  });

  todasFiltradas.sort((a, b) => b.dataOriginal.getTime() - a.dataOriginal.getTime());

  if (todasFiltradas.length > 0 && !termoBusca) {
    await salvarCache(todasFiltradas);
  }

  return todasFiltradas;
};

export const buscarVagasComCache = async (): Promise<VagaExterna[]> => {
  const cached = await lerCache();
  if (cached && cached.length > 0) return cached;
  return await buscarVagasExternas('');
};
