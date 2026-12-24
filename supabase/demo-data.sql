-- Demo readings: one week of hourly captures for the sample machines, up to the last
-- capture window that has closed. A window that is open now is left free for a live capture.
-- Run in Supabase > SQL Editor. Run it again on the day of a demo to bring it up to date.
-- Real captures are never touched. To remove the demo readings, run only this next line:
delete from public.production_entries where ocr_data = '{"demo":true}';

insert into public.production_entries (
  machine_id, machine_name, operator_name, captured_at, parts_count, part_goal, cycle_time_seconds, cycle_time,
  run_time, program_progress_percent, program_number, tool_number, machine_mode, spindle_speed, feed_rate,
  axis_positions, display_readable, ocr_data
)
select
  m.id, m.name, coalesce(e.name, 'Unknown'), t.captured_at,
  round(3600 / c.cycle * (0.86 + random() * 0.12)), round(3600.0 / p.cycle / 5) * 5, c.cycle, c.cycle || 's',
  (5280 + t.n) || ':' || lpad(floor(random() * 60)::text, 2, '0') || ':00', round(random() * 100),
  p.program, 'T0' || t.tool || '0' || t.tool, 'AUTO',
  (p.spindle + round(random() * 60 - 30))::text, (p.feed + round(random() * 20 - 10))::text,
  jsonb_build_array(
    jsonb_build_object('axis', 'X', 'value', to_char(random() * 500, 'FM990.000')),
    jsonb_build_object('axis', 'Y', 'value', to_char(random() * 300, 'FM990.000')),
    jsonb_build_object('axis', 'Z', 'value', to_char(-random() * 120, 'FM990.000'))
  ),
  true, '{"demo":true}'
from (values
  -- machine, typical cycle (s), program, spindle, feed, slots since it last ran, share of slots captured
  ('CNC-01', 58, 'O0093', 2400, 180, 0, 0.95),
  ('CNC-02', 72, 'O0127', 1800, 140, 4, 0.88),
  ('CNC-03', 50, 'O0210', 3200, 240, 0, 0.97),
  ('CNC-04', 66, 'O0045', 2800, 210, 7, 0.85),
  ('CNC-05', 61, 'O0318', 2100, 160, 0, 0.92)
) as p (machine, cycle, program, spindle, feed, last_ran, reliability)
join public.machines m on m.name = p.machine
left join public.employees e on e.id = m.operator_id
cross join lateral (
  select 168 - h as n, 1 + floor(random() * 4)::int as tool,
    -- Slots start on the hour in India; each photo is taken early in its 15-minute window
    (date_trunc('hour', now() at time zone 'Asia/Kolkata' - interval '15 minutes') - make_interval(hours => h)) at time zone 'Asia/Kolkata'
      + make_interval(secs => 60 + random() * 700) as captured_at
  from generate_series(p.last_ran, 168) h
  where h = p.last_ran or random() < p.reliability
) t
-- Cycle times improve a little over the week
cross join lateral (select round(p.cycle * (1.1 - t.n * 0.0008) + random() * 8 - 4)::int as cycle) c;
