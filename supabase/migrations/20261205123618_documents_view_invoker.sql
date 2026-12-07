begin;

-- The view is owned by postgres; callers must use their privileges so docs.files RLS applies.
alter view api.documents set (security_invoker = true);

commit;
