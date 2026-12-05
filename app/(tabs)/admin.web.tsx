import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { collection, query, orderBy, limit, onSnapshot, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../src/services/firebaseConfig';
import { PERGUNTAS, LINK_AVALIACAO, Pergunta } from '../../src/services/avaliacao';
import { useTheme } from '../../src/theme/ThemeContext';
import { useIsDesktop } from '../../hooks/useLayout';

// Painel admin (versão web). Lê em tempo real: acessos, cadastros, vagas exclusivas e avaliações.
type Aba = 'resumo' | 'avaliacoes' | 'vagas' | 'usuarios';

const paraData = (v: any): Date | null => {
  if (!v) return null;
  if (typeof v?.toDate === 'function') return v.toDate();
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
};
const diaISO = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().slice(0, 10);
};
const rotuloDia = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);

export default function AdminWeb() {
  const { colors, isDark } = useTheme();
  const isDesktop = useIsDesktop();
  const [aba, setAba] = useState<Aba>('resumo');
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [vagas, setVagas] = useState<any[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<any[]>([]);
  const [acessos, setAcessos] = useState<{ total: number; dias: Record<string, number> }>({ total: 0, dias: {} });
  const [visitasAval, setVisitasAval] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const unsubs = [
      onSnapshot(query(collection(db, 'users'), orderBy('criadoEm', 'desc'), limit(500)),
        (s) => { setUsuarios(s.docs.map((d) => ({ id: d.id, ...d.data() }))); setCarregando(false); },
        (e) => { console.error('users', e); setCarregando(false); }),
      onSnapshot(collection(db, 'avaliacoes'), (s) => setAvaliacoes(s.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => console.error('avaliacoes', e)),
      onSnapshot(collection(db, 'vagas'), (s) => setVagas(s.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => console.error('vagas', e)),
      onSnapshot(doc(db, 'metricas', 'acessos'), (s) => {
        const d: any = s.data() || {};
        setAcessos({ total: d.total || 0, dias: d.dias || {} });
      }, (e) => console.error('acessos', e)),
      onSnapshot(doc(db, 'avaliacoes_stats', 'metrics'), (s) => setVisitasAval((s.data() as any)?.visits || 0), () => {}),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  // ── Números do resumo ──
  const seteDias = Date.now() - 7 * 864e5;
  const recente = (v: any) => (paraData(v)?.getTime() || 0) >= seteDias;
  const acessosHoje = acessos.dias[diaISO(0)] || 0;
  const acessos7d = [0, 1, 2, 3, 4, 5, 6].reduce((t, o) => t + (acessos.dias[diaISO(o)] || 0), 0);
  const serie30 = Array.from({ length: 30 }, (_, i) => {
    const iso = diaISO(29 - i);
    const cad = usuarios.filter((u) => paraData(u.criadoEm)?.toISOString().slice(0, 10) === iso).length;
    return { dia: rotuloDia(iso), acessos: acessos.dias[iso] || 0, cadastros: cad };
  });
  const vagasAbertas = vagas.filter((v) => v.status !== 'encerrada').length;
  const concluidas = avaliacoes.filter((a) => a.status === 'completed');
  const iniciadas = avaliacoes.length;

  // ── Análise das avaliações ──
  const analise = useMemo(() => {
    const comResposta = avaliacoes.filter((a) => a.respostas && Object.keys(a.respostas).length);
    const porPergunta = PERGUNTAS.map((q) => {
      const resp = comResposta.map((a) => a.respostas[q.id]).filter((r) => r !== undefined && r !== null);
      const comentarios = resp.map((r: any) => (r?.openText || r?.open || '').trim()).filter((t: string) => t.length > 2);
      if (q.type === 'single') {
        const cont = (q.options || []).map((_, i) => resp.filter((r) => r === i).length);
        return { q, n: resp.length, cont, comentarios };
      }
      if (q.type === 'scale+reason') {
        const notas = resp.filter((r: any) => typeof r?.scale === 'number').map((r: any) => r.scale + 1);
        const dist = [1, 2, 3, 4, 5].map((n) => notas.filter((x) => x === n).length);
        const motivos = (q.reasons || []).map((txt, i) => ({ txt, n: resp.filter((r: any) => r?.reasons?.includes(i)).length }))
          .filter((m) => m.n > 0).sort((a, b) => b.n - a.n);
        const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0;
        return { q, n: notas.length, dist, motivos, media, comentarios };
      }
      const notas = resp.filter((r: any) => typeof r?.score === 'number').map((r: any) => r.score);
      const prom = notas.filter((x) => x >= 9).length;
      const detr = notas.filter((x) => x <= 6).length;
      const dist = Array.from({ length: 11 }, (_, n) => notas.filter((x) => x === n).length);
      return { q, n: notas.length, prom, detr, neutros: notas.length - prom - detr, dist, nps: notas.length ? Math.round(((prom - detr) / notas.length) * 100) : null, comentarios };
    });
    return { porPergunta, total: comResposta.length };
  }, [avaliacoes]);

  const notasPorTema = analise.porPergunta
    .filter((p: any) => p.q.metrica && p.n > 0)
    .map((p: any) => ({ tema: p.q.metrica, media: Number(p.media.toFixed(1)), n: p.n }));
  const npsInfo: any = analise.porPergunta.find((p) => p.q.type === 'nps');
  const mediaGeral = notasPorTema.length ? (notasPorTema.reduce((a, b) => a + b.media, 0) / notasPorTema.length).toFixed(1) : '—';
  const todosComentarios = analise.porPergunta.flatMap((p) => p.comentarios.map((c: string) => ({ tema: p.q.tag, texto: c })));

  // ── Ações ──
  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(LINK_AVALIACAO);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt('Copie o link:', LINK_AVALIACAO);
    }
  };
  const excluirVaga = async (id: string, titulo: string) => {
    if (!window.confirm(`Excluir a vaga "${titulo}"? Isso não pode ser desfeito.`)) return;
    try { await deleteDoc(doc(db, 'vagas', id)); } catch (e: any) { window.alert('Não foi possível excluir: ' + (e?.message || e)); }
  };
  const alternarStatus = async (v: any) => {
    try { await updateDoc(doc(db, 'vagas', v.id), { status: v.status === 'encerrada' ? 'aberta' : 'encerrada', atualizadoEm: new Date().toISOString() }); }
    catch (e: any) { window.alert('Não foi possível alterar: ' + (e?.message || e)); }
  };

  // ── Estilos ──
  const c = colors;
  const verde = '#7AE04A';
  const css = `
    .adm { font-family: 'DMSans_400Regular', 'DM Sans', -apple-system, 'Segoe UI', sans-serif; color: ${c.textPrimary}; padding: ${isDesktop ? '40px 0 64px' : '16px 20px 64px'}; }
    .adm h1 { font-family: 'DMSans_700Bold', 'DM Sans', sans-serif; font-size: ${isDesktop ? 36 : 30}px; letter-spacing: -0.6px; margin: 0 0 4px; }
    .adm .lead { color: ${c.textSecondary}; font-size: 15px; margin: 0 0 20px; }
    .adm .seg { display: inline-flex; background: ${c.fill}; border-radius: 10px; padding: 2px; margin-bottom: 24px; max-width: 100%; overflow-x: auto; }
    .adm .seg button { border: 0; background: transparent; color: ${c.textPrimary}; font: 500 14px 'DMSans_500Medium', 'DM Sans', sans-serif; padding: 8px 16px; border-radius: 8px; cursor: pointer; white-space: nowrap; }
    .adm .seg button.on { background: ${c.cardBackground}; font-family: 'DMSans_700Bold', 'DM Sans', sans-serif; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
    .adm .grid { display: grid; gap: 12px; grid-template-columns: repeat(${isDesktop ? 4 : 2}, minmax(0, 1fr)); margin-bottom: 12px; }
    .adm .grid2 { display: grid; gap: 12px; grid-template-columns: ${isDesktop ? '1fr 1fr' : '1fr'}; margin-bottom: 12px; }
    .adm .card { background: ${c.cardBackground}; border-radius: 16px; padding: 18px; ${isDark ? '' : 'box-shadow: 0 1px 3px rgba(0,0,0,.05);'} margin-bottom: 12px; min-width: 0; }
    .adm .grid > .card, .adm .grid2 > .card { margin-bottom: 0; }
    .adm .kpi-l { font-size: 13px; color: ${c.textSecondary}; font-family: 'DMSans_500Medium', sans-serif; }
    .adm .kpi-v { font-size: 30px; font-family: 'DMSans_700Bold', sans-serif; letter-spacing: -0.5px; margin: 4px 0 2px; }
    .adm .kpi-s { font-size: 12px; color: ${c.textTertiary}; }
    .adm h2 { font-family: 'DMSans_700Bold', sans-serif; font-size: 20px; letter-spacing: -0.3px; margin: 28px 0 12px; }
    .adm h3 { font-family: 'DMSans_700Bold', sans-serif; font-size: 15px; margin: 0 0 4px; }
    .adm .sub { font-size: 13px; color: ${c.textSecondary}; margin: 0 0 14px; }
    .adm .row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid ${c.separator}; }
    .adm .row:first-child { border-top: 0; }
    .adm .bar { height: 8px; background: ${c.fill}; border-radius: 4px; overflow: hidden; }
    .adm .bar > div { height: 100%; border-radius: 4px; background: ${verde}; }
    .adm .opt { display: grid; grid-template-columns: minmax(0, 1fr) 120px 44px; gap: 12px; align-items: center; font-size: 14px; padding: 6px 0; }
    .adm .opt .n { text-align: right; color: ${c.textSecondary}; font-variant-numeric: tabular-nums; }
    .adm .pill { font-size: 12px; font-family: 'DMSans_600SemiBold', sans-serif; padding: 3px 8px; border-radius: 6px; white-space: nowrap; }
    .adm .btn { border: 0; border-radius: 8px; padding: 7px 12px; font: 600 13px 'DMSans_600SemiBold', sans-serif; cursor: pointer; background: ${c.fill}; color: ${c.textPrimary}; }
    .adm .btn.danger { color: ${c.danger}; }
    .adm .btn.primary { background: ${c.textPrimary}; color: ${c.background}; }
    .adm .quote { font-size: 14px; line-height: 1.5; padding: 12px 0; border-top: 1px solid ${c.separator}; }
    .adm .quote:first-child { border-top: 0; }
    .adm .tag { font-size: 11px; letter-spacing: .5px; color: ${c.brandText}; font-family: 'DMSans_700Bold', sans-serif; }
    .adm .empty { color: ${c.textSecondary}; font-size: 14px; padding: 8px 0; }
    .adm .link { font-family: ui-monospace, Consolas, monospace; font-size: 14px; background: ${c.fill}; padding: 10px 12px; border-radius: 8px; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `;
  const eixo = { fontSize: 11, fill: c.textSecondary };
  const tooltip = { contentStyle: { background: c.cardBackground, border: `1px solid ${c.border}`, borderRadius: 8, fontSize: 13, color: c.textPrimary }, cursor: { fill: c.fill } };

  if (carregando) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><ActivityIndicator color={c.textSecondary} /></div>;
  }

  const Kpi = ({ l, v, s, onClick }: { l: string; v: React.ReactNode; s?: string; onClick?: () => void }) => (
    <div className="card" onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      <div className="kpi-l">{l}</div>
      <div className="kpi-v">{v}</div>
      {s && <div className="kpi-s">{s}</div>}
    </div>
  );

  const Barra = ({ rotulo, n, total }: { rotulo: string; n: number; total: number }) => (
    <div className="opt">
      <div>{rotulo}</div>
      <div className="bar"><div style={{ width: `${pct(n, total)}%` }} /></div>
      <div className="n">{pct(n, total)}%</div>
    </div>
  );

  const DetalhePergunta = ({ p }: { p: any }) => {
    const q: Pergunta = p.q;
    return (
      <div className="card">
        <div className="tag">{q.tag}</div>
        <h3 style={{ marginTop: 4 }}>{q.title}</h3>
        <p className="sub">{p.n} resposta{p.n === 1 ? '' : 's'}{q.type === 'scale+reason' && p.n ? ` · média ${p.media.toFixed(1)} de 5` : ''}{q.type === 'nps' && p.nps !== null ? ` · NPS ${p.nps}` : ''}</p>
        {p.n === 0 && <div className="empty">Ainda sem respostas.</div>}
        {p.n > 0 && q.type === 'single' && q.options!.map((o, i) => <Barra key={i} rotulo={o.label} n={p.cont[i]} total={p.n} />)}
        {p.n > 0 && q.type === 'scale+reason' && (
          <>
            {[5, 4, 3, 2, 1].map((nota) => <Barra key={nota} rotulo={`${nota} · ${q.scaleLabel![nota - 1]}`} n={p.dist[nota - 1]} total={p.n} />)}
            {p.motivos.length > 0 && (
              <>
                <div className="kpi-l" style={{ margin: '14px 0 4px' }}>Motivos mais citados</div>
                {p.motivos.slice(0, 5).map((m: any) => <Barra key={m.txt} rotulo={m.txt} n={m.n} total={p.n} />)}
              </>
            )}
          </>
        )}
        {p.n > 0 && q.type === 'nps' && (
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={p.dist.map((n: number, i: number) => ({ nota: String(i), n, cor: i <= 6 ? c.danger : i <= 8 ? c.warning : c.success }))}>
              <XAxis dataKey="nota" tick={eixo} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} width={24} />
              <Tooltip {...tooltip} formatter={(v: any) => [v, 'pessoas']} />
              <Bar dataKey="n" radius={[4, 4, 0, 0]} fill={verde} />
            </BarChart>
          </ResponsiveContainer>
        )}
        {p.comentarios.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="kpi-l" style={{ marginBottom: 4 }}>Comentários ({p.comentarios.length})</div>
            {p.comentarios.slice(0, 4).map((t: string, i: number) => <div key={i} className="quote">“{t}”</div>)}
          </div>
        )}
      </div>
    );
  };

  // A rolagem fica numa ScrollView: a área das abas não rola sozinha no navegador
  return (
    <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
      <style>{css}</style>
      <div className="adm">
        <h1>Painel admin</h1>
        <p className="lead">Acessos, cadastros, vagas exclusivas e avaliações, atualizados em tempo real.</p>

        <div className="seg">
          {([['resumo', 'Resumo'], ['avaliacoes', `Avaliações (${concluidas.length})`], ['vagas', `Vagas (${vagas.length})`], ['usuarios', `Usuários (${usuarios.length})`]] as [Aba, string][]).map(([k, l]) => (
            <button key={k} className={aba === k ? 'on' : ''} onClick={() => setAba(k)}>{l}</button>
          ))}
        </div>

        {aba === 'resumo' && (
          <>
            <div className="grid">
              <Kpi l="Acessos hoje" v={acessosHoje} s={`${acessos7d} nos últimos 7 dias`} />
              <Kpi l="Acessos no total" v={acessos.total} s="desde o início" />
              <Kpi l="Cadastros" v={usuarios.length} s={`+${usuarios.filter((u) => recente(u.criadoEm)).length} em 7 dias`} onClick={() => setAba('usuarios')} />
              <Kpi l="Vagas exclusivas" v={vagasAbertas} s={`abertas · ${vagas.length - vagasAbertas} encerradas`} onClick={() => setAba('vagas')} />
            </div>
            <div className="grid2">
              <div className="card">
                <h3>Acessos por dia</h3>
                <p className="sub">Últimos 30 dias</p>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={serie30} margin={{ left: -12, right: 8 }}>
                    <defs>
                      <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={verde} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={verde} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={c.separator} />
                    <XAxis dataKey="dia" tick={eixo} axisLine={false} tickLine={false} interval={6} />
                    <YAxis allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} width={36} />
                    <Tooltip {...tooltip} formatter={(v: any) => [v, 'acessos']} />
                    <Area type="monotone" dataKey="acessos" stroke={verde} strokeWidth={2} fill="url(#ga)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="card">
                <h3>Novos cadastros por dia</h3>
                <p className="sub">Últimos 30 dias</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={serie30} margin={{ left: -12, right: 8 }}>
                    <CartesianGrid vertical={false} stroke={c.separator} />
                    <XAxis dataKey="dia" tick={eixo} axisLine={false} tickLine={false} interval={6} />
                    <YAxis allowDecimals={false} tick={eixo} axisLine={false} tickLine={false} width={36} />
                    <Tooltip {...tooltip} formatter={(v: any) => [v, 'cadastros']} />
                    <Bar dataKey="cadastros" fill={c.textPrimary} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="grid2">
              <div className="card">
                <h3>Avaliações</h3>
                <p className="sub">Do convite até a resposta completa</p>
                <Barra rotulo={`Abriram o link · ${visitasAval}`} n={visitasAval} total={Math.max(visitasAval, iniciadas)} />
                <Barra rotulo={`Começaram · ${iniciadas}`} n={iniciadas} total={Math.max(visitasAval, iniciadas)} />
                <Barra rotulo={`Concluíram · ${concluidas.length}`} n={concluidas.length} total={Math.max(visitasAval, iniciadas)} />
                <div style={{ marginTop: 12 }}><button className="btn" onClick={() => setAba('avaliacoes')}>Ver respostas</button></div>
              </div>
              <div className="card">
                <h3>Notas por tema</h3>
                <p className="sub">Média de 1 a 5{mediaGeral !== '—' ? ` · geral ${mediaGeral}` : ''}</p>
                {notasPorTema.length === 0 ? <div className="empty">Ainda sem avaliações.</div> : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={notasPorTema} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <XAxis type="number" domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={eixo} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="tema" tick={eixo} axisLine={false} tickLine={false} width={88} />
                      <Tooltip {...tooltip} formatter={(v: any, _n: any, it: any) => [`${v} (${it.payload.n} respostas)`, 'média']} />
                      <Bar dataKey="media" fill={verde} radius={[0, 4, 4, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </>
        )}

        {aba === 'avaliacoes' && (
          <>
            <div className="card">
              <h3>Link da avaliação</h3>
              <p className="sub">Envie este link para quem testar o app. Ele também fica em “Ajuda e feedback”, dentro do app.</p>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="link">{LINK_AVALIACAO}</div>
                <button className="btn primary" onClick={copiarLink}>{copiado ? 'Copiado!' : 'Copiar link'}</button>
                <button className="btn" onClick={() => window.open(LINK_AVALIACAO, '_blank')}>Abrir</button>
              </div>
            </div>
            <div className="grid">
              <Kpi l="Concluídas" v={concluidas.length} s={`${iniciadas} começaram`} />
              <Kpi l="Taxa de conclusão" v={`${pct(concluidas.length, iniciadas)}%`} s="das que começaram" />
              <Kpi l="Nota média" v={mediaGeral} s="de 5, todos os temas" />
              <Kpi l="NPS" v={npsInfo?.nps ?? '—'} s={npsInfo?.n ? `${npsInfo.prom} promotores · ${npsInfo.detr} detratores` : 'de −100 a 100'} />
            </div>
            <h2>Respostas por pergunta</h2>
            <div className="grid2" style={{ alignItems: 'start' }}>
              <div>{analise.porPergunta.filter((_, i) => i % 2 === 0 || !isDesktop).map((p) => <DetalhePergunta key={p.q.id} p={p} />)}</div>
              {isDesktop && <div>{analise.porPergunta.filter((_, i) => i % 2 === 1).map((p) => <DetalhePergunta key={p.q.id} p={p} />)}</div>}
            </div>
            <h2>Todos os comentários ({todosComentarios.length})</h2>
            <div className="card">
              {todosComentarios.length === 0 ? <div className="empty">Nenhum comentário escrito ainda.</div> :
                todosComentarios.map((t, i) => (
                  <div key={i} className="quote"><div className="tag">{t.tema}</div>“{t.texto}”</div>
                ))}
            </div>
          </>
        )}

        {aba === 'vagas' && (
          <>
            <div className="grid">
              <Kpi l="Publicadas" v={vagas.length} s={`+${vagas.filter((v) => recente(v.criadoEm)).length} em 7 dias`} />
              <Kpi l="Abertas" v={vagasAbertas} />
              <Kpi l="Encerradas" v={vagas.length - vagasAbertas} />
              <Kpi l="Remotas" v={vagas.filter((v) => v.modalidade === 'Remoto').length} />
            </div>
            <div className="card">
              {vagas.length === 0 && <div className="empty">Nenhuma vaga exclusiva publicada ainda.</div>}
              {[...vagas].sort((a, b) => (paraData(b.criadoEm)?.getTime() || 0) - (paraData(a.criadoEm)?.getTime() || 0)).map((v) => {
                const aberta = v.status !== 'encerrada';
                return (
                  <div key={v.id} className="row" style={{ flexWrap: isDesktop ? 'nowrap' : 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ fontFamily: 'DMSans_700Bold, sans-serif', fontSize: 15 }}>{v.titulo}</div>
                      <div style={{ fontSize: 13, color: c.textSecondary }}>
                        {[v.empresa, v.modalidade, v.contrato, paraData(v.criadoEm)?.toLocaleDateString('pt-BR')].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <span className="pill" style={{ background: aberta ? c.primaryLight : c.fill, color: aberta ? c.brandText : c.textSecondary }}>{aberta ? 'Aberta' : 'Encerrada'}</span>
                    <button className="btn" onClick={() => alternarStatus(v)}>{aberta ? 'Encerrar' : 'Reabrir'}</button>
                    <button className="btn danger" onClick={() => excluirVaga(v.id, v.titulo)}>Excluir</button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {aba === 'usuarios' && (
          <>
            <div className="grid">
              <Kpi l="Cadastros" v={usuarios.length} />
              <Kpi l="Novos em 7 dias" v={usuarios.filter((u) => recente(u.criadoEm)).length} />
              <Kpi l="Com perfil preenchido" v={usuarios.filter((u) => u.cargo || u.bio).length} />
              <Kpi l="Publicaram vaga" v={new Set(vagas.map((v) => v.autorId).filter(Boolean)).size} />
            </div>
            <div className="card">
              {usuarios.length === 0 && <div className="empty">Nenhum cadastro ainda.</div>}
              {usuarios.map((u) => {
                const nome = u.nome || u.email?.split('@')[0] || 'Usuário';
                return (
                  <div key={u.id} className="row">
                    <div style={{ width: 36, height: 36, borderRadius: 18, background: c.fill, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'DMSans_700Bold, sans-serif', fontSize: 13, flexShrink: 0 }}>
                      {nome.slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: 'DMSans_600SemiBold, sans-serif', fontSize: 15 }}>{nome}</div>
                      <div style={{ fontSize: 13, color: c.textSecondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {u.email}{paraData(u.criadoEm) ? ` · desde ${paraData(u.criadoEm)!.toLocaleDateString('pt-BR')}` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </ScrollView>
  );
}
