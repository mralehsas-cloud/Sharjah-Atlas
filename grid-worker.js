'use strict';
importScripts('ephem-data.js','support-data.js','sharjah-engine.js');
const E=SharjahEngine; E.init(SN_EPHEM,SN_SUPPORT);
self.onmessage=({data:{date,step}})=>{try{
  if(![1,2,4].includes(step))throw new Error('Invalid grid step');
  const nx=360/step+1, ny=160/step+1, cells=new Array(nx*ny), tconj=E.conjunction(E.fromMs(Date.parse(date+'T12:00:00Z')));
  for(let j=0;j<ny;j++) {for(let i=0;i<nx;i++) cells[j*nx+i]=E.evening(date,80-j*step,-180+i*step,{tol:.002,tconj}); if(j%2===0)self.postMessage({progress:100*(j+1)/ny});}
  self.postMessage({grid:{date,step,nx,ny,cells,tconj}});
}catch(e){self.postMessage({error:e.message});}};
