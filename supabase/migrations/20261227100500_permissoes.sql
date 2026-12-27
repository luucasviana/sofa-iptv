-- Quem pode o quê. Tudo começa fechado e abre item por item.

revoke all on all tables in schema public from public, anon, authenticated, service_role;
revoke all on all sequences in schema public from public, anon, authenticated, service_role;
revoke execute on all functions in schema public from public, anon, authenticated, service_role;
revoke all on all tables in schema privado from public, anon, authenticated, service_role;
revoke execute on all functions in schema privado from public, anon, authenticated, service_role;

-- Visitante e TV: nenhuma tabela, só estas funções. Quem está logado também pode comprar.
grant execute on function
  public.abrir_app(text, text),
  public.situacao_tv(text, text),
  public.salvar_lista(text, text, text, text, integer),
  public.ler_lista(text, text),
  public.lista_carregada(text, text),
  public.ofertas(),
  public.ver_cupom(text),
  public.calcular_compra(text, text, text, text),
  public.criar_pedido(text, text, text, text, text, text, text),
  public.ver_pedido(text, text, bigint),
  public.avisar_pagamento(text, text, bigint),
  public.quero_ser_parceiro(text, text, text),
  public.ver_convite(text)
to anon, authenticated;

-- Servidor: só o fim do convite. Nem a chave mestra lê tabela pela API.
grant execute on function public.aceitar_convite(text, uuid) to service_role;

-- Dono e parceiro: cada função confere quem chamou.
grant execute on function
  public.quem_sou(),
  public.confirmar_pedido(bigint),
  public.cancelar_pedido(bigint),
  public.liberar_aparelho(text, text),
  public.criar_convite(uuid),
  public.cadastrar_parceiro(text, text, text, integer, integer, boolean, uuid),
  public.marcar_saque_pago(uuid, text),
  public.painel_parceiros(date, date),
  public.painel_resumo(date, date),
  public.salvar_chave_pix(text, text),
  public.pedir_saque(),
  public.minhas_vendas(integer, integer),
  public.meu_resumo(date, date)
to authenticated;

-- Peças internas que as views e as regras abaixo usam em nome de quem está logado.
grant execute on function
  privado.agora(), privado.hoje(), privado.dia(timestamptz),
  privado.eh_dono(), privado.exigir_dono(),
  privado.situacao_do_pedido(text, timestamptz, timestamptz),
  privado.proximo_periodo(uuid, text),
  privado.numeros_do_parceiro(uuid, date, date)
to authenticated;
grant select on privado.situacao_aparelhos to authenticated;

-- Leitura. O que falta de propósito: a lista do cliente, os convites, quem é dono e a chave da TV.
grant select on public.planos, public.ajustes, public.parceiros, public.saques, public.pedidos,
  public.assinaturas, public.interessados, public.painel_pedidos, public.painel_aparelhos to authenticated;
grant select (id, codigo, teste_inicio, teste_fim, ultimo_acesso, criado_em) on public.aparelhos to authenticated;

create policy dono_le on public.planos for select to authenticated using ((select privado.eh_dono()));
create policy dono_le on public.ajustes for select to authenticated using ((select privado.eh_dono()));
create policy dono_le on public.aparelhos for select to authenticated using ((select privado.eh_dono()));
create policy dono_le on public.pedidos for select to authenticated using ((select privado.eh_dono()));
create policy dono_le on public.assinaturas for select to authenticated using ((select privado.eh_dono()));
create policy dono_le on public.interessados for select to authenticated using ((select privado.eh_dono()));
create policy dono_ou_o_proprio_le on public.parceiros for select to authenticated
  using ((select privado.eh_dono()) or usuario_id = (select auth.uid()));
create policy dono_ou_o_proprio_le on public.saques for select to authenticated
  using ((select privado.eh_dono()) or parceiro_id in (
    select c.id from public.parceiros c where c.usuario_id = (select auth.uid())
  ));

-- Escrita direta: só o dono, e só nas colunas que ele muda na tela. A chave Pix do parceiro
-- e o cupom ficam de fora; "virou parceiro" vem do cadastro.
grant update (preco_centavos, a_venda) on public.planos to authenticated;
grant update (
  plano_destaque, teste_ligado, teste_dias, aviso_dias, desconto_padrao, bonus_padrao,
  whatsapp_suporte, email_recibos, pagina_assinatura, pix_chave, pix_nome, cancelar_apos_horas
) on public.ajustes to authenticated;
grant update (nome, whatsapp, desconto_pct, bonus_pct, cupom_ativo) on public.parceiros to authenticated;
grant update (situacao) on public.interessados to authenticated;

create policy dono_muda on public.planos for update to authenticated
  using ((select privado.eh_dono())) with check ((select privado.eh_dono()));
create policy dono_muda on public.ajustes for update to authenticated
  using ((select privado.eh_dono())) with check ((select privado.eh_dono()));
create policy dono_muda on public.parceiros for update to authenticated
  using ((select privado.eh_dono())) with check ((select privado.eh_dono()));
create policy dono_muda on public.interessados for update to authenticated
  using ((select privado.eh_dono())) with check ((select privado.eh_dono()));
