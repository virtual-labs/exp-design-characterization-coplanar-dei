// Schematic drawing units intentionally expand thin features for legibility.
export function geometry(host, {W_mm:w,S_mm:s,h_mm:h,er}, top=false) {
  const narrow=host.clientWidth<580;
  const width=narrow?400:800, mid=width/2, pad=narrow?36:76;
  const height=narrow?207:210;
  const band=top?115:20, y=top?77:92;
  const positive=n=>Number.isFinite(n)&&n>0;
  const size=(n,base)=>positive(n)?Math.atan(n/base)-Math.PI/4:0;
  const strip=(narrow?90:182)*(1+size(w,2)*.52);
  const gap=(narrow?32:62)*(1+size(s,.4)*.55);
  const depth=top?band:54+size(h,1.6)*30;
  const l=mid-strip/2, r=mid+strip/2, a=l-gap, b=r+gap;
  const bottom=y+band+(top?0:depth), far=width-pad;
  const id=host.id;
  const text=(x,y,t,color='#203958',bold=560,fs=narrow?13:14)=>
    `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${fs}" font-weight="${bold}">${t}</text>`;
  function measure(x1,x2,t) {
    const cy=top?53:65;
    return `<path d="M${x1} ${cy}H${x2}" stroke="#335a95"/>
      <path fill="#335a95" d="M${x1} ${cy}l6 -3v6Z M${x2} ${cy}l-6 -3v6Z"/>`+
      text((x1+x2)/2,cy-8,t,'#1c51ac',670,narrow?14:16);
  }
  function metal(x,end,label) {
    const c=(x+end)/2;
    return `<rect x="${x}" y="${y}" width="${end-x}" height="${band}" fill="url(#${id}metal)" stroke="#a65a14"/>
      <path stroke="#ffe9aa" d="M${x+1} ${y+1.5}H${end-1}"/>
      <path stroke="#87501b" fill="none" d="M${c} ${y+4}V${y-10}${label==='Signal'?'':` V32`}"/>
      <circle cx="${c}" cy="${y+5}" r="2.6" fill="#804a1c"/>`+
      text(c,23,label,'#293d5a',630,narrow?13:15);
  }
  const typ=top?'Top view':'Cross section';
  host.innerHTML=`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${typ}. Central signal strip W, two equal gaps S, coplanar grounds on an unbacked substrate of thickness h, surrounded by air.">
    <defs>
      <linearGradient id="${id}metal" x2="0" y2="100%"><stop stop-color="#ffcf75"/><stop offset=".46" stop-color="#f6b14c"/><stop offset="1" stop-color="#e69333"/></linearGradient>
      <linearGradient id="${id}slab" x2="0" y2="100%"><stop stop-color="#d6ebff"/><stop offset="1" stop-color="#b4d6fa"/></linearGradient>
      <pattern id="${id}hatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M-1 1l2 -2 M0 9L9 0 M8 10l2 -2" stroke="#5599d4" stroke-opacity=".25"/></pattern>
    </defs>
    <rect x="${pad}" y="${bottom-depth}" width="${far-pad}" height="${depth}" fill="url(#${id}slab)" stroke="#508cc8"/>
    <rect x="${pad}" y="${bottom-depth}" width="${far-pad}" height="${depth}" fill="url(#${id}hatch)"/>
    ${[a,l,r,b].map(x=>`<path d="M${x} ${y-44}V${y}" stroke="#7592b8" stroke-dasharray="3 3"/>`).join('')}
    ${measure(a,l,'S')+measure(l,r,'W')+measure(r,b,'S')}
    ${metal(pad,a,'Ground')+metal(l,r,'Signal')+metal(b,far,'Ground')}
    ${top?(strip>=86?text(mid,y+62,'Signal strip','#603309',620):''):`
      <path d="M${far+3} ${y+band}h22 M${far+3} ${bottom}h22 M${far+15} ${y+band}V${bottom}" stroke="#335a95"/>
      <path fill="#335a95" d="M${far+15} ${y+band}l3 6h-6Z M${far+15} ${bottom}l3 -6h-6Z"/>
      ${text(far+27,bottom-depth/2+5,'h','#1c51ac',670,15)}
      ${text(mid,bottom-depth/2+5,'Dielectric substrate'+(positive(er)?'  ·  εᵣ = '+Number(er.toPrecision(5)):''),'#184b80',600,narrow?13:15)}
      ${text(pad+16,y-15,'Air','#536a86',500,13)}
      ${text(mid,bottom+24,'Air','#536a86',500,13)}`}
    </svg>`;
}
