import { readFileSync } from 'node:fs';

function solve({grid,sources}) {
  const dx=[0,1,0,-1],dy=[-1,0,1,0], colors=new Map(), seen=new Set(), rays=[...sources];
  const h=grid.length,w=grid[0].length;
  for(let i=0;i<rays.length;i++){
    let [x,y,d,c]=rays[i];
    if(x<0||y<0||x>=w||y>=h||grid[y][x]==='#') continue;
    const pos=y*w+x, key=((pos*4+d)*8)+c;
    if(seen.has(key))continue;
    seen.add(key);
    colors.set(pos,(colors.get(pos)||0)|c);
    const tile=grid[y][x];
    if(tile==='/') d=[1,0,3,2][d];
    if(tile==='\\') d=[3,2,1,0][d];
    if(tile in {r:1,g:2,b:4}) c&={r:1,g:2,b:4}[tile];
    if(!c) continue;
    if(tile==='+'){
      const turn=(d+1)%4;
      rays.push([x+dx[turn],y+dy[turn],turn,c]);
    }
    rays.push([x+dx[d],y+dy[d],d,c]);
  }
  const sensors=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(grid[y][x]==='@') sensors.push([x,y,colors.get(y*w+x)||0]);
  return {lit:colors.size,sensors};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
