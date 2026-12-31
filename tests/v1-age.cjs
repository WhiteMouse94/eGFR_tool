// Requires Playwright; BROWSER_EXECUTABLE may point to an installed Chrome.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage();let submitted;
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname==='/cra/calculator')return route.fulfill({contentType:'text/html',body:readFileSync(path.join(__dirname,'../egfr_tool_mobile_demo.html'))});
   if(u.pathname.endsWith('chart.umd.min.js'))return route.fulfill({contentType:'application/javascript',body:readFileSync(path.join(__dirname,'../vendor/chart.umd.min.js'))});
   if(u.pathname.endsWith('/library'))return route.fulfill({json:{draft:null,version:'synthetic',items:[]}});
   if(u.pathname.endsWith('/session'))return route.fulfill({json:{draftScope:'synthetic'}});
   if(u.pathname.endsWith('/lookup'))return route.fulfill({json:{screeningId:'CN'+u.searchParams.get('screening'),subjectRef:'a'.repeat(16),baselineId:'test-baseline',baselineDigest:'test-digest',age:u.searchParams.get('screening')==='999001'?62:50,sex:'男',locked:true,rows:[{date:'2024-01-01',creatinine:100,included:true},{date:'2025-01-01',creatinine:110,included:true}]}});
   if(u.pathname.endsWith('/preview')||u.pathname.endsWith('/save')){submitted=route.request().postDataJSON();return route.fulfill({status:400,json:{error:'Synthetic request captured; no record saved'}});}
   return route.fulfill({json:{}});
  });
  await page.goto('http://127.0.0.1:3999/cra/calculator');
  await page.waitForFunction(()=>!!entryScope);
  await page.evaluate(()=>{setQuery('999001');return lookupScreening()});
  await page.locator('#age').fill('63');
  await page.evaluate(()=>lookupScreening());
  assert.equal(await page.locator('#age').inputValue(),'63');assert.equal(await page.locator('#age').isEnabled(),true);
  assert.equal(await page.evaluate(()=>lockedBaseline.age),62,'baseline remains unchanged');
  const row=page.locator('#scr-tbody tr[data-type="screening"]');
  await row.locator('.dt-year').fill('26');await row.locator('.dt-month').fill('12');await row.locator('.dt-day').fill('04');await row.locator('.scr-inp').fill('120');
  await page.evaluate(()=>runPreview());
  assert.deepEqual(submitted.ageOverride,{age:63,referenceDate:'2026-12-04'});
  await page.evaluate(()=>lookupScreening());assert.equal(await page.locator('#age').inputValue(),'63');
  await page.evaluate(()=>{setQuery('999002');return lookupScreening()});
  assert.equal(await page.locator('#age').inputValue(),'50');assert.equal(await page.evaluate(()=>ageEdited),false);
  await page.evaluate(()=>resetAll());assert.equal(await page.evaluate(()=>ageEdited),false);
  console.log('PASS: edited age survives lookup, is editable and sent to V1 calculation, and never leaks to another subject.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
