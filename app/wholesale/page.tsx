import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import { viewer } from '@/lib/access';
import { can } from '@/lib/permissions';
import { db } from '@/lib/db';
import { WorkspaceShell } from '@/components/WorkspaceNavigation';

export const dynamic = 'force-dynamic';

export default async function Wholesale() {
  const user = await viewer(new Headers(await headers()));
  if (!user) redirect('/login');
  if (!can(user, 'wholesale')) notFound();
  const org = user.organization_id;
  const inquiries = (db.prepare("SELECT COUNT(*) n FROM crm_leads WHERE organization_id=? AND source='Wholesale'").get(org) as {n:number}).n;
  const applications = (db.prepare("SELECT COUNT(*) n FROM wholesale_applications WHERE organization_id=? AND status IN ('Submitted','Under Review','On Hold')").get(org) as {n:number}).n;
  const accounts = (db.prepare("SELECT COUNT(*) n FROM wholesale_accounts WHERE organization_id=? AND status='Active'").get(org) as {n:number}).n;
  const quotations = (db.prepare("SELECT COUNT(*) n FROM wholesale_quotations WHERE organization_id=? AND status IN ('Draft','Sent')").get(org) as {n:number}).n;
  const orders = (db.prepare("SELECT COUNT(*) n FROM wholesale_orders WHERE organization_id=? AND status NOT IN ('Delivered','Cancelled','Returned')").get(org) as {n:number}).n;
  const cards = [
    {label:'Inquiries',value:inquiries,href:'/wholesale/inquiries',tone:'bg-[#FFF7F5]'},
    {label:'Applications',value:applications,href:'/wholesale/applications',tone:'bg-[#F8F4FF]'},
    {label:'Active Accounts',value:accounts,href:'/wholesale/accounts',tone:'bg-[#EFF7F4]'},
    {label:'Open Quotations',value:quotations,href:'/wholesale/quotations',tone:'bg-[#FFF9E8]'},
    {label:'Open Orders',value:orders,href:'/wholesale/orders',tone:'bg-[#EDF4FF]'},
  ];
  return <WorkspaceShell user={user}>
    <main className="space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-semibold">Wholesale</h1><p className="mt-2 text-slate-600">Retailer acquisition, applications, accounts, quotations and orders.</p></div>
        {can(user,'wholesale','create')&&<Link href="/wholesale/inquiries/new" className="rounded-xl bg-[#000E2D] px-5 py-3 text-white">New inquiry</Link>}
      </header>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{cards.map(card=><Link key={card.label} href={card.href} className={`${card.tone} rounded-2xl p-5 shadow-sm hover:-translate-y-0.5 hover:shadow-md`}><span className="text-sm text-slate-600">{card.label}</span><strong className="mt-2 block text-3xl">{card.value}</strong><span className="mt-3 block text-sm font-medium">View →</span></Link>)}</section>
      <section className="grid gap-4 lg:grid-cols-3">
        {[
          ['/wholesale/inquiries','Inquiry Pipeline','Capture, qualify and follow up with wholesale prospects.'],
          ['/wholesale/applications','Retailer Applications','Review resale applications and approval status.'],
          ['/wholesale/accounts','Wholesale Accounts','Manage credit terms, discounts and retailer records.'],
          ['/wholesale/pricing','Wholesale Pricing','Maintain approved product prices and stock context.'],
          ['/wholesale/quotations','Quotations','Create line-item quotes and track responses.'],
          ['/wholesale/orders','Wholesale Orders','Manage fulfillment from draft through delivery.'],
          ['/wholesale/activities','Activities & Follow-ups','Log calls, meetings, samples and check-ins.'],
        ].map(([href,title,description])=><Link key={href} href={href} className="rounded-2xl bg-white p-5 shadow-sm hover:shadow-md"><h2 className="font-semibold">{title}</h2><p className="mt-2 text-sm text-slate-600">{description}</p></Link>)}
      </section>
    </main>
  </WorkspaceShell>;
}
