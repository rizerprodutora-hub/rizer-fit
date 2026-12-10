// Rizer Fit · função "avisar" (Supabase Edge Function, sem verificação de JWT).
// GET  -> devolve a chave pública de notificação (cria as chaves na primeira vez).
// POST { token } -> o app do aluno chama depois de enviar algo; a função junta o que ainda não foi
//   avisado (últimos 15 min) daquele aluno, marca como avisado e manda a notificação para os
//   celulares do profissional. Chamar de novo não repete o aviso.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
};
// chave de serviço que o próprio Supabase entrega à função (nunca fica em arquivo)
const segredo = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || (() => { try { return Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'))[0] as string; } catch { return ''; } })();
const db = createClient(Deno.env.get('SUPABASE_URL')!, segredo, { auth: { persistSession: false } });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function chaves() {
  const lida = await db.from('push_cfg').select('publica, privada').eq('id', 1).maybeSingle();
  if (lida.data) return lida.data;
  const k = webpush.generateVAPIDKeys();
  const nova = await db.from('push_cfg').insert({ id: 1, publica: k.publicKey, privada: k.privateKey }).select('publica, privada').single();
  if (nova.data) return nova.data;
  if (nova.error && nova.error.code !== '23505') throw new Error('chaves: ' + nova.error.message);
  return (await db.from('push_cfg').select('publica, privada').eq('id', 1).single()).data!; // outra chamada criou ao mesmo tempo
}

const virgula = (n: unknown) => String(n ?? '').replace('.', ',');
function linha(t: string, d: Record<string, unknown>) {
  if (t === 'treino') return `Treinou ${d.nome ?? ''}${d.estrelas ? ` · ${'★'.repeat(Number(d.estrelas))}` : ''}${d.pr ? ` · recorde em ${d.pr}` : ''}`;
  if (t === 'peso') {
    const cm = Object.entries((d.cm ?? {}) as Record<string, number>).map(([k, v]) => `${k === 'braco' ? 'braço' : k} ${virgula(v)} cm`);
    return d.kg ? `Registrou ${virgula(d.kg)} kg${cm.length ? ` · ${cm.join(' · ')}` : ''}` : `Registrou medidas: ${cm.join(' · ')}`;
  }
  if (t === 'fora') return `Comeu fora do plano: ${String(d.txt ?? '').slice(0, 60)}${d.kcal ? ` (${d.kcal} kcal)` : ''}`;
  if (t === 'anamnese') return 'Respondeu a anamnese: monte e libere o plano';
  if (t === 'pedido') return 'Pediu para começar pelo seu link de inscrição';
  if (t === 'acesso') return 'Salvou o acesso com e-mail';
  return 'Mandou um aviso';
}

// ---------- lembretes com frase no celular do aluno (o agendador chama 2x por dia; com token, manda só para ele: teste)
const FRASES_URL = 'https://rizerprodutora-hub.github.io/rizer-fit/site/frases.json';
const RESERVA: Record<string, string[][]> = {
  manha_treino: [['Bom dia, {nome}!', 'Hoje é dia de {treino}.']], tarde_treino: [['Ainda dá tempo, {nome}', '{treino} te esperando.']],
  volta: [['Sentimos sua falta', 'Volta com {treino}, sem pressa.']], parabens: [['Mandou bem, {nome}!', 'Treino feito hoje.']],
  manha_dieta: [['Bom dia, {nome}!', 'Siga o plano hoje.']], tarde_dieta: [['Como foi o dia?', 'Marque as refeições no app.']]
};
const diaBR = (d: Date) => d.toLocaleDateString('sv', { timeZone: 'America/Bahia' });
const sorteio = (s: string, n: number) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % n; };
// aviso para todos os aparelhos ligados (alunos e profissionais): teste ou recado geral, com o segredo do agendador
async function avisoGeral(corpo: Record<string, unknown>, k: { publica: string; privada: string }) {
  const titulo = String(corpo.titulo || '').slice(0, 80), texto = String(corpo.texto || '').slice(0, 200);
  if (!titulo) return json({ erro: 'titulo' }, 400);
  webpush.setVapidDetails('https://rizerprodutora-hub.github.io/rizer-fit/', k.publica, k.privada);
  const al = (await db.from('aluno_push').select('endpoint, sub, alunos!inner(token)')).data ?? [], pro = (await db.from('push_subs').select('endpoint, sub')).data ?? [];
  let enviados = 0;
  const vai = async (tabela: string, s: { endpoint: string; sub: any }, url: string) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify({ title: titulo, body: texto, url, tag: 'aviso' }), { TTL: 3600 }); enviados++; }
    catch (err) { const c = (err as { statusCode?: number }).statusCode; if (c === 404 || c === 410) await db.from(tabela).delete().eq('endpoint', s.endpoint); }
  };
  for (const s of al) await vai('aluno_push', s, 'aluno.html?t=' + (s as unknown as { alunos: { token: string } }).alunos.token);
  for (const s of pro) await vai('push_subs', s, 'painel.html');
  return json({ ok: true, aparelhos: al.length + pro.length, enviados });
}
async function lembrete(corpo: Record<string, unknown>, k: { publica: string; privada: string }) {
  const cfg = await db.from('push_cfg').select('segredo').eq('id', 1).single();
  if (!cfg.data?.segredo || corpo.segredo !== cfg.data.segredo) return json({ erro: 'segredo' }, 403);
  if (corpo.lembrete === 'aviso') return await avisoGeral(corpo, k);
  const turno = corpo.lembrete === 'tarde' ? 'tarde' : 'manha';
  let frases = RESERVA;
  try { const r = await fetch(FRASES_URL + '?v=' + Date.now()); if (r.ok) frases = { ...RESERVA, ...(await r.json()) }; } catch { /* usa a reserva */ }
  let q = db.from('aluno_push').select('endpoint, sub, ultimo, aluno_id, alunos!inner(id, nome, token, contrato, plano, ate, situacao)').eq('alunos.situacao', 'ativo');
  if (typeof corpo.token === 'string') q = q.eq('alunos.token', corpo.token);
  const { data: subs, error } = await q;
  if (error) throw error;
  webpush.setVapidDetails('https://rizerprodutora-hub.github.io/rizer-fit/', k.publica, k.privada);
  const hoje = diaBR(new Date()), porAluno = new Map<string, typeof subs>();
  for (const s of subs ?? []) porAluno.set(s.aluno_id, [...(porAluno.get(s.aluno_id) ?? []), s]);
  let enviados = 0; const previa: unknown[] = [];
  for (const [id, lista] of porAluno) {
    const a = (lista[0] as unknown as { alunos: { nome: string; token: string; contrato: string; plano: Record<string, any>; ate: string } }).alunos;
    if (a.ate && a.ate < hoje) continue;                                                   // plano vencido: não lembra
    if (!corpo.token && lista.some((s) => s.ultimo && Date.now() - new Date(s.ultimo).getTime() < 6 * 3600e3)) continue; // 1 por turno
    const tipo = String(a.contrato || 'combo').split(':')[0], dias = (a.plano?.treino?.dias ?? []) as { nome: string }[];
    const temTreino = tipo !== 'dieta' && dias.length > 0, temDieta = tipo !== 'treino' && (a.plano?.dieta?.refeicoes ?? []).length > 0;
    if (!temTreino && !temDieta) continue;
    const evs = (await db.from('eventos').select('dados, criado').eq('aluno_id', id).eq('tipo', 'treino').order('criado', { ascending: false }).limit(15)).data ?? [], ult = evs[0];
    const ultDia = evs.find((x) => dias.some((d) => d.nome === (x.dados as { nome?: string })?.nome)); // treino livre e corrida não mexem na sequência A, B, C
    const treinouHoje = !!ult && diaBR(new Date(ult.criado)) === hoje, semTreino = ult ? Math.floor((Date.now() - new Date(ult.criado).getTime()) / 864e5) : 0;
    const iu = ultDia ? dias.findIndex((d) => d.nome === (ultDia.dados as { nome?: string })?.nome) : -1, prox = dias.length ? dias[(iu + 1) % dias.length].nome : '';
    const lista_ = temTreino ? (turno === 'manha' ? (ult && semTreino >= 3 ? 'volta' : 'manha_treino') : (treinouHoje ? 'parabens' : 'tarde_treino')) : (turno === 'manha' ? 'manha_dieta' : 'tarde_dieta');
    const ops = (frases[lista_]?.length ? frases[lista_] : RESERVA[lista_]);
    const [t, b] = ops[sorteio(id + hoje + turno, ops.length)];
    const troca = (x: string) => x.replaceAll('{nome}', String(a.nome).trim().split(/\s+/)[0]).replaceAll('{treino}', prox || 'seu treino');
    const payload = JSON.stringify({ title: troca(t), body: troca(b), url: 'aluno.html?t=' + a.token, tag: 'lembrete' });
    if (corpo.token) previa.push({ lista: lista_, title: troca(t), body: troca(b) });
    for (const s of lista) {
      try { await webpush.sendNotification(s.sub, payload, { TTL: 6 * 3600 }); enviados++; await db.from('aluno_push').update({ ultimo: new Date().toISOString() }).eq('endpoint', s.endpoint); }
      catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from('aluno_push').delete().eq('endpoint', s.endpoint);
        else console.error('lembrete', code, (err as { body?: string }).body);
      }
    }
  }
  return json({ ok: true, turno, alunos: porAluno.size, enviados, ...(corpo.token ? { previa } : {}) });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    if (new URL(req.url).searchParams.has('diag')) return json({ env: Object.keys(Deno.env.toObject()).filter((n) => n.startsWith('SUPABASE')) }); // só os nomes
    const k = await chaves();
    if (req.method === 'GET') return json({ publica: k.publica });

    const corpo = await req.json().catch(() => ({}));
    if (corpo.lembrete) return await lembrete(corpo, k);
    const { token } = corpo;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token || '')) return json({ erro: 'token' }, 400);
    const { data: a } = await db.from('alunos').select('id, nome, conta_id').eq('token', token).maybeSingle();
    if (!a) return json({ erro: 'link' }, 404);

    const desde = new Date(Date.now() - 15 * 60e3).toISOString();
    const ev = await db.from('eventos').update({ notificado: true }).eq('aluno_id', a.id).eq('notificado', false).gte('criado', desde).select('tipo, dados');
    const ms = await db.from('mensagens').update({ notificado: true }).eq('aluno_id', a.id).eq('de', 'aluno').eq('notificado', false).gte('criado', desde).select('txt');
    const itens = [...(ev.data ?? []).map((x) => linha(x.tipo, x.dados ?? {})), ...(ms.data ?? []).map((m) => `“${String(m.txt).slice(0, 90)}”`)];
    if (!itens.length) return json({ ok: true, enviados: 0 });

    const nome = String(a.nome).trim().split(/\s+/)[0];
    const so = itens.length === 1;
    const payload = JSON.stringify({
      title: so && ms.data?.length ? `${nome} mandou uma mensagem` : so ? nome : `${nome} mandou ${itens.length} avisos`,
      body: itens.join('\n'),
      url: 'painel.html',
      tag: a.id
    });
    webpush.setVapidDetails('https://rizerprodutora-hub.github.io/rizer-fit/', k.publica, k.privada);
    const { data: subs } = await db.from('push_subs').select('endpoint, sub').eq('conta_id', a.conta_id);
    let enviados = 0;
    for (const s of subs ?? []) {
      try { await webpush.sendNotification(s.sub, payload, { TTL: 86400 }); enviados++; }
      catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint); // celular desligou a notificação
        else console.error('push', code, (err as { body?: string }).body);
      }
    }
    return json({ ok: true, enviados });
  } catch (err) {
    console.error(err);
    return json({ erro: String((err as Error)?.message ?? err) }, 500);
  }
});
