import {db} from '@/lib/db';
import {featureApi} from '@/lib/featureApi';
import {z} from 'zod';

const lead=z.object({company:z.string().trim().min(1).max(200),contact:z.string().trim().max(200).default(''),email:z.union([z.literal(''),z.email()]).default(''),phone:z.string().trim().max(100).default(''),notes:z.string().max(10000).default('')});
export const GET=featureApi('crm','view',async(_request,user)=>Response.json({leads:db.prepare('SELECT id,company,contact,email,phone,notes,created_at FROM crm_leads WHERE organization_id=? ORDER BY id DESC').all(user.organization_id)}));
export const POST=featureApi('crm','create',async(request,user)=>{const p=lead.parse(await request.json());const result=db.prepare('INSERT INTO crm_leads(organization_id,company,contact,email,phone,notes,created_by) VALUES(?,?,?,?,?,?,?)').run(user.organization_id,p.company,p.contact,p.email,p.phone,p.notes,user.id);return Response.json({id:Number(result.lastInsertRowid)});});
