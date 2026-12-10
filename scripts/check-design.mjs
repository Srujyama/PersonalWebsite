import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import {readFile} from 'node:fs/promises';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:5173';
const b=await puppeteer.launch({headless:true,protocolTimeout:30000,args:['--disable-frame-rate-limit']});
const p=await b.newPage();await p.setCacheEnabled(false);await p.bringToFront();
const errors=[];p.on('pageerror',e=>errors.push(String(e)));
const requests=[];p.on('request',request=>requests.push(request.url()));
await p.evaluateOnNewDocument(()=>{
 localStorage.removeItem('theme');
 window.__webglRequests=[];
 const getContext=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...args){if(/webgl/i.test(type))window.__webglRequests.push(type);return getContext.call(this,type,...args);};
});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const go=async(path='/')=>{const r=await p.goto(base+path,{waitUntil:'networkidle0'});assert.equal(r.status(),200,path);await p.evaluate(()=>document.fonts.ready);};
const ready=()=>p.waitForFunction(()=>document.querySelector('.page-atmosphere')?.dataset.motion==='responsive'&&document.body.dataset.reading,{polling:50,timeout:5000});
const widthOK=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Document overflow');
const click=async selector=>{const point=await p.$eval(selector,e=>{e.scrollIntoView({behavior:'instant',block:'center'});const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;const hit=document.elementFromPoint(x,y);if(!(e===hit||e.contains(hit)))throw new Error('Pointer target covered: '+e.textContent);return{x,y};});await p.mouse.click(point.x,point.y);};
const atmosphere=()=>p.$eval('.page-atmosphere',host=>{
 const css=getComputedStyle(host);
 // Check resolved CSS, including the actual planes and their pseudo-elements.
 // A changed custom property alone would not prove it affects the atmosphere.
 const visual=[host,...host.querySelectorAll('*')].flatMap(element=>[null,'::before','::after'].map(pseudo=>{
  const style=getComputedStyle(element,pseudo);
  return [style.transform,style.opacity,style.filter,style.backgroundImage,style.backgroundPosition,style.clipPath];
 }));
 return {edge:css.getPropertyValue('--edge-shift').trim(),pointer:css.getPropertyValue('--pointer-shift').trim(),focus:css.getPropertyValue('--focus-light').trim(),visual:JSON.stringify(visual)};
});
const waitForReading=id=>p.waitForFunction(id=>document.body.dataset.reading===id,{polling:50,timeout:5000},id);
const checkCurrent=async id=>assert.deepEqual(await p.$$eval('.section-map [aria-current]',links=>links.map(link=>[link.dataset.spaceTarget,link.getAttribute('aria-current')])),[[id,'location']],'The current link follows the section being read');
const contrastOK=async()=>{
 const ratios=await p.evaluate(()=>{
  const luminance=color=>{const channels=color.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;};
  const background=luminance(getComputedStyle(document.body).backgroundColor);
  return ['body','.md-section h2','.md-section h2::before','.section-map a','.md-destination'].map(selector=>{
   const pseudo=selector.includes('::before');const element=document.querySelector(selector.replace('::before',''));
   const foreground=luminance(getComputedStyle(element,pseudo?'::before':null).color);
   return {selector,ratio:(Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05)};
  });
 });
 for(const {selector,ratio} of ratios)assert.ok(ratio>=4.5,`${selector} theme contrast ${ratio}`);
};
try{
 await p.setViewport({width:1440,height:960});await go();await ready();
 console.log('Checking restored Markdown identity and current facts');
 assert.equal(await p.$eval('html',e=>e.dataset.theme),'dark','A first visit uses the atmospheric Dark default');
 assert.equal(await p.$eval('h1',e=>e.textContent),'Srujan Yamali');
 assert.ok((await p.$eval('body',e=>getComputedStyle(e).fontFamily)).includes('JetBrains Mono'));
 assert.ok((await p.$eval('h1',e=>getComputedStyle(e,'::before').content)).includes('#'));
 const desktopType=await p.evaluate(()=>({name:parseFloat(getComputedStyle(document.querySelector('h1')).fontSize),body:parseFloat(getComputedStyle(document.body).fontSize),leading:parseFloat(getComputedStyle(document.body).lineHeight)}));
 assert.ok(desktopType.name>=30&&desktopType.name<=34,`Desktop name size: ${desktopType.name}`);
 assert.ok(Math.abs(desktopType.body-15)<=.5&&Math.abs(desktopType.leading-26)<=1,`Desktop reading type: ${JSON.stringify(desktopType)}`);
 assert.ok((await p.$eval('h2',e=>getComputedStyle(e,'::before').content)).includes('##'));
 assert.ok((await p.$eval('.wiki',e=>getComputedStyle(e,'::before').content)).includes('[['));
 assert.ok((await p.$eval('.rows b',e=>getComputedStyle(e,'::before').content)).includes('**'));
 assert.equal(await p.$('.hero, .project-row, .hero-scene, .ambient-space, .space-stage, .space-fallback, .space-pause'),null,'Rejected hero/cards/isolated scene and ambient controls removed');
 assert.equal(await p.$('canvas:not(.intro-overlay canvas)'),null,'The document has no dedicated 3D canvas');
 assert.equal(await p.$eval('.page-atmosphere',e=>e.getAttribute('aria-hidden')),'true');
 assert.ok(await p.$eval('.page-atmosphere',e=>{const rect=e.getBoundingClientRect();return getComputedStyle(e).position==='fixed'&&rect.width>=document.documentElement.clientWidth&&rect.height>=innerHeight;}),'The atmosphere occupies the whole viewport');
 assert.deepEqual(await p.evaluate(()=>window.__webglRequests),[],'Ordinary reading does not request WebGL');
 assert.ok(!requests.some(url=>/\/(?:document-space|three(?:\.module)?(?:\.min)?)\.js(?:\?|$)|\/three\//i.test(url)),'Ordinary reading does not load the retired scene or Three.js');
 for(const id of ['about','experience','research','ventures','work','open-source','contact'])assert.ok(await p.$('#'+id),id);
 for(const fact of ['Sentient OS','Visa','Mercor',"Children's Hospital of Philadelphia",'Cornell University','University of Delaware'])assert.ok((await p.$eval('.experience-list',e=>e.textContent)).includes(fact),fact);
 assert.deepEqual(await p.$$eval('.project-list a',es=>es.map(e=>e.textContent)),['App Sound','FlyFlirt','M&A Toolkit']);
 assert.equal(await p.$$eval('.project-list li',es=>es.length),4);
 assert.ok((await p.$eval('.project-list',e=>e.textContent)).includes('prototype, synthetic data'));
 assert.equal(await p.$$eval('.source-list a',es=>es.length),5);
 assert.ok((await p.$eval('#about',e=>e.textContent)).includes('inference and security at Sentient OS'));
 assert.ok(!(await p.$eval('main',e=>e.textContent)).includes('Windows port'));
 await p.keyboard.press('Tab');
 assert.equal(await p.evaluate(()=>document.activeElement.className),'skip-link');
 assert.ok(await p.$eval('.skip-link',e=>{const r=e.getBoundingClientRect();return r.width>30&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}),'Keyboard skip control is positioned inside the window');
 await p.keyboard.press('Enter');
 await p.waitForFunction(()=>document.activeElement.id==='about',{polling:50});
 assert.ok(await p.$eval('.skip-link',e=>getComputedStyle(e).clipPath!=='none'),'Skip control hides again after focus enters the document');
 const textBaseline=await p.$eval('.text-study-art',e=>e.textContent);
 assert.equal(textBaseline.split('\n').length,16);
 assert.ok(textBaseline.split('\n').every(line=>line.length===60));
 assert.equal(await p.$eval('.resume-link',e=>e.getAttribute('href')),'/Srujan_Yamali_Resume_December_2026.pdf');
 for(const url of new Set(await p.$$eval('a[href^="/"]',es=>es.map(e=>e.getAttribute('href').split('#')[0]).filter(Boolean))))assert.equal((await fetch(base+url)).status,200,url);
 console.log('Checking atmospheric CSS response, actual reading state and native section navigation');
 await p.$eval('#about',e=>e.scrollIntoView({behavior:'instant'}));await waitForReading('about');await checkCurrent('about');
 await p.mouse.move(10,10);await delay(350);const pointerBefore=await atmosphere();const fieldBefore=await p.$eval('.text-study-art',e=>e.textContent);
 await p.mouse.move(1300,720);await delay(350);const pointerAfter=await atmosphere();
 assert.notEqual(pointerAfter.pointer,pointerBefore.pointer,'Pointer input adjusts the atmospheric offset');
 assert.notEqual(await p.$eval('.text-study-art',e=>e.textContent),fieldBefore,'Native text art responds to pointer input');
 assert.notEqual(pointerAfter.visual,pointerBefore.visual,'Pointer input affects the rendered CSS planes');
 await delay(700);const idle=await atmosphere();await delay(350);assert.deepEqual(await atmosphere(),idle,'The atmosphere has no idle animation');
 const nav=await p.$eval('[data-space-target="research"]',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
 const unfocused=await atmosphere();
 await p.mouse.move(nav.x,nav.y);await delay(100);
 assert.equal(await p.$eval('body',e=>e.dataset.reading),'about','Navigation hover keeps the actual reading section');await checkCurrent('about');
 await delay(250);assert.notEqual((await atmosphere()).focus,unfocused.focus,'Link hover lights the atmosphere');
 await p.mouse.move(0,0);await delay(350);
 assert.equal(await p.$eval('body',e=>e.dataset.reading),'about','Hover exit cannot jump the reading section');
 const states=new Set(),scrollVisuals=new Set();
 for(const id of ['about','experience','research','ventures','open-source','contact']){
  await p.$eval('#'+id,e=>e.scrollIntoView({behavior:'instant'}));
  await waitForReading(id);await checkCurrent(id);await delay(250);const state=await atmosphere();states.add(state.edge);scrollVisuals.add(state.visual);
 }
 assert.ok(states.size>1,'Natural reading changes the architectural edge position');
 assert.ok(scrollVisuals.size>1,'Natural reading affects the resolved atmospheric planes');
 await p.evaluate(()=>window.addEventListener('click',event=>{if(event.target.closest('.section-map a'))window.__sectionNavigationPrevented=event.defaultPrevented;}));
 for(const id of ['about','experience','research','ventures','open-source','contact']){
  const selector=`.section-map [data-space-target="${id}"]`;
  assert.equal(await p.$eval(selector,e=>e.getAttribute('href')),'#'+id,'Section navigation uses a native hash link');
  await click(selector);await p.waitForFunction(id=>location.hash==='#'+id,{polling:50},id);await waitForReading(id);await delay(350);await checkCurrent(id);
  assert.equal(await p.evaluate(()=>window.__sectionNavigationPrevented),false,'Native anchor navigation is not cancelled');
  assert.ok(await p.$eval('#'+id,e=>{const nav=document.querySelector('.document-navigation').getBoundingClientRect();const title=e.querySelector('h2').getBoundingClientRect();return title.top>=nav.bottom-2&&title.top<innerHeight;}),`${id} heading is visible below the sticky map`);
 }
 await click('[data-space-target="research"]');
 await p.waitForFunction(()=>location.hash==='#research',{polling:50});
 await waitForReading('research');await p.mouse.move(0,0);await delay(350);const beforeFocus=await atmosphere();
 await p.focus('a.wiki[href="/research/drosophila"]');await delay(350);const focused=await atmosphere();
 assert.notEqual(focused.focus,beforeFocus.focus,'Keyboard focus adjusts atmospheric lighting');assert.notEqual(focused.visual,beforeFocus.visual,'Focus lighting affects the resolved CSS planes');
 assert.equal(await p.$eval('body',e=>e.dataset.reading),'research','Keyboard link focus keeps the reading section');
 await p.evaluate(()=>document.activeElement.blur());await delay(350);assert.equal((await atmosphere()).focus,beforeFocus.focus,'Blur restores atmospheric lighting');
 console.log('Checking themes, responsive reading margin and native studies');
 await click('[data-theme-set="light"]');assert.equal(await p.$eval('html',e=>e.dataset.theme),'light');assert.equal(await p.evaluate(()=>localStorage.getItem('theme')),'light');assert.equal(await p.$eval('[data-theme-set="light"]',e=>e.getAttribute('aria-pressed')),'true');assert.equal(await p.$eval('body',e=>getComputedStyle(e).backgroundColor),'rgb(244, 243, 240)');await delay(200);await contrastOK();
 await click('[data-theme-set="auto"]');assert.ok([null,'auto'].includes(await p.evaluate(()=>localStorage.getItem('theme'))));assert.equal(await p.$eval('[data-theme-set="auto"]',e=>e.getAttribute('aria-pressed')),'true');
 assert.equal(await p.$eval('html',e=>e.dataset.theme),await p.evaluate(()=>{const hour=new Date().getHours();return hour>=7&&hour<19?'light':'dark';}),'Auto resolves from the local clock');
 await click('[data-theme-set="dark"]');assert.equal(await p.$eval('html',e=>e.dataset.theme),'dark');assert.equal(await p.evaluate(()=>localStorage.getItem('theme')),'dark');assert.equal(await p.$eval('[data-theme-set="dark"]',e=>e.getAttribute('aria-pressed')),'true');await delay(200);await contrastOK();
 await p.focus('.coast-study summary');await p.keyboard.press('Enter');assert.equal(await p.$eval('.coast-study',e=>e.open),true,'The coast disclosure opens with the keyboard');
 await click('[data-coast="delaware"]');assert.ok((await p.$eval('.coast-place',e=>e.textContent)).includes('Delaware'));
 await click('[data-coast="berkeley"]');await p.focus('.coast-stage');await p.keyboard.press('ArrowRight');assert.equal(await p.$eval('.coast-motion',e=>e.getAttribute('aria-label')),'Play text animation');const art=await p.$eval('.coast-art',e=>e.textContent);await p.keyboard.press('ArrowRight');assert.notEqual(await p.$eval('.coast-art',e=>e.textContent),art);
 await p.focus('.research-demo summary');await p.keyboard.press('Enter');assert.equal(await p.$eval('.research-demo',e=>e.open),true,'The research disclosure opens with the keyboard');const fly=await p.$eval('.arena pre',e=>e.textContent);await delay(450);assert.notEqual(await p.$eval('.arena pre',e=>e.textContent),fly);
 await p.$eval('.coast-study',e=>e.open=false);await p.$eval('.research-demo',e=>e.open=false);
 for(const width of [320,390,560,768,960,1060,1280,1440,1920]){
  await p.setViewport({width,height:960});await widthOK();
  if([320,390,1920].includes(width)){
   await p.focus('.skip-link');
   assert.ok(await p.$eval('.skip-link',e=>{const r=e.getBoundingClientRect();return r.width>30&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}),`Skip control is window-relative at ${width}`);
   await p.evaluate(()=>document.activeElement.blur());
  }
  assert.equal(await p.$$eval('.file-bar a,.file-bar button,.section-map a',es=>es.filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})),true,`Controls clip at ${width}`);
  assert.ok(await p.$eval('.document-navigation',e=>{const height=e.getBoundingClientRect().height;return getComputedStyle(e).position==='sticky'&&height>=64&&height<120;}),`Sticky section navigation stays compact at ${width}`);
 }
 await p.setViewport({width:390,height:844});
 const phoneType=await p.evaluate(()=>({name:parseFloat(getComputedStyle(document.querySelector('h1')).fontSize),body:parseFloat(getComputedStyle(document.body).fontSize),leading:parseFloat(getComputedStyle(document.body).lineHeight)}));
 assert.ok(phoneType.name>=24&&phoneType.name<=28,`Phone name size: ${phoneType.name}`);
 assert.ok(Math.abs(phoneType.body-14)<=.5&&Math.abs(phoneType.leading-24)<=1,`Phone reading type: ${JSON.stringify(phoneType)}`);
 for(const id of ['about','experience','research','ventures','open-source','contact']){
  await click(`[data-space-target="${id}"]`);await waitForReading(id);await delay(350);
  assert.ok(await p.$eval('#'+id,e=>{const nav=document.querySelector('.document-navigation').getBoundingClientRect();const title=e.querySelector('h2').getBoundingClientRect();return title.top>=nav.bottom-2&&title.top<innerHeight;}),`${id} phone heading is visible below the wrapped map`);
 }
 // Inspect the actual drawing folds at the narrowest supported viewport;
 // closed disclosures cannot expose a drawing-font overflow regression.
 await p.setViewport({width:320,height:720});
 for(const selector of ['.research-demo','.coast-study']){
  await p.$eval(selector,e=>e.open=true);await widthOK();
  assert.ok(await p.$eval(selector,e=>{const diagram=e.querySelector('pre');const box=diagram.getBoundingClientRect();return box.left>=0&&box.right<=document.documentElement.clientWidth+1;}),`${selector} drawing fits at 320px`);
  await p.$eval(selector,e=>e.open=false);
 }
 console.log('Checking static reduced-motion atmosphere and live native reading state');
 await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await go();
 await p.waitForFunction(()=>document.querySelector('.page-atmosphere')?.dataset.motion==='reduced',{polling:50,timeout:5000});
 await delay(350);const reduced=await atmosphere();const reducedField=await p.$eval('.text-study-art',e=>e.textContent);await delay(350);assert.deepEqual(await atmosphere(),reduced,'Reduced motion is static');assert.equal(await p.$eval('.coast-motion',e=>e.getAttribute('aria-label')),'Play text animation');
 await p.mouse.move(300,500);await p.focus('[data-space-target="research"]');await delay(350);assert.deepEqual(await atmosphere(),reduced,'Reduced motion freezes pointer and focus atmosphere changes');
 await click('[data-space-target="research"]');await waitForReading('research');await checkCurrent('research');assert.equal(await p.evaluate(()=>location.hash),'#research');await delay(350);assert.deepEqual(await atmosphere(),reduced,'Reduced motion freezes the atmosphere while native navigation still works');
 await p.$eval('#experience',e=>e.scrollIntoView({behavior:'instant'}));await waitForReading('experience');await checkCurrent('experience');await delay(350);assert.deepEqual(await atmosphere(),reduced,'Reduced motion freezes the atmosphere while reading state still follows scrolling');assert.equal(await p.$eval('.text-study-art',e=>e.textContent),reducedField,'Reduced motion keeps the native text art static');
 await p.emulateMediaFeatures([]);await ready();
 console.log('Checking Cal completion and skip');
 await p.goto(base+'/?intro',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!document.querySelector('.intro-overlay'),{polling:50,timeout:5000});await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.documentElement.classList.contains('intro'),{polling:50});
 await p.goto(base+'/?intro',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!document.querySelector('.intro-overlay'),{polling:50,timeout:5000});await p.waitForFunction(()=>!document.documentElement.classList.contains('intro'),{polling:50,timeout:15000});assert.equal(await p.$('.intro-overlay'),null);
 console.log('Checking complete research documents, downloads and no-JS reading');
 for(const [path,figures] of [['/research/drosophila',2],['/research/redcarpet',6]]){
  await go(path);assert.ok((await p.$eval('body',e=>getComputedStyle(e).fontFamily)).includes('JetBrains Mono'));
  assert.equal(await p.$$eval('h1',es=>es.length),1);assert.equal(await p.$$eval('article figure',es=>es.length),figures);
  for(const url of new Set(await p.$$eval('article a[href^="/"]',es=>es.map(e=>e.getAttribute('href')))))assert.equal((await fetch(base+url)).status,200,url);
  await p.evaluate(async()=>{for(const img of document.images){img.loading='eager';await img.decode();}});
  for(const width of [320,390,768,1440]){await p.setViewport({width,height:960});await widthOK();}
 }
 const d=await readFile('research/drosophila.html','utf8'),r=await readFile('research/redcarpet.html','utf8');assert.ok(d.includes('International Behavioral and Neural')&&d.includes('Janelia Research Campus')&&r.includes('19th International Symposium'));
 await go('/404.html');await widthOK();assert.ok((await p.$eval('main',e=>e.textContent)).includes('404'));
 await p.setJavaScriptEnabled(false);for(const path of ['/','/research/drosophila','/research/redcarpet']){await go(path);await widthOK();assert.equal(await p.$eval('main',e=>getComputedStyle(e).opacity),'1');
  if(path==='/'){
   assert.ok((await p.$eval('.text-study-art',e=>e.textContent)).includes('*'),'The text study has a real no-JS fallback');
   await p.$eval('#research',e=>e.scrollIntoView({behavior:'instant'}));
   assert.equal(await p.$eval('.document-navigation',e=>getComputedStyle(e,'::before').opacity),'1','No-JS sticky wayfinding has an opaque ground');
  }
 }
 await go('/admin.html');assert.equal(await p.$eval('body',e=>e.classList.contains('manuscript-page')),false);
 assert.equal(errors.length,0,errors.join('\n'));
 console.log('PASS: Markdown identity, viewport atmosphere, real CSS pointer/scroll/focus response, native reading/navigation, static idle/reduced motion, themes, typography, 9 widths, visible anchor headings, keyboard studies, Cal, content/articles/downloads, no-JS and admin isolation.');
}finally{await b.close();}
