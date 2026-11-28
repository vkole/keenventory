import Link from 'next/link';
import {headers} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {viewer} from '@/lib/access';
import {can} from '@/lib/permissions';
import {WorkspaceShell} from '@/components/WorkspaceNavigation';
import {CrmLeads} from '@/components/CrmLeads';
export const dynamic='force-dynamic';
export default async function Inquiries(){const user=await viewer(new Headers(await headers()));if(!user)redirect('/login');if(!can(user,'wholesale'))notFound();return <WorkspaceShell user={user}><main className="space-y-4 p-4 md:p-8"><nav aria-label="Breadcrumb"><Link href="/wholesale">Wholesale</Link> / Inquiries</nav>{can(user,'wholesale','create')&&<Link href="/wholesale/inquiries/new" className="inline-block rounded-xl bg-[#000E2D] px-5 py-3 text-white">New inquiry</Link>}<CrmLeads wholesale mode="list" canCreate={can(user,'wholesale','create')}/></main></WorkspaceShell>;}
