const assert=require('node:assert/strict'),W=require('../dist/engine');
let seen=new Set(),problems=[],times=[],extra=0;
for(let k=1;k<=300;k++){
 let cfg=W.scenario(k),g=W.create(cfg);
 assert.deepEqual(g.nodes,W.create(cfg).nodes);
 assert.equal(g.nodes.filter(n=>n.owner>=0).length,cfg.bots+1);
 assert(!seen.has(cfg.seed));seen.add(cfg.seed);
 for(let a of g.nodes){
   a.owner=0;
   for(let b of g.nodes)if(a!==b)assert(W.distance(a,b)>.6);
 }
 assert.equal(W.routes(g,0).filter(Boolean).length,g.nodes.length);
 // Use only information visible on the board. No timing or combat overrides.
 for(let trial=0;trial<8;trial++){
   g=W.create(cfg,[0,0,0,0]);
   let next=0;
   for(let i=0;i<5400&&!g.result;i++){
     if(g.time>=next){
       g.ai[0].style=[3,0,1,2,4,0,3,1][trial];
       W.think(g,g.ai[0]); next=g.time+.39+trial*.035;
     }
     W.step(g,1/30);
   }
   if(g.result==='win'){times.push(g.time);if(trial)extra++;break}
 }
 if(g.result!=='win')problems.push(k);
}
console.log({maps:seen.size,wins:times.length,retries:extra,longest:Math.max(...times),problems});
assert(!problems.length);
