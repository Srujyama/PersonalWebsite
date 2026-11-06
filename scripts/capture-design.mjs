import puppeteer from 'puppeteer';
import {mkdir} from 'node:fs/promises';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:5173';
const dir='.impeccable/review';await mkdir(dir,{recursive:true});
const b=await puppeteer.launch({headless:true,args:['--disable-frame-rate-limit']});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(const [name,width,height,path,theme] of [
  ['desktop',1440,960,'/','dark'],['compact-desktop',1280,800,'/','dark'],['wide-desktop',1920,1080,'/','dark'],['tablet',960,960,'/','dark'],['mobile',390,844,'/','dark'],['mobile-320',320,720,'/','dark'],
  ['light-desktop',1440,960,'/','light'],['light-mobile',390,844,'/','light'],
  ['article-desktop',1440,960,'/research/redcarpet','dark'],['article-mobile',390,844,'/research/drosophila','dark'],['404-mobile',390,844,'/404.html','dark']
 ]){
  const p=await b.newPage();await p.setViewport({width,height,deviceScaleFactor:1});await p.evaluateOnNewDocument(t=>localStorage.setItem('theme',t),theme);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(base+path,{waitUntil:'networkidle0'});await p.evaluate(async()=>{await document.fonts.ready;for(const img of document.images){img.loading='eager';await img.decode().catch(()=>{});}});
  if(path==='/') {await p.waitForFunction(()=>!!document.body.dataset.reading,{polling:100});}
  await p.screenshot({path:`${dir}/${name}.png`,fullPage:true});
  if(path==='/') await p.screenshot({path:`${dir}/${name}-viewport.png`});
  if(name==='desktop'||name==='mobile'){await p.keyboard.press('Tab');await p.screenshot({path:`${dir}/${name}-skip.png`});await p.keyboard.press('Enter');await delay(1100);}
  console.log(name,await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,theme:document.documentElement.dataset.theme})),errors);
  if(name==='desktop') for(const [id,shot] of [['experience','desktop-experience'],['research','desktop-research'],['ventures','desktop-projects'],['open-source','desktop-source']]){
   await p.evaluate(id=>{document.querySelector('#'+id).scrollIntoView({behavior:'instant'});},id);await delay(1100);await p.screenshot({path:`${dir}/${shot}.png`});
  }
  if(name==='mobile'){
   await p.evaluate(()=>{document.querySelector('#research').scrollIntoView({behavior:'instant'});});await delay(1100);await p.screenshot({path:`${dir}/mobile-research.png`});await p.$eval('#open-source',e=>e.scrollIntoView({behavior:'instant'}));await delay(1100);await p.screenshot({path:`${dir}/mobile-source.png`});
  }
  await p.close();
 }
}finally{await b.close();}
