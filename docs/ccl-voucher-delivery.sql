CREATE OR REPLACE FUNCTION public.ccl_checkout_delivery(p_request uuid,p_fingerprint text,p_items jsonb,p_name text,p_email text,p_recipient text,p_account text,p_iban text,p_contact jsonb,p_delivery text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
declare result jsonb; fee numeric; label text; amount numeric;
begin
case p_delivery
when 'pdf' then fee:=0;label:='Chci zaslat v PDF';
when 'ccl' then fee:=0;label:='Vyzvednu tištěnou v CCL';
when 'chodov' then fee:=0;label:='Vyzvednu tištěnou na Chodově (V Parku 4)';
when 'zasilkovna' then fee:=65;label:='Chci zaslat tištěnou na adresu (Zásilkovna)';
else raise exception 'INVALID_DELIVERY';
end case;
result:=public.ccl_checkout_cart(p_request,p_fingerprint,p_items,p_name,p_email,p_recipient,p_account,p_iban,p_contact);
if result ? 'delivery' then
 if result->'delivery'->>'method'<>p_delivery then raise exception 'REQUEST_CONFLICT';end if;
 return result;
end if;
amount:=(result->>'total')::numeric;
if amount+fee>10000000 then raise exception 'INVALID_PRICE';end if;
result:=result||jsonb_build_object('subtotal',amount,'delivery',jsonb_build_object('method',p_delivery,'label',label,'price',fee),'total',amount+fee);
update public.ccl_orders set data=result,updated_at=now() where id=(result->>'id')::uuid;
return result;
end $$;
REVOKE ALL ON FUNCTION public.ccl_checkout_delivery(uuid,text,jsonb,text,text,text,text,text,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ccl_checkout_delivery(uuid,text,jsonb,text,text,text,text,text,jsonb,text) TO service_role;
