// Anonymous local review. Never submit data or export cookies.
const { chromium } = require('playwright-core')
const fs = require('node:fs')
const base = 'http://127.0.0.1:3148'
const out = __dirname + '/captures'
fs.mkdirSync(out, {recursive:true})
async function review() {
  const browser = await chromium.launch({channel:'chrome', headless:true})
  try {
    const context = await browser.newContext({baseURL:base})
    await context.route('**/*', r => r.request().method()==='GET' && new URL(r.request().url()).origin===base ? r.continue() : r.abort())
    const results = []
    for (const width of [375,390,430,768,1024,1440,1920]) {
      const page = await context.newPage()
      await page.setViewportSize({width,height:width<768?844:1000})
      for (const route of ['','login','signup','forgot-password','reset-password','invite']) {
        const response = await page.goto('/'+route,{waitUntil:'load'})
        await page.evaluate(()=>document.fonts.ready)
        const id = (route||'home')+'-'+width
        await page.screenshot({path:out+'/'+id+'.jpg',type:'jpeg',quality:75,fullPage:true,animations:'disabled'})
        const metrics = await page.evaluate(()=>({
          overflow:document.documentElement.scrollWidth-innerWidth,
          h1:document.querySelectorAll('h1').length,
          lang:document.documentElement.lang,
          dir:document.documentElement.dir,
          brokenAnchors:[...document.links].filter(a=>a.hash&&!document.getElementById(a.hash.slice(1))).length
        }))
        await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
        const issues = await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target]))
        results.push({id,status:response.status(),...metrics,issues})
        fs.writeFileSync(out+'/results.json',JSON.stringify(results,null,2))
      }
      await page.close()
    }
    const page=await context.newPage()
    for(const area of ['owner','admin','agent','provider','app']){
      await page.goto('/'+area+(area==='app'?'':'/dashboard'))
      console.log(area,new URL(page.url()).pathname)
    }
    await page.goto('/')
    await page.locator('a[href="/signup"]:visible').first().click()
    await page.waitForURL(base+'/signup')
    await page.goto('/login')
    await page.locator('a[href="/forgot-password"]').first().click()
    await page.waitForURL(base+'/forgot-password')
    console.log('navigation passed',results.length)
  } finally {await browser.close()}
}
review().catch(e=>{ console.error(e.name, e.message.split('\n')[0].split('?')[0]);process.exitCode=1 })
