// Real GoTrue/PostgREST/Storage tests. Use only a disposable local Supabase stack.
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const { TEST_SUPABASE_URL: url, TEST_SUPABASE_ANON_KEY: anon,
  TEST_SUPABASE_SECRET_KEY: secret, TEST_SUPABASE_DISPOSABLE: disposable } = process.env
if (url !== 'http://127.0.0.1:54321' || disposable !== 'yes' || !anon || !secret) {
  console.error('BLOCKED: disposable loopback Supabase and test credentials required.')
  process.exit(2)
}
const client = key => createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  global: { fetch: (input, init) => {
    if (new URL(input instanceof Request ? input.url : input).origin !== url) throw Error('Unexpected origin')
    return fetch(input, { ...init, redirect: 'error' })
  } }
})
const admin = client(secret)
const ids = []
const pid = randomUUID()
const rid = randomUUID()
const providerId = randomUUID()
let path
let stage = 'setup'
function ok({data,error}) {
  if (error) throw Error('Operation failed')
  return data
}
async function account(role) {
  const email = randomUUID()+'@example.com'
  const password = randomUUID()+'aA1!'
  const {user} = ok(await admin.auth.admin.createUser({email,password,email_confirm:true}))
  ids.push(user.id)
  const profile = ok(await admin.from('profiles').update({role}).eq('id',user.id).select('role').single())
  assert.equal(profile.role,role)
  const db = client(anon)
  assert.equal(ok(await db.auth.signInWithPassword({email,password})).user.id,user.id)
  return {id:user.id,db}
}
async function visible(actor,table,id,expected) {
  const rows = ok(await actor.db.from(table).select('id').eq('id',id))
  assert.equal(rows.length,expected)
}
async function denied(query, code='42501') {
  const {error}=await query
  assert.equal(error?.code,code)
}

async function run() {
  const a=await account('owner'), b=await account('owner'), reviewer=await account('admin')
  const agent=await account('agent'), otherAgent=await account('agent')
  const tech=await account('provider'), otherTech=await account('provider')
  stage='owner isolation'
  await denied(a.db.from('profiles').update({role:'admin'}).eq('id',a.id))
  ok(await a.db.from('properties').insert({id:pid,owner_id:a.id,name:'Fixture',address:'Fixture'}))
  await visible(a,'properties',pid,1)
  await visible(b,'properties',pid,0)
  const args={pid,p_emergency_authorized:false,p_emergency_limit_mad:0,p_co_owner_names:'',
    p_representative_contact:'',p_access_authorization_notes:''}
  ok(await a.db.rpc('update_owner_property_details',args))
  const foreign=await b.db.rpc('update_owner_property_details',{...args,p_emergency_authorized:true,p_emergency_limit_mad:100})
  assert.equal(foreign.error?.message,'Access denied')
  assert.equal(ok(await a.db.from('properties').select('emergency_authorized').eq('id',pid).single()).emergency_authorized,false)

  stage='assignment scope'
  ok(await admin.from('properties').update({assigned_agent_id:agent.id}).eq('id',pid))
  await visible(agent,'properties',pid,1)
  await visible(otherAgent,'properties',pid,0)
  ok(await a.db.from('maintenance_requests').insert({id:rid,property_id:pid,created_by:a.id,
    title:'Fixture',category:'test',description:'Fixture'}))
  ok(await admin.from('service_providers').insert({id:providerId,profile_id:tech.id,
    business_name:'Fixture',specialty:'Fixture',verified:true}))
  ok(await admin.from('service_assignments').insert({provider_id:providerId,request_id:rid}))
  await visible(tech,'maintenance_requests',rid,1)
  await visible(otherTech,'maintenance_requests',rid,0)

  stage='storage isolation'
  path=a.id+'/'+pid+'/fixture.pdf'
  ok(await a.db.storage.from('property-files').upload(path,new Blob(['%PDF-1.4 fixture'],{type:'application/pdf'})))
  ok(await a.db.storage.from('property-files').download(path))
  for(const actor of [b,agent,tech]) {
    const files=ok(await actor.db.storage.from('property-files').list(a.id+'/'+pid))
    assert.equal(files.length,0)
  }
  stage='payment authorization'
  const payment={owner_id:a.id,property_id:pid,amount:10}
  await denied(a.db.from('manual_payments').insert({...payment,status:'confirmed'}))
  const saved=ok(await a.db.from('manual_payments').insert(payment).select('id,status').single())
  assert.equal(saved.status,'pending')
  for(const actor of [b,agent,tech]) await visible(actor,'manual_payments',saved.id,0)
  const review={pid:saved.id,decision:'failed',review_notes:'Disposable test'}
  await denied(a.db.rpc('review_manual_payment',review))
  ok(await reviewer.db.rpc('review_manual_payment',review))
  assert.equal(ok(await a.db.from('manual_payments').select('status').eq('id',saved.id).single()).status,'failed')
  stage='suspension'
  ok(await admin.from('profiles').update({is_suspended:true}).eq('id',a.id).select('id').single())
  await visible(a,'properties',pid,0)
  await visible(a,'manual_payments',saved.id,0)
  await denied(a.db.rpc('update_owner_property_details',args))
}

try {
  await run()
  console.log('PASS: live multi-role assertions')
} catch {
  console.error('FAIL: '+stage)
  process.exitCode=1
} finally {
  // Only remove records tied to this run. Continue cleanup after individual failures.
  const clean=async fn=>{
    try {ok(await fn())} catch {console.error('Fixture cleanup failed');process.exitCode=1}
  }
  if(path) await clean(()=>admin.storage.from('property-files').remove([path]))
  if(ids.length) {
    await clean(()=>admin.from('notifications').delete().in('user_id',ids))
    await clean(()=>admin.from('manual_payments').delete().in('owner_id',ids))
    await clean(()=>admin.from('activity_logs').delete().eq('property_id',pid))
    await clean(()=>admin.from('properties').delete().eq('id',pid))
    await clean(()=>admin.from('service_providers').delete().eq('id',providerId))
    for(const id of ids) await clean(()=>admin.auth.admin.deleteUser(id))
  }
}
