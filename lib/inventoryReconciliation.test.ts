import test from 'node:test';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {reconcileInventory} from './inventoryReconciliation';

test('reconciliation reports discrepancies without changing balances',()=>{
 const db=new Database(':memory:');
 try{
  db.exec(`CREATE TABLE materials(id INTEGER,name TEXT,stock_quantity REAL,unit TEXT,organization_id INTEGER);
  CREATE TABLE products(id INTEGER,name TEXT,stock_quantity REAL,organization_id INTEGER);
  CREATE TABLE product_locations(product_id INTEGER,quantity REAL);
  CREATE TABLE inventory_ledger(id INTEGER,material_id INTEGER,balance REAL,recorded_unit TEXT);
  INSERT INTO materials VALUES(1,'Wax',10,'oz',1),(2,'Unrecorded',3,'oz',1);
  INSERT INTO inventory_ledger VALUES(1,1,9,'oz');
  INSERT INTO products VALUES(1,'Candle',5,1);
  INSERT INTO product_locations VALUES(1,2),(1,2);`);
  const issues=reconcileInventory(db);
  assert.deepEqual(issues.map(x=>x.reason),['Latest ledger balance differs','No ledger history','Location total differs']);
  assert.deepEqual(issues.map(x=>x.expected),[9,null,4]);
  assert.equal((db.prepare('SELECT stock_quantity FROM materials WHERE id=1').get() as {stock_quantity:number}).stock_quantity,10);
 }finally{db.close();}
});

test('reconciliation converts known units and flags unknown or incompatible history',()=>{
 const db=new Database(':memory:');
 try{
  db.exec(`CREATE TABLE materials(id INTEGER,name TEXT,stock_quantity REAL,unit TEXT,organization_id INTEGER);
  CREATE TABLE products(id INTEGER,name TEXT,stock_quantity REAL,organization_id INTEGER);
  CREATE TABLE product_locations(product_id INTEGER,quantity REAL);
  CREATE TABLE inventory_ledger(id INTEGER,material_id INTEGER,balance REAL,recorded_unit TEXT);
  CREATE TABLE material_unit_conversions(material_id INTEGER,from_unit TEXT,to_unit TEXT,factor TEXT,created_at TEXT);
  INSERT INTO materials VALUES(1,'Wax',80,'oz',1),(2,'Legacy',3,'oz',1),(3,'Unknown conversion',1,'oz',1);
  INSERT INTO inventory_ledger VALUES(1,1,5,'lb'),(2,2,3,NULL),(3,3,1,'ml');`);
  const issues=reconcileInventory(db);
  assert.deepEqual(issues.map(x=>[x.id,x.reason]),[[2,'Ledger unit is unknown'],[3,'Ledger unit cannot be converted']]);
 }finally{db.close();}
});

test('reconciliation detects a broken material movement chain even when the final balance matches',()=>{
 const db=new Database(':memory:');
 try{
  db.exec(`CREATE TABLE materials(id INTEGER,name TEXT,stock_quantity REAL,unit TEXT,organization_id INTEGER);
  CREATE TABLE products(id INTEGER,name TEXT,stock_quantity REAL,organization_id INTEGER);
  CREATE TABLE product_locations(product_id INTEGER,quantity REAL);
  CREATE TABLE inventory_ledger(id INTEGER,material_id INTEGER,balance REAL,delta REAL,recorded_unit TEXT);
  INSERT INTO materials VALUES(1,'Wax',8,'oz',1);
  INSERT INTO inventory_ledger VALUES(1,1,10,10,'oz'),(2,1,8,-1,'oz');`);
  const issues=reconcileInventory(db);
  assert.equal(issues.length,1);assert.equal(issues[0].expected,9);assert.match(issues[0].reason,/movement 2/);
 }finally{db.close();}
});
