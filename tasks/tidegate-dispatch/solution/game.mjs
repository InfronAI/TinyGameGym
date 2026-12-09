import { readFileSync } from 'node:fs';

function solve({period,open,horizon,vehicles}) {
  const waiting=[...vehicles], departures=[];
  for(let now=0;now<horizon;now++){
    const remain=open-now%period;
    const eligible=waiting.filter(v=>v.arrival<=now&&v.load<=remain&&v.load+now<=horizon)
      .sort((a,b)=>b.priority-a.priority||a.arrival-b.arrival||(a.id<b.id?-1:a.id>b.id?1:0));
    if(!eligible.length) continue;
    const v=eligible[0];
    departures.push([v.id,now,now+v.load]);
    waiting.splice(waiting.indexOf(v),1);
    now+=v.load-1;
  }
  return {departures,waiting:waiting.map(v=>v.id).sort()};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
