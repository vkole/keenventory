import type Database from 'better-sqlite3';
import Decimal from 'decimal.js';
import { normalizeMaterialHistory } from './unitHistory';

type Item = { id:number; name:string; stock_quantity:number; unit?:string };
type Issue = { type:string; id:number; name:string; recorded:number; expected:number|null; reason:string };

// This diagnostic never repairs balances or invents missing historical movements.
export function reconcileInventory(db:Database.Database):Issue[] {
 const issues:Issue[]=[];
 const materials=db.prepare('SELECT id,name,stock_quantity,unit FROM materials WHERE organization_id=1').all() as Item[];
 const latest=db.prepare('SELECT * FROM inventory_ledger WHERE material_id=? ORDER BY id DESC LIMIT 1');
 for(const item of materials){
  const row=latest.get(item.id) as Record<string,any>|undefined;
  if(!row){if(!new Decimal(item.stock_quantity).isZero())issues.push({type:'material',id:item.id,name:item.name,recorded:item.stock_quantity,expected:null,reason:'No ledger history'});continue;}
  if(!row.recorded_unit || !item.unit)issues.push({type:'material',id:item.id,name:item.name,recorded:item.stock_quantity,expected:null,reason:'Ledger unit is unknown'});
  else try {
   const normalized=normalizeMaterialHistory(db,[row],materials,['balance'])[0];
   if(!new Decimal(item.stock_quantity).eq(normalized.balance))issues.push({type:'material',id:item.id,name:item.name,recorded:item.stock_quantity,expected:normalized.balance,reason:'Latest ledger balance differs'});
  } catch {issues.push({type:'material',id:item.id,name:item.name,recorded:item.stock_quantity,expected:null,reason:'Ledger unit cannot be converted'});}
  const history=db.prepare('SELECT * FROM inventory_ledger WHERE material_id=? ORDER BY id').all(item.id) as Record<string,any>[];
  for(let i=1;i<history.length;i++){
   const before=history[i-1],current=history[i];
   if(!before.recorded_unit || !current.recorded_unit || !item.unit){issues.push({type:'material',id:item.id,name:item.name,recorded:current.balance,expected:null,reason:`Ledger movement ${current.id} has unknown units`});continue;}
   try {
    const [a,b]=normalizeMaterialHistory(db,[before,current],materials,['balance','delta']);
    const calculated=new Decimal(a.balance).plus(b.delta);
    if(calculated.minus(b.balance).abs().gt('0.000001'))issues.push({type:'material',id:item.id,name:item.name,recorded:b.balance,expected:calculated.toNumber(),reason:`Ledger movement ${current.id} does not follow previous balance`});
   } catch {issues.push({type:'material',id:item.id,name:item.name,recorded:current.balance,expected:null,reason:`Ledger movement ${current.id} has incompatible units`});}
  }
 }
 const products=db.prepare('SELECT id,name,stock_quantity FROM products WHERE organization_id=1').all() as Item[];
 const locations=db.prepare('SELECT location,quantity FROM product_locations WHERE product_id=?');
 for(const item of products){
  const rows=locations.all(item.id) as {location:string;quantity:number}[];
  if(!rows.length)issues.push({type:'product',id:item.id,name:item.name,recorded:item.stock_quantity,expected:null,reason:'No location balance'});
  const sum=rows.reduce((n,row)=>n.plus(row.quantity),new Decimal(0));
  if(!sum.eq(item.stock_quantity))issues.push({type:'product',id:item.id,name:item.name,recorded:item.stock_quantity,expected:sum.toNumber(),reason:'Location total differs'});
  for(const location of rows){
   const history=db.prepare('SELECT id,delta,balance FROM inventory_ledger WHERE product_id=? AND location=? ORDER BY id').all(item.id,location.location) as {id:number;delta:number;balance:number}[];
   if(!history.length){if(!new Decimal(location.quantity).isZero())issues.push({type:'product',id:item.id,name:item.name,recorded:location.quantity,expected:null,reason:`No ledger history at ${location.location}`});continue;}
   const last=history[history.length-1];
   if(!new Decimal(last.balance).eq(location.quantity))issues.push({type:'product',id:item.id,name:item.name,recorded:location.quantity,expected:last.balance,reason:`Latest ledger balance differs at ${location.location}`});
   for(let i=1;i<history.length;i++){
    const expected=new Decimal(history[i-1].balance).plus(history[i].delta);
    if(expected.minus(history[i].balance).abs().gt('0.000001'))issues.push({type:'product',id:item.id,name:item.name,recorded:history[i].balance,expected:expected.toNumber(),reason:`Ledger movement ${history[i].id} does not follow previous balance at ${location.location}`});
   }
  }
  const missing=db.prepare(`SELECT l.location,l.balance FROM inventory_ledger l
   WHERE l.product_id=? AND l.id=(SELECT MAX(last.id) FROM inventory_ledger last WHERE last.product_id=l.product_id AND last.location=l.location)
   AND NOT EXISTS(SELECT 1 FROM product_locations p WHERE p.product_id=l.product_id AND p.location=l.location)`).all(item.id) as {location:string;balance:number}[];
  for(const location of missing)if(!new Decimal(location.balance).isZero())issues.push({type:'product',id:item.id,name:item.name,recorded:0,expected:location.balance,reason:`Ledger location ${location.location} has no current balance`});
 }
 return issues;
}
