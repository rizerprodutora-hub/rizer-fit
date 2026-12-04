-- Rizer Fit · cada conta tem o próprio nome (marca) e WhatsApp.
-- O app do aluno mostra esse nome e os botões de WhatsApp dele vão para esse número.

alter table public.contas add column if not exists whatsapp text
  check (whatsapp is null or whatsapp ~ '^[0-9]{12,13}$');

create or replace function public.aluno_plano(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('nome', a.nome, 'ate', a.ate, 'plano', a.plano, 'aceite', a.aceite, 'marca', c.marca, 'whatsapp', c.whatsapp)
  from alunos a join contas c on c.id = a.conta_id
  where a.token = p_token
$$;
