// UI increment/decrement controls only. Existing engine validation is authoritative.
// Individual display-step bounds are the input ranges already shown in Model limits.
const R={target_ohm:[25,150,1],W_mm:[.2,5,.05],S_mm:[.1,2,.01],h_mm:[.2,3,.05],er:[1,12,.1],f_GHz:[.1,10,.1],length_mm:[1,200,1]};
const plain=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
export function stepPlan(raw,range,dir){
 const [min,max,step]=range,v=plain.test(String(raw).trim())?Number(raw):NaN;
 const ok=Number.isFinite(v)&&v>=min&&v<=max;
 if(!ok||(dir>0?v>=max:v<=min))return null;
 return String(Math.max(min,Math.min(max,Number((v+dir*step).toPrecision(12)))));
}
export function installSmartControls(form){
 const inputs=[...form.querySelectorAll('.dp-ctl input')];
 const range=id=>id==='fixed_mm'?R[form.querySelector('#solve').value==='W'?'S_mm':'W_mm']:R[id];
 const label=input=>form.querySelector('label[for="'+input.id+'"]').textContent.trim();
 for(const input of inputs){
  const tools=document.createElement('span');tools.className='smart-stepper';
  for(const dir of [1,-1]){
   const b=document.createElement('button');b.type='button';b.dataset.smartDir=String(dir);b.dataset.smartInput=input.id;
   b.innerHTML='<span class="smart-chevron" aria-hidden="true"></span>';
   b.setAttribute('aria-controls',input.id);tools.append(b);
  }
  input.parentElement.append(tools);
 }
 function refresh(){
  for(const input of inputs){const rr=range(input.id);for(const b of input.parentElement.querySelectorAll('[data-smart-dir]')){
    const dir=Number(b.dataset.smartDir);b.disabled=!rr||stepPlan(input.value,rr,dir)===null;b.setAttribute('aria-label',(dir>0?'Increase ':'Decrease ')+label(input));b.title=(dir>0?'Increase by ':'Decrease by ')+(rr?.[2]??'');
  }}
 }
 function step(input,dir){
  const rr=range(input.id),next=rr&&stepPlan(input.value,rr,dir);
  if(next===null||next===undefined)return;
  input.value=next;
  // The original input event pathway clears stale results and performs the same refresh.
  input.dispatchEvent(new Event('input',{bubbles:true}));refresh();
 }
 form.addEventListener('click',e=>{const b=e.target.closest('[data-smart-input]');if(!b||b.disabled)return;step(form.querySelector('#'+b.dataset.smartInput),Number(b.dataset.smartDir))});
 form.addEventListener('keydown',e=>{if(!inputs.includes(e.target)||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();step(e.target,e.key==='ArrowUp'?1:-1)}});
 refresh();return refresh;
}
