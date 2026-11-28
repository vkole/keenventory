import Link from 'next/link';
import {headers} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {viewer} from '@/lib/access';
import {can} from '@/lib/permissions';
import {db} from '@/lib/db';
import {WorkspaceShell} from '@/components/WorkspaceNavigation';
export const dynamic='force-dynamic';
export default async function Wholesale(){const user=await viewer(new Headers(await headers()));if(!user)redirect('/login');if(!can(user,'wholesale'))notFound();const count=(db.prepare("SELECT COUNT(*) n FROM crm_leads WHERE organization_id=? AND source='Wholesale'").get(user.organization_id) as {n:number}).n;return <WorkspaceShell user={user}><main className="space-y-6 p-4 md:p-8"><header><h1 className="text-3xl font-semibold">Wholesale</h1><p className="mt-2 text-slate-600">Wholesale inquiries</p></header><Link href="/wholesale/inquiries" className="block max-w-sm rounded-2xl bg-white p-6 shadow-sm hover:shadow-md"><span className="text-sm text-slate-600">Total inquiries</span><strong className="mt-2 block text-3xl">{count}</strong><span className="mt-2 block text-sm">View inquiries →</span></Link>{can(user,'wholesale','create')&&<Link href="/wholesale/inquiries/new" className="inline-block rounded-xl bg-[#000E2D] px-5 py-3 text-white">New inquiry</Link>}</main></WorkspaceShell>;}
