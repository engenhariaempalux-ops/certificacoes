-- =====================================================================
--  Controle de Certificação · Empalux
--  Rode este arquivo inteiro uma vez no Supabase:
--  painel do projeto › SQL Editor › New query › cole tudo › Run
-- =====================================================================

create extension if not exists "pgcrypto";

-- Fornecedores (fábricas) ---------------------------------------------
create table if not exists public.fornecedores (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null unique,
  criado_em   timestamptz not null default now()
);

-- Famílias de produtos (cada família pertence a um fornecedor) ---------
create table if not exists public.familias (
  id             uuid primary key default gen_random_uuid(),
  fornecedor_id  uuid not null references public.fornecedores(id) on delete cascade,
  nome           text not null,
  criado_em      timestamptz not null default now(),
  unique (fornecedor_id, nome)
);

-- Produtos ------------------------------------------------------------
create table if not exists public.produtos (
  id              uuid primary key default gen_random_uuid(),
  familia_id      uuid not null references public.familias(id) on delete cascade,
  codigo          text not null,
  descricao       text not null default '',
  status          text not null default 'producao'
                  check (status in ('producao', 'laboratorio', 'certificado')),
  prioridade      text not null default 'media'
                  check (prioridade in ('alta', 'media', 'baixa')),
  observacao      text not null default '',
  atualizado_em   timestamptz not null default now(),
  atualizado_por  text,
  criado_em       timestamptz not null default now(),
  unique (familia_id, codigo)
);
create index if not exists produtos_familia_idx on public.produtos (familia_id);

-- Histórico de mudanças de status ---------------------------------------
create table if not exists public.historico_status (
  id               bigint generated always as identity primary key,
  produto_id       uuid not null references public.produtos(id) on delete cascade,
  status_anterior  text,
  status_novo      text not null,
  alterado_por     text,
  alterado_em      timestamptz not null default now()
);
create index if not exists historico_produto_idx on public.historico_status (produto_id, alterado_em desc);

-- Quem mexeu e quando: preenchido automaticamente ------------------------
create or replace function public.produtos_carimbo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_por := coalesce(auth.jwt() ->> 'email', new.atualizado_por);
  if tg_op = 'INSERT' then
    new.atualizado_em := coalesce(new.atualizado_em, now());
  elsif new.status is distinct from old.status
     or new.descricao is distinct from old.descricao
     or new.prioridade is distinct from old.prioridade
     or new.observacao is distinct from old.observacao then
    -- importação de planilha pode trazer a data original; senão, agora
    if new.atualizado_em is not distinct from old.atualizado_em then
      new.atualizado_em := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists produtos_carimbo on public.produtos;
create trigger produtos_carimbo before insert or update on public.produtos
for each row execute function public.produtos_carimbo();

create or replace function public.produtos_historico()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.historico_status (produto_id, status_anterior, status_novo, alterado_por)
    values (new.id, null, new.status, new.atualizado_por);
  elsif new.status is distinct from old.status then
    insert into public.historico_status (produto_id, status_anterior, status_novo, alterado_por)
    values (new.id, old.status, new.status, new.atualizado_por);
  end if;
  return null;
end $$;

drop trigger if exists produtos_historico on public.produtos;
create trigger produtos_historico after insert or update on public.produtos
for each row execute function public.produtos_historico();

-- Permissões de acesso pelo app (projetos novos do Supabase não liberam sozinhos)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.fornecedores, public.familias, public.produtos to authenticated;
grant select on public.historico_status to authenticated;

-- Segurança: só usuários logados (convidados por você) veem e editam -----
alter table public.fornecedores     enable row level security;
alter table public.familias         enable row level security;
alter table public.produtos         enable row level security;
alter table public.historico_status enable row level security;

do $$
declare t text;
begin
  foreach t in array array['fornecedores', 'familias', 'produtos'] loop
    execute format('drop policy if exists "equipe_tudo" on public.%I', t);
    execute format('create policy "equipe_tudo" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

drop policy if exists "equipe_le" on public.historico_status;
create policy "equipe_le" on public.historico_status for select to authenticated using (true);

-- Atualização em tempo real: quando alguém muda um status, a tela dos outros atualiza sozinha
do $$
declare t text;
begin
  foreach t in array array['fornecedores', 'familias', 'produtos'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
