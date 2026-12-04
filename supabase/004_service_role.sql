-- A função "avisar" usa a chave de serviço: ela precisa de acesso às tabelas (padrão do Supabase).
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
