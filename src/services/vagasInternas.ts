// Vagas exclusivas: publicadas no próprio TechConnect por recrutadores e empresas.
// Ficam na coleção "vagas" do Firestore. As regras de segurança deixam só o autor (ou a admin) editar.

export type StatusVaga = 'aberta' | 'encerrada';

export interface VagaInterna {
  id: string;
  titulo: string;
  empresa: string;
  anunciante?: string;   // "Empresa contratante" ou "Recrutador(a) / consultoria"
  area?: string;
  nivel?: string;
  contrato?: string;
  modalidade?: string;
  cidade?: string;
  pais?: string;
  salario?: string;
  descricao: string;
  requisitos?: string[];
  linguagens?: string[];
  beneficios?: string[];
  contato?: string;      // e-mail, telefone/WhatsApp ou link de inscrição
  status?: StatusVaga;   // vagas antigas sem status contam como abertas
  autorId?: string;
  criadoEm?: string;
  atualizadoEm?: string;
}

export const OPCOES = {
  anunciante: ['Empresa contratante', 'Recrutador(a) ou consultoria'],
  area: ['Desenvolvimento', 'Dados e IA', 'Design', 'Produto', 'Infra e DevOps', 'QA e Testes', 'Segurança', 'Suporte', 'Outra'],
  nivel: ['Estágio', 'Júnior', 'Pleno', 'Sênior', 'Liderança'],
  contrato: ['CLT', 'PJ', 'Freelance', 'Estágio', 'Temporário'],
  modalidade: ['Remoto', 'Híbrido', 'Presencial'],
};

export function vagaAberta(v: Pick<VagaInterna, 'status'>): boolean {
  return v.status !== 'encerrada';
}

// Linha curta de detalhes para listas: "Remoto · São Paulo · CLT · Pleno"
export function resumoVaga(v: VagaInterna): string {
  const local = v.modalidade === 'Remoto' ? null : v.cidade;
  return [v.modalidade, local, v.contrato, v.nivel].filter(Boolean).join(' · ');
}

// Abre o contato certo: link, e-mail ou WhatsApp.
export function linkDeContato(contato: string): string | null {
  const c = (contato || '').trim();
  if (!c) return null;
  if (/^https?:\/\//i.test(c)) return c;
  if (/^www\./i.test(c)) return `https://${c}`;
  if (c.includes('@')) return `mailto:${c}`;
  const numero = c.replace(/\D/g, '');
  if (numero.length >= 8) return `https://wa.me/${numero.startsWith('55') ? numero : `55${numero}`}`;
  return null;
}

export function tipoDeContato(contato: string): 'link' | 'email' | 'whatsapp' | null {
  const l = linkDeContato(contato);
  if (!l) return null;
  if (l.startsWith('mailto:')) return 'email';
  if (l.startsWith('https://wa.me/')) return 'whatsapp';
  return 'link';
}
