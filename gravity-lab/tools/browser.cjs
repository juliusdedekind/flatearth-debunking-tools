// Optional offline interaction checks with Playwright and Chromium.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function check(browser,file){
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(resolve(__dirname,'..',file)).href);
  const byId=id=>page.locator('#'+id);
  const click=id=>byId(id).click();
  const omitted=id=>byId(id).evaluate(el=>el.getAttribute('aria-hidden')==='true');
  const values=()=>page.locator('.substitution,.corrections,#lag,#delta').allTextContents();
  const effects=()=>page.locator('.equations').evaluate(panel=>
    panel.getAnimations({subtree:true}).filter(a=>!(a instanceof CSSTransition)).length);
  const replay=id=>byId(id).getByRole('button',{name:/Replay/});
  const reductions=()=>page.locator('.reduction').evaluateAll(panels=>panels.map(panel=>panel.classList.contains('ready')));
  const checkSequence=async id=>{
    const sequence=await byId(id).evaluate(panel=>{
      const read=selector=>{
        const animation=panel.querySelector(selector).getAnimations()[0];
        return [animation?.playbackRate,animation?.effect.getTiming().delay];
      };
      return [read('.swap [aria-hidden]'),read('.swap .substitute'),read('.cancel'),read('[data-step="5"]')];
    });
    assert.ok(sequence.every(([rate])=>rate===.25));
    const [original,replacement,cancel,result]=sequence.map(([,delay])=>delay);
    assert.equal(original,replacement);
    assert.ok(replacement<cancel&&cancel<result);
  };
  async function expectState(weak,slow,animated=true){
    assert.equal(await byId('weakCheck').locator('.pass').count(),Number(weak));
    assert.equal(await byId('slowCheck').locator('.pass').count(),Number(slow));
    assert.equal(await omitted('clockGravity'),animated&&weak);
    assert.equal(await omitted('hoverGravity'),animated&&weak);
    assert.equal(await omitted('clockMotion'),animated&&slow);
    assert.equal(await byId('clockUnit').isVisible(),animated&&weak&&slow);
    assert.equal(await byId('poissonStep').isVisible(),!animated||weak);
    assert.equal(await byId('forceStep').isVisible(),!animated||(weak&&slow));
    assert.deepEqual(await reductions(),[!animated||weak,!animated||(weak&&slow)]);
    assert.equal(await byId('forceSteps').evaluate(el=>el.classList.contains('slow')),!animated||slow);
  }

  await expectState(false,false);
  assert.equal(await page.locator('.replay:visible').count(),0);
  const rate=byId('playbackRate');
  assert.equal(await rate.inputValue(),'0.25');
  const initial=await values();
  assert.match(await byId('clockRate').innerText(),/0\.7648529/);
  // Observe the actual demonstration in order, without prescribing frame times.
  await click('limitBtn');
  await byId('poissonStep').waitFor({state:'visible'});
  // Check the actual flip speed without relying on the browser's frame rate.
  const flip=byId('clockGravity');
  assert.equal(await flip.evaluate(el=>el.getAnimations()[0]?.playbackRate),.25);
  await checkSequence('fieldSteps');
  await rate.selectOption('0.5');
  await page.waitForFunction(()=>document.getElementById('clockGravity').getAnimations()[0]?.playbackRate===.5);
  await byId('limitBtn').evaluate(button=>button.click());
  assert.equal(await byId('limitBtn').innerText(),'Restore previous settings');
  await expectState(true,false);
  assert.equal(await effects(),0);
  await click('limitBtn');
  assert.deepEqual(await values(),initial);
  await rate.selectOption('1');
  await click('limitBtn');
  await page.getByRole('button',{name:'Restore previous settings'}).waitFor();
  await expectState(true,true);
  assert.equal(await byId('clockSign').innerText(),'≈');
  assert.match(await byId('clockRate').innerText(),/0\.99999/);
  const final=await values();
  await rate.selectOption('0.25');
  for(const id of ['fieldSteps','forceSteps']){
    await replay(id).press('Enter');
    await checkSequence(id);
    assert.deepEqual(await values(),final);
  }
  await click('staticBtn');
  await expectState(true,true,false);
  assert.equal(await page.locator('.replay:visible').count(),0);
  assert.equal(await effects(),0);
  assert.deepEqual(await values(),final);
  await click('animatedBtn');
  await click('limitBtn');
  assert.deepEqual(await values(),initial);
  await expectState(false,false);

  // Slow first, then reverse before a flip has time to finish.
  const hover=await byId('hoverRate').textContent();
  await byId('v').press('Home');
  await expectState(false,true);
  assert.equal(await byId('hoverRate').textContent(),hover);
  await byId('v').press('End');
  await expectState(false,false);
  await byId('r').press('End');
  await expectState(true,false);
  await byId('v').press('Home');
  await expectState(true,true);
  await click('stepsBtn');
  assert.equal(await effects(),0);
  assert.equal(await omitted('pressureFactor'),true);
  await byId('pressure').press('ArrowRight');
  assert.equal(await omitted('pressureFactor'),false);
  assert.match(await byId('pressureNumbers').innerText(),/1\.00333/);
  await byId('pressure').press('Home');
  assert.equal(await omitted('pressureFactor'),true);
  assert.ok(await byId('pressureFactor').evaluate(el=>el.getAnimations().length>0));
  await click('staticBtn');
  assert.equal(await omitted('pressureFactor'),false);
  await click('animatedBtn');
  assert.equal(await omitted('pressureFactor'),true);
  await expectState(true,true);

  await page.emulateMedia({reducedMotion:'reduce'});
  await byId('demoSpeed').waitFor({state:'hidden'});
  await page.setViewportSize({width:320,height:740});
  await click('resetBtn');
  assert.ok(await byId('clockFactors').isVisible());
  const pressurePosition=()=>byId('pressure').evaluate(el=>el.getBoundingClientRect().top+scrollY);
  const top=await pressurePosition();
  await byId('pressure').press('ArrowRight');
  assert.equal(await pressurePosition(),top);
  await byId('pressure').press('Home');
  assert.equal(await effects(),0);
  await click('stepsBtn');
  assert.equal(await byId('clockFactors').isVisible(),false);
  assert.ok(await byId('clockRate').isVisible());
  await click('limitBtn');
  await page.getByRole('button',{name:'Restore previous settings'}).waitFor();
  await expectState(true,true);
  assert.equal(await page.locator('.replay:visible').count(),0);
  assert.ok(await page.locator('.reduction').evaluateAll(panels=>panels.every(el=>el.scrollWidth<=el.clientWidth)));
  assert.equal(await effects(),0);
  assert.deepEqual(await values(),final);
  await page.getByRole('button',{name:'Empty space'}).click();
  assert.match(await byId('hoverCorrection').innerText(),/undefined/);
  assert.equal(await byId('clockSign').innerText(),'=');
  await byId('v').press('End');
  await expectState(true,false);
  assert.equal(await effects(),0);
  await page.getByRole('button',{name:'Earth',exact:true}).click();
  await page.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await rate.isVisible(),false);
  const earthHover=await byId('hoverRate').textContent();
  await byId('v').press('End');
  await expectState(true,false);
  assert.equal(await byId('hoverRate').textContent(),earthHover);
  assert.equal(await page.locator('.equations').evaluate(el=>el.scrollWidth>el.clientWidth),false);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(file,'verified equation modes, timed substitutions, replay, independent corrections, numerical results and reduced motion.');
}

(async()=>{
  const browser=await chromium.launch(process.argv.includes('--chrome')?{channel:'chrome'}:{});
  try{
    for(const file of ['index.html','gravity-lab.html'])await check(browser,file);
  }finally{
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
