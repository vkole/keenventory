'use client';
import { useCallback, useEffect, useState } from 'react';

type Lead={id:number;company:string;contact:string;email:string;phone:string;notes:string;status?:string;priority?:string;follow_up_at?:string;estimated_value?:number};

export function CrmLeads({canCreate,wholesale=false,mode='all'}:{canCreate:boolean;wholesale?:boolean;mode?:'all'|'list'|'new'}){
 const [leads,setLeads]=useState<Lead[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [saving,setSaving]=useState(false);
 const [filter,setFilter]=useState('All');
 const [form,setForm]=useState({company:'',contact:'',email:'',phone:'',notes:'',status:'New',priority:'Normal',follow_up_at:'',estimated_value:'',territory:'',business_type:''});
 const load=useCallback(async()=>{
   const response=await fetch(wholesale?'/api/wholesale?entity=leads':'/api/crm',{cache:'no-store'});
   if(!response.ok)throw Error('Unable to load records.');
   setLeads((await response.json()).leads);
 },[wholesale]);
 useEffect(()=>{if(mode==='new'){setLoading(false);return;}load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[load,mode]);
 async function submit(e:React.FormEvent){
   e.preventDefault();setError('');setSaving(true);
   try{
     const response=await fetch(wholesale?'/api/wholesale':'/api/crm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(wholesale?{action:'inquiry',...form,estimated_value:Number(form.estimated_value||0)}:form)});
     const data=await response.json();
     if(!response.ok)throw Error(data.error||'Unable to save lead.');
     setForm({company:'',contact:'',email:'',phone:'',notes:'',status:'New',priority:'Normal',follow_up_at:'',estimated_value:'',territory:'',business_type:''});
     if(wholesale&&mode==='new'){window.location.assign('/wholesale/inquiries');return;}
     await load();
   }catch(e){setError(e instanceof Error?e.message:'Unable to save lead.');}
   finally{setSaving(false);}
 }
 async function updateLead(id:number,patch:Record<string,unknown>){
   const response=await fetch('/api/wholesale',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,entity:'lead',...patch})});
   const data=await response.json();
   if(!response.ok)setError(data.error||'Unable to update inquiry.');
   else await load();
 }
 async function deleteLead(id:number){
   if(!confirm('Delete this Wholesale inquiry?'))return;
   const response=await fetch('/api/wholesale',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,entity:'lead'})});
   const data=await response.json();
   if(!response.ok)setError(data.error||'Unable to delete inquiry.');
   else await load();
 }
 const input='rounded-xl border border-slate-300 bg-white p-3';
 const visible=wholesale&&filter!=='All'?leads.filter(l=>l.status===filter):leads;
 return <div className="space-y-6">
  <header><h1 className="text-3xl font-semibold">{wholesale?'Wholesale Inquiry Pipeline':'CRM'}</h1><p className="mt-2 text-slate-600">{wholesale?'Track qualification, follow-ups and wholesale opportunities.':'Manage your leads and contacts.'}</p></header>
  {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
  {canCreate&&mode!=='list'&&<form onSubmit={submit} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm md:grid-cols-2">
   <h2 className="text-lg font-semibold md:col-span-2">{wholesale?'New wholesale inquiry':'New lead'}</h2>
   {(['company','contact','email','phone'] as const).map(field=><label key={field} className="grid gap-1 text-sm capitalize">{field}<input className={input} type={field==='email'?'email':'text'} required={field==='company'} value={form[field]} onChange={e=>setForm({...form,[field]:e.target.value})}/></label>)}
   {wholesale&&<>
    <label className="grid gap-1 text-sm">Business type<input className={input} value={form.business_type} onChange={e=>setForm({...form,business_type:e.target.value})}/></label>
    <label className="grid gap-1 text-sm">Territory<input className={input} value={form.territory} onChange={e=>setForm({...form,territory:e.target.value})}/></label>
    <label className="grid gap-1 text-sm">Status<select className={input} value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{['New','Contacted','Qualified','Sample Sent','Quotation','Won','Lost','Do Not Contact'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label className="grid gap-1 text-sm">Priority<select className={input} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{['Low','Normal','High','Urgent'].map(s=><option key={s}>{s}</option>)}</select></label>
    <label className="grid gap-1 text-sm">Estimated value<input type="number" min="0" step="0.01" className={input} value={form.estimated_value} onChange={e=>setForm({...form,estimated_value:e.target.value})}/></label>
    <label className="grid gap-1 text-sm">Follow-up date<input type="datetime-local" className={input} value={form.follow_up_at} onChange={e=>setForm({...form,follow_up_at:e.target.value})}/></label>
   </>}
   <label className="grid gap-1 text-sm md:col-span-2">Notes<textarea className={input} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
   <button disabled={saving} className="rounded-xl bg-[#000E2D] p-3 text-white disabled:opacity-50">{saving?'Saving…':wholesale?'Save inquiry':'Save lead'}</button>
  </form>}
  {mode!=='new'&&<section className="rounded-2xl bg-white p-5 shadow-sm">
   <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">{wholesale?'Inquiry Pipeline':'Leads'} ({visible.length})</h2>{wholesale&&<label className="text-sm">Status <select className="ml-2 rounded-lg border p-2" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','New','Contacted','Qualified','Sample Sent','Quotation','Won','Lost','Do Not Contact'].map(s=><option key={s}>{s}</option>)}</select></label>}</div>
   {loading?<p className="mt-4">Loading…</p>:visible.length===0?<p className="mt-4 text-slate-600">{wholesale?'No inquiries match this view.':'No leads yet.'}</p>:<ul className="mt-4 divide-y">{visible.map(l=><li key={l.id} className="py-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><strong>{l.company}</strong><span className="ml-2 text-sm text-slate-500">WH-{String(l.id).padStart(5,'0')}</span><p className="text-sm text-slate-600">{[l.contact,l.email,l.phone].filter(Boolean).join(' · ')}</p></div>{wholesale&&<div className="flex gap-2"><select aria-label={`Status for ${l.company}`} className="rounded-lg border p-2 text-sm" value={l.status||'New'} onChange={e=>updateLead(l.id,{status:e.target.value})}>{['New','Contacted','Qualified','Sample Sent','Quotation','Won','Lost','Do Not Contact'].map(s=><option key={s}>{s}</option>)}</select><select aria-label={`Priority for ${l.company}`} className="rounded-lg border p-2 text-sm" value={l.priority||'Normal'} onChange={e=>updateLead(l.id,{priority:e.target.value})}>{['Low','Normal','High','Urgent'].map(s=><option key={s}>{s}</option>)}</select></div>}</div>
    {l.notes&&<p className="mt-2 whitespace-pre-wrap text-sm">{l.notes}</p>}
    {wholesale&&<div className="mt-3 flex gap-4 text-xs text-slate-500"><span>Estimated: ${(l.estimated_value||0).toLocaleString()}</span>{l.follow_up_at&&<span>Follow up: {l.follow_up_at}</span>}<button type="button" className="ml-auto text-red-700" onClick={()=>deleteLead(l.id)}>Delete</button></div>}
   </li>)}</ul>}
  </section>}
 </div>;
}
