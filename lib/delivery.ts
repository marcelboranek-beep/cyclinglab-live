export const deliveryOptions = [
 {id:'pdf',label:'Chci zaslat v PDF',price:0,description:'Poukázku po zaplacení zašleme na uvedený e-mail.'},
 {id:'ccl',label:'Vyzvednu tištěnou v CCL',price:0,description:'Osobní převzetí v CCL po domluvě.'},
 {id:'chodov',label:'Vyzvednu tištěnou na Chodově (V Parku 4)',price:0,description:'Osobní převzetí na adrese V Parku 4 po domluvě.'},
 {id:'zasilkovna',label:'Chci zaslat tištěnou na adresu (Zásilkovna)',price:65,description:'Zásilku odešleme na kontaktní adresu uvedenou v objednávce.'},
] as const;
export type DeliveryMethod = typeof deliveryOptions[number]['id'];
export type Delivery = {method:DeliveryMethod;label:string;price:number};
export function getDelivery(value:unknown):Delivery {
 const option=deliveryOptions.find(o=>o.id===value);
 if(!option)throw Error('Vyber způsob převzetí poukázky.');
 return {method:option.id,label:option.label,price:option.price};
}
