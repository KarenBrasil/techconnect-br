import AsyncStorage from '@react-native-async-storage/async-storage';

// Tradução automática para português das descrições das vagas do mundo.
// Tenta o Google Tradutor gratuito (um pedido para tudo); se falhar, usa o MyMemory (um pedido por trecho).
// Se os dois falharem, devolve o texto original. As traduções ficam guardadas no aparelho.

const PREFIXO = '@trad_v2_';

async function viaGoogle(textos: string[]): Promise<string[] | null> {
  const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt&dt=t', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'q=' + encodeURIComponent(textos.join('\n')),
  });
  if (!r.ok) return null;
  const data = await r.json();
  const junto: string = (data?.[0] || []).map((p: any) => p?.[0] || '').join('');
  const partes = junto.split('\n').map((t) => t.trim());
  return partes.length === textos.length ? partes : null;
}

async function umViaMyMemory(texto: string): Promise<string> {
  const pedacos = texto.match(/[^.!?]{1,400}[.!?]?\s*/g) || [texto];
  const traduzidos = await Promise.all(
    pedacos.map(async (p) => {
      const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(p.trim())}&langpair=autodetect|pt-BR`);
      const d = await r.json();
      const t = d?.responseData?.translatedText;
      return d?.responseStatus === 200 && t && !/MYMEMORY WARNING|QUERY LENGTH/i.test(t) ? t : p.trim();
    }),
  );
  return traduzidos.join(' ').trim();
}

export async function traduzirParaPortugues(chave: string, textos: string[]): Promise<string[]> {
  if (!textos.length) return textos;
  try {
    const salvo = await AsyncStorage.getItem(PREFIXO + chave);
    if (salvo) {
      const lista = JSON.parse(salvo);
      if (Array.isArray(lista) && lista.length === textos.length) return lista;
    }
  } catch {}

  let resultado: string[] | null = null;
  try {
    resultado = await viaGoogle(textos);
  } catch {}
  if (!resultado) {
    try {
      resultado = [];
      for (let i = 0; i < textos.length; i += 4) {
        resultado.push(...(await Promise.all(textos.slice(i, i + 4).map(umViaMyMemory))));
      }
    } catch {
      return textos;
    }
  }
  try {
    await AsyncStorage.setItem(PREFIXO + chave, JSON.stringify(resultado));
  } catch {}
  return resultado;
}
