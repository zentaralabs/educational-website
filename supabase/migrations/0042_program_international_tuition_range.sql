-- Optional maximum for a published annual international tuition range.
-- Existing tuition_international remains the minimum when a maximum exists.
alter table public.programs add column if not exists tuition_international_max numeric;
do $migration$
begin
  if not exists (select 1 from pg_constraint where conname='programs_international_tuition_range_check' and conrelid='public.programs'::regclass) then
    alter table public.programs add constraint programs_international_tuition_range_check
      check (tuition_international_max is null or
        (tuition_international is not null and tuition_international > 0 and tuition_international_max > tuition_international));
  end if;
end;
$migration$;
comment on column public.programs.tuition_international_max is
'Upper end of published indicative annual international tuition; null for single amounts. Existing tuition_international is the lower end.';
