import type { CatalogProduct } from './butik';
export const cloudEnabled = () => !!process.env.SUPABASE_SECRET_KEY;
const origin = 'https://aztwvnnqwvbbhlrysinw.supabase.co';
export async function cloudRequest(path: string, init: RequestInit = {}) {
 const key=process.env.SUPABASE_SECRET_KEY;
 if(!key) throw Error('Chybí serverový klíč Supabase.');
 const r=await fetch(origin+path,{...init,cache:'no-store',headers:{apikey:key,Authorization:'Bearer '+key,...init.headers}});
 if(!r.ok){const t=await r.text();throw Error(t.includes('REQUEST_CONFLICT')?'REQUEST_CONFLICT':'Supabase požadavek selhal: '+r.status);}
 return r;
}
export async function cloudList(kind: 'product'|'order'){
 const table=kind==='product'?'ccl_products':'ccl_orders';
 const rows=await(await cloudRequest('/rest/v1/'+table+'?select=data&order='+ (kind==='order'?'created_at':'updated_at')+'.desc')).json();
 return rows.map((row:{data:unknown})=>row.data);
}
export async function saveCloudProduct(p:CatalogProduct){await cloudRequest('/rest/v1/ccl_products?on_conflict=id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:p.id,data:p,updated_at:new Date().toISOString()})});}
