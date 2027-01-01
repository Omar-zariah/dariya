import { reportRows } from '@/lib/report-pages';
import { NextResponse } from 'next/server';
import { configured, supabaseServer } from '@/lib/supabase/server';
const headers={'Cache-Control':'private, no-store'};
function failure(status:number,error:string){
 return NextResponse.json({error},{status,headers});
}
export async function GET(){
 try {
 if(!configured())return failure(503,'Database unavailable');
 const db=await supabaseServer();const {data:{user}}=await db.auth.getUser();if(!user)return failure(401,'Authentication required');
 const {data:profile}=await db.from('profiles').select('role,is_suspended').eq('id',user.id).maybeSingle();
 if(profile?.is_suspended!==false || !['owner','admin','superadmin'].includes(profile.role))return failure(403,'Forbidden');
 const [ps,rs,es]=await Promise.all([
   reportRows((from,to)=>db.from('properties').select('id,name',{count:'exact'}).order('id').range(from,to)),
   reportRows((from,to)=>db.from('rent_payments').select('id,property_id,received_on,amount,reference',{count:'exact'}).order('id').range(from,to)),
   reportRows((from,to)=>db.from('expenses').select('id,property_id,incurred_on,amount,category,note',{count:'exact'}).order('id').range(from,to)),
 ]);
 const names=new Map((ps).map(x=>[x.id,x.name]));
 const rows=[['type','property','date','amount_mad','description']];
 for(const r of rs)rows.push(['rent',names.get(r.property_id)||'',r.received_on,String(r.amount),r.reference||'']);
 for(const e of es)rows.push(['expense',names.get(e.property_id)||'',e.incurred_on,String(e.amount),e.category+(e.note?' - '+e.note:'')]);
 const safe=(s:string)=>{let v=s.replaceAll('"','""');if(/^[\s]*[=+@-]/.test(v))v="'"+v;return '"'+v+'"';};
 return new NextResponse('\uFEFF'+rows.map(row=>row.map(safe).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="dariya-ledger.csv"',...headers}});
 } catch { return failure(503,'Unable to prepare a complete report'); }
}
