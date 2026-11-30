import {confirmationStatuses,sendConfirmation} from '@/lib/order-confirmation';
import { createHash, timingSafeEqual, randomUUID } from 'node:crypto';
import { cloudEnabled, cloudList, cloudRequest, saveCloudProduct } from '@/lib/cloud-store';
import { db, list } from '@/lib/admin-store';
export const runtime='nodejs';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
function allowed(req:Request){
 const key=process.env.CCL_ADMIN_KEY;
 if(!key || key.length<24)return false;
 const supplied=req.headers.get('authorization')?.replace(/^Bearer /,'')||'';
 return timingSafeEqual(createHash('sha256').update(key).digest(),createHash('sha256').update(supplied).digest());
}
export async function GET(req:Request){
 if(!allowed(req))return json({error:'Přístupový klíč není platný.'},401);
 try{return json({confirmations:await confirmationStatuses(),products:cloudEnabled()?await cloudList('product'):list('product'),orders:cloudEnabled()?await cloudList('order'):list('order')});}catch{return json({error:'Databáze není dostupná. Na Vercelu je nutné připojit trvalé úložiště.'},503);}
}
export async function POST(req:Request){
 if(!allowed(req))return json({error:'Přístupový klíč není platný.'},401);
 if(!req.headers.get('origin') || new URL(req.headers.get('origin')!).host !== req.headers.get('host'))return json({error:'Neplatný původ požadavku.'},403);
 try{
 if(req.headers.get('content-type')?.includes('multipart/form-data')){
  if(Number(req.headers.get('content-length'))>6_000_000)return json({error:'Maximální velikost je 5 MB.'},413);
  const form=await req.formData();const file=form.get('file');
  if(!(file instanceof File)||file.size>5_000_000)return json({error:'Vyber obrázek do 5 MB.'},400);
  const data=Buffer.from(await file.arrayBuffer());
  const mime=data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':data[0]===255&&data[1]===216&&data[2]===255?'image/jpeg':data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP'?'image/webp':null;
  if(!mime)return json({error:'Použij PNG, JPEG nebo WebP.'},400);
  const id=randomUUID();if(cloudEnabled()){await cloudRequest('/storage/v1/object/ccl-products/'+id,{method:'POST',headers:{'Content-Type':mime},body:data});return json({image:'/api/butik-images/'+id});}const d=db();try{d.prepare('INSERT INTO images VALUES (?,?,?)').run(id,mime,data);}finally{d?.close();}
  return json({image:'/api/butik-images/'+id});
 }
 const text=await req.text();if(text.length>50000)return json({error:'Příliš mnoho dat.'},413);
 const b=JSON.parse(text);const d=cloudEnabled()?null:db();
 try{
 if(b.action==='confirmation'){
 const orders=cloudEnabled()?await cloudList('order'):list('order');
 const order=orders.find((o:{id:string})=>o.id===b.id);
 if(!order||order.source!=='butik'||!order.items||!order.variableSymbol)return json({error:'Objednávka není určena k odeslání potvrzení.'},400);
 const confirmation=await sendConfirmation(order);
 return json({confirmation});
 }
 if(b.action==='product'){
 const p=b.product;
 if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>150||!Number.isFinite(p.price)||p.price<0||p.price>10000000||!['voucher','physical'].includes(p.kind)||typeof p.category!=='string'||p.category.length>100||typeof p.description!=='string'||p.description.length>5000||typeof p.image!=='string'||!/^\/(butik\/[^\s]+|api\/butik-images\/[a-f0-9-]+)$/.test(p.image))return json({error:'Zkontroluj název, cenu, kategorii a fotografii.'},400);
 const id=p.id||randomUUID();const old=d?.prepare('SELECT data FROM records WHERE id=? AND kind=?').get(id,'product');
 const saved={...(old?JSON.parse(String(old.data)):{}),id,name:p.name.trim(),kind:p.kind,category:p.category.trim(),price:Math.round(p.price*100)/100,description:p.description,image:p.image,published:!!p.published,headline:p.headline||'',includes:Array.isArray(p.includes)?p.includes.filter((x:unknown)=>typeof x==='string').slice(0,30):[],short:[],note:typeof p.note==='string'?p.note:''};
 if(cloudEnabled()){await saveCloudProduct(saved);}else{d!.prepare('INSERT INTO records VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data WHERE records.kind=excluded.kind').run(id,'product',JSON.stringify(saved));}return json({ok:true});
 }
 if(b.action==='order'){
 const o=b.order;const statuses=['Čeká na platbu','Zaplaceno','Odesláno','Uplatněno','Stornováno'];
 if(!o||!statuses.includes(o.status)||typeof o.name!=='string'||!o.name.trim()||o.name.length>150||typeof o.email!=='string'||!/^\S+@\S+\.\S+$/.test(o.email)||o.email.length>254||typeof o.note!=='string'||o.note.length>4000)return json({error:'Zkontroluj zákazníka, e-mail a stav.'},400);
 if(cloudEnabled()){
 const rows=o.id?await(await cloudRequest('/rest/v1/ccl_orders?id=eq.'+encodeURIComponent(o.id)+'&select=data')).json():[];
 let saved;
 if(rows[0])saved={...rows[0].data,name:o.name,email:o.email,status:o.status,note:o.note};
 else{const products=await cloudList('product');const p=products.find((p:{id:string})=>p.id===o.productId);if(!p||!Number.isInteger(o.quantity)||o.quantity<1||o.quantity>100)return json({error:'Vyber produkt a množství 1–100.'},400);saved={id:randomUUID(),createdAt:new Date().toISOString(),name:o.name,email:o.email,status:o.status,note:o.note,productId:p.id,productName:p.name,quantity:o.quantity,unitPrice:p.price,total:Math.round(p.price*o.quantity*100)/100};}
 if(rows[0])await cloudRequest('/rest/v1/ccl_orders?id=eq.'+encodeURIComponent(saved.id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:saved,updated_at:new Date().toISOString()})});
 else await cloudRequest('/rest/v1/ccl_orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:saved.id,data:saved})});
 return json({ok:true});}
 const existing=o.id?d?.prepare('SELECT data FROM records WHERE id=? AND kind=?').get(o.id,'order'):null;
 let saved;
 if(existing){saved={...JSON.parse(String(existing.data)),status:o.status,note:o.note,name:o.name,email:o.email};}
 else{
 const row=d!.prepare('SELECT data FROM records WHERE id=? AND kind=?').get(o.productId,'product');if(!row||!Number.isInteger(o.quantity)||o.quantity<1||o.quantity>100)return json({error:'Vyber produkt a množství 1–100.'},400);
 const p=JSON.parse(String(row.data));saved={id:randomUUID(),createdAt:new Date().toISOString(),name:o.name,email:o.email,status:o.status,note:o.note,productId:p.id,productName:p.name,quantity:o.quantity,unitPrice:p.price,total:Math.round(p.price*o.quantity*100)/100};
 }
 d!.prepare('INSERT INTO records VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data WHERE records.kind=excluded.kind').run(saved.id,'order',JSON.stringify(saved));return json({ok:true});
 }
 return json({error:'Neznámá operace.'},400);
 }finally{d?.close();}
 }catch{return json({error:'Změnu se nepodařilo uložit.'},500);}
}
