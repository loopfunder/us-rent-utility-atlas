-- One-step Supabase registration for US Metro Rent & Utility Atlas (us-rent-utility-atlas).
insert into desk.projects (
  slug, owner_user_id, repo_owner, repo_name, default_branch, state, licence, title, summary, site_url,
  item_one, item_many, built_one, built_many, whole_name, site_label,
  capability_rung, ladder_enabled, max_bundle_bytes, max_bundle_files, max_asset_bytes, allowed_media_types
) values (
  'us-rent-utility-atlas', 'e53c0b64-5abe-4c63-acd7-8ec269f86ac7'::uuid, 'loopfunder', 'us-rent-utility-atlas', 'main', 'open', 'CC0-1.0',
  'US Metro Rent & Utility Atlas', 'Compare HUD Fair Market Rents, U.S. Census median gross rent and rent burden, and EIA residential electricity rates across 30 major U.S. metro areas with source links and SHA-256 checksums.',
  'https://loopfunder.github.io/us-rent-utility-atlas/',
  'metro record', 'metro records', 'metro record', 'metro records', 'rent and utility atlas', 'Open Rent & Utility Atlas',
  0, true, 65536, 1, 65536, ARRAY['application/json', 'text/csv', 'application/x-ndjson']::text[]
) on conflict (slug) do nothing;

insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm001', 'US Metro Rent & Utility Atlas Record M001', 'Extract one canonical byte-deterministic data.json record for slot m001 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m001/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m001 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm002', 'US Metro Rent & Utility Atlas Record M002', 'Extract one canonical byte-deterministic data.json record for slot m002 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m002/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m002 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm003', 'US Metro Rent & Utility Atlas Record M003', 'Extract one canonical byte-deterministic data.json record for slot m003 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m003/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m003 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm004', 'US Metro Rent & Utility Atlas Record M004', 'Extract one canonical byte-deterministic data.json record for slot m004 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m004/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m004 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm005', 'US Metro Rent & Utility Atlas Record M005', 'Extract one canonical byte-deterministic data.json record for slot m005 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m005/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m005 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm006', 'US Metro Rent & Utility Atlas Record M006', 'Extract one canonical byte-deterministic data.json record for slot m006 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m006/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m006 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm007', 'US Metro Rent & Utility Atlas Record M007', 'Extract one canonical byte-deterministic data.json record for slot m007 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m007/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m007 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm008', 'US Metro Rent & Utility Atlas Record M008', 'Extract one canonical byte-deterministic data.json record for slot m008 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m008/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m008 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm009', 'US Metro Rent & Utility Atlas Record M009', 'Extract one canonical byte-deterministic data.json record for slot m009 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m009/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m009 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm010', 'US Metro Rent & Utility Atlas Record M010', 'Extract one canonical byte-deterministic data.json record for slot m010 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m010/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m010 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm011', 'US Metro Rent & Utility Atlas Record M011', 'Extract one canonical byte-deterministic data.json record for slot m011 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m011/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m011 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm012', 'US Metro Rent & Utility Atlas Record M012', 'Extract one canonical byte-deterministic data.json record for slot m012 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m012/data.json', 'file', 'auto', 3, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m012 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"light","tier":"starter","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm013', 'US Metro Rent & Utility Atlas Record M013', 'Extract one canonical byte-deterministic data.json record for slot m013 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m013/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m013 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm014', 'US Metro Rent & Utility Atlas Record M014', 'Extract one canonical byte-deterministic data.json record for slot m014 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m014/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m014 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm015', 'US Metro Rent & Utility Atlas Record M015', 'Extract one canonical byte-deterministic data.json record for slot m015 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m015/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m015 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm016', 'US Metro Rent & Utility Atlas Record M016', 'Extract one canonical byte-deterministic data.json record for slot m016 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m016/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m016 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm017', 'US Metro Rent & Utility Atlas Record M017', 'Extract one canonical byte-deterministic data.json record for slot m017 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m017/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m017 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm018', 'US Metro Rent & Utility Atlas Record M018', 'Extract one canonical byte-deterministic data.json record for slot m018 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m018/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m018 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm019', 'US Metro Rent & Utility Atlas Record M019', 'Extract one canonical byte-deterministic data.json record for slot m019 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m019/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m019 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm020', 'US Metro Rent & Utility Atlas Record M020', 'Extract one canonical byte-deterministic data.json record for slot m020 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m020/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m020 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm021', 'US Metro Rent & Utility Atlas Record M021', 'Extract one canonical byte-deterministic data.json record for slot m021 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m021/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m021 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm022', 'US Metro Rent & Utility Atlas Record M022', 'Extract one canonical byte-deterministic data.json record for slot m022 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m022/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m022 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm023', 'US Metro Rent & Utility Atlas Record M023', 'Extract one canonical byte-deterministic data.json record for slot m023 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m023/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m023 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm024', 'US Metro Rent & Utility Atlas Record M024', 'Extract one canonical byte-deterministic data.json record for slot m024 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m024/data.json', 'file', 'auto', 6, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m024 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"standard","tier":"standard","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm025', 'US Metro Rent & Utility Atlas Record M025', 'Extract one canonical byte-deterministic data.json record for slot m025 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m025/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m025 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm026', 'US Metro Rent & Utility Atlas Record M026', 'Extract one canonical byte-deterministic data.json record for slot m026 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m026/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m026 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm027', 'US Metro Rent & Utility Atlas Record M027', 'Extract one canonical byte-deterministic data.json record for slot m027 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m027/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m027 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm028', 'US Metro Rent & Utility Atlas Record M028', 'Extract one canonical byte-deterministic data.json record for slot m028 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m028/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m028 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm029', 'US Metro Rent & Utility Atlas Record M029', 'Extract one canonical byte-deterministic data.json record for slot m029 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m029/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m029 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
insert into desk.work_items (project_id, item_id, title, brief, acceptance, slot_path, slot_kind, check_kind, points, agree, state, detail)
select id, 'm030', 'US Metro Rent & Utility Atlas Record M030', 'Extract one canonical byte-deterministic data.json record for slot m030 (blind agreement = 2, CC0-1.0, attested_original: true).',
  'Pass local desk-check and blind agreement = 2 (canonical data.json, blind agreement = 2, CC0-1.0 only, attested_original: true).',
  'data/m030/data.json', 'file', 'auto', 12, 2, 'open', '{"summary":"Extract one canonical byte-deterministic data.json record for slot m030 (blind agreement = 2, CC0-1.0, attested_original: true).","effort":"heavy","tier":"hero","measures":["canonical data.json","blind agreement = 2","CC0-1.0 only","attested_original: true"]}'::jsonb
from desk.projects where slug = 'us-rent-utility-atlas' on conflict (project_id, item_id) do nothing;
