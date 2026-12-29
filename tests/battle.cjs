const assert=require('node:assert/strict'),W=require('../dist/engine');
let g=W.create(W.scenario(1)),tick=(n=1)=>{while(n--)W.step(g,1/30)};
assert.equal(W.order(g,[0],3,1),0);
assert.equal(W.order(g,[0],1,.5),1);
tick(63);assert.equal(g.nodes[1].owner,0);
assert.equal(W.order(g,[0,1],3,.75),2);
tick(120);assert.equal(g.nodes[3].owner,0);
g=W.create(W.scenario(1));
g.nodes[1].owner=1;g.nodes[1].troops=20;
W.order(g,[0],1,.5);W.order(g,[1],0,1,1);
tick(34);assert.equal(g.ships.length,1);assert.equal(g.ships[0].qty,2);
g=W.create(W.scenario(1));g.nodes[1].owner=0;
W.order(g,[0],3,1);g.nodes[1].owner=1;
tick(60);assert.equal(g.nodes[1].owner,0);assert.equal(g.nodes[3].owner,-1);
g.nodes.forEach(n=>n.owner=0);tick();assert.equal(g.result,'win');
g=W.create(W.scenario(1));W.order(g,[0],1,1);g.nodes[0].owner=1;tick();assert.equal(g.result,null);
g.ships=[];tick();assert.equal(g.result,'loss');
for(let i=0;i<1000;i++){
 let h=W.create({seed:i,bots:i%7+1,rows:i%7>3?4:3,cols:i%7>3?7:5,level:0,difficulty:.5});
 assert.equal(h.nodes.filter(n=>n.owner!==-1).length,i%7+2)
}
console.log("Battle, recovery, fleet collision and 1,000 random maps passed");
