const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const {mkdtempSync,rmSync,readFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const assert=require('node:assert/strict');
const key=randomBytes(32).toString('hex'),dir=mkdtempSync(tmpdir()+'/ccl-test-'),base='http://127.0.0.1:3114';
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3114'],{env:{...process.env,CCL_ADMIN_KEY:key,CCL_DATA_DIR:dir,RESEND_API_KEY:'',SUPABASE_SECRET_KEY:''},stdio:'ignore'});
async function api(body,auth=true,origin=base){return fetch(base+'/api/admin',{method:body?'POST':'GET',headers:{...(auth?{Authorization:'Bearer '+key}:{}),Origin:origin,...(body instanceof FormData?{}:{'Content-Type':'application/json'})},body:body?(body instanceof FormData?body:JSON.stringify(body)):undefined});}
(async()=>{try{
for(let i=0;i<50;i++){try{await fetch(base+'/admin');break;}catch{await new Promise(r=>setTimeout(r,100));}}
assert.equal((await api(null,false)).status,401);
const initial=await(await api()).json();assert.equal(initial.products.length,3);
const p={...initial.products[0],id:'test-product',name:'Test produkt',price:123,published:true};
assert.equal((await api({action:'product',product:p},true,'https://evil.example')).status,403);
assert.equal((await api({action:'product',product:{...p,price:-1}})).status,400);
assert.equal((await api({action:'product',product:p})).status,200);
assert.equal((await api({action:'order',order:{name:'Test',email:'test@example.com',status:'Čeká na platbu',note:'',productId:p.id,quantity:2}})).status,200);
await api({action:'product',product:{...p,price:999}});
const data=await(await api()).json();assert.equal(data.orders[0].total,246);
const form=new FormData();form.set('file',new Blob([readFileSync('public/butik/zakladni-servis.png')],{type:'image/png'}),'voucher.png');
const upload=await api(form);assert.equal(upload.status,200);const {image}=await upload.json();assert.equal((await fetch(base+image)).status,200);
assert.ok((await(await fetch(base+'/ccl-butik')).text()).includes('Test produkt'));
const checkoutBody={deliveryMethod:'pdf',contact:{phone:'+420777111222',street:'Testovací 1',city:'Praha',postalCode:'110 00',country:'Česká republika',company:'',companyId:'',vatId:''},productId:p.id,quantity:2,name:'QR test',email:'qr@example.com',recipient:'Test',requestId:require('node:crypto').randomUUID()};
await api({action:'product',product:{...p,kind:'voucher',price:1090}});
async function checkout(body){return fetch(base+'/api/checkout',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(body)});}
assert.equal((await checkout({...checkoutBody,contact:{...checkoutBody.contact,street:''}})).status,400);
const response=await checkout({...checkoutBody,total:1});assert.equal(response.status,200);const payment=await response.json();assert.equal(payment.confirmation,'pending');assert.equal(payment.total,2180);assert.equal(payment.account,'231128618/0300');assert.match(payment.variableSymbol,/^[0-9]{10}$/);assert.ok(payment.qr.startsWith('data:image/png;base64,'));
const rearranged=payment.iban.slice(4)+'1235'+payment.iban.slice(2,4);assert.equal(BigInt(rearranged)%97n,1n);assert.equal(payment.iban.slice(4),'03000000000231128618');
const png=require('pngjs').PNG.sync.read(Buffer.from(payment.qr.split(',')[1],'base64'));const decoded=require('jsqr')(new Uint8ClampedArray(png.data),png.width,png.height);assert.ok(decoded);assert.equal(decoded.data,`SPD*1.0*ACC:${payment.iban}*AM:2180.00*CC:CZK*X-VS:${payment.variableSymbol}*MSG:CCL BUTIK ${payment.variableSymbol}`);
const repeated=await(await checkout(checkoutBody)).json();assert.equal(repeated.id,payment.id);assert.equal(repeated.variableSymbol,payment.variableSymbol);
assert.equal((await checkout({...checkoutBody,quantity:3})).status,409);
const next=await(await checkout({...checkoutBody,requestId:require('node:crypto').randomUUID()})).json();assert.notEqual(next.variableSymbol,payment.variableSymbol);
const after=await(await api()).json();const saved=after.orders.find(o=>o.id===payment.id);assert.equal(saved.variableSymbol,payment.variableSymbol);assert.equal(saved.status,'Čeká na platbu');assert.equal(saved.contact.street,'Testovací 1');
const cartBody={...checkoutBody,requestId:require('node:crypto').randomUUID(),items:[{productId:p.id,quantity:2},{productId:'kompletni-servis',quantity:1}]};
const cartResponse=await checkout(cartBody);assert.equal(cartResponse.status,200);const cartPayment=await cartResponse.json();assert.equal(cartPayment.total,5080);const cartData=await(await api()).json();assert.equal(cartData.orders.find(o=>o.id===cartPayment.id).items.length,2);
assert.equal((await checkout({...cartBody,requestId:require('node:crypto').randomUUID(),items:[]})).status,400);
assert.equal((await checkout({...cartBody,requestId:require('node:crypto').randomUUID(),items:[{productId:p.id,quantity:1},{productId:p.id,quantity:2}]})).status,400);
for(const method of ['pdf','ccl','chodov','zasilkovna']){
 const body={...cartBody,deliveryMethod:method,shippingPrice:0,requestId:require('node:crypto').randomUUID()};
 const r=await checkout(body);assert.equal(r.status,200);const pay=await r.json();
 assert.equal(pay.subtotal,5080);assert.equal(pay.delivery.method,method);assert.equal(pay.delivery.price,method==='zasilkovna'?65:0);assert.equal(pay.total,method==='zasilkovna'?5145:5080);
 const qr=require('pngjs').PNG.sync.read(Buffer.from(pay.qr.split(',')[1],'base64'));assert.ok(require('jsqr')(new Uint8ClampedArray(qr.data),qr.width,qr.height).data.includes('*AM:'+pay.total.toFixed(2)+'*'));
 assert.equal((await(await checkout(body)).json()).total,pay.total);
 assert.equal((await checkout({...body,deliveryMethod:method==='pdf'?'ccl':'pdf'})).status,409);
 const order=(await(await api()).json()).orders.find(o=>o.id===pay.id);assert.deepEqual(order.delivery,pay.delivery);
 await api({action:'order',order:{...order,status:'Zaplaceno',note:'Delivery persistence test'}});
 assert.deepEqual((await(await api()).json()).orders.find(o=>o.id===pay.id).delivery,pay.delivery);
}
assert.equal((await checkout({...checkoutBody,deliveryMethod:'invalid'})).status,400);
assert.equal((await checkout({...checkoutBody,deliveryMethod:undefined})).status,400);
console.log('PASS: all delivery methods, server shipping fee, QR totals, retry, validation and admin persistence');
console.log('PASS: multi-item cart, total, item snapshots, empty/duplicate rejection');
console.log('PASS: checkout, server prices, IBAN checksum/account, QR image, idempotency, unique VS, admin persistence');
console.log('PASS: auth, origin, validation, product save, order snapshot, image upload, storefront integration');
}finally{child.kill();setTimeout(()=>rmSync(dir,{recursive:true,force:true}),500);}})().catch(e=>{console.error(e);process.exitCode=1;});
