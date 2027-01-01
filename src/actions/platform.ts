'use server';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';

const id = z.string().uuid();
const plan = z.enum(['basic','care','full']);
const price = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).transform(Number);
const limit = z.union([z.literal('').transform(()=>null),price]);
const change = z.discriminatedUnion('operation',[
  z.object({operation:z.literal('rules'),target:z.literal('rules'),fee:limit,threshold:limit}),
  z.object({operation:z.literal('plan'),target:plan,price,active:z.enum(['true','false'])}),
  z.object({operation:z.literal('staff'),target:id,role:z.enum(['agent','admin'])}),
  z.object({operation:z.literal('subscription'),target:id,expected:z.enum(['active','proposed']),
    previous:plan,change:z.enum(['basic','care','full','cancelled','expired'])}),
  z.object({operation:z.literal('payment'),target:id,decision:z.enum(['confirmed','failed','refunded']),
    notes:z.string().trim().min(4).max(500)}),
]);

export async function managePlatform(form:FormData) {
  const {db}=await requireRole(['superadmin']);
  const path='/superadmin/dashboard';
  const parsed=change.safeParse(Object.fromEntries(form));
  if(!parsed.success || form.get('confirm')!=='on') redirect(path+'?error=invalid');
  const {operation,target,...params}=parsed.data;
  const tab={payment:'payments',plan:'pricing',rules:'pricing',subscription:'subscriptions',staff:'staff'}[operation];
  const result=parsed.data.operation==='payment'
    ? await db.rpc('review_manual_payment',{pid:target,decision:parsed.data.decision,review_notes:parsed.data.notes})
    : await db.rpc('manage_platform',{operation,target,params});
  if(result.error) redirect(path+'?tab='+tab+'&error=refused');
  for(const route of [path,'/','/admin/finances','/owner/finances','/owner/dashboard','/admin/customers'])
    revalidatePath(route);
  redirect(path+'?tab='+tab+'&saved=1');
}
