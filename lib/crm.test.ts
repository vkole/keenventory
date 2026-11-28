import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {TestRequest,setupTestOwner} from './authTestSupport';

test('CRM leads persist and backend permissions are enforced',async()=>{
 const folder=mkdtempSync(path.join(tmpdir(),'keen-crm-'));process.env.KEENVENTORY_DATA_DIR=folder;const {db}=await import('./db');await setupTestOwner();
 try{const route=await import('../app/api/crm/route');const req=(body:unknown)=>new TestRequest('http://localhost/api/crm',{method:'POST',body:JSON.stringify(body)});
 assert.equal((await route.POST(req({company:'Example shop',contact:'Alex',email:'alex@example.com'}))).status,200);
 assert.equal((await (await route.GET(new TestRequest('http://localhost/api/crm'))).json()).leads[0].company,'Example shop');
 const wholesale=await import('../app/api/wholesale/route');assert.equal((await wholesale.POST(req({company:'Wholesale shop',email:'buyer@example.com'}))).status,200);assert.equal((await wholesale.POST(req({company:'Duplicate',email:'BUYER@example.com'}))).status,400);assert.equal((await (await wholesale.GET(new TestRequest('http://localhost/api/wholesale'))).json()).leads.length,1);assert.equal((await (await route.GET(new TestRequest('http://localhost/api/crm'))).json()).leads.length,2);
 assert.equal((await route.POST(req({company:''}))).status,400);
 db.prepare("UPDATE organization_memberships SET role='View Only',permissions='{}' WHERE role='Owner'").run();
 assert.equal((await route.GET(new TestRequest('http://localhost/api/crm'))).status,403);assert.equal((await route.POST(req({company:'Forbidden'}))).status,403);
 assert.equal((await wholesale.GET(new TestRequest('http://localhost/api/wholesale'))).status,403);assert.equal((await wholesale.POST(req({company:'Forbidden'}))).status,403);
 }finally{db.close();delete process.env.KEENVENTORY_DATA_DIR;rmSync(folder,{recursive:true,force:true});}
});
