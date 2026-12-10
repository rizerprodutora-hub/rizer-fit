-- Rizer Fit · 009: liga o envio automático dos lembretes (rodar só com o ok do Raí).
-- 08:30 e 18:30 no horário de Brasília (11:30 e 21:30 UTC). Para desligar: select cron.unschedule('lembrete-manha'); select cron.unschedule('lembrete-tarde');
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('lembrete-manha', '30 11 * * *', $$
  select net.http_post(url := 'https://vhqpthvnsfewhmryjzgq.supabase.co/functions/v1/avisar', headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('lembrete', 'manha', 'segredo', (select segredo from public.push_cfg where id = 1)))
$$);
select cron.schedule('lembrete-tarde', '30 21 * * *', $$
  select net.http_post(url := 'https://vhqpthvnsfewhmryjzgq.supabase.co/functions/v1/avisar', headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('lembrete', 'tarde', 'segredo', (select segredo from public.push_cfg where id = 1)))
$$);
