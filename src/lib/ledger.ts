import type { supabaseServer } from './supabase/server';
import { reportRows } from './report-pages';

export function moroccoMonth(now:Date) {
  const format=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit'});
  const parts=format.formatToParts(now);
  const year=Number(parts.find(p=>p.type==='year')?.value);
  const month=Number(parts.find(p=>p.type==='month')?.value);
  return [month-1,month].map(m=>new Date(Date.UTC(year,m,1)).toISOString().slice(0,10));
}

export async function ledgerTotals(db:Awaited<ReturnType<typeof supabaseServer>>,month?:Date){
  const range=month && moroccoMonth(month);
  function amounts(table:'rent_payments'|'expenses',date:'received_on'|'incurred_on'){
    return reportRows((from,to)=>{
      const query=db.from(table).select('id,amount',{count:'exact'}).order('id');
      if(range) query.gte(date,range[0]).lt(date,range[1]);
      return query.range(from,to);
    });
  }
  const [income,expenses]=await Promise.all([
    amounts('rent_payments','received_on'), amounts('expenses','incurred_on')
  ]);
  return {income:ledgerSum(income),expenses:ledgerSum(expenses)};
}

export function ledgerSum(rows:ReadonlyArray<{amount:unknown}>) {
  return rows.reduce((total,row)=>{
    if(!['number','string'].includes(typeof row.amount) || !/^\d+(?:\.\d{1,2})?$/.test(String(row.amount)))
      throw new Error('Invalid ledger amount');
    const cents=total+Math.round(Number(row.amount)*100);
    if(!Number.isSafeInteger(cents)) throw new Error('Invalid ledger total');
    return cents;
  },0)/100;
}
