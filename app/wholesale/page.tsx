import {headers} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {viewer} from '@/lib/access';
import {can} from '@/lib/permissions';
import {WorkspaceShell} from '@/components/WorkspaceNavigation';
import {CrmLeads} from '@/components/CrmLeads';
export const dynamic='force-dynamic';
export default async function Wholesale(){const user=await viewer(new Headers(await headers()));if(!user)redirect('/login');if(!can(user,'wholesale'))notFound();return <WorkspaceShell user={user}><main className="p-4 md:p-8"><CrmLeads canCreate={can(user,'wholesale','create')} wholesale/></main></WorkspaceShell>;}
