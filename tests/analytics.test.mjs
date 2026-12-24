import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const source=readFileSync(new URL('../src/analytics.js',import.meta.url),'utf8')
function setup(choice=null){
  const storage=new Map(choice?[['vocal-stage-analytics-consent-v1',choice]]:[]),loads=[],buttons=new Map(),listener=new Map(),docListener=new Map()
  const banner={hidden:false,offsetHeight:100,setAttribute(){},querySelector(sel){return {addEventListener(_,fn){buttons.set(sel,fn)}}}}
  const parent={insertBefore(script){loads.push(script.src)}}
  const doc={readyState:'complete',body:{dataset:{},classList:{contains:()=>false},append(){}},documentElement:{style:{setProperty(){},removeProperty(){}}},querySelector:()=>null,querySelectorAll:()=>[],referrer:'',title:'Vocal Stage',scripts:[{parentNode:parent,src:''}],createElement:tag=>tag==='aside'?banner:{},getElementsByTagName:()=>[{parentNode:parent}],addEventListener:(type,fn)=>docListener.set(type,fn)}
  const ctx={document:doc,location:{protocol:'https:',origin:'https://example.test',pathname:'/vocal-stage/',search:'',hash:'',href:'https://example.test/vocal-stage/',reload(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},addEventListener:(type,fn)=>listener.set(type,fn),URL,Element:class{},innerHeight:900,scrollY:0}
  ctx.window=ctx;vm.runInNewContext(source,ctx)
  const calls=()=>Array.from(ctx.ym?.a??[],a=>Array.from(a))
  return {ctx,storage,loads,buttons,listener,banner,calls}
}
test('no tag or event before consent; declining persists and sends nothing',()=>{
  const s=setup();s.ctx.vocalStageReachGoal('click_zapis');assert.equal(s.loads.length,0);assert.equal(s.ctx.ym,undefined)
  s.buttons.get('.cookie-decline')();assert.equal(s.storage.get('vocal-stage-analytics-consent-v1'),'declined');assert.equal(s.banner.hidden,true);assert.equal(s.loads.length,0)
  const next=setup('declined');assert.equal(next.loads.length,0);assert.equal(next.buttons.size,0)
})
test('consent initializes the correct counter once; goals and SPA hits are guarded and deduplicated',()=>{
  const s=setup();s.buttons.get('.cookie-accept')();assert.equal(s.loads.length,1);assert.match(s.loads[0],/115578827$/)
  s.ctx.vocalStageReachGoal('scroll_bottom',true);s.ctx.vocalStageReachGoal('scroll_bottom',true);s.ctx.vocalStageReachGoal('unknown_goal')
  s.ctx.location.hash='#/interactive/test';s.ctx.vocalStageAnalyticsHit();s.ctx.vocalStageAnalyticsHit()
  const calls=s.calls();assert.equal(calls.filter(a=>a[1]==='init').length,1);assert.equal(calls.filter(a=>a[1]==='hit').length,2);assert.equal(calls.filter(a=>a[1]==='reachGoal').length,1);assert.equal(calls.find(a=>a[1]==='reachGoal')[2],'scroll_bottom')
  assert.equal(calls[0][0],115578827);assert.equal(calls[0][2].defer,true);assert.equal(calls[0][2].webvisor,true)
  s.ctx.vocalStageCookieSettings();s.buttons.get('.cookie-decline')();s.ctx.vocalStageReachGoal('click_phone');assert.equal(s.calls().filter(a=>a[1]==='reachGoal').length,1);assert.equal(s.calls().at(-1)[1],'destruct')
})
