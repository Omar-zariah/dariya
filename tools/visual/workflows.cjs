// Disposable GitHub-hosted runner only. Never print raw URLs, tokens or page data.
const { chromium } = require('playwright-core')
const { createClient } = require('@supabase/supabase-js')
const { randomUUID } = require('node:crypto')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const env = process.env
const api = 'http://127.0.0.1:54321'
// Next normalizes loopback hosts in middleware redirects. Keep one cookie origin.
const base = 'http://localhost:3000'
if (env.GITHUB_ACTIONS !== 'true' || env.TEST_SUPABASE_DISPOSABLE !== 'yes' ||
    env.NEXT_PUBLIC_SUPABASE_URL !== api || env.TEST_SUPABASE_URL !== api ||
    env.NEXT_PUBLIC_SITE_URL !== base || fs.existsSync('.env.local')) throw Error('Unsafe test target')
const db = createClient(api, env.TEST_SUPABASE_SECRET_KEY, {
  auth:{persistSession:false,autoRefreshToken:false},
  global:{fetch:(u,o)=>{if(new URL(u).origin!==api) throw Error('External request')
    return fetch(u,{...o,redirect:'error'})}}
})
const password = randomUUID()+'Aa2!'
const fixture = {name:'fixture.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n% disposable test fixture\n%%EOF')}
let browser, stage='startup', detail='setup'
const summary=[]
function check(value, reason) { if(!value) throw new Error('check:'+reason) }
async function test(label, fn) {
  stage=label
  detail='setup'
  try { await fn(); summary.push('PASS '+label) }
  catch(e) {
    process.exitCode=1
    const reason = e.message?.startsWith('check:') ? e.message.slice(6) : e.name
    const msg=stage+' / '+detail+' / '+reason
    summary.push('FAIL '+msg)
    console.log('::error title=Workflow::'+msg)
  }
}
async function ok(query) {
  const {error,data}=await query
  check(!error,'database '+(error?.code||'error'))
  return data
}
const row = (table,filter)=>ok(db.from(table).select('*').match(filter).single())
async function visit(page,path) {
  detail='GET '+path.split('?')[0].replace(/[a-f0-9-]{36}/g,'id')
  const res=await page.goto(path,{waitUntil:'load'})
  check(res.status()===200,'HTTP '+res.status())
  await page.locator('[aria-busy=true]').first().waitFor({state:'detached'})
  return new URL(page.url()).pathname
}
async function shortcut(role,expected) {
  const page=pages[role]
  await visit(page,'/'+role+'/dashboard')
  detail=role+' dashboard shortcut'
  await page.locator('.metrics4').waitFor()
  const link=page.locator('.intro4 a')
  check(await link.getAttribute('href')===expected,'wrong shortcut')
  await link.click()
  await page.waitForURL(base+expected)
  await page.locator('h1').first().waitFor()
}
async function submit(page,path,selector,values={},label=Object.keys(values)[0]||'submit') {
  await visit(page,path)
  detail+=' '+label
  const form=page.locator('form'+selector).first()
  check(await form.count(),'form missing')
  const disclosure=form.locator('xpath=ancestor::details[not(@open)]/summary').first()
  if(await disclosure.count())await disclosure.click()
  for(const [key,value] of Object.entries(values)){
    detail='field '+key
    const el=form.locator('[name="'+key+'"]').first()
    const kind=await el.evaluate(e=>e.tagName==='SELECT'?'select':e.type)
    if(kind==='select') await el.selectOption(value)
    else if(kind==='checkbox') await el.setChecked(value)
    else if(kind==='file') await el.setInputFiles(value)
    else await el.fill(value)
  }
  detail=label
  const invalid=await form.evaluate(f=>[...f.elements].find(e=>e.willValidate&&!e.validity.valid)?.name)
  check(!invalid,'invalid '+invalid)
  const pending=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().startsWith(base+'/'))
  await form.evaluate(f=>f.requestSubmit())
  const response=await pending
  check(response.status()<400,'http '+response.status())
  const dest=response.headers()['x-action-redirect']||response.headers().location
  if(dest) check(!/[?&](contact_)?error=/.test(dest),'action rejected')
  await response.finished()
  if (dest) {
    const target=new URL(dest.split(';')[0],base)
    await page.waitForURL(u=>u.pathname===target.pathname)
  }
}
async function pageFor() {
  const context=await browser.newContext({baseURL:base})
  context.setDefaultTimeout(8000)
  await context.route('**/*',r=>[base,api].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
  return context.newPage()
}
const roles=['owner','admin','agent','provider']
const portals=[...roles,'superadmin']
const pages={}, ids={},emails={}
async function account(name) {
  const role=name==='other'?'owner':name
  const email=emails[name]=randomUUID()+'@example.com'
  const {user}=await ok(db.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:'Fixture '+name}}))
  ids[name]=user.id
  await ok(db.from('profiles').update({role}).eq('id',user.id).select('id').single())
  const page=pages[name]=await pageFor()
  await submit(page,'/login',':has([name=password])',{email,password},'login')
  await page.waitForURL('**/'+role+'/dashboard*')
}
async function run(){
  for(let i=0;i<60;i++){
    if(await fetch(base).then(r=>r.ok).catch(()=>false))break
    await new Promise(resolve=>setTimeout(resolve,500))
  }
  browser=await chromium.launch({channel:'chrome',headless:true})
  for(const name of [...portals,'other'])await test('login '+name,()=>account(name))
  await test('superadmin overview',async()=>{
    const page=pages.superadmin
    for(const lang of ['fr','ar','en']){
      const path='/superadmin/dashboard'
      check(await visit(page,'/api/locale?lang='+lang+'&next='+path)===path,'overview destination')
      check(await page.locator('tbody tr').count()===5,'role breakdown')
      check(await page.locator('html').getAttribute('lang')===lang,'overview language')
      for(const tab of ['home','staff','pricing','subscriptions','payments','history']){
        check(await visit(page,path+'?tab='+tab)===path,'governance tab')
        await page.locator('main article h2').first().waitFor({timeout:10000})
        for(const width of [375,1440]){
        await page.setViewportSize({width,height:850})
        await page.evaluate(()=>document.fonts.ready)
        check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overview overflow')
        }
      }
    }
  })
  await test('operations inheritance',async()=>{
    for(const section of ['dashboard','customers','finances','maintenance','providers','inspections','support','properties']){
      const path='/admin/'+section
      check(await visit(pages.superadmin,path)===path,'operations access')
    }
  })
  const {owner:o,admin:a,agent:g,provider:p,other:b}=pages
  for(const role of ['public',...roles]) await test('responsive '+role,async()=>{
    const page=pages[role]||await pageFor()
    const path=role==='public'?'/':'/'+role+'/dashboard'
    const original=page.viewportSize()
    const timeout=20000
    try {
      for(const lang of ['ar','en','fr']){
        check(await visit(page,'/api/locale?lang='+lang+'&next='+path)===path,'destination')
        detail=lang+' dashboard readiness'
        await page.locator('h1').first().waitFor({timeout})
        if(role!=='public'){
          await page.locator('.metrics4').waitFor({timeout})
          await page.locator('.toggle4:enabled').waitFor({state:'attached',timeout})
        }
        await page.evaluate(()=>document.fonts.ready)
        check(await page.locator('html').getAttribute('lang')===lang,'language')
        check(await page.locator('html').getAttribute('dir')===(lang==='ar'?'rtl':'ltr'),'direction')
        check(await page.locator('.locales [aria-current]:visible').getAttribute('lang')===lang,'selection')
        for(const width of [375,390,430,768,1024,1440,1920]){
          detail=lang+' '+width
          await page.setViewportSize({width,height:900})
          check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow')
          if(role==='public'&&(width===375||width===1440)){
            detail=lang+' '+width+' visit planner'
            await page.locator('.quote-message button:enabled').waitFor({state:'attached',timeout})
            if(width===375){
              const menu=page.locator('.phone-menu')
              await menu.locator('summary').click()
              check(await menu.locator('[aria-current]:visible').getAttribute('lang')===lang,'mobile language')
              await menu.locator('a[href="#rooms"]').click()
              await page.waitForURL('**/#rooms')
              check(!await menu.locator('nav').isVisible(),'menu did not close')
            }
            check(await page.locator('.coast-nav').evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>0),'header corners')
            const rooms=page.locator('.floor-plan button')
            const options=page.locator('.room-options button')
            for(const i of [1,2,3,0]){
              await rooms.nth(i).click()
              check(await options.nth(i).getAttribute('aria-pressed')==='true','room selection')
              check(await page.locator('.room-tip strong').innerText()===await rooms.nth(i).getAttribute('aria-label'),'room description')
            }
            await options.nth(1).press('Enter')
            check(await rooms.nth(1).getAttribute('aria-pressed')==='true','keyboard selection')
            detail=lang+' '+width+' preparation checklist'
            const labels=page.locator('.check-paper label')
            const progress=page.locator('.check-paper progress')
            for(const [step,i] of [0,1,2,3,3,2,1,0].entries()){
              await labels.nth(i).click()
              const expected=step<4?step+1:7-step
              check(await progress.evaluate(e=>e.value)===expected,'progress mismatch')
              check(await page.locator('.check-paper input:checked').count()===expected,'checkbox count')
            }
            check(await progress.evaluate(e=>e.value===0&&e.max===4),'checklist reset')
            await page.locator('.check-paper a').click()
            await page.waitForURL('**/#contact')
            check(await page.locator('#quote-message').inputValue()==='','checklist changed quote')
          }
          if(width===375&&role!=='public'){
            const shortcuts=page.locator('.quick-nav a')
            check(await shortcuts.count()===3&&await shortcuts.first().isVisible(),'mobile shortcuts')
            check(await shortcuts.first().getAttribute('aria-current')==='page','current dashboard')
            detail=lang+' open shortcut'
            const destination=await shortcuts.nth(1).getAttribute('href')
            await shortcuts.nth(1).click({timeout})
            await page.waitForURL(base+destination,{timeout})
            await page.locator('.trail a').waitFor({timeout})
            detail=lang+' return via breadcrumb'
            check(await page.locator('.trail a').getAttribute('href')===path,'breadcrumb destination')
            await page.locator('.trail a').click({timeout})
            detail=lang+' dashboard URL after breadcrumb'
            await page.waitForURL(base+path,{timeout})
            detail=lang+' dashboard content after breadcrumb'
            await page.locator('.metrics4').waitFor({timeout})
            check(await page.locator('html').getAttribute('lang')===lang,'language changed on return')
            detail=lang+' expand menu'
            await page.locator('.toggle4').click({timeout})
            await page.locator('#links4').waitFor({timeout})
            detail=lang+' collapse menu'
            await page.locator('.toggle4').click({timeout})
            await page.locator('#links4').waitFor({state:'hidden',timeout})
          }
        }
      }
    } finally {
      const lastStep=detail
      if(original)await page.setViewportSize(original)
      await visit(page,'/api/locale?lang=fr&next='+path)
      detail=lastStep
    }
  })
  await test('locales',async()=>{
    const page=await pageFor()
    for(const lang of ['ar','en','fr']){
      check(await visit(page,'/api/locale?lang='+lang+'&next=/')==='/','return URL')
      check(await page.locator('html').getAttribute('lang')===lang,'locale cookie')
      check(await page.locator('html').getAttribute('dir')===(lang==='ar'?'rtl':'ltr'),'direction')
    }
  })
  await test('registration',async()=>{
    const page=await pageFor()
    await submit(page,'/signup',':has([name=country])',{email:randomUUID()+'@example.com',password,full_name:'Fixture registration',country:'France 🇫🇷',phone:'+212600000001'},'signup')
    await page.waitForURL('**/owner/dashboard*')
    check((await row('profiles',{full_name:'Fixture registration'})).role==='owner','signup role')
  })
  for(const role of roles)await test(role+' routes',async()=>{
    for(const dir of fs.readdirSync('src/app/'+role)){
      const path='/'+role+'/'+dir
      if(!fs.existsSync('src/app'+path+'/page.tsx'))continue
      check(await visit(pages[role],path)===path,'unexpected redirect')
      check(await pages[role].locator('h1').count()>0,'missing heading')
    }
  })
  for(const role of portals)await test(role+' redirects',async()=>{
    for(const other of portals.filter(r=>r!==role && !(role==='superadmin' && r==='admin'))){
      detail='cross-role '+other
      const res=await pages[role].request.get('/'+other+'/dashboard',{maxRedirects:0})
      check([307,308].includes(res.status()),'redirect status '+res.status())
      const location=new URL(res.headers().location,base)
      check(location.origin===base,'redirect origin changed')
      check(location.pathname==='/'+role+'/dashboard','unexpected destination '+location.pathname.replace(/[^a-z/]/gi,''))
      const actual=await visit(pages[role],'/'+other+'/dashboard')
      check(actual==='/'+role+'/dashboard','browser destination '+actual.replace(/[^a-z/]/gi,''))
    }
  })
  for(const role of roles)await test(role+' profile',async()=>{
    await submit(pages[role],'/'+role+'/settings',':has([name=full_name])',{full_name:'Updated '+role,phone:'+212600000002'},'profile')
    check((await row('profiles',{id:ids[role]})).full_name==='Updated '+role,'profile persistence')
  })
  let property_id,provider_id
  const own={owner_id:ids.owner}
  await test('property intake',async()=>{
    await submit(o,'/owner/properties',':has([name=property_type])',{name:'Fixture Tangier',city:'Tangier',address:'Synthetic test address',bedrooms:'2',surface_m2:'80'})
    const home=await row('properties',own)
    property_id=home.id
    check(home.status==='pending_verification','wrong intake state')
    await shortcut('admin','/admin/properties')
    await submit(o,'/owner/properties/'+property_id,':has([name=co_owner_names])',{co_owner_names:'Test contact'})
    check((await row('properties',own)).co_owner_names==='Test contact','property edit')
  })
  const scoped={property_id}
  await test('private documents',async()=>{
    await submit(o,'/owner/documents',':has([name=file])',{property_id,category:'ownership',file:fixture})
    const doc=await row('documents',scoped)
    check(doc.verification_status==='pending_review','deed intake')
    await visit(b,'/owner/documents')
    check(!(await b.content()).includes(doc.storage_path),'foreign file')
    await submit(a,'/admin/properties',':has([name=document_id])')
    check((await row('documents',scoped)).verification_status==='verified','deed review')
  })
  await test('approve property',async()=>{
    await submit(a,'/admin/properties',':has([name=property_id]):not(:has([name=reason]))')
    check((await row('properties',own)).status==='active','activation')
  })
  await test('private download and removal',async()=>{
    const path='/owner/documents'
    await submit(o,path,':has([name=file])',{property_id,category:'other',file:{...fixture,name:'temporary.pdf'}})
    const doc=await row('documents',{property_id,category:'other'})
    await visit(o,path)
    const link=await o.locator('a[href*="temporary.pdf"]').first().getAttribute('href')
    check(new URL(link).origin===api,'signed URL origin')
    const download=await o.request.get(link,{maxRedirects:0})
    check(download.ok()&&(await download.body()).equals(fixture.buffer),'download bytes')
    await submit(o,path,':has([name=document_id][value="'+doc.id+'"])')
    check(!(await ok(db.from('documents').select('id').eq('id',doc.id))).length,'document retained')
    check(!(await o.request.get(link,{maxRedirects:0})).ok(),'file retained')
  })
  await test('property photo',async()=>{
    const buffer=await o.screenshot({clip:{x:0,y:0,width:10,height:10}})
    await submit(o,'/owner/documents',':has([name=file])',{property_id,category:'photo',file:{name:'test.png',mimeType:'image/png',buffer}})
    const image=await row('property_images',scoped)
    check(image.storage_path.startsWith(ids.owner+'/'+property_id+'/'),'photo path')
    await visit(o,'/owner/properties/'+property_id)
    await o.locator('img[src*="test.png"]').first().waitFor()
  })
  await test('provider verification',async()=>{
    const sp=await ok(db.from('service_providers').insert({profile_id:ids.provider,business_name:'Fixture technician',specialty:'Test'}).select().single())
    provider_id=sp.id
    await submit(a,'/admin/providers',':has([name=provider_id])')
    check((await row('service_providers',{id:provider_id})).verified,'verification')
  })
  await test('maintenance lifecycle',async()=>{
    const m='/owner/maintenance', staff='/admin/maintenance'
    await submit(o,m,':has([name=title])',{property_id,title:'Test request',description:'Synthetic fixture request for integration tests'})
    const req=await row('maintenance_requests',scoped)
    const request_id=req.id
    await submit(a,staff,':has([name=next_status][value=reviewed])',{},'review')
    await submit(a,staff,':has([name=provider_id]):not(:has([name=scope]))',{request_id,provider_id},'assign')
    await row('service_assignments',{request_id,provider_id})
    await submit(p,'/provider/quotations',':has([name=scope])',{request_id,labor_amount:'100',materials_amount:'50',tax_amount:'0',coordination_fee_mad:'0',scope:'Test quote fixture'},'quote')
    const q=await row('maintenance_quotes',{request_id})
    check(Number(q.amount)===150,'quote total')
    await shortcut('provider','/provider/quotations')
    await shortcut('owner',m)
    await visit(b,'/owner/dashboard')
    check(await b.locator('.panels4').getByText('Test quote fixture').count()===0,'other owner quote visible')
    check((await row('maintenance_requests',{id:request_id})).status==='quoted','provider transition')
    await submit(o,m,':has([name=decision][value=rejected])',{},'reject')
    check((await row('maintenance_requests',{id:request_id})).status==='reviewed','reject state')
    await submit(a,staff,':has([name=scope])',{request_id,provider_id,amount:'125',scope:'Revised fixture quote'},'revised quote')
    await submit(o,m,':has([name=decision][value=approved])',{},'approve')
    for(const next of ['in_progress','completed','closed']){
      await submit(next==='closed'?o:p,next==='closed'?m:'/provider/jobs',':has([name=next_status][value='+next+'])',{},next)
      check((await row('maintenance_requests',{id:request_id})).status===next,'state')
    }
  })
  await test('inspections and reports',async()=>{
    await submit(o,'/owner/inspections',':has([name=inspection_type])',{property_id})
    const i=await row('inspections',scoped)
    await submit(a,'/admin/inspections',':has([name=agent_id])',{date:'2030-01-02',agent_id:ids.agent})
    const path='/agent/inspections?selected='+i.id
    await shortcut('agent',path)
    for(const area of ['entrance','living_room','kitchen','bathroom','bedrooms','windows','doors','electricity','plumbing','general'])
      await submit(g,path,':has([name=area][value='+area+']):has(select)',{condition:area==='doors'?'attention':'not_checked',notes:'Test only'},area)
    await submit(g,path,':has(input[name=area][value=doors]):has(input[name=condition])',{},'anomaly')
    await row('maintenance_requests',{property_id,created_by:ids.agent})
    await submit(g,path,':has([name=file])',{file:fixture,caption:'Test fixture'})
    await submit(g,path,':has([name=findings])',{findings:'Disposable test only. No actual inspection.'})
    check((await row('inspections',{id:i.id})).status==='completed','completion')
    for(const actor of [o,g,a,b,p]){
      const res=await actor.request.get('/api/reports/inspection?id='+i.id)
      check([o,g,a].includes(actor)?res.status()===200:[403,404].includes(res.status()),'report scope '+res.status())
    }
  })
  const finance='/admin/finances'
  await test('rentals and ledger',async()=>{
    await submit(a,finance,':has([name=full_name])',{property_id,full_name:'Fixture tenant'})
    const tenant_id=(await row('tenants',scoped)).id
    await submit(a,finance,':has([name=tenant_id])',{property_id,tenant_id,start_date:'2026-01-01',monthly_rent:'1000'})
    await row('rental_contracts',{tenant_id})
    const date='2026-02-01'
    await submit(a,finance,':has([name=reference]):has([name=date])',{property_id,date,amount:'1000',reference:'fixture-rent'})
    await submit(a,finance,':has([name=note]):has([name=date])',{property_id,date,amount:'10',note:'fixture-expense'})
    for(const actor of [o,b,a,p,g,pages.superadmin]){
      const res=await actor.request.get('/api/reports/finance')
      check(res.headers()['cache-control']?.includes('no-store'),'ledger caching')
      check(res.status()===([g,p].includes(actor)?403:200),'export status')
      const csv=await res.text()
      for(const marker of ['fixture-rent','fixture-expense'])check(csv.includes(marker)===[o,a,pages.superadmin].includes(actor),'ledger scope')
    }
  })
  await test('utilities and subscription',async()=>{
    await submit(a,finance,':has([name=period_month])',{property_id,period_month:'2026-01',amount:'100'})
    await row('utility_bills',scoped)
    await submit(a,finance,':has([name=owner_id])',{property_id,owner_id:ids.owner,plan_id:'basic'})
    await row('subscriptions',scoped)
  })
  await test('payment review',async()=>{
    await submit(o,'/owner/finances',':has([name=payment_type])',{property_id,amount:'100',reference_code:'Test only'})
    const payment=await row('manual_payments',own)
    check(payment.status==='pending','initial status')
    await submit(a,finance,':has([name=status][value=failed])')
    const reviewed=await row('manual_payments',own)
    check(reviewed.status==='failed'&&reviewed.verified_by===ids.admin,'review')
  })
  await test('support ticket',async()=>{
    await submit(o,'/owner/support',':has([name=subject])',{subject:'Test ticket',body:'Synthetic ticket content'})
    await submit(a,'/admin/support',':has([name=ticket_id])',{status:'resolved'})
    check((await row('support_tickets',{user_id:ids.owner})).status==='resolved','resolution')
  })
  for(const lang of ['fr','en','ar']) await test('public quote '+lang,async()=>{
    const email=randomUUID()+'@example.com'
    const page=await pageFor()
    try { await checkQuote(page,lang,email) }
    finally { await page.context().close() }
  })
  async function checkQuote(page,lang,email){
    await page.setViewportSize({width:lang==='en'?1440:375,height:900})
    await page.emulateMedia({reducedMotion:'reduce'})
    await visit(page,'/api/locale?lang='+lang+'&next=/')
    await page.locator('.opening a[href="#contact"]').click()
    await page.waitForURL('**/#contact')
    const service=page.locator('[name=service_interest]')
    check(await service.inputValue()==='Advice','default interest')
    const interest=lang==='fr'?'Advice':lang==='ar'?'One-time Inspection':'Basic Care'
    if(lang!=='fr'){
      await page.locator(lang==='ar'?'.single-visit a':'.plans4 a[href*="Basic%20Care"]').click()
      await page.waitForURL('**/?service=*#contact')
      check(await service.inputValue()===interest,'interest selection')
    }
    const form=page.locator('#contact form')
    const message=form.locator('textarea')
    const helper=form.locator('button[type=button]')
    const draft='Synthetic test inquiry '+lang
    await form.locator('[name=full_name]').fill('Testing contact')
    await form.locator('[name=email]').fill(email)
    await message.fill('Short')
    check(!await message.evaluate(e=>e.checkValidity()),'short message accepted')
    await message.fill(draft)
    await helper.click()
    const saved=await message.inputValue()
    check(saved.startsWith(draft+'\n\n')&&saved.length>draft.length+20,'draft lost')
    check(await helper.isDisabled(),'duplicate helper')
    await message.fill(draft)
    check(await helper.isEnabled(),'helper after edit')
    await helper.click()
    check(!await form.evaluate(f=>f.checkValidity()),'missing consent accepted')
    await form.locator('[name=consent_accepted]').check()
    check(await form.evaluate(f=>f.checkValidity()),'invalid inquiry')
    await form.locator('.ink-button').click()
    await page.locator('#contact [role=status]').waitFor()
    const inquiry=await row('contact_inquiries',{email})
    check(inquiry.status==='new','initial inquiry status')
    check(inquiry.consent_accepted===true,'saved consent')
    check(inquiry.message===saved,'saved message')
    check(inquiry.service_interest===interest,'saved service')
    await visit(a,'/admin/support')
    check(await a.getByText(saved,{exact:true}).count()===1,'admin message')
    await submit(a,'/admin/support',':has([name=inquiry_id][value="'+inquiry.id+'"])',{status:'contacted'})
    check((await row('contact_inquiries',{email})).status==='contacted','inquiry status')
  }
  await test('owner isolation',async()=>{
    check(!!property_id,'missing home')
    for(const path of ['properties','maintenance','finances','inspections','properties/'+property_id]){
      const res=await b.goto('/owner/'+path)
      check([200,404].includes(res.status()),'unexpected HTTP status')
      check(!(await b.content()).includes('Fixture Tangier'),'foreign property')
    }
  })
  await test('notifications',async()=>{
    await submit(o,'/owner/notifications',':has([name=id])',{},'read one')
    check((await ok(db.from('notifications').select('id').eq('user_id',ids.owner).not('read_at','is',null))).length===1,'read one')
    await submit(o,'/owner/notifications',':has-text("Tout marquer")',{},'read all')
    check(!(await ok(db.from('notifications').select('id').eq('user_id',ids.owner).is('read_at',null))).length,'unread left')
  })
  await test('property refusal',async()=>{
    await submit(b,'/owner/properties',':has([name=property_type])',{name:'Other fixture',city:'Tangier',address:'Second synthetic test',bedrooms:'1',surface_m2:'40'})
    const second=await row('properties',{owner_id:ids.other})
    await submit(a,'/admin/properties',':has([name=reason]):has([name=property_id][value="'+second.id+'"])',{reason:'Test refusal fixture'})
    check((await row('properties',{id:second.id})).status==='paused','refusal status')
    await visit(o,'/owner/properties')
    check(!(await o.content()).includes('Other fixture'),'reverse isolation')
  })
  await test('provider registration',async()=>{
    await submit(a,'/admin/providers',':has([name=business_name])',{business_name:'Test directory',specialty:'Test maintenance'})
    check(!(await row('service_providers',{business_name:'Test directory'})).verified,'automatic verification')
  })
  await test('invitation',async()=>{
    const email=randomUUID()+'@example.com'
    const adminTab=await a.context().newPage()
    let clientErrors=0
    adminTab.on('pageerror',()=>clientErrors++)
    await visit(adminTab,'/admin/customers')
    const form=adminTab.locator('form:has([name=role])')
    await form.locator('[name=role]').selectOption('provider')
    await form.locator('[name=email]').fill(email)
    await form.locator('[name=business_name]').fill('Invitation Fixture')
    await form.locator('[name=specialty]').fill('Test')
    detail='create invitation'
    const response=adminTab.waitForResponse(r=>r.request().method()==='POST'&&r.url().startsWith(base+'/admin/customers'))
    await form.locator('button[type=submit]').click()
    const post=await response
    check(post.status()<400,'invitation response')
    check(await ok(db.from('user_invitations').select('id').eq('email',email).single()),'invitation write')
    detail='invitation result'
    check(post.status()===200,'response status '+post.status())
    check((await post.text()).includes('inviteUrl'),'missing action result')
    const displayed=adminTab.locator('[role=status] [data-invitation-link]')
    try { await displayed.waitFor() } catch {
      check(false,'confirmation absent, client errors '+clientErrors+', form '+await form.count()+', alerts '+await adminTab.locator('[role=alert]').count())
    }
    const link=(await displayed.innerText()).match(/\/invite\?token=[a-f0-9]{64}/)?.[0]
    check(!!link,'invitation link')
    check(new URL(adminTab.url()).search==='' ,'invitation in admin URL')
    await adminTab.close()
    const invited=await pageFor()
    await submit(invited,link,':has([name=token])',{full_name:'Invited Fixture',password},'activate')
    check(new URL(invited.url()).pathname==='/provider/dashboard','landing')
    const invite=await row('user_invitations',{email})
    check(!!invite.accepted_at,'unused invitation')
    check((await row('service_providers',{profile_id:invite.accepted_by})).verified===false,'unverified provider')
  })
  await test('plan pricing',async()=>{
    await submit(pages.superadmin,'/superadmin/dashboard?tab=pricing',':has([name=target][value=basic])',{price:'105',confirm:true})
    check(Number((await row('subscription_plans',{id:'basic'})).monthly_mad)===105,'plan price')
  })
  await test('inspection cancellation',async()=>{
    await submit(o,'/owner/inspections',':has([name=inspection_type])',{property_id,inspection_type:'move_in'})
    const appointment=await row('inspections',{property_id,inspection_type:'move_in'})
    await submit(a,'/admin/inspections',':has([name=reason]):has([name=inspection_id][value="'+appointment.id+'"])')
    check((await row('inspections',{id:appointment.id})).status==='cancelled','cancel')
  })
  await test('suspension',async()=>{
    await submit(a,'/admin/customers',':has([name=user_id][value="'+ids.owner+'"])',{},'suspend')
    check(await visit(o,'/owner/dashboard')==='/login','session not blocked')
    check((await o.request.get('/api/reports/finance')).status()===403,'suspended export')
    await submit(a,'/admin/customers',':has([name=user_id][value="'+ids.owner+'"])',{},'reactivate')
    check(await visit(o,'/owner/dashboard')==='/owner/dashboard','reactivation')
  })
  await test('logout',async()=>{
    await submit(b,'/owner/dashboard',':has-text("Se déconnecter")')
    check(await visit(b,'/owner/dashboard')==='/login','session retained')
  })
  await test('password recovery',async()=>{
    const page=await pageFor()
    await submit(page,'/forgot-password',':has([name=email])',{email:emails.other},'reset request')
    detail='local mail delivery'
    const mail=async path=>(await fetch('http://127.0.0.1:54324/api/v1/'+path,{redirect:'error'})).json()
    let message
    for(let i=0;i<15 && !message;i++){
      const {messages}=await mail('messages')
      message=messages.find(m=>m.To.some(t=>t.Address===emails.other))
      if(!message)await new Promise(r=>setTimeout(r,500))
    }
    check(message,'no recovery email')
    const {HTML}=await mail('message/'+message.ID)
    const href=HTML.match(/href="([^"]+\/auth\/v1\/verify[^"]+)"/)?.[1]?.replaceAll('&amp;','&')
    check(href && new URL(href).origin===api,'unexpected recovery origin')
    detail='callback'
    await page.goto(href)
    await page.waitForURL('**/reset-password*')
    const replacement=randomUUID()+'bB1!'
    await submit(page,'/reset-password',':has([name=password])',{password:replacement},'update password')
    const fresh=await pageFor()
    await submit(fresh,'/login',':has([name=password])',{email:emails.other,password:replacement},'updated credentials')
    await fresh.waitForURL('**/owner/dashboard*')
  })
}
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1'],{stdio:'ignore'})
run().catch(()=>{process.exitCode=1; console.log('::error::Browser setup failed')}).finally(async()=>{
  server.kill()
  await browser?.close()
  if(env.GITHUB_STEP_SUMMARY)fs.appendFileSync(env.GITHUB_STEP_SUMMARY,summary.map(line=>'- '+line).join('\n')+'\n')
})
