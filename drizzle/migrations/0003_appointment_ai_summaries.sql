CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE TABLE public.appointment_summary_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL UNIQUE REFERENCES public.appointments(id) ON DELETE CASCADE,
 request_token uuid NOT NULL DEFAULT gen_random_uuid(),
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','failed','unknown','refused')),
 summary text, error_message text, model text, gateway_ids jsonb,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 deleted_at timestamptz, dispatched_at timestamptz
);
GRANT SELECT (id,appointment_id,status,summary,error_message,model,created_at,updated_at) ON public.appointment_summary_jobs TO authenticated;
GRANT ALL ON public.appointment_summary_jobs TO service_role;
ALTER TABLE public.appointment_summary_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read appointment summaries" ON public.appointment_summary_jobs FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX appointment_summary_jobs_pending_idx ON public.appointment_summary_jobs(status,created_at);
CREATE TABLE public.appointment_summary_pipeline (
 id text PRIMARY KEY CHECK(id='default'), paused boolean NOT NULL DEFAULT false,
 pause_reason text, lease_token uuid, lease_until timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
GRANT SELECT ON public.appointment_summary_pipeline TO authenticated;
GRANT ALL ON public.appointment_summary_pipeline TO service_role;
ALTER TABLE public.appointment_summary_pipeline ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read summary pipeline" ON public.appointment_summary_pipeline FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.appointment_summary_pipeline(id) VALUES ('default');
CREATE FUNCTION public.dispatch_appointment_summary() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE job public.appointment_summary_jobs%ROWTYPE;
BEGIN
 IF EXISTS(SELECT 1 FROM public.appointment_summary_pipeline WHERE id='default' AND (paused OR lease_until>now())) THEN RETURN; END IF;
 SELECT * INTO job FROM public.appointment_summary_jobs WHERE status='pending' AND (dispatched_at IS NULL OR dispatched_at<now()-interval '15 minutes') ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF job.id IS NULL THEN RETURN; END IF;
 PERFORM net.http_post(url:='https://drcaioalmeida.lovable.app/api/public/appointment-summary',headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||job.request_token::text),body:=jsonb_build_object('id',job.id),timeout_milliseconds:=300000);
 UPDATE public.appointment_summary_jobs SET dispatched_at=now() WHERE id=job.id;
EXCEPTION WHEN OTHERS THEN
 -- Delivery failure must never roll back a patient's booking. The hourly dispatcher can deliver it later.
 UPDATE public.appointment_summary_jobs SET error_message='Resumo aguardando envio ao processamento.' WHERE id=job.id;
END; $$;
REVOKE ALL ON FUNCTION public.dispatch_appointment_summary() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_appointment_summary() TO service_role;
CREATE FUNCTION public.enqueue_appointment_summary() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.appointment_summary_jobs(appointment_id) VALUES(NEW.id) ON CONFLICT(appointment_id) DO NOTHING;
 PERFORM public.dispatch_appointment_summary();
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.enqueue_appointment_summary() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER enqueue_appointment_summary AFTER INSERT ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.enqueue_appointment_summary();
CREATE FUNCTION public.claim_appointment_summary(_id uuid,_token uuid,_lease uuid) RETURNS SETOF public.appointment_summary_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE pipeline public.appointment_summary_pipeline%ROWTYPE;
BEGIN
 -- Verify the per-job capability before touching the shared lease or private appointment data.
 IF NOT EXISTS(SELECT 1 FROM public.appointment_summary_jobs WHERE id=_id AND request_token=_token AND status='pending') THEN RETURN; END IF;
 SELECT * INTO pipeline FROM public.appointment_summary_pipeline WHERE id='default' FOR UPDATE;
 IF pipeline.paused OR pipeline.lease_until>now() THEN RETURN; END IF;
 IF pipeline.lease_until IS NOT NULL AND pipeline.lease_until<=now() THEN
 UPDATE public.appointment_summary_jobs SET status='unknown',error_message='A geração foi interrompida; o resultado precisa ser verificado antes de tentar novamente.',updated_at=now() WHERE status='processing';
 END IF;
 UPDATE public.appointment_summary_pipeline SET lease_token=_lease,lease_until=now()+interval '15 minutes',updated_at=now() WHERE id='default';
 RETURN QUERY UPDATE public.appointment_summary_jobs SET status='processing',error_message=NULL,updated_at=now() WHERE id=_id AND request_token=_token AND status='pending' RETURNING *;
END; $$;
REVOKE ALL ON FUNCTION public.claim_appointment_summary(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_appointment_summary(uuid,uuid,uuid) TO service_role;
CREATE FUNCTION public.finish_appointment_summary(_id uuid,_lease uuid,_status text,_summary text,_error text,_pause text,_ids jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.appointment_summary_pipeline WHERE id='default' AND lease_token=_lease FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE public.appointment_summary_jobs SET status=_status,summary=_summary,error_message=_error,model='openai/gpt-6-astra',gateway_ids=_ids,updated_at=now() WHERE id=_id AND status='processing';
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE public.appointment_summary_pipeline SET lease_token=NULL,lease_until=NULL,paused=(_pause IS NOT NULL),pause_reason=_pause,updated_at=now() WHERE id='default';
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.finish_appointment_summary(uuid,uuid,text,text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finish_appointment_summary(uuid,uuid,text,text,text,text,jsonb) TO service_role;
SELECT cron.schedule('appointment-summary-hourly','0 * * * *','SELECT public.dispatch_appointment_summary();');