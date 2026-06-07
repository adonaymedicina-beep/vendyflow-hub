-- Enable extensions if not enabled
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule the job
SELECT cron.schedule(
    'daily-system-backup',
    '30 3 * * *',
    $$
    SELECT
      net.http_post(
        url:='https://zovmolocqawaawjbzdmg.supabase.co/functions/v1/manage-backups',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpvdm1vbG9jcWF3YWF3amJ6ZG1nIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDgwNzQyNSwiZXhwIjoyMDk2MzgzNDI1fQ.6K5VR-cCKV_atNOyn8oCdXIPG_XKuou1IUXaWgGg4BM"}'::jsonb,
        body:='{"action": "backup-all"}'::jsonb
      ) as request_id;
    $$
);
