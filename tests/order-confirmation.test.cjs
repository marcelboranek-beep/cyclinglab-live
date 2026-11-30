const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
function setup(send,configured=true){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ccl-email-'));const calls=[];const cache={};
 const env={...process.env,VERCEL:'',SUPABASE_SECRET_KEY:'',CCL_DATA_DIR:dir,RESEND_API_KEY:configured?'test-only':''};
 function load(file){file=path.resolve(file);if(cache[file])return cache[file].exports;const mod={exports:{}};cache[file]=mod;
 const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 vm.runInNewContext(source,{exports:mod.exports,module:mod,Buffer,Date,Intl,process:{env,cwd:process.cwd},require(name){
  if(name==='resend')return {Resend:class{emails={send:async(...args)=>{calls.push(args);return send(...args);}}}};
  if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name+'.ts'));
  return require(name);
 }});return mod.exports;
 }
 const api=load('lib/order-confirmation.ts');const database=()=>load('lib/admin-store.ts').db();
 return {api,calls,database,close:()=>fs.rmSync(dir,{recursive:true,force:true})};
}
const order=()=>({id:'00000000-0000-4000-8000-000000000001',name:'Test <script>',email:'customer@example.com',variableSymbol:'1000000123',total:1155,subtotal:1090,paymentAccount:'231128618/0300',paymentIban:'CZ5103000000000231128618',delivery:{method:'zasilkovna',label:'Zásilkovna na adresu',price:65},contact:{phone:'+420777111222',street:'Testovací 1',city:'Praha',postalCode:'11000',country:'Česká republika',company:'',companyId:'',vatId:''},items:[{productName:'Základní servis',quantity:1,unitPrice:1090,total:1090}],status:'Čeká na platbu',source:'butik'});
test('Confirmation has correct recipients, shipping total, payment details and decodable QR attachment',async()=>{
 const s=setup(()=>({data:{id:'email-1'},error:null}));try{
 assert.equal(await s.api.sendConfirmation(order()),'sent');const [m,opts]=s.calls[0];
 assert.equal(m.to,'customer@example.com');assert.equal(m.bcc,'info@customcyclinglab.com');assert.equal(m.replyTo,'info@customcyclinglab.com');assert.match(m.subject,/1000000123/);assert.match(m.text,/231128618\/0300/);assert.match(m.text,/Zásilkovna/);assert.match(m.text,/65/);assert.match(m.text,/nikoli zaplacení/);assert.equal(m.html,undefined);
 const png=require('pngjs').PNG.sync.read(Buffer.from(m.attachments[0].content,'base64'));const qr=require('jsqr')(new Uint8ClampedArray(png.data),png.width,png.height);assert.match(qr.data,/AM:1155.00\*CC:CZK\*X-VS:1000000123/);
 assert.equal(opts.idempotencyKey,'ccl-confirmation-'+order().id);
 assert.equal(await s.api.sendConfirmation(order()),'sent');assert.equal(s.calls.length,1);assert.equal((await s.api.confirmationStatuses())[order().id],'sent');
 }finally{s.close();}
});
test('Provider failure stays pending and retries use original immutable message',async()=>{
 let fail=true;const s=setup(()=>fail?{error:{message:'unavailable'}}:{data:{id:'email-2'}});try{
 assert.equal(await s.api.sendConfirmation(order()),'pending');fail=false;
 assert.equal(await s.api.sendConfirmation({...order(),name:'Changed',email:'changed@example.com',total:1}),'sent');
 assert.deepEqual(s.calls[0],s.calls[1]);
 }finally{s.close();}
});
test('Unknown sends are not replayed after provider deduplication window',async()=>{
 const s=setup(()=>{throw Error('Network timeout');});try{
 assert.equal(await s.api.sendConfirmation(order()),'pending');const d=s.database();d.prepare('UPDATE confirmations SET attempted_at=?').run('2020-01-01T00:00:00Z');d.close();
 assert.equal(await s.api.sendConfirmation(order()),'review');assert.equal(s.calls.length,1);
 }finally{s.close();}
});
test('Missing configuration never contacts provider; owner customer gets one copy',async()=>{
 const s=setup(()=>assert.fail('No send'),false);try{assert.equal(await s.api.sendConfirmation(order()),'pending');assert.equal(s.calls.length,0);const m=await s.api.confirmationMessage({...order(),email:'info@customcyclinglab.com'});assert.equal(m.bcc,undefined);}finally{s.close();}
});
