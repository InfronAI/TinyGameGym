import { readFileSync } from 'node:fs';

function solve({grid,turns}) {
  let board=grid.map(row=>[...row]);
  const ignitions=[], directions={N:[0,1],E:[-1,0],S:[0,-1],W:[1,0]}, adj=[[1,0],[-1,0],[0,1],[0,-1]];
  for(const {wind,water} of turns){
    for(const [x,y] of water) if(board[y][x]!=='A') board[y][x]='W';
    const at=(x,y)=>board[y]?.[x];
    let count=0;
    const next=board.map((row,y)=>row.map((tile,x)=>{
      if(tile==='F') return 'A';
      if(tile==='W') return '.';
      if(tile!=='T') return tile;
      const up=directions[wind];
      if(adj.filter(([dx,dy])=>at(x+dx,y+dy)==='F').length>=2 || (up&&at(x+up[0],y+up[1])==='F')){
        count++;return 'F';
      }
      return 'T';
    }));
    board=next;ignitions.push(count);
  }
  return {grid:board.map(row=>row.join('')),ignitions};
}

console.log(JSON.stringify(solve(JSON.parse(readFileSync(0, 'utf8')))));
