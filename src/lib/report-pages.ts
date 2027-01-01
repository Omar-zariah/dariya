type Page<T> = {data:T[] | null; count:number | null; error:unknown};

// Callers must order by the unique id and use an exact count on each page.
export async function reportRows<T extends {id:string}>(
  fetchPage:(start:number,end:number)=>PromiseLike<Page<T>>
):Promise<T[]> {
  const rows:T[]=[];
  const seen=new Set<string>();
  let total:number | undefined;
  do {
    const {data,count,error}=await fetchPage(rows.length,rows.length+499);
    if(error || !data || count===null || count>10000 || (total!==undefined && count!==total))
      throw new Error('Report unavailable or changed');
    total=count;
    if((!data.length && total>rows.length) || rows.length+data.length>total)
      throw new Error('Incomplete report');
    for(const row of data){
      if(seen.has(row.id)) throw new Error('Overlapping report pages');
      seen.add(row.id);
      rows.push(row);
    }
  } while(rows.length<total);
  return rows;
}
