-- Run with a privileged test connection; every fixture rolls back.
BEGIN;
DO $$
DECLARE
 svc public.services%ROWTYPE;
 appt uuid := gen_random_uuid();
 job public.appointment_summary_jobs%ROWTYPE;
 lease uuid := gen_random_uuid();
 n integer;
BEGIN
 SELECT * INTO STRICT svc FROM public.services WHERE active ORDER BY position LIMIT 1;
 INSERT INTO public.appointments(id,service_id,service_name,patient_name,patient_phone,starts_at,ends_at,price_snapshot)
 VALUES(appt,svc.id,svc.name,'Teste resumo SQL','81999000001',now()+interval '45 days',now()+interval '45 days'+make_interval(mins=>svc.duration_minutes),svc.price);
 SELECT * INTO STRICT job FROM public.appointment_summary_jobs WHERE appointment_id=appt;
 IF job.status<>'pending' THEN RAISE EXCEPTION 'New bookings must enter the summary queue'; END IF;
 INSERT INTO public.appointment_summary_jobs(appointment_id) VALUES(appt) ON CONFLICT(appointment_id) DO NOTHING;
 SELECT count(*) INTO n FROM public.appointment_summary_jobs WHERE appointment_id=appt;
 IF n<>1 THEN RAISE EXCEPTION 'One summary job per appointment'; END IF;
 SELECT count(*) INTO n FROM public.claim_appointment_summary(job.id,gen_random_uuid(),lease);
 IF n<>0 THEN RAISE EXCEPTION 'Wrong capability cannot claim a summary'; END IF;
 UPDATE public.appointment_summary_pipeline SET paused=true WHERE id='default';
 SELECT count(*) INTO n FROM public.claim_appointment_summary(job.id,job.request_token,lease);
 IF n<>0 THEN RAISE EXCEPTION 'Paused pipeline cannot start inference'; END IF;
 UPDATE public.appointment_summary_pipeline SET paused=false,lease_until=NULL,lease_token=NULL WHERE id='default';
 SELECT count(*) INTO n FROM public.claim_appointment_summary(job.id,job.request_token,lease);
 IF n<>1 THEN RAISE EXCEPTION 'Valid claim should acquire one job'; END IF;
 SELECT count(*) INTO n FROM public.claim_appointment_summary(job.id,job.request_token,gen_random_uuid());
 IF n<>0 THEN RAISE EXCEPTION 'Concurrent claims must not duplicate inference'; END IF;
 IF NOT public.finish_appointment_summary(job.id,lease,'completed','Resumo de teste','','','{}') THEN RAISE EXCEPTION 'Completion must persist'; END IF;
 SELECT count(*) INTO n FROM public.claim_appointment_summary(job.id,job.request_token,gen_random_uuid());
 IF n<>0 THEN RAISE EXCEPTION 'Completed summaries must never replay'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.appointment_summary_jobs WHERE id=job.id AND summary='Resumo de teste' AND status='completed') THEN RAISE EXCEPTION 'Summary must read back'; END IF;
 IF EXISTS(SELECT 1 FROM public.appointment_summary_pipeline WHERE id='default' AND (paused OR lease_until IS NOT NULL)) THEN RAISE EXCEPTION 'Completion releases the lease'; END IF;
 IF has_column_privilege('anon','public.appointment_summary_jobs','summary','SELECT') THEN RAISE EXCEPTION 'Patients must not read summaries'; END IF;
 IF has_column_privilege('authenticated','public.appointment_summary_jobs','request_token','SELECT') THEN RAISE EXCEPTION 'Job tokens must stay server-only'; END IF;
 IF has_function_privilege('authenticated','public.claim_appointment_summary(uuid,uuid,uuid)','EXECUTE') THEN RAISE EXCEPTION 'Clients must not claim jobs directly'; END IF;
END $$;
ROLLBACK;