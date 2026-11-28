'use client';
import {useEffect,useState} from 'react';

export function WholesaleActivities({canCreate,canDelete}:{canCreate:boolean;canDelete:boolean}){
 const [rows,setRows]=useState<any[]>([]);
 const [error,setError]=useState('');
 const [form,setForm]=useState({activity_type:'Call',subject:'',description:'',due_at:''});
 async function load(){
  const response=await fetch('/api/wholesale?entity=activities',{cache:'no-store'});
  const data=await response.json();if(!response.ok){setError(data.error||'Unable to load activities.');return;}setRows(data.activities||[]);
 }
 useEffect(()=>{load();},[]);
 async function submit(e:React.FormEvent){
  e.preventDefault();setError('');
  const response=await fetch('/api/wholesale',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'activity',...form,due_at:form.due_at||undefined,status:'Open'})});
  const data=await response.json();if(!response.ok){setError(data.error||'Unable to save activity.');return;}setForm({activity_type:'Call',subject:'',description:'',due_at:''});await load();
 }
 async function remove(id:number){
  if(!confirm('Delete this activity?'))return;
  await fetch('/api/wholesale',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,entity:'activity'})});await load();
 }
 const input='rounded-xl border border-slate-300 bg-white p-3';
 return <div className="space-y-6">{error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
 {canCreate&&<form onSubmit={submit} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm md:grid-cols-2"><h2 className="text-lg font-semibold md:col-span-2">Log wholesale activity</h2><label className="grid gap-1 text-sm">Type<select className={input} value={form.activity_type} onChange={e=>setForm({...form,activity_type:e.target.value})}>{['Call','Email','Meeting','Sample Delivery','Wholesale Follow-up','Check-in','Note'].map(v=><option key={v}>{v}</option>)}</select></label><label className="grid gap-1 text-sm">Subject<input required className={input} value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/></label><label className="grid gap-1 text-sm md:col-span-2">Description<textarea className={input} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="grid gap-1 text-sm">Due date<input type="datetime-local" className={input} value={form.due_at} onChange={e=>setForm({...form,due_at:e.target.value})}/></label><button className="mt-6 rounded-xl bg-[#000E2D] px-4 text-white">Save activity</button></form>}
 <section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Activities ({rows.length})</h2>{rows.length===0?<p className="mt-4 text-slate-600">No activities yet.</p>:<ul className="mt-4 divide-y">{rows.map(r=><li key={r.id} className="py-3"><div className="flex justify-between gap-3"><div><strong>{r.subject}</strong><span className="ml-2 text-sm text-slate-500">{r.activity_type}</span><p className="text-sm text-slate-600">{r.description}</p></div>{canDelete&&<button type="button" className="text-red-700" onClick={()=>remove(r.id)}>Delete</button>}</div><p className="mt-1 text-xs text-slate-500">{r.status}{r.due_at?` · Due ${r.due_at}`:''}</p></li>)}</ul>}</section></div>;
}
