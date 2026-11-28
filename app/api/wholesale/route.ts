import { db } from '@/lib/db';
import { featureApi } from '@/lib/featureApi';
import { z } from 'zod';

const inquiry = z.object({
  company: z.string().trim().min(1).max(200),
  contact: z.string().trim().max(200).default(''),
  email: z.union([z.literal(''), z.email()]).default(''),
  phone: z.string().trim().max(100).default(''),
  notes: z.string().trim().max(10000).default(''),
  status: z.enum(['New','Contacted','Qualified','Sample Sent','Quotation','Won','Lost','Do Not Contact']).optional(),
  priority: z.enum(['Low','Normal','High','Urgent']).optional(),
  follow_up_at: z.string().max(100).optional(),
  owner_id: z.string().optional(),
  estimated_value: z.coerce.number().min(0).optional(),
  territory: z.string().trim().max(200).optional(),
  business_type: z.string().trim().max(200).optional(),
});

const application = z.object({
  company: z.string().trim().min(1).max(200),
  contact: z.string().trim().max(200).default(''),
  email: z.union([z.literal(''), z.email()]).default(''),
  phone: z.string().trim().max(100).default(''),
  business_type: z.string().trim().max(200).default(''),
  website: z.string().trim().max(500).default(''),
  resale_number: z.string().trim().max(200).default(''),
  shipping_address: z.string().trim().max(2000).default(''),
  billing_address: z.string().trim().max(2000).default(''),
  requested_terms: z.string().trim().max(200).default(''),
  expected_monthly_volume: z.coerce.number().min(0).default(0),
  status: z.enum(['Submitted','Under Review','Approved','Rejected','On Hold']).optional(),
  notes: z.string().trim().max(10000).default(''),
});

const account = z.object({
  company: z.string().trim().min(1).max(200),
  contact: z.string().trim().max(200).default(''),
  email: z.union([z.literal(''), z.email()]).default(''),
  phone: z.string().trim().max(100).default(''),
  billing_address: z.string().trim().max(2000).default(''),
  shipping_address: z.string().trim().max(2000).default(''),
  payment_terms: z.string().trim().max(200).default('Net 30'),
  credit_limit: z.coerce.number().min(0).default(0),
  discount_percent: z.coerce.number().min(0).max(100).default(0),
  status: z.enum(['Active','On Hold','Closed']).optional(),
  lead_id: z.coerce.number().int().positive().optional(),
  application_id: z.coerce.number().int().positive().optional(),
  notes: z.string().trim().max(10000).default(''),
});

const line = z.object({
  product_id: z.coerce.number().int().positive().optional(),
  description: z.string().trim().min(1).max(500),
  quantity: z.coerce.number().positive(),
  unit_price: z.coerce.number().min(0),
});

const quotation = z.object({
  account_id: z.coerce.number().int().positive().optional(),
  lead_id: z.coerce.number().int().positive().optional(),
  customer_name: z.string().trim().min(1).max(200),
  discount_percent: z.coerce.number().min(0).max(100).default(0),
  tax: z.coerce.number().min(0).default(0),
  shipping: z.coerce.number().min(0).default(0),
  valid_until: z.string().max(100).optional(),
  status: z.enum(['Draft','Sent','Accepted','Declined','Expired']).optional(),
  notes: z.string().trim().max(10000).default(''),
  lines: z.array(line).min(1),
});

const wholesaleOrder = z.object({
  account_id: z.coerce.number().int().positive().optional(),
  quotation_id: z.coerce.number().int().positive().optional(),
  customer_name: z.string().trim().min(1).max(200),
  status: z.enum(['Draft','Confirmed','In Fulfillment','Shipped','Delivered','Cancelled','Returned']).optional(),
  discount_amount: z.coerce.number().min(0).default(0),
  tax: z.coerce.number().min(0).default(0),
  shipping: z.coerce.number().min(0).default(0),
  expected_ship_date: z.string().max(100).optional(),
  notes: z.string().trim().max(10000).default(''),
  lines: z.array(line).min(1),
});

const activity = z.object({
  lead_id: z.coerce.number().int().positive().optional(),
  account_id: z.coerce.number().int().positive().optional(),
  application_id: z.coerce.number().int().positive().optional(),
  activity_type: z.enum(['Call','Email','Meeting','Sample Delivery','Wholesale Follow-up','Check-in','Note']),
  subject: z.string().trim().min(1).max(300),
  description: z.string().trim().max(10000).default(''),
  due_at: z.string().max(100).optional(),
  status: z.enum(['Open','Completed','Cancelled']).optional(),
});

function nextNumber(prefix: string, table: string, column: string) {
  const row = db.prepare(`SELECT ${column} FROM ${table} ORDER BY id DESC LIMIT 1`).get() as Record<string,string>|undefined;
  const match = row?.[column]?.match(/(\d+)$/);
  return `${prefix}-${String((match ? Number(match[1]) : 0) + 1).padStart(5,'0')}`;
}

export const GET = featureApi('wholesale','view',async(request,user)=>{
  const url = new URL(request.url);
  const entity = url.searchParams.get('entity') || 'leads';
  const org = user.organization_id;
  if (entity === 'dashboard') {
    return Response.json({
      inquiries: db.prepare("SELECT COUNT(*) n FROM crm_leads WHERE organization_id=? AND source='Wholesale'").get(org),
      openApplications: db.prepare("SELECT COUNT(*) n FROM wholesale_applications WHERE organization_id=? AND status IN ('Submitted','Under Review','On Hold')").get(org),
      activeAccounts: db.prepare("SELECT COUNT(*) n FROM wholesale_accounts WHERE organization_id=? AND status='Active'").get(org),
      openQuotations: db.prepare("SELECT COUNT(*) n FROM wholesale_quotations WHERE organization_id=? AND status IN ('Draft','Sent')").get(org),
      openOrders: db.prepare("SELECT COUNT(*) n FROM wholesale_orders WHERE organization_id=? AND status NOT IN ('Delivered','Cancelled','Returned')").get(org),
      quotationValue: db.prepare("SELECT COALESCE(SUM(total),0) n FROM wholesale_quotations WHERE organization_id=? AND status IN ('Draft','Sent','Accepted')").get(org),
      orderValue: db.prepare("SELECT COALESCE(SUM(total),0) n FROM wholesale_orders WHERE organization_id=? AND status NOT IN ('Cancelled','Returned')").get(org),
    });
  }
  if (entity === 'leads') {
    return Response.json({leads: db.prepare("SELECT * FROM crm_leads WHERE organization_id=? AND source='Wholesale' ORDER BY id DESC").all(org)});
  }
  if (entity === 'applications') return Response.json({applications: db.prepare('SELECT * FROM wholesale_applications WHERE organization_id=? ORDER BY id DESC').all(org)});
  if (entity === 'accounts') return Response.json({accounts: db.prepare('SELECT * FROM wholesale_accounts WHERE organization_id=? ORDER BY id DESC').all(org)});
  if (entity === 'quotations') return Response.json({quotations: db.prepare('SELECT * FROM wholesale_quotations WHERE organization_id=? ORDER BY id DESC').all(org)});
  if (entity === 'orders') return Response.json({orders: db.prepare('SELECT * FROM wholesale_orders WHERE organization_id=? ORDER BY id DESC').all(org)});
  if (entity === 'activities') return Response.json({activities: db.prepare('SELECT * FROM wholesale_activities WHERE organization_id=? ORDER BY COALESCE(due_at,created_at) DESC').all(org)});
  if (entity === 'pricing') return Response.json({products: db.prepare('SELECT id,name,sku,wholesale_price,retail_price,stock_quantity FROM products WHERE organization_id=? AND archived_at IS NULL ORDER BY name').all(org)});
  return Response.json({error:'Unknown Wholesale entity.'},{status:400});
});

export const POST = featureApi('wholesale','create',async(request,user)=>{
  const body = await request.json() as Record<string,unknown>;
  const action = String(body.action || 'inquiry');
  const org = user.organization_id;
  if (action === 'inquiry') {
    const p = inquiry.parse(body);
    const id = db.transaction(()=>{
      if (p.email) {
        const duplicate = db.prepare('SELECT id FROM crm_leads WHERE organization_id=? AND email=? COLLATE NOCASE').get(org,p.email);
        if (duplicate) throw Error('A lead or inquiry with this email already exists.');
      }
      return Number(db.prepare(`INSERT INTO crm_leads(organization_id,company,contact,email,phone,notes,created_by,source,status,priority,follow_up_at,owner_id,estimated_value,territory,business_type) VALUES(?,?,?,?,?,?,?,'Wholesale',?,?,?,?,?,?,?)`).run(org,p.company,p.contact,p.email,p.phone,p.notes,user.id,p.status||'New',p.priority||'Normal',p.follow_up_at||null,p.owner_id||null,p.estimated_value||0,p.territory||'',p.business_type||'').lastInsertRowid);
    }).immediate();
    return Response.json({id});
  }
  if (action === 'application') {
    const p = application.parse(body);
    const id = db.transaction(()=>{
      if (p.email) {
        const duplicate = db.prepare('SELECT id FROM wholesale_applications WHERE organization_id=? AND email=? COLLATE NOCASE').get(org,p.email);
        if (duplicate) throw Error('An application with this email already exists.');
      }
      return Number(db.prepare(`INSERT INTO wholesale_applications(organization_id,application_number,company,contact,email,phone,business_type,website,resale_number,shipping_address,billing_address,requested_terms,expected_monthly_volume,status,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(org,nextNumber('APP','wholesale_applications','application_number'),p.company,p.contact,p.email,p.phone,p.business_type,p.website,p.resale_number,p.shipping_address,p.billing_address,p.requested_terms,p.expected_monthly_volume,p.status||'Submitted',p.notes,user.id).lastInsertRowid);
    }).immediate();
    return Response.json({id});
  }
  if (action === 'account') {
    const p = account.parse(body);
    const id = db.transaction(()=>{
      if (p.email) {
        const duplicate = db.prepare('SELECT id FROM wholesale_accounts WHERE organization_id=? AND email=? COLLATE NOCASE').get(org,p.email);
        if (duplicate) throw Error('A wholesale account with this email already exists.');
      }
      return Number(db.prepare(`INSERT INTO wholesale_accounts(organization_id,account_number,company,contact,email,phone,billing_address,shipping_address,payment_terms,credit_limit,discount_percent,status,lead_id,application_id,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(org,nextNumber('WH','wholesale_accounts','account_number'),p.company,p.contact,p.email,p.phone,p.billing_address,p.shipping_address,p.payment_terms,p.credit_limit,p.discount_percent,p.status||'Active',p.lead_id||null,p.application_id||null,p.notes,user.id).lastInsertRowid);
    }).immediate();
    return Response.json({id});
  }
  if (action === 'quotation') {
    const p = quotation.parse(body);
    const subtotal = p.lines.reduce((sum,l)=>sum+l.quantity*l.unit_price,0);
    const discountAmount = subtotal*p.discount_percent/100;
    const total = subtotal-discountAmount+p.tax+p.shipping;
    const id = db.transaction(()=>{
      const result=db.prepare(`INSERT INTO wholesale_quotations(organization_id,quotation_number,account_id,lead_id,customer_name,status,subtotal,discount_percent,discount_amount,tax,shipping,total,valid_until,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(org,nextNumber('QT','wholesale_quotations','quotation_number'),p.account_id||null,p.lead_id||null,p.customer_name,p.status||'Draft',subtotal,p.discount_percent,discountAmount,p.tax,p.shipping,total,p.valid_until||null,p.notes,user.id);
      const quotationId=Number(result.lastInsertRowid);
      const insert=db.prepare(`INSERT INTO wholesale_quotation_lines(organization_id,quotation_id,product_id,description,quantity,unit_price,line_total) VALUES(?,?,?,?,?,?,?)`);
      for(const l of p.lines)insert.run(org,quotationId,l.product_id||null,l.description,l.quantity,l.unit_price,l.quantity*l.unit_price);
      return quotationId;
    }).immediate();
    return Response.json({id});
  }
  if (action === 'order') {
    const p = wholesaleOrder.parse(body);
    const subtotal = p.lines.reduce((sum,l)=>sum+l.quantity*l.unit_price,0);
    const total = subtotal-p.discount_amount+p.tax+p.shipping;
    const id = db.transaction(()=>{
      const result=db.prepare(`INSERT INTO wholesale_orders(organization_id,order_number,account_id,quotation_id,customer_name,status,subtotal,discount_amount,tax,shipping,total,expected_ship_date,notes,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(org,nextNumber('WO','wholesale_orders','order_number'),p.account_id||null,p.quotation_id||null,p.customer_name,p.status||'Draft',subtotal,p.discount_amount,p.tax,p.shipping,total,p.expected_ship_date||null,p.notes,user.id);
      const orderId=Number(result.lastInsertRowid);
      const insert=db.prepare(`INSERT INTO wholesale_order_lines(organization_id,order_id,product_id,description,quantity,unit_price,line_total) VALUES(?,?,?,?,?,?,?)`);
      for(const l of p.lines)insert.run(org,orderId,l.product_id||null,l.description,l.quantity,l.unit_price,l.quantity*l.unit_price);
      return orderId;
    }).immediate();
    return Response.json({id});
  }
  if (action === 'activity') {
    const p = activity.parse(body);
    const result=db.prepare(`INSERT INTO wholesale_activities(organization_id,lead_id,account_id,application_id,activity_type,subject,description,due_at,status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?)`).run(org,p.lead_id||null,p.account_id||null,p.application_id||null,p.activity_type,p.subject,p.description,p.due_at||null,p.status||'Open',user.id);
    return Response.json({id:Number(result.lastInsertRowid)});
  }
  if (action === 'pricing') {
    const productId=Number(body.product_id);
    const price=Number(body.wholesale_price);
    if(!Number.isInteger(productId)||!Number.isFinite(price)||price<0)throw Error('Provide a valid product and wholesale price.');
    db.prepare('UPDATE products SET wholesale_price=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND organization_id=?').run(price,productId,org);
    return Response.json({ok:true});
  }
  throw Error('Unknown Wholesale action.');
});

export const PATCH = featureApi('wholesale','edit',async(request,user)=>{
  const body=await request.json() as Record<string,unknown>;
  const id=Number(body.id);
  const entity=String(body.entity||'lead');
  if(!Number.isInteger(id)||id<1)throw Error('A valid record id is required.');
  const org=user.organization_id;
  if(entity==='lead'){
    const status=typeof body.status==='string'?body.status:undefined;
    const priority=typeof body.priority==='string'?body.priority:undefined;
    const followUp=typeof body.follow_up_at==='string'?body.follow_up_at:null;
    const owner=typeof body.owner_id==='string'?body.owner_id:null;
    const estimated=body.estimated_value===undefined?undefined:Number(body.estimated_value);
    const existing=db.prepare("SELECT * FROM crm_leads WHERE organization_id=? AND id=? AND source='Wholesale'").get(org,id);
    if(!existing)throw Error('Wholesale inquiry not found.');
    db.prepare(`UPDATE crm_leads SET status=COALESCE(?,status),priority=COALESCE(?,priority),follow_up_at=?,owner_id=?,estimated_value=COALESCE(?,estimated_value),notes=COALESCE(?,notes),updated_at=CURRENT_TIMESTAMP WHERE id=? AND organization_id=?`).run(status||null,priority||null,followUp,owner,Number.isFinite(estimated)?estimated:null,typeof body.notes==='string'?body.notes:null,id,org);
    return Response.json({ok:true});
  }
  if(entity==='application'){
    const status=typeof body.status==='string'?body.status:null;
    const notes=typeof body.notes==='string'?body.notes:null;
    const result=db.prepare(`UPDATE wholesale_applications SET status=COALESCE(?,status),notes=COALESCE(?,notes),updated_at=CURRENT_TIMESTAMP WHERE id=? AND organization_id=?`).run(status,notes,id,org);
    if(!result.changes)throw Error('Wholesale application not found.');
    return Response.json({ok:true});
  }
  if(entity==='account'){
    const status=typeof body.status==='string'?body.status:null;
    const paymentTerms=typeof body.payment_terms==='string'?body.payment_terms:null;
    const creditLimit=body.credit_limit===undefined?null:Number(body.credit_limit);
    const discount=body.discount_percent===undefined?null:Number(body.discount_percent);
    const result=db.prepare(`UPDATE wholesale_accounts SET status=COALESCE(?,status),payment_terms=COALESCE(?,payment_terms),credit_limit=COALESCE(?,credit_limit),discount_percent=COALESCE(?,discount_percent),updated_at=CURRENT_TIMESTAMP WHERE id=? AND organization_id=?`).run(status,paymentTerms,Number.isFinite(creditLimit)?creditLimit:null,Number.isFinite(discount)?discount:null,id,org);
    if(!result.changes)throw Error('Wholesale account not found.');
    return Response.json({ok:true});
  }
  if(entity==='quotation'||entity==='order'){
    const table=entity==='quotation'?'wholesale_quotations':'wholesale_orders';
    const status=typeof body.status==='string'?body.status:null;
    const notes=typeof body.notes==='string'?body.notes:null;
    const result=db.prepare(`UPDATE ${table} SET status=COALESCE(?,status),notes=COALESCE(?,notes),updated_at=CURRENT_TIMESTAMP WHERE id=? AND organization_id=?`).run(status,notes,id,org);
    if(!result.changes)throw Error(`Wholesale ${entity} not found.`);
    return Response.json({ok:true});
  }
  throw Error('Unknown Wholesale entity.');
});

export const DELETE = featureApi('wholesale','delete',async(request,user)=>{
  const body=await request.json() as Record<string,unknown>;
  const id=Number(body.id);
  const entity=String(body.entity||'lead');
  if(!Number.isInteger(id)||id<1)throw Error('A valid record id is required.');
  const org=user.organization_id;
  let result;
  if(entity==='lead') result=db.prepare("DELETE FROM crm_leads WHERE id=? AND organization_id=? AND source='Wholesale'").run(id,org);
  else if(entity==='application') result=db.prepare('DELETE FROM wholesale_applications WHERE id=? AND organization_id=?').run(id,org);
  else if(entity==='account') result=db.prepare('DELETE FROM wholesale_accounts WHERE id=? AND organization_id=?').run(id,org);
  else if(entity==='quotation') result=db.prepare('DELETE FROM wholesale_quotations WHERE id=? AND organization_id=?').run(id,org);
  else if(entity==='order') result=db.prepare('DELETE FROM wholesale_orders WHERE id=? AND organization_id=?').run(id,org);
  else if(entity==='activity') result=db.prepare('DELETE FROM wholesale_activities WHERE id=? AND organization_id=?').run(id,org);
  else throw Error('Unknown Wholesale entity.');
  if(!result?.changes)throw Error('Wholesale record not found.');
  return Response.json({ok:true});
});
