// Detecta o país (ou região) de uma vaga a partir do texto de local que as APIs devolvem
// ("Munich, Bavaria", "USA", "Remote - Europe", "São Paulo, SP"...) e devolve o nome em português.

export const QUALQUER_LUGAR = 'Qualquer lugar';
export const OUTROS = 'Outros países';

// País em português → nomes, siglas e cidades que o identificam (tudo em minúsculas, sem pontuação).
const PAISES: Record<string, string[]> = {
  Brasil: ['brasil', 'brazil', 'br', 'são paulo', 'sao paulo', 'rio de janeiro', 'belo horizonte', 'curitiba', 'porto alegre', 'florianópolis', 'florianopolis', 'recife', 'salvador', 'fortaleza', 'brasília', 'brasilia', 'campinas', 'goiânia', 'goiania', 'manaus', 'belém', 'belem', 'vitória', 'sp', 'rj', 'mg', 'pr', 'rs', 'sc'],
  'Estados Unidos': ['usa', 'us', 'united states', 'united states of america', 'u s', 'new york', 'san francisco', 'california', 'texas', 'seattle', 'boston', 'chicago', 'austin', 'los angeles', 'miami', 'denver', 'atlanta', 'washington', 'nyc'],
  Canadá: ['canada', 'canadá', 'toronto', 'vancouver', 'montreal', 'ottawa', 'calgary'],
  México: ['mexico', 'méxico', 'ciudad de méxico', 'guadalajara', 'monterrey'],
  Argentina: ['argentina', 'buenos aires', 'córdoba', 'cordoba'],
  Chile: ['chile', 'santiago'],
  Colômbia: ['colombia', 'colômbia', 'bogotá', 'bogota', 'medellín', 'medellin'],
  Peru: ['peru', 'perú', 'lima'],
  Uruguai: ['uruguay', 'uruguai', 'montevideo'],
  'Reino Unido': ['uk', 'united kingdom', 'england', 'great britain', 'london', 'manchester', 'edinburgh', 'scotland', 'wales', 'bristol', 'cambridge', 'oxford'],
  Irlanda: ['ireland', 'irlanda', 'dublin', 'cork'],
  Alemanha: ['germany', 'deutschland', 'alemanha', 'de', 'berlin', 'munich', 'münchen', 'muenchen', 'hamburg', 'frankfurt', 'cologne', 'köln', 'koeln', 'stuttgart', 'düsseldorf', 'dusseldorf', 'leipzig', 'dresden', 'hannover', 'hanover', 'nuremberg', 'nürnberg', 'nuernberg', 'bonn', 'essen', 'dortmund', 'karlsruhe', 'mannheim', 'heidelberg', 'potsdam', 'bremen', 'bavaria', 'bayern', 'hesse', 'hessen', 'baden württemberg', 'baden wurttemberg', 'north rhine westphalia', 'nordrhein westfalen', 'nrw', 'saxony', 'sachsen', 'lower saxony', 'niedersachsen', 'quedlinburg', 'augsburg', 'freiburg', 'kiel', 'mainz', 'wiesbaden', 'regensburg', 'ulm', 'münster', 'munster', 'bielefeld', 'aachen', 'braunschweig', 'würzburg', 'wurzburg', 'erlangen', 'ingolstadt', 'wolfsburg', 'darmstadt', 'saarland', 'thuringia', 'thüringen', 'brandenburg', 'schleswig holstein', 'rhineland palatinate', 'rheinland pfalz'],
  Áustria: ['austria', 'österreich', 'oesterreich', 'áustria', 'vienna', 'wien', 'graz', 'linz', 'salzburg', 'innsbruck'],
  Suíça: ['switzerland', 'schweiz', 'suisse', 'suíça', 'suica', 'zurich', 'zürich', 'geneva', 'genève', 'basel', 'bern', 'lausanne'],
  França: ['france', 'frança', 'franca', 'paris', 'lyon', 'marseille', 'toulouse', 'bordeaux', 'lille', 'nantes'],
  Holanda: ['netherlands', 'the netherlands', 'holland', 'holanda', 'países baixos', 'amsterdam', 'rotterdam', 'utrecht', 'eindhoven', 'the hague', 'den haag'],
  Bélgica: ['belgium', 'bélgica', 'belgica', 'brussels', 'antwerp', 'ghent'],
  Espanha: ['spain', 'españa', 'espanha', 'madrid', 'barcelona', 'valencia', 'seville', 'sevilla', 'málaga', 'malaga'],
  Portugal: ['portugal', 'lisbon', 'lisboa', 'porto', 'braga', 'coimbra'],
  Itália: ['italy', 'italia', 'itália', 'rome', 'roma', 'milan', 'milano', 'turin', 'torino', 'florence', 'bologna'],
  Polônia: ['poland', 'polska', 'polônia', 'polonia', 'warsaw', 'warszawa', 'krakow', 'kraków', 'wroclaw', 'wrocław', 'gdansk'],
  'República Tcheca': ['czech republic', 'czechia', 'prague', 'praha', 'brno'],
  Suécia: ['sweden', 'suécia', 'suecia', 'stockholm', 'gothenburg', 'malmö', 'malmo'],
  Noruega: ['norway', 'noruega', 'oslo', 'bergen'],
  Dinamarca: ['denmark', 'dinamarca', 'copenhagen', 'aarhus'],
  Finlândia: ['finland', 'finlândia', 'finlandia', 'helsinki', 'espoo'],
  Estônia: ['estonia', 'estônia', 'tallinn'],
  Romênia: ['romania', 'romênia', 'bucharest', 'cluj'],
  Grécia: ['greece', 'grécia', 'athens'],
  Ucrânia: ['ukraine', 'ucrânia', 'kyiv', 'kiev', 'lviv'],
  Turquia: ['turkey', 'türkiye', 'turquia', 'istanbul'],
  Israel: ['israel', 'tel aviv'],
  'Emirados Árabes': ['uae', 'united arab emirates', 'dubai', 'abu dhabi'],
  Índia: ['india', 'índia', 'bangalore', 'bengaluru', 'mumbai', 'delhi', 'hyderabad', 'pune', 'chennai'],
  Singapura: ['singapore', 'singapura'],
  Japão: ['japan', 'japão', 'japao', 'tokyo', 'osaka'],
  'Coreia do Sul': ['south korea', 'korea', 'seoul'],
  China: ['china', 'beijing', 'shanghai', 'shenzhen', 'hong kong'],
  Filipinas: ['philippines', 'filipinas', 'manila'],
  Austrália: ['australia', 'austrália', 'sydney', 'melbourne', 'brisbane', 'perth'],
  'Nova Zelândia': ['new zealand', 'nova zelândia', 'auckland', 'wellington'],
  'África do Sul': ['south africa', 'áfrica do sul', 'cape town', 'johannesburg'],
  Nigéria: ['nigeria', 'nigéria', 'lagos'],
  Quênia: ['kenya', 'quênia', 'nairobi'],
  Egito: ['egypt', 'egito', 'cairo'],
};

// Regiões amplas (vagas remotas restritas a um continente ou fuso).
const REGIOES: Record<string, string[]> = {
  Europa: ['europe', 'european union', 'eu', 'emea', 'europa', 'cet', 'cest'],
  'América Latina': ['latam', 'latin america', 'south america', 'américa latina', 'america latina'],
  'América do Norte': ['north america'],
  Américas: ['americas', 'the americas'],
  Ásia: ['asia', 'apac', 'ásia'],
  África: ['africa', 'áfrica'],
};

const GLOBAL = ['worldwide', 'anywhere', 'global', 'remote', 'world', 'international', 'qualquer lugar', 'remoto'];

export const BANDEIRAS: Record<string, string> = {
  Brasil: '🇧🇷', 'Estados Unidos': '🇺🇸', Canadá: '🇨🇦', México: '🇲🇽', Argentina: '🇦🇷', Chile: '🇨🇱',
  Colômbia: '🇨🇴', Peru: '🇵🇪', Uruguai: '🇺🇾', 'Reino Unido': '🇬🇧', Irlanda: '🇮🇪', Alemanha: '🇩🇪',
  Áustria: '🇦🇹', Suíça: '🇨🇭', França: '🇫🇷', Holanda: '🇳🇱', Bélgica: '🇧🇪', Espanha: '🇪🇸',
  Portugal: '🇵🇹', Itália: '🇮🇹', Polônia: '🇵🇱', 'República Tcheca': '🇨🇿', Suécia: '🇸🇪', Noruega: '🇳🇴',
  Dinamarca: '🇩🇰', Finlândia: '🇫🇮', Estônia: '🇪🇪', Romênia: '🇷🇴', Grécia: '🇬🇷', Ucrânia: '🇺🇦',
  Turquia: '🇹🇷', Israel: '🇮🇱', 'Emirados Árabes': '🇦🇪', Índia: '🇮🇳', Singapura: '🇸🇬', Japão: '🇯🇵',
  'Coreia do Sul': '🇰🇷', China: '🇨🇳', Filipinas: '🇵🇭', Austrália: '🇦🇺', 'Nova Zelândia': '🇳🇿',
  'África do Sul': '🇿🇦', Nigéria: '🇳🇬', Quênia: '🇰🇪', Egito: '🇪🇬',
  Europa: '🇪🇺', 'América Latina': '🌎', 'América do Norte': '🌎', Américas: '🌎', Ásia: '🌏', África: '🌍',
  [QUALQUER_LUGAR]: '🌍', [OUTROS]: '🏳️',
};

// Deixa o texto em minúsculas, sem emojis e pontuação, com espaços nas pontas para busca por palavra inteira.
function normalizar(texto: string): string {
  return ` ${texto
    .toLowerCase()
    .replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}]/gu, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;
}

// Procura o primeiro termo (pela posição no texto) de um dicionário.
function primeiroEncontrado(texto: string, dicionario: Record<string, string[]>): string | null {
  let melhor: { nome: string; pos: number } | null = null;
  for (const [nome, termos] of Object.entries(dicionario)) {
    for (const termo of termos) {
      const pos = texto.indexOf(` ${termo} `);
      if (pos >= 0 && (!melhor || pos < melhor.pos)) melhor = { nome, pos };
    }
  }
  return melhor?.nome ?? null;
}

// Siglas curtas (de, us, br, sp...) só valem se o texto inteiro for curto, para não confundir
// "de" (Alemanha) com a preposição em "São Paulo de ...".
const SIGLAS_AMBIGUAS = new Set(['de', 'us', 'br', 'sp', 'rj', 'mg', 'pr', 'rs', 'sc', 'eu', 'u s']);

export function detectarPais(local: string, padrao: string = OUTROS): string {
  if (!local || !local.trim()) return padrao;
  const texto = normalizar(local);
  const curto = texto.trim().split(' ').length <= 3;

  const dicionario = curto
    ? PAISES
    : Object.fromEntries(Object.entries(PAISES).map(([p, t]) => [p, t.filter((x) => !SIGLAS_AMBIGUAS.has(x))]));

  const pais = primeiroEncontrado(texto, dicionario);
  if (pais) return pais;
  const regiao = primeiroEncontrado(texto, REGIOES);
  if (regiao) return regiao;
  if (GLOBAL.some((g) => texto.includes(` ${g} `))) return QUALQUER_LUGAR;
  return padrao;
}

export function comBandeira(pais: string): string {
  const b = BANDEIRAS[pais];
  return b ? `${b} ${pais}` : pais;
}

// Nomes de países e regiões (em inglês, no idioma local e em português), para não exibir
// "Germany · Alemanha": quando o local é só o país, mostramos só o nome em português.
const NOMES_PAISES = new Set([
  'usa', 'us', 'united states', 'united states of america', 'america', 'canada', 'mexico', 'méxico', 'argentina', 'chile',
  'colombia', 'peru', 'uruguay', 'uk', 'united kingdom', 'england', 'great britain', 'scotland', 'wales', 'ireland',
  'germany', 'deutschland', 'austria', 'österreich', 'switzerland', 'schweiz', 'suisse', 'france', 'netherlands',
  'the netherlands', 'holland', 'belgium', 'spain', 'españa', 'portugal', 'italy', 'italia', 'poland', 'polska',
  'czech republic', 'czechia', 'sweden', 'norway', 'denmark', 'finland', 'estonia', 'romania', 'greece', 'ukraine',
  'turkey', 'türkiye', 'israel', 'uae', 'united arab emirates', 'india', 'singapore', 'japan', 'south korea', 'korea',
  'china', 'philippines', 'australia', 'new zealand', 'south africa', 'nigeria', 'kenya', 'egypt', 'brazil',
  ...Object.keys(PAISES).map((p) => p.toLowerCase()),
  ...Object.values(REGIOES).flat(),
  ...Object.keys(REGIOES).map((r) => r.toLowerCase()),
  ...GLOBAL,
]);

export function ehPaisOuRegiao(texto: string): boolean {
  return NOMES_PAISES.has(normalizar(texto).trim());
}
