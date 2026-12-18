-- 打卡系统数据库结构
-- 三张表（habits / check_ins / profiles）+ 用户自定义分类表、RLS 策略、avatar bucket
-- 在 Supabase 控制台 SQL Editor 中整体执行一次即可；本文件可重复执行（幂等）。

create extension if not exists "pgcrypto";

-- ============ 表结构 ============

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  frequency text not null default 'daily' check (frequency in ('daily', 'weekly')),
  -- 预设分类存英文 id（health/study/life/work/other），自定义分类直接存分类名称
  category text not null default 'other',
  created_at timestamptz not null default now()
);

create index if not exists habits_user_id_idx on public.habits (user_id);

-- 旧版本建过的 habits 补分类列（新库由上面的 create table 直接带上，重复执行也安全）
alter table public.habits
  add column if not exists category text not null default 'other';

-- 支持用户自定义分类后，去掉「只能是五个预设值」的 check 约束（老数据全部是这五个值，不受影响）
alter table public.habits
  drop constraint if exists habits_category_check;

-- 用户自定义分类：名称 + 配色（配色限定在柔和色板内）
create table if not exists public.habit_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 8),
  color text not null default 'mint'
    check (color in ('mint', 'sky', 'sand', 'lilac', 'rose', 'slate')),
  created_at timestamptz not null default now(),
  constraint habit_categories_user_name_unique unique (user_id, name)
);

create index if not exists habit_categories_user_id_idx
  on public.habit_categories (user_id, created_at);

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  check_date date not null,
  created_at timestamptz not null default now(),
  constraint check_ins_habit_date_unique unique (habit_id, check_date)
);

create index if not exists check_ins_user_id_idx on public.check_ins (user_id);
create index if not exists check_ins_habit_id_idx on public.check_ins (habit_id);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 20),
  avatar_url text,
  updated_at timestamptz not null default now()
);

-- ============ RLS：三张表开启，恰好十条策略 ============

alter table public.habits enable row level security;
alter table public.check_ins enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "habits_select_own" on public.habits;
drop policy if exists "habits_insert_own" on public.habits;
drop policy if exists "habits_update_own" on public.habits;
drop policy if exists "habits_delete_own" on public.habits;
drop policy if exists "check_ins_select_own" on public.check_ins;
drop policy if exists "check_ins_insert_own" on public.check_ins;
drop policy if exists "check_ins_delete_own" on public.check_ins;
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

create policy "habits_select_own" on public.habits
  for select using (auth.uid() = user_id);

create policy "habits_insert_own" on public.habits
  for insert with check (auth.uid() = user_id);

create policy "habits_update_own" on public.habits
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "habits_delete_own" on public.habits
  for delete using (auth.uid() = user_id);

create policy "check_ins_select_own" on public.check_ins
  for select using (auth.uid() = user_id);

create policy "check_ins_insert_own" on public.check_ins
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.habits h
      where h.id = check_ins.habit_id
        and h.user_id = auth.uid()
    )
  );

create policy "check_ins_delete_own" on public.check_ins
  for delete using (auth.uid() = user_id);

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- 用户自定义分类：四条策略，只允许操作自己的行
alter table public.habit_categories enable row level security;

drop policy if exists "habit_categories_select_own" on public.habit_categories;
drop policy if exists "habit_categories_insert_own" on public.habit_categories;
drop policy if exists "habit_categories_update_own" on public.habit_categories;
drop policy if exists "habit_categories_delete_own" on public.habit_categories;

create policy "habit_categories_select_own" on public.habit_categories
  for select using (auth.uid() = user_id);

create policy "habit_categories_insert_own" on public.habit_categories
  for insert with check (auth.uid() = user_id);

create policy "habit_categories_update_own" on public.habit_categories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "habit_categories_delete_own" on public.habit_categories
  for delete using (auth.uid() = user_id);

-- habits 的 update 只放开 name / frequency / category 三列
revoke update on public.habits from anon, authenticated;
grant update (name, frequency, category) on public.habits to authenticated;

-- 表级 GRANT：RLS 之外还需要这一步，否则 authenticated 角色会被直接拒绝（42501）
grant usage on schema public to anon, authenticated;
grant select, insert, delete on public.habits to authenticated;
grant select, insert, delete on public.check_ins to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.habit_categories to authenticated;

-- ============ avatar bucket ============

insert into storage.buckets (id, name, public)
values ('avatar', 'avatar', false)
on conflict (id) do nothing;

drop policy if exists "avatar_select_own" on storage.objects;
drop policy if exists "avatar_insert_own" on storage.objects;
drop policy if exists "avatar_update_own" on storage.objects;
drop policy if exists "avatar_delete_own" on storage.objects;

create policy "avatar_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatar' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatar_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatar' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatar_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatar' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatar' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatar_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatar' and (storage.foldername(name))[1] = auth.uid()::text);
