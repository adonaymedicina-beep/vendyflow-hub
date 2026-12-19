-- Só insere os administradores que já existem em auth.users. Em um banco novo (ainda sem
-- os usuários), isso evita violar a chave estrangeira; os administradores chegam junto
-- com os dados restaurados do banco antigo.
INSERT INTO public.platform_admins (user_id)
SELECT id FROM auth.users
WHERE id IN ('1337af5b-b53b-44aa-bdc8-cc7e3d68fb8e', '7982b084-ec4a-42b9-901d-b7bde05cfb99')
ON CONFLICT (user_id) DO NOTHING;