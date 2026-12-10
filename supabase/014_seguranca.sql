-- Rizer Fit · 014 (10/12/2026): segurança do banco (Security Advisor do Supabase).
-- Pode rodar quantas vezes quiser: só tira permissão sobrando, fixa o search_path e reforça uma função do aluno.
--
-- Quem chama o quê (decidido função por função):
--   anon + authenticated  -> as funções do app do aluno, que só funcionam com o código (token) do link:
--                            aluno_aceitar, aluno_anamnese, aluno_dia, aluno_dias, aluno_encerrar, aluno_excluir, aluno_foto,
--                            aluno_horarios, aluno_mensagem, aluno_mensagens, aluno_meus, aluno_perfil, aluno_plano,
--                            aluno_push, aluno_push_sair, aluno_registrar, aluno_treinos, conta_publica, inscrever.
--                            Continuam no aviso "Public Can Execute SECURITY DEFINER" de propósito: o aluno não tem login.
--   só authenticated      -> painel do profissional e aluno logado: minhas_contas (usada nas regras RLS), criar_conta,
--                            trocar_token, meus_planos, backup_restaurar, conta_excluir, aluno_vincular.
--   ninguém (só o banco)  -> funções de gatilho e auxiliares: guarda_plano, guarda_apagado, tocar_editado,
--                            trava_encerrado, dia_100. Gatilho não precisa de permissão de quem faz o update.

-- ---------- 1) funções internas: ninguém de fora chama
revoke execute on function public.guarda_plano(), public.guarda_apagado(), public.tocar_editado(), public.trava_encerrado()
  from public, anon, authenticated;
revoke execute on function public.dia_100(jsonb) from public, anon, authenticated;   -- só a aluno_dia usa (roda como dono)

-- ---------- 2) funções do profissional / aluno logado: nunca anônimo
revoke execute on function public.minhas_contas(), public.criar_conta(text), public.trocar_token(uuid), public.meus_planos(),
  public.backup_restaurar(bigint), public.conta_excluir(), public.aluno_vincular(uuid) from public, anon;
grant execute on function public.minhas_contas(), public.criar_conta(text), public.trocar_token(uuid), public.meus_planos(),
  public.backup_restaurar(bigint), public.conta_excluir(), public.aluno_vincular(uuid) to authenticated;

-- ---------- 3) funções do app do aluno (por token): tira do "public" genérico, deixa explícito para anon e authenticated
revoke execute on function
  public.aluno_aceitar(uuid), public.aluno_anamnese(uuid, jsonb), public.aluno_dia(uuid, date, jsonb), public.aluno_dias(uuid),
  public.aluno_encerrar(uuid, boolean), public.aluno_excluir(uuid), public.aluno_foto(uuid, text), public.aluno_horarios(uuid, jsonb),
  public.aluno_mensagem(uuid, text), public.aluno_mensagens(uuid), public.aluno_meus(uuid, jsonb), public.aluno_perfil(uuid),
  public.aluno_plano(uuid), public.aluno_push(uuid, jsonb), public.aluno_push_sair(uuid, text), public.aluno_registrar(uuid, text, jsonb),
  public.aluno_treinos(uuid), public.conta_publica(uuid), public.inscrever(uuid, text, text, text, text)
  from public;
grant execute on function
  public.aluno_aceitar(uuid), public.aluno_anamnese(uuid, jsonb), public.aluno_dia(uuid, date, jsonb), public.aluno_dias(uuid),
  public.aluno_encerrar(uuid, boolean), public.aluno_excluir(uuid), public.aluno_foto(uuid, text), public.aluno_horarios(uuid, jsonb),
  public.aluno_mensagem(uuid, text), public.aluno_mensagens(uuid), public.aluno_meus(uuid, jsonb), public.aluno_perfil(uuid),
  public.aluno_plano(uuid), public.aluno_push(uuid, jsonb), public.aluno_push_sair(uuid, text), public.aluno_registrar(uuid, text, jsonb),
  public.aluno_treinos(uuid), public.conta_publica(uuid), public.inscrever(uuid, text, text, text, text)
  to anon, authenticated;

-- ---------- 4) anamnese: era a única função do aluno sem limite de frequência e de tamanho total
-- (cada chamada criava um evento no painel e chaves novas iam somando na coluna sem teto)
create or replace function public.aluno_anamnese(p_token uuid, p_dados jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a alunos; nova jsonb;
begin
  select * into a from alunos where token = p_token;
  if a.id is null then raise exception 'link inválido'; end if;
  if p_dados is null or jsonb_typeof(p_dados) <> 'object' or pg_column_size(p_dados) > 12000 then raise exception 'dados grandes demais'; end if;
  if (select count(*) from eventos where aluno_id = a.id and tipo = 'anamnese' and criado > now() - interval '1 hour') >= 10 then
    raise exception 'muitos envios, tente mais tarde';
  end if;
  nova := a.anamnese || p_dados || jsonb_build_object('respondida', now());
  if pg_column_size(nova) > 30000 then nova := p_dados || jsonb_build_object('respondida', now()); end if;  -- não deixa crescer sem fim
  update alunos set anamnese = nova, aceite = coalesce(aceite, now()) where id = a.id;
  insert into eventos (aluno_id, conta_id, tipo, dados) values (a.id, a.conta_id, 'anamnese', jsonb_build_object('quando', (extract(epoch from now()) * 1000)::bigint));
end $$;
revoke execute on function public.aluno_anamnese(uuid, jsonb) from public;
grant execute on function public.aluno_anamnese(uuid, jsonb) to anon, authenticated;

-- ---------- 5) search_path fixo nas 3 funções que não tinham (aviso "Function Search Path Mutable")
-- (atenção: "create or replace" sem "set search_path" apaga isto; quem recriar essas funções precisa repetir o set)
alter function public.tocar_editado() set search_path = '';
alter function public.trava_encerrado() set search_path = '';
alter function public.dia_100(jsonb) set search_path = '';

-- ---------- 6) função nova não nasce aberta: o Supabase dá EXECUTE para anon/authenticated por padrão.
-- Daqui para frente cada migração dá o grant explícito (todas as funções do aluno já fazem isso).
alter default privileges revoke execute on functions from public;   -- o padrão do Postgres (vale para funções criadas pelo postgres)
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

-- ---------- 7) tabelas: o aluno (anon) não lê nem grava tabela nenhuma; as internas só a chave de serviço
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on public.push_cfg, public.aluno_push, public.lembretes_feitos from anon, authenticated;
grant all on public.push_cfg, public.aluno_push, public.lembretes_feitos to service_role;

-- ---------- 8) pg_net fora do schema public (aviso "Extension in Public")
-- pg_net não aceita "alter extension ... set schema"; o caminho indicado pelo Supabase é recriar no schema extensions.
-- As funções continuam em net.* (net.http_post), então a aluno_dia e os 3 agendamentos do pg_cron não mudam.
-- Se o banco não deixar, nada é desfeito e a extensão fica onde está (aparece um aviso no resultado).
do $$
begin
  if exists (select 1 from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pg_net' and n.nspname = 'public') then
    begin
      create schema if not exists extensions;
      drop extension pg_net;
      create extension pg_net schema extensions;
    exception when others then
      raise warning 'pg_net continua no public: %', sqlerrm;
    end;
  end if;
end $$;
