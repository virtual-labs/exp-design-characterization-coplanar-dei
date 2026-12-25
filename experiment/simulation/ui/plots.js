import {sweep} from '../engine/cpw_engine.js';

const variables={
  W_mm:['Strip width W','mm',.2,5], S_mm:['Slot gap S','mm',.1,2], h_mm:['Thickness h','mm',.2,3],
  er:['Relative permittivity','',1,12], f_GHz:['Frequency','GHz',.1,10]
};
const quantities={
  Z0_ohm:['Impedance','Ω'], eps_eff:['Effective permittivity',''], lambda_g_mm:['Guided wavelength','mm'],
  vp_m_s:['Phase velocity','m/s'],theta_deg:['Electrical length','°'],beta_rad_m:['Phase constant','rad/m']
};
const modes={
  magnitude:['Linear magnitude',''],dB:['Magnitude in dB','dB'],power:['Power','%'],
  inputVSWR:['Input VSWR',''],phase_deg:['Phase','°']
};
const colors=['#215ad0','#af530b'];
function options(map){
  return Object.entries(map).map(([k,[label]])=>`<option value="${k}">${label}</option>`).join('');
}
export function format(v){
  if(typeof v==='number') return v!==0 && (Math.abs(v)<.0001 || Math.abs(v)>=1e6)?v.toExponential(4):String(Number(v.toPrecision(6)));
  return ({negativeInfinity:'−∞',positiveInfinity:'+∞',undefined:'Undefined'})[v?.status]??'Unavailable';
}
export function readNetwork(n,mode) {
  if(mode==='inputVSWR') return [n.inputVSWR];
  if(mode==='power') return [n.reflectedPower_pct,n.transmittedPower_pct];
  return [n.S11,n.S21].map(c=>mode==='phase_deg'&&!c.phaseReliable?
    (c.magnitude===0?c.phase_deg:{status:'nearNull'}):c[mode]);
}
function show(v,unit){
  if(v?.status==='nearNull') return 'Near null · phase hidden';
  return format(v)+(unit && (typeof v==='number'||v?.status?.includes('Infinity'))?' '+unit:'');
}
// Display only: values below round-off level are not quoted digit by digit.
function showNetwork(v,mode,unit){
  if(typeof v==='number'){
    if(mode==='magnitude' && v>0 && v<1e-12) return '≈ 0';
    if(mode==='power' && v>0 && v<1e-22) return '≈ 0 %';
    if(mode==='dB' && v<-240) return '< −240 dB';
  }
  return show(v,unit);
}
function lines(mode){
  if(mode==='power') return ['Reflected','Transmitted'];
  if(mode==='inputVSWR') return ['Input VSWR'];
  return ['S₁₁','S₂₁'];
}
// Retain only the current plot on each live canvas. Redraw on layout changes
// without reading rounded output, re-running the sweep or losing the cursor.
const redraw=new WeakMap();
export function resizePlot(host){
  const canvas=host.querySelector('.canvas');
  if(canvas) redraw.get(canvas)?.();
}
function plot(host,points,mode,key,labels,unit,selected){
  const [axis,xUnit]=variables[key];
  const narrow=host.clientWidth<580;
  const W=narrow?342:760,H=narrow?237:218,L=narrow?66:88,R=W-25,T=14,B=H-45;
  const X=i=>L+(R-L)*i/(points.length-1);
  const finite=points.flatMap(p=>p.values).filter(Number.isFinite);
  const output=host.querySelector('output');
  const canvas=host.querySelector('.canvas');
  if(!finite.length){
    canvas.textContent=points.some(p=>p.ok)?'No reliable values to plot in this interval.':'All samples are outside the model limits. Try a different range.';
    output.hidden=true;
    return;
  }
  output.hidden=false;
  let low=Math.min(...finite),high=Math.max(...finite);
  const fixed={magnitude:[0,1],power:[0,100],phase_deg:[-180,180]};
  if(fixed[mode]) [low,high]=fixed[mode];
  else {
    const pad=Math.max((high-low)*.08, Math.abs(high)*.001, .001);
    low-=pad;high+=pad;
  }
  const Y=y=>B-(B-T)*(y-low)/(high-low);
  const tick=(x,y,t,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="#475c79" font-size="${narrow?10:12}">${t}</text>`;
  const fmt=x=>Math.abs(x)>=1e5?x.toExponential(4):Number(x.toPrecision(4));
  const ticks=narrow?4:6;
  let body='';
  // Mark runs of excluded samples without connecting across their boundaries.
  for(let i=0;i<points.length;i++){
    if(points[i].ok) continue;
    const start=i;
    while(i+1<points.length && !points[i+1].ok) i++;
    const x0=X(Math.max(0,start-.5)),x1=X(Math.min(points.length-1,i+.5));
    body+=`<rect class="excluded" x="${x0}" y="${T}" width="${x1-x0}" height="${B-T}" fill="#e9eef5"/>`;
  }
  for(let j=0;j<=4;j++){
    const v=low+(high-low)*j/4,y=Y(v);
    body+=`<path stroke="#dde6f2" d="M${L} ${y}H${R}"/>`+tick(L-8,y+4,fmt(v),'end');
  }
  for(let j=0;j<=ticks;j++){
    const t=j/ticks;
    const label=points[0].x+(points.at(-1).x-points[0].x)*t;
    body+=tick(L+t*(R-L),B+18,fmt(label));
  }
  body+=tick((L+R)/2,H-4,axis+(xUnit?' ('+xUnit+')':''));
  labels.forEach((_,j)=>{
    let d='',prev=null;
    points.forEach((p,i)=>{
      const v=p.values[j];
      if(!Number.isFinite(v)){prev=null;return;}
      const jump=mode==='phase_deg' && Math.abs(prev-v)>180;
      const start=prev===null||jump;
      if(start) body+=`<circle cx="${X(i)}" cy="${Y(v)}" r="1.6" fill="${colors[j]}"/>`;
      d+=(start?'M':'L')+X(i)+' '+Y(v);
      prev=v;
    });
    body+=`<path data-series="${j}" d="${d}" stroke="${colors[j]}" stroke-width="2.5" fill="none" stroke-linejoin="round"/>`;
  });
  canvas.innerHTML=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="slider" tabindex="0" aria-label="Inspect ${axis} samples with arrow keys" aria-valuemin="1" aria-valuemax="${points.length}">${body}<g class="cursor"></g></svg>`;
  const svg=canvas.firstChild;
  let index=0;
  function inspect(i){
    index=Math.max(0,Math.min(points.length-1,i));
    const p=points[index];
    const parts=[show(p.x,xUnit),...(p.ok?labels.map((name,j)=>name+' '+showNetwork(p.values[j],mode,unit)):['Gap · '+(p.error.code==='FREQUENCY_LIMIT'?'Maximum '+Math.floor(p.error.details.f_max_GHz*1e6)/1e6+' GHz':p.error.message)])];
    output.replaceChildren(...parts.map(s=>{const el=document.createElement('span');el.textContent=s;return el;}));
    svg.setAttribute('aria-valuenow',index+1);
    svg.setAttribute('aria-valuetext',parts.join(', '));
    svg.querySelector('.cursor').innerHTML=`<path d="M${X(index)} ${T}V${B}" stroke="#607993" stroke-dasharray="3 4"/>`+
      p.values.map((v,j)=>Number.isFinite(v)?`<circle cx="${X(index)}" cy="${Y(v)}" r="4" fill="${colors[j]}" stroke="white" stroke-width="1.5"/>`:'').join('');
  }
  svg.onpointermove=svg.onpointerdown=e=>{
    const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
    inspect(Math.round((x-L)/(R-L)*(points.length-1)));
  };
  svg.onkeydown=e=>{
    const next={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:points.length-1}[e.key];
    if(next!==undefined){e.preventDefault();inspect(next);}
  };
  inspect(selected??points.findIndex(p=>p.ok));
  redraw.set(canvas,()=>{
    if((host.clientWidth<580)===narrow) return;
    const focused=document.activeElement===svg;
    plot(host,points,mode,key,labels,unit,index);
    if(focused) canvas.firstChild.focus({preventScroll:true});
  });
}
export function renderPlot(host,result){
  const scattering=host.id==='scattering';
  if(!result){
    host.innerHTML='<p class="blank">Run Simulation to generate this plot.</p>';
    return;
  }
  host.innerHTML=`
    <form class="controls">
      ${scattering?'':`<label>Vary<select name="variable">${options(variables)}</select></label>`}
      <label>${scattering?'Display':'Measure'}<select name="measure">${options(scattering?modes:quantities)}</select></label>
      <label>From <input name="start" inputmode="decimal"></label>
      <label>To <input name="stop" inputmode="decimal"></label>
      <button class="primary">Plot</button>
    </form>
    <p class="hint range"></p>
    <div class="plotdata" aria-live="polite"></div>`;
  const controls=host.querySelector('form'), fields=controls.elements;
  const panel=host.querySelector('.plotdata');
  const variable=()=>scattering?'f_GHz':fields.variable.value;
  const ceiling=Math.floor(result.f_max_GHz*1e6)/1e6;
  function setLimits(){
    const [axis,unit,min,max]=variables[variable()];
    fields.start.parentElement.firstChild.nodeValue='From'+(unit?' ('+unit+')':'');
    fields.stop.parentElement.firstChild.nodeValue='To'+(unit?' ('+unit+')':'');
    fields.start.value=min;
    fields.stop.value=scattering?String(result.f_max_GHz):max;
    host.querySelector('.range').textContent=`${axis} range ${min}–${max} ${unit} · Baseline ceiling ${ceiling} GHz. Other inputs stay fixed.`;
  }
  setLimits();
  let edited=false;
  function dirty(){
    edited=true;
    panel.textContent='Range changed. Select Plot to refresh.';
  }
  fields.start.oninput=fields.stop.oninput=dirty;
  if(!scattering) fields.variable.onchange=()=>{setLimits();dirty();};
  fields.measure.onchange=()=>{if(!edited) draw();};
  function draw(){
    const key=variable(),mode=fields.measure.value;
    const [label,unit]=(scattering?modes:quantities)[mode];
    const parse=field=>/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(field.value.trim())?Number(field.value):NaN;
    const series=sweep(result.input,key,parse(fields.start),parse(fields.stop),201);
    if(!series.ok){
      panel.innerHTML='<div class="error" role="alert">Enter two increasing numbers inside the indicated range.</div>';
      return;
    }
    edited=false;
    const points=series.data.points.map(p=>({...p,values:!p.ok?[]:scattering?readNetwork(p.data.network,mode):[p.data[mode]]}));
    const labels=scattering?lines(mode):[label];
    const gaps=points.filter(p=>!p.ok).length;
    const hint=scattering?'Ideal lossless analytical predictions · Equal real 50 Ω ports. '+
      (mode==='phase_deg'?'Phase is an ideal-model prediction. Wrapped at ±180°. Phase is hidden near a null.':
       mode==='dB'?'Exact zeros are −∞ dB and omitted from the curve. No display floor is applied.':
       mode==='inputVSWR'?'VSWR in the input feed with port 2 matched.':''):
      (key==='f_GHz'?'In this nondispersive model, impedance is constant with frequency. ':'')+
      'Valid geometry requires 0.2 ≤ W/S ≤ 15, 0.1 ≤ W/h ≤ 10 and W + 2S ≤ 3h.';
    panel.innerHTML=`<p class="hint">${hint}</p>
      ${scattering?`<p>At ${result.f_GHz} GHz · ${labels.map((n,j)=>n+' '+showNetwork(readNetwork(result.network,mode)[j],mode,unit)).join(' · ')}</p>`:''}
      <div class="legend">${labels.map((name,i)=>`<span style="color:${colors[i]}">${name}${unit?' ('+unit+')':''}</span>`).join('')}</div>
      <div class="canvas"></div><output class="readout"></output>
      <p class="hint">201 samples · ${gaps} outside model limits (gaps). Point or use ← → to inspect.</p>`;
    plot(panel,points,mode,key,labels,unit);
  }
  controls.onsubmit=e=>{e.preventDefault();draw();};
  draw();
}
