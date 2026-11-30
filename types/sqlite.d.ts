declare module 'node:sqlite' {
 type Value = string | number | bigint | null | Uint8Array;
 export class DatabaseSync {
 constructor(path:string);
 exec(sql:string):void;
 close():void;
 prepare(sql:string): {run(...values:Value[]):unknown;get(...values:Value[]):Record<string,Value>|undefined;all(...values:Value[]):Record<string,Value>[]};
 }
}
