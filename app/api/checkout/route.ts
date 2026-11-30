import {sendConfirmation} from '@/lib/order-confirmation';
import {getDelivery} from '@/lib/delivery';
import { customerContact } from '@/lib/customer';
import { randomUUID, createHash } from 'node:crypto';
import { cloudEnabled, cloudRequest } from '@/lib/cloud-store';
import QRCode from 'qrcode';
import { db } from '@/lib/admin-store';
import { account, iban, paymentPayload } from '@/lib/payment';
export const runtime = 'nodejs';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:Request){
 try {
 if(!req.headers.get('origin') || new URL(req.headers.get('origin')!).host!==req.headers.get('host'))return json({error:'Neplatný původ požadavku.'},403);
 if(!req.headers.get('content-type')?.includes('application/json'))return json({error:'Neplatný formulář.'},415);
 const text=await req.text();if(text.length>8000)return json({error:'Příliš mnoho dat.'},413);
 const b=JSON.parse(text);
 const rawItems=b.items ?? [{productId:b.productId,quantity:b.quantity}];
 if(!Array.isArray(rawItems)||rawItems.length<1||rawItems.length>20)return json({error:'Košík je prázdný nebo příliš velký.'},400);
 const items:{productId:string;quantity:number}[]=[];
 for(const item of rawItems){if(!item||typeof item.productId!=='string'||item.productId.length>150||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>20||items.some(p=>p.productId===item.productId))return json({error:'Zkontroluj položky košíku.'},400);items.push({productId:item.productId,quantity:item.quantity});}
 items.sort((a,b)=>a.productId.localeCompare(b.productId));
 if(typeof b.name!=='string'||!b.name.trim()||b.name.length>150||typeof b.email!=='string'||b.email.length>254||!/^\S+@\S+\.\S+$/.test(b.email)||typeof b.recipient!=='string'||b.recipient.length>60||!/^\w{8}-\w{4}-4\w{3}-[89ab]\w{3}-\w{12}$/i.test(b.requestId||'')||b.website)return json({error:'Zkontroluj jméno, e-mail a počet kusů.'},400);
 let delivery;try{delivery=getDelivery(b.deliveryMethod);}catch{return json({error:"Vyber způsob převzetí poukázky."},400);}
 let contact;try{contact=customerContact(b.contact);}catch(e){return json({error:e instanceof Error?e.message:'Zkontroluj údaje.'},400);}
 const fingerprint=createHash('sha256').update(JSON.stringify([items,b.name.trim(),b.email.trim(),b.recipient.trim(),contact,delivery.method])).digest('hex');
 let saved;
 if(cloudEnabled()) {
  saved=await(await cloudRequest('/rest/v1/rpc/ccl_checkout_delivery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_request:b.requestId,p_fingerprint:fingerprint,p_items:items,p_name:b.name.trim(),p_email:b.email.trim(),p_recipient:b.recipient.trim(),p_account:account,p_iban:iban,p_contact:contact,p_delivery:delivery.method})})).json();
 }else{
 const d=db();
 try{
 d.exec('BEGIN IMMEDIATE');
 d.exec('CREATE TABLE IF NOT EXISTS checkout_keys (id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, order_id TEXT NOT NULL); CREATE TABLE IF NOT EXISTS payment_numbers (number INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT UNIQUE NOT NULL);');
 const old=d.prepare('SELECT * FROM checkout_keys WHERE id=?').get(b.requestId);
 if(old){
 if(old.fingerprint!==fingerprint){d.exec('ROLLBACK');return json({error:'Tato objednávka již byla odeslána. Obnov formulář.'},409);}
 saved=JSON.parse(String(d.prepare('SELECT data FROM records WHERE id=?').get(old.order_id!)!.data));
 }else{
 const lines=[];
 for(const item of items){
 const row=d.prepare('SELECT data FROM records WHERE id=? AND kind=?').get(item.productId,'product');
 if(!row){d.exec('ROLLBACK');return json({error:'Produkt není dostupný.'},404);}
 const p=JSON.parse(String(row.data));
 if(!p.published||p.kind!=='voucher'||p.price<=0){d.exec('ROLLBACK');return json({error:'Tento produkt nyní nelze objednat online.'},400);}
 lines.push({productId:p.id,productName:p.name,quantity:item.quantity,unitPrice:p.price,total:Math.round(p.price*100)*item.quantity/100});
 }
 const subtotal=lines.reduce((s,p)=>s+Math.round(p.total*100),0)/100;
 const total=subtotal+delivery.price;
 if(total>10000000){d.exec('ROLLBACK');return json({error:'Příliš vysoká částka.'},400);}
 const id=randomUUID();d.prepare('INSERT INTO payment_numbers (order_id) VALUES (?)').run(id);
 const vs=String(1000000000+Number(d.prepare('SELECT number FROM payment_numbers WHERE order_id=?').get(id)!.number));
 if(vs.length>10)throw Error('Číselná řada vyčerpána');
 saved={id,createdAt:new Date().toISOString(),name:b.name.trim(),email:b.email.trim(),recipient:b.recipient.trim(),status:'Čeká na platbu',note:'',items:lines,productId:lines[0].productId,productName:lines.map(p=>p.productName).join(" + "),quantity:lines.reduce((s,p)=>s+p.quantity,0),subtotal,delivery,total,variableSymbol:vs,paymentAccount:account,paymentIban:iban,source:'butik',contact,requestFingerprint:fingerprint};
 d.prepare('INSERT INTO records VALUES (?,?,?)').run(id,'order',JSON.stringify(saved));
 d.prepare('INSERT INTO checkout_keys VALUES (?,?,?)').run(b.requestId,fingerprint,id);
 }
 d.exec('COMMIT');
 }catch(e){try{d.exec('ROLLBACK');}catch{}throw e;}finally{d.close();}
 }
 const confirmation=saved.source==='butik'?await sendConfirmation(saved):'pending';
 const payable=saved.status==='Čeká na platbu';
 const payload=payable?paymentPayload(saved.total,saved.variableSymbol):null;
 return json({confirmation,id:saved.id,variableSymbol:saved.variableSymbol,total:saved.total,subtotal:saved.subtotal,delivery:saved.delivery,account:saved.paymentAccount,iban:saved.paymentIban,status:saved.status,productName:saved.productName,quantity:saved.quantity,qr:payload?await QRCode.toDataURL(payload,{errorCorrectionLevel:'M',margin:4,width:400}):null});
 }catch(e){if(e instanceof Error && e.message==='REQUEST_CONFLICT')return json({error:'Tato objednávka již byla odeslána s jinými údaji.'},409);return json({error:'Objednávku se nepodařilo dokončit. Zkus odeslat stejný formulář znovu. Na Vercelu musí být připojena trvalá databáze.'},503);}
}
