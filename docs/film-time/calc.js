// Money, length and time inputs are hundredths. No float arithmetic in the decision.
(function(scope){
 'use strict'
 const read=(s,positive=false)=>{
  s=String(s??'').trim()
  if(!/^(?:\d{1,7}(?:\.\d{1,2})?|\.\d{1,2})$/.test(s))return null
  const [a,b='']=s.split('.')
  const n=BigInt(a||0)*100n+BigInt(b.padEnd(2,'0'))
  return positive&&n===0n?null:n
 }
 function calculate(v){
  const fields={},bad=[]
  const get=(key,positive=false)=>{
   fields[key]=read(v[key],positive)
   if(fields[key]===null)bad.push(key)
   return fields[key]
  }
  const direct=v.mode==='quote'
  if(!['metric','inch','foot','quote'].includes(v.mode))throw Error('unit')
  const a=get('mix',!direct),b=get('sort',!direct),rate=direct?null:get('rate',true),hour=get('hour')
  if(bad.length)return {state:'invalid',bad}
  // cm to m, in to in, or in to ft. Round each non-negative amount half up.
  const divisor={metric:10000n,inch:100n,foot:1200n}[v.mode]
  const cost=x=>direct?x:(x*rate+divisor/2n)/divisor
  const left=cost(a),right=cost(b),premium=right-left
  const base={left,right,premium,hour,extra:direct?null:b-a}
  if(!v.timed&&hour!==0n)return {...base,state:'threshold',saved:null,spread:null}
  let saved=null,spread=null,low=0n,high=0n
  if(hour!==0n){
   const tA=get('timeA'),tB=get('timeB'),u=get('uncertainty')
   if(bad.length)return {...base,state:'invalid',bad}
   saved=tA-tB;spread=u
   low=(saved-u)*hour;high=(saved+u)*hour
  }
  // All net values are in 1/6000 of a cent. Positive favours sorting by order.
  low-=premium*6000n;high-=premium*6000n
  const state=low>0n?'order':high<0n?'mixed':low===high?'tie':'uncertain'
  return {...base,state,low,high,saved,spread}
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=calculate
 else scope.filmTime=calculate
})(globalThis)
