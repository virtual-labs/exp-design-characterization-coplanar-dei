// UI-only CPW schematic camera; never imports or calls the mathematical engine.
// Unbacked CPW: signal and both lateral grounds are on the SAME substrate face.
export const INITIAL=Object.freeze({angle:-.45,elev:.50,zoom:1});
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const finite=(x,d)=>Number.isFinite(x)?x:d;
export function normalize(p={}){
  return {angle:clamp(finite(p.angle,INITIAL.angle),-1.30,1.30),elev:clamp(finite(p.elev,INITIAL.elev),.18,1.10),zoom:clamp(finite(p.zoom,1),.75,1.25)};
}
export function displayModel({W_mm,S_mm,h_mm,length_mm}={}){
  // Missing or out-of-range inputs are represented by illustrative defaults.
  // The existing dimension readout identifies unknowns; no computed results are invented.
  const safe=(x,lo,hi,d)=>Number.isFinite(x)&&x>=lo&&x<=hi?x:d;
  const w=safe(W_mm,.2,5,2),s=safe(S_mm,.1,2,.3),h=safe(h_mm,.2,3,1.6),len=safe(length_mm,1,200,20);
  const ground=Math.max(1,w*.64+s),depth=w+2*s+2*ground;
  return {w,s,h,ground,depth,len:clamp(len,1.15*depth,3.3*depth),t:Math.min(.09,.055*h)};
}
const r=n=>String(+n.toFixed(3)),pt=p=>p.map(r).join(',');
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,n)=>[a[0]*n,a[1]*n];
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function unit(a,b){const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[x/l,y/l]}
function projector(p){const a=p.angle,e=p.elev,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e);
  return ([z,x,y])=>[z*ca-x*sa,(z*sa+x*ca)*se-y*ce,(z*sa+x*ca)*ce+y*se]}
const quad=(z0,z1,x0,x1,y)=>[[z0,x0,y],[z1,x0,y],[z1,x1,y],[z0,x1,y]];
const faces=(z0,z1,x0,x1,y0,y1)=>[
 {q:quad(z0,z1,x0,x1,y1),n:[0,0,1],type:'top'},
 {q:[[z0,x0,y0],[z1,x0,y0],[z1,x0,y1],[z0,x0,y1]],n:[0,-1,0],type:'side'},
 {q:[[z0,x1,y0],[z1,x1,y0],[z1,x1,y1],[z0,x1,y1]],n:[0,1,0],type:'side'},
 {q:[[z0,x0,y0],[z0,x1,y0],[z0,x1,y1],[z0,x0,y1]],n:[-1,0,0],type:'end'},
 {q:[[z1,x0,y0],[z1,x1,y0],[z1,x1,y1],[z1,x0,y1]],n:[1,0,0],type:'end'}];
export function projectScene(inputs,pose,cssWidth=710){
  const m=displayModel(inputs),P=normalize(pose),raw=projector(P);
  const width=700,height=270,fs=clamp(12.5*700/Math.max(280,cssWidth),12,23);
  const z0=-m.len/2,z1=m.len/2,x0=-m.depth/2,x1=m.depth/2,sl=-m.w/2,sr=m.w/2,gl=sl-m.s,gr=sr+m.s,ym=m.h+m.t;
  const corners=[];for(const z of [z0,z1])for(const x of [x0,x1])for(const y of [0,ym])corners.push(raw([z,x,y]));
  const minX=Math.min(...corners.map(p=>p[0])),maxX=Math.max(...corners.map(p=>p[0])),minY=Math.min(...corners.map(p=>p[1])),maxY=Math.max(...corners.map(p=>p[1]));
  const mx=Math.max(75,fs*3.2),my=Math.max(48,fs*2.2);
  const scale=Math.min((width-2*mx)/(maxX-minX),(height-2*my)/(maxY-minY))*.8*P.zoom;
  const xy=p=>{const v=raw(p);return[width/2+(v[0]-(minX+maxX)/2)*scale,height/2+(v[1]-(minY+maxY)/2)*scale]};
  const polygon=(q,fill,edge,role)=>'<polygon data-role="'+role+'" points="'+q.map(p=>pt(xy(p))).join(' ')+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="1" stroke-linejoin="round"/>';
  const slab=(a,b,y0,y1,colors,role)=>'<g data-layer="'+role+'">'+faces(z0,z1,a,b,y0,y1).filter(f=>raw(f.n)[2]>1e-9).sort((a,b)=>a.q.reduce((n,p)=>n+raw(p)[2],0)-b.q.reduce((n,p)=>n+raw(p)[2],0)).map(f=>polygon(f.q,colors[f.type],colors.edge,role+'-'+f.type)).join('')+'</g>';
  const substrate={top:'#dcefed',side:'#cde8e6',end:'#9bc9c5',edge:'#619fa4'},ground={top:'#ac8151',side:'#956b42',end:'#805d39',edge:'#805d39'},signal={top:'#d9a04b',side:'#b6843b',end:'#b6843b',edge:'#94692e'};
  let svg=slab(x0,x1,0,m.h,substrate,'substrate');
  // Three disjoint, coplanar conductors. The underside contains ONLY dielectric.
  svg+=slab(x0,gl,m.h,ym,ground,'ground-left')+slab(sl,sr,m.h,ym,signal,'signal')+slab(gr,x1,m.h,ym,ground,'ground-right');
  const stroke='stroke="#2458c4" stroke-width="1.35" stroke-linecap="round" fill="none"';
  const line=(a,b,extra='')=>'<path d="M'+pt(a)+'L'+pt(b)+'" '+stroke+' '+extra+'/>';
  const zdir=unit(xy([z0,0,ym]),xy([z1,0,ym])),left=mul(zdir,-1),right=zdir;
  const labels=[];
  function dim(a,b,l,offset){
    const aa=vadd(a,offset),bb=vadd(b,offset),d=Math.hypot(bb[0]-aa[0],bb[1]-aa[1]);
    svg+=line(a,aa,'opacity=".45"')+line(b,bb,'opacity=".45"')+line(aa,bb,d>14?'marker-start="url(#cpw3arr)" marker-end="url(#cpw3arr)"':'');
    labels.push({text:l,anchor:mid(aa,bb),pref:vadd(mid(aa,bb),mul(unit([0,0],offset),fs*.58+4))});
  }
  // All three W/S/S dimensions are drawn at the same port end, tied to metal edges.
  const off=mul(left,fs*.9+13);
  dim(xy([z0,gl,ym]),xy([z0,sl,ym]),'S',off);
  dim(xy([z0,sl,ym]),xy([z0,sr,ym]),'W',off);
  dim(xy([z0,sr,ym]),xy([z0,gr,ym]),'S',off);
  const near=raw([0,1,0])[2]>=0?x1:x0;
  dim(xy([z1,near,0]),xy([z1,near,m.h]),'h',mul(right,fs+12));
  const nearSide=unit(xy([0,0,0]),xy([0,near,0]));
  dim(xy([z0,near,0]),xy([z1,near,0]),'ℓ',mul(unit([0,0],vadd(nearSide,[0,.7])),fs+9));
  for(const [port,z,d] of [[1,z0,left],[2,z1,right]]){
    const pos=xy([z,0,ym]);
    svg+='<circle data-role="port-'+port+'" cx="'+r(pos[0])+'" cy="'+r(pos[1])+'" r="3.6" fill="#fff" stroke="#1766b1" stroke-width="1.5"/>';
    labels.push({text:'P'+port,anchor:pos,pref:vadd(pos,vadd(mul(d,fs+10),[0,-fs*1.5-8]))});
  }
  const za=vadd(xy([-.23*m.len,-near,ym]),[0,-fs-6]),zb=vadd(xy([.23*m.len,-near,ym]),[0,-fs-6]);
  svg+=line(za,zb,'marker-end="url(#cpw3arr)"');
  labels.push({text:'+z',anchor:zb,pref:vadd(zb,vadd(mul(zdir,fs*.9+5),[0,-fs*.45]))});
  // Stable screen-space labels and leaders; avoid collisions at edge-on views.
  const used=[];
  for(const l of labels){
    const w=Math.max(fs*.85,l.text.length*fs*.62)+8,h=fs+6;
    const bound=p=>[clamp(p[0],w/2+3,width-w/2-3),clamp(p[1],h/2+3,height-h/2-3)];
    const clears=a=>used.every(o=>Math.abs(a[0]-o.x)>=(w+o.w)/2+2||Math.abs(a[1]-o.y)>=(h+o.h)/2+2);
    const candidates=[l.pref];
    for(const rad of [fs*.85,fs*1.6,fs*2.4])for(const a of [-Math.PI/2,0,Math.PI/2,Math.PI,-Math.PI/4,Math.PI/4,3*Math.PI/4,-3*Math.PI/4])candidates.push(vadd(l.pref,[rad*Math.cos(a),rad*Math.sin(a)]));
    let loc=null;for(const c of candidates){const q=bound(c);if(clears(q)){loc=q;break}}
    if(!loc){let best=Infinity;for(let y=h/2+3;y<=height-h/2-3;y+=Math.max(6,fs*.45))for(let x=w/2+3;x<=width-w/2-3;x+=Math.max(6,fs*.45)){
      const d=Math.hypot(x-l.pref[0],y-l.pref[1]);if(d<best&&clears([x,y])){loc=[x,y];best=d}
    }}
    if(!loc)loc=bound(l.pref);
    used.push({x:loc[0],y:loc[1],w,h});
    if(Math.hypot(loc[0]-l.anchor[0],loc[1]-l.anchor[1])>Math.max(w,h)*.58)svg+=line(l.anchor,loc,'opacity=".7"');
    svg+='<text x="'+r(loc[0])+'" y="'+r(loc[1]+fs*.34)+'" text-anchor="middle" font-size="'+r(fs)+'" font-weight="700" fill="#2458c4" paint-order="stroke" stroke="#f5f8fc" stroke-width="3" stroke-linejoin="round">'+l.text+'</text>';
  }
  const tag='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" data-view="3d" aria-label="Rotatable schematic of unbacked coplanar waveguide. Signal and two ground conductors on the same substrate face; two equal slots; no backside ground. Not to scale."><defs><marker id="cpw3arr" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse"><path d="M0 0L7 3.5L0 7Z" fill="#2458c4"/></marker></defs>'+svg+'</svg>';
  return {svg:tag,model:m,pose:P,corners:corners.map(a=>[width/2+(a[0]-(minX+maxX)/2)*scale,height/2+(a[1]-(minY+maxY)/2)*scale]),labels:used,width,height};
}
export function render3D(host,inputs,pose){host.innerHTML=projectScene(inputs,pose,host.clientWidth||710).svg}
