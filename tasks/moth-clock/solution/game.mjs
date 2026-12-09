import { readFileSync } from 'node:fs';

function solve({notes,presses,offset}) {
  const remaining=new Set(notes.map((_,i)=>i)), misses=[], hits=[], strays=[];
  let combo=0,bestCombo=0,score=0;
  const order=presses.map(([t,l],i)=>[t+offset,l,i]).sort((a,b)=>a[0]-b[0]||a[2]-b[2]);
  for(const [time,lane,index] of order){
    let best=null;
    for(const i of remaining){
      const [at,channel]=notes[i], delta=Math.abs(at-time);
      if(at<time-90){remaining.delete(i);misses.push(i);combo=0;continue;}
      if(delta>90||channel!==lane) continue;
      if(!best||delta<best[0]||(delta===best[0]&&(at<best[1]||(at===best[1]&&i<best[2])))) best=[delta,at,i];
    }
    if(!best){strays.push(index);combo=0;continue;}
    const [delta,,i]=best;
    remaining.delete(i); combo++; bestCombo=Math.max(bestCombo,combo);
    score+=(delta<=24?100:60)+5*(combo-1);
    hits.push([index,i,delta<=24?'perfect':'good']);
  }
  return {hits,misses:[...misses,...remaining].sort((a,b)=>a-b),strays,score,bestCombo};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
