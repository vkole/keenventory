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
  if(!row.recorded_unit || !item.unit){issues.push({type:'material',id:item.id,name:item.name,recorded:item.stock_quantity,expected:null,reason:'Ledger unit is unknown'});continue;}
  try {
   const normalized=normalizeMaterialHistory(db,[row],materials,['balance'])[0];
   if(!new Decimal(item.stock_quantity).eq(normalized.balance))issues.push({type:'material',id:item.id,name:item.name,recorded:item.stock_quantity,expected:normalized.balance,reason:'Latest ledger balance differs'});
  } catch {issues.push({type:'material',id:item.id,name:item.name,recorded:item.stock_quantity,expected:null,reason:'Ledger unit cannot be converted'});}
 }
 const products=db.prepare('SELECT id,name,stock_quantity FROM products WHERE organization_id=1').all() as Item[];
 const locations=db.prepare('SELECT quantity FROM product_locations WHERE product_id=?');
 for(const item of products){
  const rows=locations.all(item.id) as {quantity:number}[];
  if(!rows.length){issues.push({type:'product',id:item.id,name:item.name,recorded:item.stock_quantity,expected:null,reason:'No location balance'});continue;}
  const sum=rows.reduce((n,row)=>n.plus(row.quantity),new Decimal(0));
  if(!sum.eq(item.stock_quantity))issues.push({type:'product',id:item.id,name:item.name,recorded:item.stock_quantity,expected:sum.toNumber(),reason:'Location total differs'});
 }
 return issues;
}
