const fs=require('node:fs'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
fs.mkdirSync('.ccl-data',{recursive:true});
const file='.ccl-data/admin-key';
if(!fs.existsSync(file))fs.writeFileSync(file,crypto.randomBytes(32).toString('hex'),{mode:0o600});
const key=fs.readFileSync(file,'utf8').trim();
console.log('Administrace: http://127.0.0.1:3100/admin\nPřístupový klíč najdeš v souboru .ccl-data/admin-key (nesdílej ho).');
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3100'],{env:{...process.env,CCL_ADMIN_KEY:key},stdio:'inherit'});
process.on('SIGINT',()=>child.kill('SIGINT'));child.on('exit',code=>process.exit(code||0));
