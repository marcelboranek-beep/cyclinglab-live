import { cloudEnabled, cloudRequest } from '@/lib/cloud-store';
import { db } from '@/lib/admin-store';
export const runtime='nodejs';
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:404});
 if(cloudEnabled()){try{const r=await cloudRequest('/storage/v1/object/authenticated/ccl-products/'+id);return new Response(r.body,{headers:{'Content-Type':r.headers.get('content-type')||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable'}});}catch{return new Response(null,{status:404});}}
 const d=db();try{const row=d.prepare('SELECT * FROM images WHERE id=?').get(id);if(!row)return new Response(null,{status:404});return new Response(row.data as Uint8Array<ArrayBuffer>,{headers:{'Content-Type':String(row.mime),'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable'}});}finally{d.close();}
}
