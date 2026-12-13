CREATE OR REPLACE FUNCTION public.finish_appointment_summary(_id uuid,_lease uuid,_status text,_summary text,_error text,_pause text,_ids jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.appointment_summary_pipeline WHERE id='default' AND lease_token=_lease FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE public.appointment_summary_jobs SET status=_status,summary=nullif(_summary,''),error_message=nullif(_error,''),model='openai/gpt-6-astra',gateway_ids=_ids,updated_at=now() WHERE id=_id AND status='processing';
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE public.appointment_summary_pipeline SET lease_token=NULL,lease_until=NULL,paused=(nullif(_pause,'') IS NOT NULL),pause_reason=nullif(_pause,''),updated_at=now() WHERE id='default';
 RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.dispatch_appointment_summary() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE job public.appointment_summary_jobs%ROWTYPE;
BEGIN
 PERFORM 1 FROM public.appointment_summary_pipeline WHERE id='default' FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.appointment_summary_pipeline WHERE id='default' AND (paused OR lease_until>now())) THEN RETURN; END IF;
 IF EXISTS(SELECT 1 FROM public.appointment_summary_pipeline WHERE id='default' AND lease_until<=now()) THEN
 UPDATE public.appointment_summary_jobs SET status='unknown',error_message='A geração foi interrompida; o resultado precisa ser verificado antes de tentar novamente.',updated_at=now() WHERE status='processing';
 UPDATE public.appointment_summary_pipeline SET lease_token=NULL,lease_until=NULL,updated_at=now() WHERE id='default';
 END IF;
 SELECT * INTO job FROM public.appointment_summary_jobs WHERE status='pending' AND (dispatched_at IS NULL OR dispatched_at<now()-interval '15 minutes') ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF job.id IS NULL THEN RETURN; END IF;
 PERFORM net.http_post(url:='https://drcaioalmeida.lovable.app/api/public/appointment-summary',headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||job.request_token::text),body:=jsonb_build_object('id',job.id),timeout_milliseconds:=300000);
 UPDATE public.appointment_summary_jobs SET dispatched_at=now() WHERE id=job.id;
EXCEPTION WHEN OTHERS THEN
 UPDATE public.appointment_summary_jobs SET error_message='Resumo aguardando envio ao processamento.' WHERE id=job.id;
END; $$;