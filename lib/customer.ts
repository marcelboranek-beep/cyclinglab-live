export type CustomerContact={phone:string;street:string;city:string;postalCode:string;country:string;company:string;companyId:string;vatId:string};
export function customerContact(value:unknown):CustomerContact {
 if(!value||typeof value!=='object')throw Error('Vyplň kontaktní a fakturační údaje.');
 const b=value as Record<string,unknown>;const result={} as CustomerContact;
 for(const [key,max] of Object.entries({phone:40,street:200,city:100,postalCode:20,country:80,company:150,companyId:30,vatId:30})){
  const v=b[key];if(typeof v!=='string'||v.length>max)throw Error('Zkontroluj kontaktní a fakturační údaje.');
  result[key as keyof CustomerContact]=v.trim();
 }
 if(!/^[+\d\s()\-]{7,40}$/.test(result.phone)||result.phone.replace(/\D/g,'').length<7||!result.street||!result.city||!result.postalCode||!result.country)throw Error('Vyplň telefon, ulici a číslo domu, město, PSČ a zemi.');
 return result;
}
