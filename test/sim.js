const fs=require('fs');eval(fs.readFileSync(__dirname+'/../src/game.js','utf8')+`;globalThis.G={CARDS,makeDeck,newRoom,addPlayer,startRound,botAct,waiting,holder,why,HAND}`);
const G=globalThis.G;let bad=0;
for(let n=4;n<=10;n++){const c={escape:0,judge:0,line:0};let plays=0,dur=[],N=4000,firstEsc=0;
 for(let g=0;g<N;g++){let s=G.newRoom('1','p0','p0',0);for(let i=1;i<n;i++)G.addPlayer(s,'p'+i,'p'+i,1);G.startRound(s,Math.random);
  let k=0;while(s.phase==='play'){if(++k>400)throw Error('loop');
   s=JSON.parse(JSON.stringify(s));
   const cups=Object.values(s.hands).flat().filter(x=>x==='cup').length;if(cups!==1)throw Error('cups '+cups);
   const tot=Object.values(s.hands).flat().length;if(tot+s.plays!==n*4)throw Error('count');
   const w=G.waiting(s);if(!w.length||!s.hands[w[0]].length)throw Error('wait');
   if(!s.pend&&!s.hands[w[0]].some((_,i)=>!G.why(s,w[0],i)))throw Error('stuck');
   G.botAct(s,w[Math.floor(Math.random()*w.length)],Math.random)}
  c[s.result.win==='escape'?'escape':s.result.how]++;plays+=s.plays;dur.push(s.plays)}
 dur.sort((a,b)=>a-b);console.log(n,'人',Object.entries(c).map(([k,v])=>k+(v/N*100).toFixed(0)+'%').join(' '),'平均手数',(plays/N).toFixed(1),'10%',dur[N*.1],'90%',dur[N*.9])}
