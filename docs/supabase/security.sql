-- 既存プロジェクト向け。Supabase SQL Editor で schema.sql のあとに実行する。
-- 見本データ（owner_key が null）は誰でも読めるが、更新と削除はできない。
-- 利用者が追加した行は、そのブラウザの owner_key と一致するときだけ変更できる。

alter table public.expenses
  add column if not exists owner_key text;

alter table public.expenses
  drop constraint if exists expenses_owner_key_format;

alter table public.expenses
  add constraint expenses_owner_key_format
  check (owner_key is null or owner_key ~ '^[0-9a-f]{64}$');

create index if not exists expenses_owner_key_idx
  on public.expenses (owner_key);

create table if not exists public.api_rate_limits (
  bucket_key text primary key,
  hit_count integer not null,
  reset_at timestamptz not null
);

alter table public.expenses enable row level security;
alter table public.expense_embeddings enable row level security;
alter table public.api_rate_limits enable row level security;

revoke all on table public.expenses from anon, authenticated;
revoke all on table public.expense_embeddings from anon, authenticated;
revoke all on table public.api_rate_limits from anon, authenticated;

-- サーバー台数に依存しない回数制限。service_role からのみ呼ぶ。
create or replace function public.consume_rate_limit(
  p_bucket_key text,
  p_max_count integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  if p_bucket_key is null or length(p_bucket_key) < 1 or length(p_bucket_key) > 200 then
    return false;
  end if;
  if p_max_count < 1 or p_window_seconds < 1 or p_window_seconds > 86400 then
    return false;
  end if;

  insert into public.api_rate_limits as limits (bucket_key, hit_count, reset_at)
  values (p_bucket_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (bucket_key) do update
    set
      hit_count = case
        when limits.reset_at <= now() then 1
        else limits.hit_count + 1
      end,
      reset_at = case
        when limits.reset_at <= now() then now() + make_interval(secs => p_window_seconds)
        else limits.reset_at
      end
  returning hit_count into new_count;

  return new_count <= p_max_count;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- ベクトル検索関数を、ブラウザの anon 鍵から直接呼べないようにする
do $$
declare
  fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'match_expense_embeddings'
  loop
    execute format(
      'revoke all on function %s from public, anon, authenticated',
      fn
    );
  end loop;
end $$;
