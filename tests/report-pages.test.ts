import { ledgerSum, moroccoMonth } from '@/lib/ledger';
import {it,expect} from 'vitest';
import {reportRows} from '@/lib/report-pages';

it('exports through a smaller server page limit',async()=>{
  const data=Array.from({length:1201},(_,i)=>({id:String(i)}));
  const rows=await reportRows(async start=>({data:data.slice(start,start+300),count:data.length,error:null}));
  expect(rows).toEqual(data);
});
it('accepts an empty ledger',async()=>{
  expect(await reportRows(async()=>({data:[],count:0,error:null}))).toEqual([]);
});
it('rejects gaps, overlap, changed totals and network errors',async()=>{
  const first={data:[{id:'a'}],count:2,error:null};
  for(const next of [first,{...first,data:[]},{...first,count:1},{...first,error:'offline'},{...first,count:10001}]){
    await expect(reportRows(async start=>start?next:first)).rejects.toThrow();
  }
});

it('uses the Moroccan calendar at the year boundary',()=>{
  expect(moroccoMonth(new Date('2025-12-31T23:30:00Z'))).toEqual(['2026-01-01','2026-02-01']);
});

it('adds fractional MAD in centimes and rejects malformed entries',()=>{
  expect(ledgerSum([{amount:'0.10'},{amount:0.2}])).toBe(0.3);
  for(const amount of [null,'','1.009',NaN,Infinity,-1]){
    expect(()=>ledgerSum([{amount}])).toThrow();
  }
});
