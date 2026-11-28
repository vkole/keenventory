'use client';

import { useCallback, useEffect, useState } from 'react';

type Props = { entity:'applications'|'accounts'|'pricing'|'quotations'|'orders'; canCreate:boolean; canEdit:boolean; canDelete:boolean };

export function WholesaleWorkspace({entity,canCreate,canEdit,canDelete}:Props){
  const [rows,setRows]=useState<any[]>([]);
  const [products,setProducts]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const [form,setForm]=useState<Record<string,string>>({});
  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const response=await fetch(`/api/wholesale?entity=${entity}`,{cache:'no-store'});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'Unable to load Wholesale records.');
      setRows(data[entity]||[]);
      setProducts(data.products||[]);
    }catch(e){setError(e instanceof Error?e.message:'Unable to load records.');}
    finally{setLoading(false);}
  },[entity]);
  useEffect(()=>{load();},[load]);
  async function submit(e:React.FormEvent){
    e.preventDefault();
    setSaving(true);setError('');
    try{
      const action=entity==='applications'?'application':entity==='accounts'?'account':entity==='quotations'?'quotation':entity==='orders'?'order':'pricing';
      let body:any={action};
      if(action==='pricing'){
        body={action,product_id:Number(form.product_id),wholesale_price:Number(form.wholesale_price)};
      }else if(action==='quotation'||action==='order'){
        body={action,customer_name:form.customer_name||'',status:form.status||'Draft',notes:form.notes||'',tax:Number(form.tax||0),shipping:Number(form.shipping||0),discount_percent:Number(form.discount_percent||0),discount_amount:Number(form.discount_amount||0),lines:[{description:form.description||'Wholesale item',quantity:Number(form.quantity||1),unit_price:Number(form.unit_price||0)}]};
      }else{
        body={action,...Object.fromEntries(Object.entries(form).map(([k,v])=>[k,k.includes('volume')||k.includes('limit')||k.includes('discount')?Number(v||0):v]))};
      }
      const response=await fetch('/api/wholesale',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await response.json();if(!response.ok)throw Error(data.error||'Unable to save record.');
      setForm({});await load();
    }catch(e){setError(e instanceof Error?e.message:'Unable to save record.');}
    finally{setSaving(false);}
  }
  async function patchStatus(row:any,status:string){
    const id=row.id;
    const response=await fetch('/api/wholesale',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,entity:entity==='applications'?'application':entity==='accounts'?'account':entity==='quotations'?'quotation':'order',status})});
    const data=await response.json();if(!response.ok)setError(data.error||'Unable to update record.');else await load();
  }
  async function remove(row:any){
    if(!confirm('Delete this Wholesale record?'))return;
    const response=await fetch('/api/wholesale',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:row.id,entity:entity==='applications'?'application':entity==='accounts'?'account':entity==='quotations'?'quotation':'order'})});
    const data=await response.json();if(!response.ok)setError(data.error||'Unable to delete record.');else await load();
  }
  const title=entity[0].toUpperCase()+entity.slice(1);
  const input='rounded-xl border border-slate-300 bg-white p-3';
  return <div className="space-y-6">
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
    {canCreate&&entity!== 'pricing'&&<form onSubmit={submit} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm md:grid-cols-2">
      <h2 className="text-lg font-semibold md:col-span-2">New {entity==='applications'?'application':entity==='accounts'?'account':entity==='quotations'?'quotation':'order'}</h2>
      {(entity==='applications'||entity==='accounts')&&<>
        <label className="grid gap-1 text-sm">Company<input required className={input} value={form.company||''} onChange={e=>setForm({...form,company:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Contact<input className={input} value={form.contact||''} onChange={e=>setForm({...form,contact:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Email<input type="email" className={input} value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Phone<input className={input} value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})}/></label>
      </>}
      {entity==='applications'&&<>
        <label className="grid gap-1 text-sm">Business type<input className={input} value={form.business_type||''} onChange={e=>setForm({...form,business_type:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Resale number<input className={input} value={form.resale_number||''} onChange={e=>setForm({...form,resale_number:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Shipping address<input className={input} value={form.shipping_address||''} onChange={e=>setForm({...form,shipping_address:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Expected monthly volume<input type="number" min="0" className={input} value={form.expected_monthly_volume||''} onChange={e=>setForm({...form,expected_monthly_volume:e.target.value})}/></label>
      </>}
      {entity==='accounts'&&<>
        <label className="grid gap-1 text-sm">Payment terms<input className={input} value={form.payment_terms||'Net 30'} onChange={e=>setForm({...form,payment_terms:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Credit limit<input type="number" min="0" className={input} value={form.credit_limit||''} onChange={e=>setForm({...form,credit_limit:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Discount percent<input type="number" min="0" max="100" className={input} value={form.discount_percent||''} onChange={e=>setForm({...form,discount_percent:e.target.value})}/></label>
      </>}
      {(entity==='quotations'||entity==='orders')&&<>
        <label className="grid gap-1 text-sm">Customer name<input required className={input} value={form.customer_name||''} onChange={e=>setForm({...form,customer_name:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Line item<input required className={input} value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Quantity<input type="number" min="0.01" step="0.01" required className={input} value={form.quantity||''} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Unit price<input type="number" min="0" step="0.01" required className={input} value={form.unit_price||''} onChange={e=>setForm({...form,unit_price:e.target.value})}/></label>
        {entity==='quotations'&&<label className="grid gap-1 text-sm">Discount percent<input type="number" min="0" max="100" className={input} value={form.discount_percent||''} onChange={e=>setForm({...form,discount_percent:e.target.value})}/></label>}
        {entity==='orders'&&<label className="grid gap-1 text-sm">Discount amount<input type="number" min="0" step="0.01" className={input} value={form.discount_amount||''} onChange={e=>setForm({...form,discount_amount:e.target.value})}/></label>}
        <label className="grid gap-1 text-sm">Tax<input type="number" min="0" step="0.01" className={input} value={form.tax||''} onChange={e=>setForm({...form,tax:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Shipping<input type="number" min="0" step="0.01" className={input} value={form.shipping||''} onChange={e=>setForm({...form,shipping:e.target.value})}/></label>
      </>}
      <label className="grid gap-1 text-sm md:col-span-2">Notes<textarea className={input} value={form.notes||''} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
      <button disabled={saving} className="rounded-xl bg-[#000E2D] p-3 text-white disabled:opacity-50">{saving?'Saving…':'Save '+(entity==='applications'?'application':entity==='accounts'?'account':entity==='quotations'?'quotation':'order')}</button>
    </form>}
    {canCreate&&entity==='pricing'&&<form onSubmit={submit} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm md:grid-cols-3">
      <h2 className="text-lg font-semibold md:col-span-3">Set wholesale price</h2>
      <label className="grid gap-1 text-sm md:col-span-1">Product<select required className={input} value={form.product_id||''} onChange={e=>setForm({...form,product_id:e.target.value})}><option value="">Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select></label>
      <label className="grid gap-1 text-sm md:col-span-1">Wholesale price<input required type="number" min="0" step="0.01" className={input} value={form.wholesale_price||''} onChange={e=>setForm({...form,wholesale_price:e.target.value})}/></label>
      <button disabled={saving} className="mt-6 rounded-xl bg-[#000E2D] px-4 text-white">{saving?'Saving…':'Save price'}</button>
    </form>}
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">{title} ({rows.length})</h2>
      {loading?<p className="mt-4">Loading…</p>:rows.length===0?<p className="mt-4 text-slate-600">No {entity} yet.</p>:<div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500">{Object.keys(rows[0]).filter(k=>['id','application_number','account_number','quotation_number','order_number','company','customer_name','name','sku','status','wholesale_price','total','email','payment_terms','credit_limit','discount_percent'].includes(k)).map(k=><th key={k} className="p-2 capitalize">{k.replace(/_/g,' ')}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row.id} className="border-b last:border-0">{Object.keys(row).filter(k=>['id','application_number','account_number','quotation_number','order_number','company','customer_name','name','sku','status','wholesale_price','total','email','payment_terms','credit_limit','discount_percent'].includes(k)).map(k=><td key={k} className="p-2">{String(row[k]??'')}</td>)}{canEdit&&row.status&&<td className="p-2"><select aria-label="Status" className="rounded-lg border p-2" value={row.status} onChange={e=>patchStatus(row,e.target.value)}>{['Submitted','Under Review','Approved','Rejected','On Hold','Active','Closed','Draft','Sent','Accepted','Declined','Expired','Confirmed','In Fulfillment','Shipped','Delivered','Cancelled','Returned','New','Contacted','Qualified','Sample Sent','Quotation','Won','Lost','Do Not Contact'].map(s=><option key={s}>{s}</option>)}</select></td>} {canDelete&&<td className="p-2"><button type="button" className="text-red-700" onClick={()=>remove(row)}>Delete</button></td>}</tr>)}</tbody></table></div>}
    </section>
  </div>;
}
