'use strict';
// All distances and simulation steps are independent of display pixels and orientation.
const War=(()=>{
 const rand=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const alternate={"103": 721, "110": 721, "116": 721, "137": 721, "154": 721, "159": 721, "162": 721, "181": 721, "189": 721, "192": 721, "193": 721, "194": 721, "196": 721, "198": 721, "200": 721, "207": 721, "230": 721, "247": 721, "250": 721, "253": 721, "255": 721, "266": 1442, "280": 721, "284": 721, "290": 721, "292": 721, "295": 721, "297": 721};
 function scenario(k){
   let r=rand(k*73271 + (alternate[k]||0)),boss=k%10===0,d=Math.min(1,(k-1)/299);
   return {level:k,seed:Math.floor(r()*2**31),boss,world:Math.floor((k-1)/30)%10,
     difficulty:Math.min(1,d*.87+(boss?.22:0)),bots:Math.min(7,1+Math.floor((k-1)/48)+(boss?1:0)),
     cols:5+Math.floor(d*2.7)+(boss?1:0),rows:k<5?2:k<85?3:4};
 }
 function create(cfg,up=[0,0,0,0]){
   const {seed,bots,cols,rows,level,difficulty:d}=cfg,r=rand(seed),nodes=[],columns=[],edges=[];
   for(let c=0;c<cols;c++){
     let num=c===0||c===cols-1?1:rows-(r()<.48?1:0);
     if(level===1)num=[1,2,1,2,1][c];
     if(c===1||c===cols-2)num=Math.max(2,num);
     let ids=[];
     for(let j=0;j<num;j++){
       let id=nodes.length;
       nodes.push({id,x:c+(.16*r()-.08),y:(j-(num-1)/2)*(rows==2?1.57:1.04)+(.24*r()-.12),
         troops:level===1?[0,4,6,9,6,5,0][id]:Math.floor(3+r()*(7+8*d)),owner:-1,near:[],flash:0});
       ids.push(id);
     }
     columns.push(ids);
   }
   function connect(i,j){
     if(nodes[i].near.includes(j))return;
     nodes[i].near.push(j);nodes[j].near.push(i);edges.push([i,j]);
   }
   const nearest=(i,col)=>col.reduce((a,b)=>distance(nodes[i],nodes[a])<distance(nodes[i],nodes[b])?a:b);
   for(let c=1;c<cols;c++){
     let a=columns[c-1],b=columns[c];
     // In a strait only one sea lane connects two halves of the archipelago.
     let strait=level!==1&&c===Math.floor(cols/2)&&r()<.42;
     for(let j=1;j<b.length;j++)connect(b[j-1],b[j]);
     if(strait){let i=a[Math.floor(a.length*r())];connect(i,nearest(i,b));continue}
     for(let i of a)connect(i,nearest(i,b));
     for(let j of b)connect(nearest(j,a),j);
     for(let i of a)for(let j of b)if(Math.abs(nodes[i].y-nodes[j].y)<.75&&r()<.7)connect(i,j);
   }
   let homes=[nodes[0],nodes.at(-1)];
   while(homes.length<=bots){
     let score=-1,p;
     for(let n of nodes)if(!homes.includes(n)&&!nodes[0].near.includes(n.id)){
       let s=Math.min(...homes.map(h=>distance(n,h)))+r()*.25;
       if(s>score){p=n;score=s}
     }
     homes.push(p||nodes.find(n=>!homes.includes(n)));
   }
   homes.forEach((v,i)=>{v.owner=i;v.home=true;v.troops=i===0?36+up[0]*3:level===1?20:30+Math.round(d*6)});
   return {cfg,nodes,edges,up,r,ships:[],time:0,result:null,captures:0,
     ai:homes.map((_,i)=>({id:i,style:(seed+i)%5,wait:level===1?6:1.4+r()*2-d}))};
 }
 // Dijkstra stops at enemy or neutral islands. A friendly route can be interrupted mid-voyage.
 function routes(g,src){
   let owner=g.nodes[src].owner,dist=[],path=[],todo=[src];dist[src]=0;path[src]=[src];
   while(todo.length){
     todo.sort((a,b)=>dist[b]-dist[a]);
     let i=todo.pop(),n=g.nodes[i];
     for(let j of n.near){
       let v=g.nodes[j],next=dist[i]+distance(n,v);
       if(dist[j]===undefined||next<dist[j]){
         path[j]=[...path[i],j];dist[j]=next;if(v.owner===owner)todo.push(j);
       }
     }
   }
   return path;
 }
 function launch(g,path,fraction){
   if(!path||path.length<2)return false;
   let a=g.nodes[path[0]],qty=Math.floor(a.troops*fraction);
   if(qty<1||a.owner<0)return false;
   a.troops-=qty;
   g.ships.push({owner:a.owner,qty,path,index:1,from:a.id,to:path[1],t:0});
   return true;
 }
 function order(g,ids,target,fraction,owner=0){
   let sent=0;
   for(let i of ids)if(g.nodes[i]?.owner===owner&&launch(g,routes(g,i)[target],fraction))sent++;
   return sent;
 }
 function think(g,bot){
   let {id,style}=bot,{nodes,ships,cfg,r}=g,d=cfg.difficulty;
   bot.wait=(cfg.level===1?4.8:2.9-1.96*d)*(.8+.42*r());
   let mine=nodes.filter(n=>n.owner===id);if(!mine.length)return;
   let threat=nodes.map(()=>0),support=nodes.map(()=>0);
   for(let s of ships)(s.owner===id?support:threat)[s.path.at(-1)]+=s.qty;
   let offers=new Map(),reserves=[];
   for(let a of mine){
     let front=a.near.some(i=>nodes[i].owner!==id),hold=front?[1,7,5,3,2][style]:1;
     let danger=threat[a.id]-support[a.id];
     if(danger>a.troops+6&&mine.length>1){
       let exit=a.near.map(i=>nodes[i]).find(v=>v.owner===id&&threat[v.id]===0);
       if(exit){launch(g,[a.id,exit.id],1);continue}
     }
     let free=Math.floor(a.troops-hold-Math.max(0,danger));
     if(free<3)continue;
     if(!front)reserves.push(a);
     let paths=routes(g,a.id);
     for(let target of nodes){
       let j=target.id,path=paths[j];if(!path||j===a.id)continue;
       let defend=target.owner===id;
       if(defend&&threat[j]<=target.troops+support[j]-2)continue;
       if(!defend&&path.length>4)continue;
       if(!offers.has(j))offers.set(j,[]);
       offers.get(j).push({a,path,free});
     }
   }
   let best=-Infinity,plan;
   for(let [j,units] of offers){
     let b=nodes[j],defend=b.owner===id,neutral=b.owner<0;
     let need=defend?threat[j]-b.troops-support[j]:b.troops-support[j]+(neutral?0:3);
     if(need<-1)continue;
     units.sort((a,b)=>a.path.length-b.path.length||b.free-a.free);
     let total=0,batch=[];
     for(let u of units){batch.push(u);total+=u.free;if(total>need+6)break}
     let ratio=total/(need+3);
     if(!defend&&ratio<([.68,.98,1.14,.91,.8][style])&&total<49)continue;
     let score=(defend?(style===1?44:23):neutral?(style===2?18:11):style===0?18:10)
       +Math.min(16,total-need)*.48-need*.36+(style===3?b.near.length*2.3:0)
       -(units[0].path.length-2)*4+r()*(style===4?21:6);
     if(score>best){best=score;plan=batch}
   }
   if(plan)for(let {a,path,free} of plan)launch(g,path,Math.min(1,(free+.01)/a.troops));
   else if(reserves.length){
     let a=reserves.sort((a,b)=>b.troops-a.troops)[0],p=routes(g,a.id);
     let dest=mine.filter(n=>n.near.some(i=>nodes[i].owner!==id)).sort((a,b)=>a.troops-b.troops).find(n=>p[n.id]);
     if(dest)launch(g,p[dest.id],.82);
   }
 }
 function step(g,dt,emit=()=>{}){
   if(g.result)return;
   g.time+=dt;
   for(let n of g.nodes){
     n.flash=Math.max(0,n.flash-dt);
     if(n.owner<0)continue;
     let cap=(n.home?90:65)+(n.owner===0?g.up[3]*8:0),old=n.troops;
     if(old<cap)n.troops=Math.min(cap,old+dt*(n.home?1.75:1.15)*(n.owner===0?1+.06*g.up[1]:1));
     if(Math.floor(old)<Math.floor(n.troops))n.flash=.19;
   }
   for(let b of g.ai)if(b.id&&((b.wait-=dt)<=0))think(g,b);
   for(let s of g.ships){
     s.t+=dt*(.84+(s.owner===0?g.up[2]*.055:0))/distance(g.nodes[s.from],g.nodes[s.to]);
   }
   for(let i=0;i<g.ships.length;i++){
     let a=g.ships[i];if(!a.qty)continue;
     for(let b of g.ships.slice(i+1)){
       if(a.owner!==b.owner&&a.from===b.to&&a.to===b.from&&a.t+b.t>=1&&b.qty){
         let lost=Math.min(a.qty,b.qty);a.qty-=lost;b.qty-=lost;
         emit('fight',a);if(!a.qty)break;
       }
     }
   }
   for(let s of g.ships)if(s.t>=1&&s.qty){
     let v=g.nodes[s.to];
     if(v.owner===s.owner&&s.index<s.path.length-1){
       s.from=s.to;s.to=s.path[++s.index];s.t=0;continue;
     }
     if(v.owner===s.owner)v.troops+=s.qty;
     else if(s.qty>Math.floor(v.troops)){
       v.troops=s.qty-Math.floor(v.troops);v.owner=s.owner;
       if(s.owner===0)g.captures++;
       emit('take',v);
     }else{v.troops-=s.qty;emit('hit',v)}
     v.flash=.22;s.qty=0;
   }
   g.ships=g.ships.filter(s=>s.qty);
   if(!g.nodes.some(n=>n.owner===0)&&!g.ships.some(s=>s.owner===0))g.result='loss';
   if(g.nodes.every(n=>n.owner===0)&&!g.ships.some(s=>s.owner!==0))g.result='win';
 }
 return {scenario,create,routes,order,think,step,rand,distance};
})();
if(typeof module!=='undefined')module.exports=War;
