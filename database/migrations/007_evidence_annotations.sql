-- ============================================================================
-- CASE ZERO — Migration 007: Evidence Pinpoint Annotations
-- ============================================================================
-- Execute in the Supabase SQL Editor after database/schema.sql.
-- ============================================================================

create table if not exists public.evidence_annotations (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references public.investigations(id) on delete cascade,
  evidence_id uuid not null references public.evidence(id) on delete cascade,
  annotation_text text not null default '',
  is_key_clue boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint evidence_annotations_unique unique (investigation_id, evidence_id)
);

create index if not exists idx_evidence_annotations_inv_id
  on public.evidence_annotations(investigation_id);

drop trigger if exists trg_evidence_annotations_updated_at on public.evidence_annotations;
create trigger trg_evidence_annotations_updated_at
  before update on public.evidence_annotations
  for each row execute function public.set_updated_at();

alter table public.evidence_annotations enable row level security;

drop policy if exists "evidence_annotations_select_own" on public.evidence_annotations;
create policy "evidence_annotations_select_own"
  on public.evidence_annotations for select
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = evidence_annotations.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "evidence_annotations_insert_own" on public.evidence_annotations;
create policy "evidence_annotations_insert_own"
  on public.evidence_annotations for insert
  to authenticated
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = evidence_annotations.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "evidence_annotations_update_own" on public.evidence_annotations;
create policy "evidence_annotations_update_own"
  on public.evidence_annotations for update
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = evidence_annotations.investigation_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = evidence_annotations.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "evidence_annotations_delete_own" on public.evidence_annotations;
create policy "evidence_annotations_delete_own"
  on public.evidence_annotations for delete
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = evidence_annotations.investigation_id
        and i.user_id = auth.uid()
    )
  );
