import { Resend, type CreateEmailOptions } from 'resend';
import QRCode from 'qrcode';
import { cloudEnabled, cloudRequest } from './cloud-store';
import { db } from './admin-store';
import { paymentPayload } from './payment';
import type { CustomerContact } from './customer';
import type { Delivery } from './delivery';

export type ConfirmableOrder = {
 id:string;name:string;email:string;variableSymbol:string;total:number;subtotal?:number;
 paymentAccount:string;paymentIban:string;delivery?:Delivery;contact:CustomerContact;
 items:{productName:string;quantity:number;unitPrice:number;total:number}[];
 status:string;source?:string;
};
type Entry={order_id:string;payload:CreateEmailOptions;attempted_at:string;sent_id:string|null;sent_at:string|null};
const owner='info@customcyclinglab.com';
const money=(n:number)=>new Intl.NumberFormat('cs-CZ',{style:'currency',currency:'CZK'}).format(n);

export async function confirmationMessage(o:ConfirmableOrder):Promise<CreateEmailOptions>{
 const c=o.contact;
 const address=[c.company,c.companyId&&`IČO: ${c.companyId}`,c.vatId&&`DIČ: ${c.vatId}`,c.street,`${c.postalCode} ${c.city}`,c.country].filter(Boolean).join('\n');
 const lines=o.items.map(i=>`${i.quantity} × ${i.productName} — ${money(i.unitPrice)} / ks, celkem ${money(i.total)}`).join('\n');
 const text=`Děkujeme za objednávku v CCL Butiku.\n\nObjednávka: ${o.variableSymbol}\nZákazník: ${o.name}\nE-mail: ${o.email}\nTelefon: ${c.phone}\n\n${lines}\n\nPoukázky: ${money(o.subtotal??o.total)}\nDoprava: ${money(o.delivery?.price??0)}\nCelkem k úhradě: ${money(o.total)}\n\nPřevzetí: ${o.delivery?.label??'Dle domluvy'}\n${o.delivery?.method==='zasilkovna'?'Doručovací a kontaktní adresa':'Kontaktní a fakturační adresa'}:\n${address}\n\nPlatba převodem\nÚčet: ${o.paymentAccount}\nIBAN: ${o.paymentIban}\nVariabilní symbol: ${o.variableSymbol}\nČástka: ${money(o.total)}\nQR kód pro platbu najdete v příloze.\n\nTento e-mail potvrzuje přijetí objednávky, nikoli zaplacení. Pokud jste již zaplatili, další platbu neposílejte. Převod kontrolujeme ručně.\n\n${o.delivery?.method==='pdf'?'Poukázku v PDF vám odešleme společně s fakturou na tento e-mail nejpozději následující pracovní den po připsání platby na náš účet.':o.delivery?.method==='zasilkovna'?'Tištěnou poukázku odešleme společně s fakturou Zásilkovnou na uvedenou adresu nejpozději následující pracovní den po připsání platby na náš účet. Fakturu vám zašleme také e-mailem. Jde o termín odeslání, nikoli doručení.':'Poukázku společně s fakturou připravíme k osobnímu převzetí nejpozději následující pracovní den po připsání platby na náš účet. Fakturu vám zašleme také e-mailem a termín převzetí s vámi domluvíme.'} Nejsme plátci DPH.\n\nPoukázka hoří? Máte za pár hodin oslavu nebo jsou Vánoce za dveřmi? Volejte +420 777 732 309 a domluvíme se na nejrychlejším možném vyřízení.\n\nDotazy nebo změny? Odpovězte na tento e-mail nebo zavolejte +420 777 732 309.\n\nCustom Cycling Lab\nMarcel Bořánek\nPodlešín 161/1, 273 25 Podlešín\nhttps://www.customcyclinglab.com/ccl-butik\nČíslo záznamu: ${o.id}`;
 const qr=await QRCode.toDataURL(paymentPayload(o.total,o.variableSymbol),{errorCorrectionLevel:'M',margin:4,width:400});
 return {from:`CCL Butik <${owner}>`,to:o.email,...(o.email.toLowerCase()!==owner?{bcc:owner}:{}),replyTo:owner,subject:`CCL Butik – potvrzení objednávky ${o.variableSymbol}`,text,attachments:[{filename:`CCL-QR-platba-${o.variableSymbol}.png`,content:qr.split(',')[1]}]};
}
function localDb(){const d=db();d.exec('CREATE TABLE IF NOT EXISTS confirmations (order_id TEXT PRIMARY KEY,payload TEXT NOT NULL,attempted_at TEXT NOT NULL,sent_id TEXT,sent_at TEXT)');return d;}
async function prepare(o:ConfirmableOrder):Promise<Entry>{
 // Persist an immutable message before the first provider call: retries use exactly the same content.
 const payload=await confirmationMessage(o);
 if(cloudEnabled()){
  await cloudRequest('/rest/v1/ccl_confirmations?on_conflict=order_id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates'},body:JSON.stringify({order_id:o.id,payload})});
  const rows=await(await cloudRequest('/rest/v1/ccl_confirmations?order_id=eq.'+encodeURIComponent(o.id)+'&select=*')).json();
  if(!rows[0])throw Error('Missing confirmation');return rows[0];
 }
 const d=localDb();try{d.prepare('INSERT OR IGNORE INTO confirmations(order_id,payload,attempted_at) VALUES (?,?,?)').run(o.id,JSON.stringify(payload),new Date().toISOString());const row=d.prepare('SELECT * FROM confirmations WHERE order_id=?').get(o.id)!;return {...row,payload:JSON.parse(String(row.payload))} as Entry;}finally{d.close();}
}
async function markSent(id:string,providerId:string){
 const sent_at=new Date().toISOString();
 if(cloudEnabled()){await cloudRequest('/rest/v1/ccl_confirmations?order_id=eq.'+encodeURIComponent(id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({sent_id:providerId,sent_at})});return;}
 const d=localDb();try{d.prepare('UPDATE confirmations SET sent_id=?,sent_at=? WHERE order_id=?').run(providerId,sent_at,id);}finally{d.close();}
}
export async function confirmationStatuses():Promise<Record<string,string>>{
 let rows;
 if(cloudEnabled())rows=await(await cloudRequest('/rest/v1/ccl_confirmations?select=order_id,sent_id,attempted_at')).json();
 else{const d=localDb();try{rows=d.prepare('SELECT order_id,sent_id,attempted_at FROM confirmations').all();}finally{d.close();}}
 return Object.fromEntries(rows.map((r:Entry)=>[r.order_id,r.sent_id?'sent':Date.now()-Date.parse(r.attempted_at)>23*60*60*1000?'review':'pending']));
}
export async function sendConfirmation(o:ConfirmableOrder):Promise<'sent'|'pending'|'review'>{
 try{
  if(!process.env.RESEND_API_KEY)return 'pending';
  const entry=await prepare(o);
  if(entry.sent_id)return 'sent';
  // Resend deduplicates for 24 hours. Never blindly replay an uncertain send outside that window.
  if(Date.now()-Date.parse(entry.attempted_at)>23*60*60*1000)return 'review';
  const {data,error}=await new Resend(process.env.RESEND_API_KEY).emails.send(entry.payload,{idempotencyKey:`ccl-confirmation-${o.id}`});
  if(error||!data?.id)return 'pending';
  await markSent(o.id,data.id);return 'sent';
 }catch{return 'pending';}
}
