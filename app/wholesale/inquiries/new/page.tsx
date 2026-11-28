import Link from 'next/link';
import {headers} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {viewer} from '@/lib/access';
import {can} from '@/lib/permissions';
import {WorkspaceShell} from '@/components/WorkspaceNavigation';
import {CrmLeads} from '@/components/CrmLeads';
export const dynamic='force-dynamic';
export default async function NewInquiry(){const user=await viewer(new Headers(await headers()));if(!user)redirect('/login');if(!can(user,'wholesale','create'))notFound();return <WorkspaceShell user={user}><main className="space-y-4 p-4 md:p-8"><nav aria-label="Breadcrumb"><Link href="/wholesale">Wholesale</Link> / <Link href="/wholesale/inquiries">Inquiries</Link> / New</nav><CrmLeads wholesale mode="new" canCreate/></main></WorkspaceShell>;}
