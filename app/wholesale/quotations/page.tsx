import Link from 'next/link';
import {headers} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {viewer} from '@/lib/access';
import {can} from '@/lib/permissions';
import {WorkspaceShell} from '@/components/WorkspaceNavigation';
import {WholesaleWorkspace} from '@/components/WholesaleWorkspace';

export const dynamic='force-dynamic';
export default async function Quotations(){
 const user=await viewer(new Headers(await headers()));if(!user)redirect('/login');if(!can(user,'wholesale'))notFound();
 return <WorkspaceShell user={user}><main className="space-y-4 p-4 md:p-8"><nav aria-label="Breadcrumb"><Link href="/wholesale">Wholesale</Link> / Quotations</nav><header><h1 className="text-3xl font-semibold">Wholesale Quotations</h1><p className="mt-2 text-slate-600">Create line-item quotes and track their lifecycle.</p></header><WholesaleWorkspace entity="quotations" canCreate={can(user,'wholesale','create')} canEdit={can(user,'wholesale','edit')} canDelete={can(user,'wholesale','delete')}/></main></WorkspaceShell>;
}
