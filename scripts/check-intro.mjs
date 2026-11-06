import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import {mkdir} from 'node:fs/promises';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:5173';
const dir='.impeccable/review';
await mkdir(dir,{recursive:true});
const browser=await puppeteer.launch({headless:true,args:['--disable-frame-rate-limit']});
try{
 for(const [name,width,height,theme,open] of [
  ['cal-desktop-dark',1440,960,'dark',false],
  ['cal-phone-dark',390,844,'dark',false],
  ['cal-desktop-light',1440,960,'light',false],
  ['cal-phone-light',320,844,'light',false],
  ['cal-visible-study',1440,1200,'dark',true],
 ]){
  const page=await browser.newPage();await page.bringToFront();await page.setViewport({width,height});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.evaluateOnNewDocument(theme=>{
   localStorage.setItem('theme',theme);
   window.__introGlyphs=[];
   const fill=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...args){
    window.__introGlyphs.push({text,x,y,font:this.font,spacing:this.letterSpacing});
    return fill.call(this,text,x,y,...args);
   };
  },theme);
  await page.goto(base+'/?intro',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!document.querySelector('.intro-overlay'),{polling:25,timeout:5000});
  if(open) await page.evaluate(()=>{
   document.querySelector('.coast-study').open=true;
   const pause=document.querySelector('.coast-motion');
   if(pause.getAttribute('aria-label')==='Pause text animation')pause.click();
  });
  await page.waitForFunction(()=>window.__introGlyphs.length>0,{polling:25,timeout:10000});
  const sample=await page.evaluate(()=>{
   const theme=document.querySelector('.theme').getBoundingClientRect();
   const name=document.querySelector('h1');
   const titleStyle=getComputedStyle(name);
   const glyphs=window.__introGlyphs;
   return {
    title:glyphs.filter(g=>g.font.startsWith('450 ')).map(g=>g.text).join(''),
    titleFonts:glyphs.filter(g=>g.font.startsWith('450 ')),
    expectedSpacing:titleStyle.letterSpacing,
    expectedSize:titleStyle.fontSize,
    art:glyphs.filter(g=>/\b[78]px\b/.test(g.font)).length,
    drawing:glyphs.filter(g=>/\b6\.[17]px\b/.test(g.font)).length,
    themeBrackets:glyphs.filter(g=>(g.text==='['||g.text===']')&&g.x>=theme.left&&g.x<=theme.right&&g.y>=theme.top&&g.y<=theme.bottom).map(g=>g.text).join(''),
    mainVisible:getComputedStyle(document.querySelector('main')).opacity,
   };
  });
  assert.equal(sample.title,'SrujanYamali',`${name}: current name is the actual landing text`);
  assert.ok(sample.titleFonts.every(g=>g.font.includes(sample.expectedSize)&&g.spacing===sample.expectedSpacing),`${name}: current font size, weight and tracking`);
  assert.equal(sample.themeBrackets,'[]',`${name}: only the visible theme-choice brackets are drawn`);
  assert.equal(sample.mainVisible,'0',`${name}: text targets are measured while the page stays hidden`);
  assert.ok(sample.art>0,`${name}: visible native text art is part of the Cal handoff`);
  if(open)assert.ok(sample.drawing>0,'A visibly open study remains part of the landing text');
  else assert.equal(sample.drawing,0,`${name}: closed study drawings cannot become ghost text`);
  // All particles have landed when the real page starts its crossfade.
  await page.waitForFunction(()=>Number(document.querySelector('main').style.opacity)>0,{polling:10,timeout:10000});
  await page.screenshot({path:`${dir}/${name}-handoff.png`});
  await page.waitForFunction(()=>!document.documentElement.classList.contains('intro'),{polling:50,timeout:10000});
  assert.equal(await page.$('.intro-overlay'),null);
  assert.equal(await page.$eval('main',e=>getComputedStyle(e).opacity),'1');
  await page.screenshot({path:`${dir}/${name}-final.png`});
  assert.deepEqual(errors,[]);
  console.log(`PASS ${name}: current typography, visible-only text, clean handoff`);
  await page.close();
 }
 // Skip must still reveal the updated layout immediately.
 const page=await browser.newPage();await page.bringToFront();await page.goto(base+'/?intro',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!document.querySelector('.intro-overlay'),{polling:25,timeout:5000});await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.documentElement.classList.contains('intro'),{polling:50});
 assert.equal(await page.$eval('main',e=>getComputedStyle(e).opacity),'1');await page.close();
 console.log('PASS: Cal transition matches the current document on desktop/phone and both themes; closed disclosures stay hidden, visible study remains, Escape works.');
}finally{await browser.close();}
