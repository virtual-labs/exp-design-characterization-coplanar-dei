import {analyze,synthesize} from '../engine/cpw_engine.js';
import {renderVisual, resizeVisual} from './visuals.js';
import {geometry} from './diagram.js';
import {renderPlot,resizePlot,format} from './plots.js';
import {INITIAL,normalize,render3D} from './camera.js';
import {installSmartControls} from './smart-controls.js';

const $=id=>document.getElementById(id);
const icons={
  field:'M3 12a9 7 0 1 0 18 0 9 7 0 1 0-18 0M7 12a5 3 0 1 0 10 0 5 3 0 1 0-10 0',
  coil:'M1 14h2a3 5 0 0 1 6 0 3 5 0 0 1 6 0 3 5 0 0 1 6 0h2',
  sliders:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h12m4 0h2 M7 4h4v4H7z M15 10h4v4h-4z M13 16h4v4h-4z',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
  info:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 11v5m0-9v.6',
  help:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M9.5 9a2.6 2.6 0 1 1 4.3 2q-1.8 1-1.8 3m0 2v.5',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  plot:'M3 3v18h18M6 16l5-6 4 3 6-9',
  wave:'M2 12h3q2 0 3-6t4 6 4 6 3-6h3',
  layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  play:'M6 4l13 8-13 8z'
};
function icon(key) {
  return `<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="${key==='play'?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
}
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const form=$('params');
form.querySelectorAll('input,select').forEach(control=>control.setAttribute('aria-errormessage','formError'));
let mode='design', tab='results', view='cross', result=null, state='Ready to run';
const refreshSmart=installSmartControls(form);
let cameraPose={...INITIAL},cameraInputs=null,cameraDrag=null;
const precision=(n,d=4)=>Number(n.toFixed(d)).toString();
// Students may re-enter these endpoints, so round inward (min up, max down).
const impedanceRange=b=>{
  const lo=Math.ceil(b.min_ohm*100)/100, hi=Math.floor(b.max_ohm*100)/100;
  return (lo<=hi?lo.toFixed(2)+' – '+hi.toFixed(2):b.min_ohm+' – '+b.max_ohm)+' Ω';
};
// Display only: |S11| below 1e-12 is round-off (same threshold as phaseReliable).
const returnLoss=n=>n.S11.magnitude>0 && n.S11.magnitude<1e-12?'> 240 dB':format(n.returnLoss_dB)+' dB';
function refreshView(host){
  if(!result || !host.clientWidth) return;
  if(host.classList.contains('visual')) resizeVisual(host,result);
  else if(host.classList.contains('plotpanel')) resizePlot(host);
}
const decimal=id=>{
  const raw=$(id).value.trim();
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)?Number(raw):NaN;
};
function inputs(){
  const keys=['h_mm','er','f_GHz','length_mm',...(mode==='design'?['target_ohm','fixed_mm']:['W_mm','S_mm'])];
  const data=Object.fromEntries(keys.map(k=>[k,decimal(k)]));
  if(mode==='design') data.solve=$('solve').value;
  return data;
}
function preview(){
  const p=result?.input??inputs();
  const w=mode==='design' && !result && p.solve==='S'?p.fixed_mm:p.W_mm;
  const s=mode==='design' && !result && p.solve==='W'?p.fixed_mm:p.S_mm;
  const data={...p,W_mm:w,S_mm:s},host=$('diagram');
  cameraInputs=view==='view3d'?data:null;
  if(cameraInputs) render3D(host,cameraInputs,cameraPose);
  else geometry(host,data,view==='top');
  $('geostate').textContent=result?'Schematic · calculated dimensions':mode==='analysis'?'Input schematic':'Illustrative schematic';
  syncCameraTools();
  $('dimensions').innerHTML=[['W',w],['S',s],['h',p.h_mm]].map(([name,v])=>
    `<span><b>${name}</b> ${v===undefined?'to solve':Number.isFinite(v)&&v>0?Number(v.toPrecision(7))+' mm':'—'}</span>`).join('');
}
function overview(){
  const gap=mode==='design' && $('solve').value==='S';
  const fields=[
    ['Z<sub>0</sub>','Characteristic impedance','Z0_ohm','Ω',4],
    [gap?'S':'W',mode==='design'?'Calculated '+(gap?'gap':'strip width'):'Strip width',gap?'S_mm':'W_mm','mm',6],
    ['ε<sub>eff</sub>','Effective permittivity','eps_eff','',5],
    ['λ<sub>g</sub>','Guided wavelength','lambda_g_mm','mm',3],
    ['v<sub>p</sub>','Phase velocity','vp_m_s','×10⁸ m/s',4],
    ['θ','Electrical length','theta_deg','°',3]
  ];
  $('metrics').innerHTML=fields.map(([symbol,label,key,unit,d])=>{
    const raw=result?.[key];
    const value=result?precision(key==='vp_m_s'?raw/1e8:raw,d):'—';
    return `<div class="metric"><span aria-hidden="true"><span>${symbol}</span></span><div>
      <small>${label}</small><strong data-key="${key}" ${result?`title="${raw}"`:''}>${value}</strong> <span class="unit">${unit}</span></div></div>`;
  }).join('');
  if(!result){
    $('secondary').innerHTML=`<p>${icon('info')}${state==='Invalid input'?'Correct the inputs and run again.':state==='Outdated'?'Inputs changed. Run Simulation to update results.':'Run Simulation to see your results.'}</p>`;
    return;
  }
  const more=[
    ['Phase constant','beta_rad_m','rad/m'],['Propagation delay','delay_ns','ns'],
    ['Quarter wavelength','lambda_quarter_mm','mm'],['Half wavelength','lambda_half_mm','mm'],
    ['Inductance per metre','L_nH_m','nH/m'],['Capacitance per metre','C_pF_m','pF/m']
  ];
  const b=result.bounds;
  $('secondary').innerHTML=`<details><summary>Additional results &amp; limits</summary><dl>
    ${b?`<dt>Target impedance</dt><dd>${result.target_ohm} Ω</dd><dt>Achievable impedance</dt><dd>${impedanceRange(b)}</dd>
    <dt>Actual impedance</dt><dd>${result.Z0_ohm} Ω</dd><dt>Signed error</dt><dd>${result.residual_ohm.toExponential(3)} Ω</dd>`:''}
    ${more.map(([label,key,unit])=>`<dt>${label}</dt><dd>${precision(result[key],6)} ${unit}</dd>`).join('')}
    <dt>Input return loss · 50 Ω ports</dt><dd>${returnLoss(result.network)}</dd>
    <dt>Frequency ceiling</dt><dd>${result.f_max_GHz} GHz</dd></dl></details>`;
}
function output(keep=false){
  $('status').textContent=state==='Complete'?'Simulation completed':state==='Outdated'?'Inputs changed — Run again':state;
  $('status').className=result?'done':state==='Outdated'?'dirty':state==='Invalid input'?'invalid':'';
  overview();
  for(const id of ['results','sweeps','scattering','fields','circuit']){
    $(id).hidden=tab!==id;
    if(id!=='results'){
      if(!keep) $(id).replaceChildren();
      if(tab===id){
        if(!$(id).firstChild) {
          const render=$(id).classList.contains('visual')?renderVisual:renderPlot;
          render($(id),result);
        } else refreshView($(id));
      }
    }
  }
}
function sync(){
  $('designFields').hidden=mode!=='design';
  $('analysisFields').hidden=mode!=='analysis';
  for(const id of ['design','analysis','cross','top','view3d']) $(id).setAttribute('aria-pressed',id===mode||id===view);
  $('fixedName').innerHTML=$('solve').value==='W'?'Slot gap <em>S</em>':'Strip width <em>W</em>';
  refreshSmart();
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
  preview();
}
function clearError(){
  $('formError').hidden=true;
  $('formError').textContent='';
  form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
}
function invalidate(){
  if(result) state='Outdated';
  else if(state==='Invalid input') state='Ready to run';
  result=null;
  clearError();sync();output();
}
function changeMode(next){
  if(mode===next) return;
  if(result && next==='analysis'){
    for(const k of ['W_mm','S_mm']) $(k).value=String(result.input[k]);
  }
  mode=next;
  invalidate();
}
$('analysis').onclick=()=>changeMode('analysis');
$('design').onclick=()=>changeMode('design');
// Each solve direction owns its fixed input. Keep entered text when switching back.
let fixedValues={W:'0.3',S:'2'};
form.oninput=e=>{
  if(e.target.id==='solve') $('fixed_mm').value=fixedValues[e.target.value];
  if(e.target.id==='fixed_mm') fixedValues[$('solve').value]=e.target.value;
  invalidate();
};
$('reset').onclick=()=>{
  cameraPose={...INITIAL};cameraEnd();
  HTMLFormElement.prototype.reset.call(form);fixedValues={W:'0.3',S:'2'};mode='design';view='cross';tab='results';result=null;state='Ready to run';invalidate();
};
for(const id of ['cross','top','view3d']) $(id).onclick=()=>{cameraEnd();view=id;sync();};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;sync();output(true);
  if(result && tab!=='results') $(tab).parentElement.scrollIntoView({block:'nearest'});});
function showError({fields,code,message,details}){
  state='Invalid input';
  const names={target_ohm:'Target impedance',fixed_mm:$('solve').value==='W'?'Slot gap':'Strip width',W_mm:'Strip width',S_mm:'Slot gap',h_mm:'Thickness',er:'Relative permittivity',length_mm:'Line length',f_GHz:'Frequency'};
  const name=names[fields[0]];
  if(code==='INPUT_TYPE') message=`Enter a finite number for ${name}.`;
  if(code==='INPUT_RANGE') message=`${name} must be between ${details.min} and ${details.max} in the indicated units.`;
  if(code==='TARGET_INFEASIBLE'){
    const suggestion=details.min_ohm>150 || details.max_ohm<25 ?
      'Change the geometry or substrate to reach the 25–150 Ω target range.' :
      'Choose a target in this interval within 25–150 Ω, or change the fixed geometry.';
    message='Achievable impedance '+impedanceRange(details)+'. '+suggestion;
  }
  if(code==='FREQUENCY_LIMIT') message=`Reduce frequency to ${Math.floor(details.f_max_GHz*1e6)/1e6} GHz or less for these inputs.`;
  $('formError').textContent=message;
  $('formError').hidden=false;
  const affected=fields.map(k=>mode==='design' && ['W_mm','S_mm'].includes(k)?'fixed_mm':k).filter(k=>$(k));
  affected.forEach(k=>$(k).setAttribute('aria-invalid','true'));
  if(affected.length) $(affected[0]).focus({preventScroll:true});
  form.scrollIntoView({block:'nearest'});
  $('formError').scrollIntoView({block:'nearest'});
}
form.onsubmit=e=>{
  e.preventDefault();
  clearError();
  const response=mode==='design'?synthesize(inputs()):analyze(inputs());
  result=response.ok?response.data:null;
  if(result) state='Complete';
  else showError(response.error);
  sync();output();
  if(result && matchMedia('(max-width:899px)').matches) document.querySelector('.workspace').scrollIntoView();
};
function page(id){
  cameraEnd();
  for(const el of document.querySelectorAll('.page')) el.hidden=el.id!==id;
  for(const b of document.querySelectorAll('[data-page]')){
    if(b.dataset.page===id) b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
  if(id==='concept') geometry($('example'),{W_mm:2,S_mm:.3,h_mm:1.6});
  if(id==='simulation'){preview();refreshView($(tab));}
  document.querySelector('main').scrollTop=0;window.scrollTo(0,0);
}
document.querySelector('#concept .drawing').id='example';
document.querySelectorAll('[data-page],.back').forEach(b=>b.onclick=()=>page(b.dataset.page||'simulation'));
$('limits').onclick=$('schematic').onclick=()=>$('guide').showModal();
document.querySelectorAll('.lesson-limits').forEach(b=>b.onclick=()=>$('guide').showModal());
$('close').onclick=()=>$('guide').close();
// Pure display-only interactions: redraw the cached schematic without a solver call.
function cameraActive(){return !$('simulation').hidden&&view==='view3d'&&!!cameraInputs}
function syncCameraTools(){
  const host=$('diagram'),on=view==='view3d'&&!!cameraInputs,tools=$('camera-tools');
  tools.hidden=!on;$('camera-note').hidden=!on;host.dataset.geoView=on?'3d':view;
  if(on){host.tabIndex=0;host.setAttribute('aria-label','3D geometry viewport');host.setAttribute('aria-describedby','camera-note')}
  else{host.removeAttribute('tabindex');host.removeAttribute('aria-label');host.removeAttribute('aria-describedby');cameraEnd()}
  for(const b of tools.querySelectorAll('button'))b.disabled=!on||(b.dataset.cameraAction==='in'&&cameraPose.zoom>=1.25-1e-9)||(b.dataset.cameraAction==='out'&&cameraPose.zoom<=.75+1e-9);
}
function drawCameraOnly(){if(!cameraActive())return;render3D($('diagram'),cameraInputs,cameraPose);syncCameraTools()}
function cameraEnd(e){
  if(!cameraDrag||(e&&e.pointerId!==cameraDrag.id))return;
  const host=$('diagram'),id=cameraDrag.id;cameraDrag=null;delete host.dataset.dragging;
  if(host.hasPointerCapture&&host.hasPointerCapture(id)){try{host.releasePointerCapture(id)}catch(_){}}
}
const viewport=$('diagram');
$('camera-tools').addEventListener('click',e=>{
  const b=e.target.closest('[data-camera-action]');if(!b||b.disabled||!cameraActive())return;
  cameraPose=b.dataset.cameraAction==='reset'?{...INITIAL}:normalize({...cameraPose,zoom:Number((cameraPose.zoom+(b.dataset.cameraAction==='in'?.10:-.10)).toFixed(3))});
  drawCameraOnly();
});
viewport.addEventListener('keydown',e=>{
  if(!cameraActive()||e.target!==viewport)return;
  let {angle,elev,zoom}=cameraPose;
  if(e.key==='ArrowLeft')angle-=.08;else if(e.key==='ArrowRight')angle+=.08;
  else if(e.key==='ArrowUp')elev-=.07;else if(e.key==='ArrowDown')elev+=.07;
  else if(e.key==='+'||e.key==='=')zoom+=.10;else if(e.key==='-')zoom-=.10;
  else if(e.key==='Home'){e.preventDefault();cameraPose={...INITIAL};drawCameraOnly();return}else return;
  e.preventDefault();cameraPose=normalize({angle,elev,zoom});drawCameraOnly();
});
viewport.addEventListener('pointerdown',e=>{
  if(!cameraActive()||cameraDrag||e.button!==0||!e.target.closest('svg[data-view="3d"]'))return;
  e.preventDefault();viewport.focus({preventScroll:true});cameraDrag={id:e.pointerId,x:e.clientX,y:e.clientY};viewport.dataset.dragging='true';
  try{viewport.setPointerCapture(e.pointerId)}catch(_){cameraEnd()}
});
viewport.addEventListener('pointermove',e=>{
  if(!cameraActive()||!cameraDrag||e.pointerId!==cameraDrag.id)return;
  cameraPose=normalize({...cameraPose,angle:cameraPose.angle+(e.clientX-cameraDrag.x)*.008,elev:cameraPose.elev+(e.clientY-cameraDrag.y)*.007});
  cameraDrag.x=e.clientX;cameraDrag.y=e.clientY;drawCameraOnly();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,cameraEnd);

window.addEventListener('resize',()=>{
  refreshView($(tab));
  preview();
  if(!$('concept').hidden) geometry($('example'),{W_mm:2,S_mm:.3,h_mm:1.6});
});
sync();output();
