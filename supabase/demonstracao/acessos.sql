-- Quem entra nos painéis da demonstração, depois do seed. Ninguém tem senha: a entrada é pelos
-- botões "Entrar como dono" e "Entrar como parceiro". Só existe no banco do navegador de cada
-- visitante. Num projeto de verdade, o acesso do dono é criado como o README explica.

insert into auth.users (id, phone) values ('00000000-0000-4000-8000-000000000001', '5500900000100');
insert into public.donos (usuario_id) values ('00000000-0000-4000-8000-000000000001');

insert into auth.users (phone) select '55' || c.whatsapp from public.parceiros c;
update public.parceiros c set usuario_id = u.id from auth.users u where u.phone = '55' || c.whatsapp;
