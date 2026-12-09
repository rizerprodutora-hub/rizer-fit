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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    if (new URL(req.url).searchParams.has('diag')) return json({ env: Object.keys(Deno.env.toObject()).filter((n) => n.startsWith('SUPABASE')) }); // só os nomes
    const k = await chaves();
    if (req.method === 'GET') return json({ publica: k.publica });

    const { token } = await req.json().catch(() => ({}));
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
