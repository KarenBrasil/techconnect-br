// Confere se um e-mail parece real antes de criar a conta:
// 1) formato válido; 2) não é de serviço de e-mail descartável; 3) não tem erro de digitação comum;
// 4) o domínio existe e recebe e-mails (consulta pública de DNS, registro MX).
// A prova final é o link de confirmação: sem confirmar o e-mail, a pessoa não consegue entrar.

const DESCARTAVEIS = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'sharklasers.com', '10minutemail.com', '10minutemail.net',
  'temp-mail.org', 'tempmail.com', 'tempmail.net', 'temp-mail.io', 'tempmailo.com', 'tempr.email', 'yopmail.com', 'yopmail.net',
  'trashmail.com', 'getnada.com', 'nada.email', 'dispostable.com', 'maildrop.cc', 'mailnesia.com', 'mintemail.com',
  'throwawaymail.com', 'fakeinbox.com', 'fakemail.net', 'emailondeck.com', 'mohmal.com', 'mail.tm', 'mail.gw',
  'moakt.com', 'spamgourmet.com', 'mytemp.email', 'burnermail.io', 'inboxkitten.com', 'tempinbox.com', 'mailcatch.com',
  'discard.email', 'emailfake.com', 'fakemailgenerator.com', 'tmail.ws', 'tmpmail.org', 'tmpmail.net', 'linshiyouxiang.net',
  'example.com', 'example.org', 'example.net', 'test.com', 'teste.com', 'email.com.br', 'asdf.com', 'abc.com',
]);

const ERROS_DIGITACAO: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
  'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.com.br': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmaill.com': 'gmail.com',
  'hotmal.com': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmil.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'outloo.com': 'outlook.com',
  'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahoo.com.b': 'yahoo.com.br', 'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com',
};

const FORMATO = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/;

// Devolve uma mensagem de erro em português, ou null se o e-mail passou nas verificações.
export async function validarEmailReal(email: string): Promise<string | null> {
  const e = email.trim().toLowerCase();
  if (!FORMATO.test(e) || e.includes('..')) return 'Digite um e-mail válido, como nome@gmail.com.';
  const dominio = e.split('@')[1];
  if (ERROS_DIGITACAO[dominio]) return `Você quis dizer ${e.split('@')[0]}@${ERROS_DIGITACAO[dominio]}? Confira o e-mail.`;
  if (DESCARTAVEIS.has(dominio)) return 'Use um e-mail pessoal ou de trabalho. E-mails temporários não são aceitos.';

  try {
    const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(dominio)}&type=MX`);
    const d = await r.json();
    // Status 3 = domínio não existe. Sem registro MX nem A = domínio não recebe e-mails.
    if (d.Status === 3) return `O domínio "${dominio}" não existe. Confira o e-mail.`;
    const temMx = (d.Answer || []).some((a: any) => a.type === 15);
    if (!temMx) {
      const r2 = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(dominio)}&type=A`);
      const d2 = await r2.json();
      if (!(d2.Answer || []).length) return `O domínio "${dominio}" não recebe e-mails. Confira o e-mail.`;
    }
  } catch {
    // Sem internet para consultar o DNS: segue, e o link de confirmação faz a checagem final
  }
  return null;
}
