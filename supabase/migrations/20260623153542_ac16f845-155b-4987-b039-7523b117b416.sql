INSERT INTO public.platform_admins (user_id)
VALUES ('1337af5b-b53b-44aa-bdc8-cc7e3d68fb8e'), ('7982b084-ec4a-42b9-901d-b7bde05cfb99')
ON CONFLICT (user_id) DO NOTHING;