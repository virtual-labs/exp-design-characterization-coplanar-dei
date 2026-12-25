// Qualitative SVG teaching diagrams. No field amplitudes are computed here.
const label = (x,y,text,style='') =>
  `<text x="${x}" y="${y}" text-anchor="middle" class="${style}">${text}</text>`;
const show = n => String(Number(n.toPrecision(6)));
const arrow = (x,y,angle) =>
  `<path class="direction" transform="translate(${x} ${y}) rotate(${angle})" d="M-5 -4L6 0 -5 4Z"/>`;

// Ellipse halves meet the two metal faces normally. All lower arches fit inside
// the substrate. Each side has the same gap midpoint and increasing radii.
function electric({half,gap,depth}){
  let paths='';
  for (const side of [-1,1]) {
    const center=side*(half+gap/2);
    for (const face of [-1,1]) {
      for (const fraction of [.24,.52,.83]) {
        const rx=gap/2+fraction*half;
        const ry=(face===1?depth-7:94)*fraction;
        const y=14*face;
        const sweep=side===face?0:1;
        // An explicit apex avoids diameter rounding in SVG half-arc conversion.
        const arc=`A${rx} ${ry} 0 0 ${sweep}`;
        paths+=`<path class="trace" d="M${center-side*rx} ${y}${arc} ${center} ${y+face*ry}${arc} ${center+side*rx} ${y}"/>`;
        paths+=arrow(center,y+face*ry,side===1?0:180);
      }
    }
  }
  return paths;
}

// Start at the right slot and travel up, left, down and right (SVG y is down).
// The common flare at a given height keeps the larger contour strictly outside
// the smaller one. These are closed guides, independent of the electric paths.
function magnetic({half,gap,narrow}){
  let paths='';
  for (const [index,f] of [.2,.5,.8].entries()) {
    const neck=half+gap*f, height=[43,70,104][index];
    const points=[];
    for(const face of [-1,1]){
      for(let j=0;j<=100;j++){
        const angle=Math.PI*j/100;
        const rise=height*Math.sin(angle);
        const flare=(narrow?42:108)*(1-Math.exp(-((rise/36)**2)));
        points.push([-face*(neck+flare)*Math.cos(angle),face*(14+rise)]);
      }
    }
    paths+=`<path class="trace" d="M${points.map(p=>p.map(n=>n.toFixed(3)).join(' ')).join('L')}Z"/>`;
    paths+=arrow(0,-14-height,180)+arrow(0,14+height,0);
    if(index===1) paths+=arrow(neck,0,-90)+arrow(-neck,0,90);
  }
  return paths;
}

function section(result,isH,narrow){
  const {W_mm:w,S_mm:s,h_mm:h}=result;
  const width=narrow?370:760;
  // Bounded schematic coordinates keep all accepted widths and gaps visible.
  const scale=(x,lo,hi)=>Math.log(x/lo)/Math.log(hi/lo);
  const half=narrow?33+17*scale(w,.2,5):53+49*scale(w,.2,5);
  const gap=narrow?27+18*scale(s,.1,2):38+47*scale(s,.1,2);
  const depth=74+24*scale(h,.2,3);
  const edge=width/2-7,outer=half+gap;
  const frame={half,gap,depth,narrow};
  function metal(start,end,signal){
    const x=(start+end)/2;
    const name=signal?'Signal':'Ground';
    const glyph=x-(narrow?0:31);
    const mark=signal?'<circle r="3" fill="currentColor"/>':'<path d="M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6" stroke="currentColor" stroke-width="2"/>';
    const current=`<g class="current" data-flow="${signal?'out':'in'}" transform="translate(${glyph} 0)"><circle r="8" fill="#fff9ed" stroke="currentColor" stroke-width="1.6"/>${mark}</g>`;
    return `<g class="metal"><rect x="${start}" y="-14" width="${end-start}" height="28"/>
      ${isH ? current+(narrow?'':label(x+12,5,name)) : label(x,5,signal?'Signal +':'Ground')}</g>`;
  }
  const desc=isH?'Signal current out of the page, ground returns into the page. Magnetic loops rise through the right slot and descend through the left.':
    'Electric paths from the positive centre strip to both grounds through upper air and dielectric.';
  return `<svg class="section ${isH?'magnetic':'electric'}" viewBox="${-width/2} -144 ${width} 288" role="img" aria-label="${desc}">
    <defs><pattern id="slabLines" width="9" height="9" patternUnits="userSpaceOnUse">
    <path d="M-1 1L1 -1M0 9L9 0M8 10L10 8" stroke="#78a7cc" opacity=".18"/></pattern></defs>
    <rect class="dielectric" x="${-edge}" y="14" width="${2*edge}" height="${depth}" fill="#dcedff" stroke="#84abd1"/>
    <rect x="${-edge}" y="14" width="${2*edge}" height="${depth}" fill="url(#slabLines)"/>
    ${metal(-edge,-outer,false)+metal(-half,half,true)+metal(outer,edge,false)}
    ${label(0,-125,'Air','medium')+label(0,138,'Air','medium')}
    ${label(-edge+(narrow?35:68),depth+4,'Substrate','material')}
    ${isH?magnetic(frame):electric(frame)}
    </svg>`;
}

function fields(host,result){
  host.innerHTML=`<div class="visualHead"><h2>Field paths</h2>
    <div class="switch" role="group" aria-label="Field selection">
      <button id="electric" aria-pressed="true">E-field</button>
      <button id="magnetic" aria-pressed="false">H-field</button>
    </div></div>
    <p class="disclaimer"></p>
    <div class="scene"></div>
    <div class="directionKey"></div>
    <p class="teaching"></p>
    <p class="visualNote">Schematic · W ${show(result.W_mm)} mm · S ${show(result.S_mm)} mm · h ${show(result.h_mm)} mm. ${result.er===1?'The substrate region has air permittivity. ':''}Metal height is symbolic. Path spacing does not indicate field strength.</p>`;
  const e=host.querySelector('#electric'),h=host.querySelector('#magnetic');
  function select(isH){
    e.setAttribute('aria-pressed',!isH);
    h.setAttribute('aria-pressed',isH);
    host.querySelector('.disclaimer').textContent=`Qualitative ${isH?'magnetic':'electric'}-field illustration — not a numerical electromagnetic field solution.`;
    host.querySelector('.directionKey').innerHTML=isH?
      '<span><b>⊙</b> Signal out of page</span><span><b>⊗</b> Grounds into page</span><span class="hKey"><b>↺</b> H direction</span>':
      '<span><b>+</b> Positive signal</span><span>Grounds at 0 V</span><span class="eKey"><b>→</b> E direction</span>';
    host.querySelector('.teaching').textContent=isH?
      'Use the right-hand rule. The two grounds share the return current equally. Their clockwise circulation reinforces the upward field in the right slot and the downward field in the left. Symbols show total current directions, not current density.':
      'At this positive-voltage snapshot, the electric field points from the strip toward both grounds. Selected paths pass through air or the dielectric. Fringing can also extend below the substrate.';
    resizeVisual(host,result);
  }
  e.onclick=()=>select(false);
  h.onclick=()=>select(true);
  select(false);
}

export function shortSection(result){
  const length=result.length_mm*1e-3;
  const wavelength=result.lambda_g_mm*1e-3;
  const count=Math.max(1,Math.ceil(20*length/wavelength));
  const dz=length/count;
  return {count,dz,L:result.L_nH_m*1e-9*dz,C:result.C_pF_m*1e-12*dz};
}

function ladder(count,narrow){
  const width=narrow?380:760, n=Math.min(count,3);
  const trunc=count>n, pad=narrow?26:66, skip=trunc?(narrow?32:68):0;
  const pitch=(width-2*pad-skip)/n;
  const line=d=>`<path d="${d}" class="wire"/>`;
  const terminal=(x,y)=>`<circle class="terminal" cx="${x}" cy="${y}" r="4.5"/>`;
  let drawing=line(`M16 68H${pad} M${width-pad} 68H${width-16} M16 168H${width-16}`);
  for(let i=0;i<n;i++){
    const last=i===n-1;
    const num=last?count:i+1;
    const left=pad+pitch*i+(last?skip:0);
    const junction=left+pitch*.79;
    const coil=left+pitch*.39;
    const r=Math.min(pitch*.075,10);
    const turns=`a${r} ${r*1.45} 0 0 1 ${2*r} 0`.repeat(4);
    if(trunc&&last) drawing+=label(left-skip/2,71,'•••','ellipsis');
    drawing+=`<g class="cell" data-index="${num}">
      ${label(left+pitch/2,21,'Section '+num,'medium')}
      ${label(coil,45,'L′Δz','inductor')}
      <path class="inductor" d="M${left} 68H${coil-4*r}${turns}H${left+pitch}"/>
      ${line(`M${junction} 68V110M${junction} 120V168`)}
      <path class="capacitor" d="M${junction-15} 110h30M${junction-15} 120h30"/>
      ${label(junction-(narrow?39:46),120,'C′Δz','capacitor')}
      <circle cx="${junction}" cy="68" r="3.2"/><circle cx="${junction}" cy="168" r="3.2"/>
    </g>`;
  }
  return `<svg class="ladder" viewBox="0 0 ${width} 208" role="img" aria-label="Input to output through series inductors, each followed by a capacitor to the common return. ${n} of ${count} sections shown.">
    ${drawing}
    ${[16,width-16].map(x=>terminal(x,68)+terminal(x,168)).join('')}
    ${label(narrow?18:32,95,'In')+label(width-(narrow?20:32),95,'Out')}
    ${label(width/2,194,'Common return · both coplanar grounds','medium')}
  </svg>`;
}

function circuit(host,result){
  const {count,dz,L,C}=shortSection(result);
  const item=(key,title,value,unit)=>`<div><small>${title}</small><strong data-lc="${key}" title="${value}">${show(value)}</strong> ${unit}</div>`;
  host.innerHTML=`<div class="visualHead"><h2>Distributed LC circuit</h2><span>R′ = 0 &nbsp; G′ = 0</span></div>
    <p class="visualNote">Lossless line · ${show(result.length_mm)} mm long · λg = ${show(result.lambda_g_mm)} mm</p>
    <div class="scene"></div>
    <p class="circuitCaption">${count>3?'Sections 1, 2 and '+count+' shown. Dots mark omitted sections.':count===1?'One short section.':'All '+count+' sections shown.'} The return is an electrical connection, not a backside plane.</p>
    <div class="values">
      ${item('Lprime','Series L′',result.L_nH_m,'nH/m')}
      ${item('Cprime','Shunt C′',result.C_pF_m,'pF/m')}
      ${item('N','Sections N',count,'')}
      ${item('dz','Section Δz',dz*1e3,'mm')}
      ${item('L','L′Δz',L*1e9,'nH')}
      ${item('C','C′Δz',C*1e12,'pF')}
    </div>
    <div class="identities"><span>Z₀ = √(L′ / C′) = ${show(result.Z0_ohm)} Ω</span>
      <span>vₚ = 1 / √(L′C′) = ${show(result.vp_m_s/1e8)} × 10⁸ m/s</span></div>
    <p class="teaching">The ratio of L′ to C′ sets impedance. Their product sets wave speed. Choose N = max(1, ⌈20ℓ/λg⌉) and Δz = ℓ/N so each section is at most λg/20 long. This finite ladder illustrates the line without guaranteeing accuracy. The analytical model supplies all simulation results.</p>`;
  resizeVisual(host,result);
}

export function resizeVisual(host,result){
  const scene=host.querySelector('.scene');
  if(!result || !scene || !host.clientWidth) return;
  const narrow=host.clientWidth<650;
  scene.innerHTML=host.id==='fields'?
    section(result,host.querySelector('#magnetic').getAttribute('aria-pressed')==='true',narrow):
    ladder(shortSection(result).count,narrow);
}

export function renderVisual(host,result){
  if(!result){
    host.innerHTML='<div class="blank">Run Simulation to see the '+(host.id==='fields'?'field illustration':'distributed circuit')+'.</div>';
    return;
  }
  if(host.id==='fields') fields(host,result);
  else circuit(host,result);
}
