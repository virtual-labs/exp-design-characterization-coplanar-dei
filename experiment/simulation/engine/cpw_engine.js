// CPW mathematical specification v1.1. No UI state or reference data.
import { ellipticRatio, sinhRatio, boundaries, preferred, interiorAccepted, rootTolerance as ROOT } from './numerics.js';

const C = 299792458, ETA = 376.730313668, REF = 50;
const TOL = 64 * Number.EPSILON;
const ranges = {
  W_mm: [0.2, 5], S_mm: [0.1, 2], h_mm: [0.2, 3],
  er: [1, 12], f_GHz: [0.1, 10], length_mm: [1, 200], target_ohm: [25, 150]
};
const variables = ['W_mm', 'S_mm', 'h_mm', 'er', 'f_GHz'];
const common = ['h_mm', 'er', 'f_GHz', 'length_mm'];
const meta = { modelId: 'cpw-unbacked-lossless-quasitem-v1', evidenceClass: 'analytical_prediction' };

function freeze(obj) {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    for (const child of Object.values(obj)) freeze(child);
    Object.freeze(obj);
  }
  return obj;
}
const ok = data => freeze({ ok: true, data: { ...meta, ...data } });
const fail = (code, fields, message, details = {}) =>
  freeze({ ok: false, error: { code, fields, message, details } });
const numerical = message => fail('NUMERICAL_FAILURE', [], message);
const typeError = fields => fail('INPUT_TYPE', fields, 'Use only the required finite numeric fields and exact selector strings.');

// Reject unknown keys and accessors before taking a private snapshot.
function read(input, design = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input))) return typeError(['input']);
  const keys = design ? ['solve', 'fixed_mm', 'target_ohm', ...common] : ['W_mm', 'S_mm', ...common];
  const extra = Reflect.ownKeys(input).filter(k => !keys.includes(k));
  if (extra.length) return typeError(extra.map(String));
  const p = {};
  for (const key of keys) {
    const v = Object.getOwnPropertyDescriptor(input, key)?.value;
    if (key === 'solve' ? !['W', 'S'].includes(v) : !Number.isFinite(v)) return typeError([key]);
    p[key] = v;
  }
  for (const key of keys) {
    if (key === 'solve') continue;
    const field = key === 'fixed_mm' ? (p.solve === 'W' ? 'S_mm' : 'W_mm') : key;
    const [min, max] = ranges[field];
    if (p[key] < min || p[key] > max)
      return fail('INPUT_RANGE', [key], 'Enter '+field+' between '+min+' and '+max+'.', { min, max });
  }
  return p;
}

// §3. Keep operand order identical in validation and synthesis.
const wsMin = (w,s) => 0.2*(1-TOL) <= w/s;
const wsMax = (w,s) => w/s <= 15*(1+TOL);
const whMin = (w,h) => 0.1*(1-TOL) <= w/h;
const whMax = (w,h) => w/h <= 10*(1+TOL);
const thick = (w,s,h) => w+2*s <= (3*h)*(1+TOL);
function limits(D,h,e) {
  const a = 0.1*299.792458/(D*Math.sqrt(e));
  const b = e === 1 ? null : 0.1*299.792458/(4*h*Math.sqrt(e-1));
  return { fA_GHz: a, fB_GHz: b, f_max_GHz: Math.min(10,a,b ?? Infinity) };
}
const allowed = (f, lim) => f <= lim.f_max_GHz*(1+TOL);
const frequencyError = lim => fail('FREQUENCY_LIMIT',['f_GHz'],'Reduce frequency to the indicated ceiling.', lim);
const ratioError = () => fail('GEOMETRY_LIMIT',['W_mm','h_mm'],'Require 0.1 ≤ W/h ≤ 10.',{ min:0.1,max:10 });

export function validateAnalysis(input) {
  const p = read(input);
  if (p.error) return p;
  const { W_mm:w, S_mm:s, h_mm:h, er:e, f_GHz:f } = p;
  if (!wsMin(w,s) || !wsMax(w,s))
    return fail('GEOMETRY_LIMIT',['W_mm','S_mm'],'Require 0.2 ≤ W/S ≤ 15.',{min:0.2,max:15});
  if (!whMin(w,h) || !whMax(w,h)) return ratioError();
  if (!thick(w,s,h))
    return fail('GEOMETRY_LIMIT',['W_mm','S_mm','h_mm'],'Require h ≥ (W+2S)/3.',{min_h_mm:(w+2*s)/3});
  const lim = limits(Math.max(w+2*s,h),h,e);
  return allowed(f,lim) ? ok({ input:p, ...lim }) : frequencyError(lim);
}

const special = status => ({ status, value:null });
function coefficient(re, im) {
  const magnitude = Math.hypot(re,im);
  return { re, im, magnitude,
    dB: magnitude === 0 ? special('negativeInfinity') : 20*Math.log10(magnitude),
    phase_deg: magnitude === 0 ? special('undefined') : Math.atan2(im,re)*180/Math.PI,
    phaseReliable: magnitude >= 1e-12 };
}

export function network(Z0_ohm, theta_rad) {
  if (![Z0_ohm,theta_rad].every(Number.isFinite)) return typeError(['Z0_ohm','theta_rad']);
  if (Z0_ohm <= 0) return fail('INPUT_RANGE',['Z0_ohm'],'Use a positive line impedance.');
  const z = Z0_ohm, r = z/REF, c = Math.cos(theta_rad), s = Math.sin(theta_rad);
  const x = 2*c, y = (r+1/r)*s, d = x*x+y*y;
  const b = ((z-REF)*(z+REF)/(z*REF))*s;
  const S11 = coefficient(b*y/d,b*x/d);
  const S21 = coefficient(2*x/d,-2*y/d);
  const m = S11.magnitude, pr = m*m, pt = S21.magnitude**2;
  // Symmetric S: both diagonal defects are equal and the off-diagonal is real.
  const cross = 2*(S11.re*S21.re+S11.im*S21.im);
  const defect = Math.abs(pr+pt-1)+Math.abs(cross);
  if (!(defect <= 1e-10 && Math.abs(c*c+(z*s)*(s/z)-1) <= 1e-10))
    return numerical('Check impedance and phase. The ideal network invariants failed.');
  const inputVSWR = m > 1 ? special('undefined') : m === 1 ? special('positiveInfinity') : (1+m)/(1-m);
  return ok({ Z0_ohm, theta_rad, Zref_ohm:REF, S11, S21, S12:{...S21}, S22:{...S11},
    reflectedPower_pct:100*pr, transmittedPower_pct:100*pt, inputVSWR,
    returnLoss_dB:m === 0 ? special('positiveInfinity') : -S11.dB,
    phaseLabel:'ideal-model prediction', unitarityDefect:defect,
    warning:m>1 ? 'Input VSWR undefined because reflection exceeds unity numerically.' : null });
}

export function analyze(input) {
  const checked = validateAnalysis(input);
  if (!checked.ok) return checked;
  const p = checked.data.input;
  const { W_mm:w, S_mm:s, h_mm:h, er:e, f_GHz:f, length_mm:length } = p;
  const k1 = w/(w+2*s), k2 = sinhRatio(Math.PI*w/(4*h), Math.PI*(w+2*s)/(4*h));
  if (!(0<k2 && k2<k1 && k1<1)) return numerical('Invalid elliptic moduli.');
  const R = ellipticRatio(k1), q = 0.5*ellipticRatio(k2)/R;
  const eps_eff = 1+(e-1)*q, root = Math.sqrt(eps_eff);
  const Z0_ohm = ETA/(4*root*R), vp_m_s = C/root;
  const omega = 2*Math.PI*(f*1e9), beta_rad_m = omega/vp_m_s;
  const lambda = vp_m_s/(f*1e9), theta_rad = beta_rad_m*(length*1e-3);
  const delay = length*1e-3/vp_m_s, cap = 1/(Z0_ohm*vp_m_s), ind = Z0_ohm/vp_m_s;
  const ratios = [Math.sqrt(ind/cap)/Z0_ohm, 1/Math.sqrt(ind*cap)/vp_m_s,
    beta_rad_m*lambda/(2*Math.PI), theta_rad/omega/delay];
  if (!(q>0 && q<0.5 && eps_eff>=1 && eps_eff<=(e+1)/2 && Z0_ohm>0 &&
        ratios.every(v=>Math.abs(v-1)<=1e-10))) return numerical('Line or propagation invariants failed.');
  const net = network(Z0_ohm,theta_rad);
  if (!net.ok) return net;
  return ok({ ...checked.data, ...p, k1,k2,q,eps_eff,Z0_ohm,vp_m_s,vg_m_s:vp_m_s,
    lambda_g_mm:lambda*1000, lambda_quarter_mm:lambda*250, lambda_half_mm:lambda*500,
    beta_rad_m, theta_rad, theta_deg:theta_rad*180/Math.PI, delay_ns:delay*1e9,
    C_pF_m:cap*1e12, L_nH_m:ind*1e9, network:net.data });
}

function geometry(p,d) {
  const width = p.solve === 'W';
  return { W_mm:width ? d : p.fixed_mm, S_mm:width ? p.fixed_mm : d,
    h_mm:p.h_mm, er:p.er, f_GHz:p.f_GHz, length_mm:p.length_mm };
}

export function getFeasibleInterval(designInput) {
  const p = read(designInput,true);
  if (p.error) return p;
  const { fixed_mm:x, h_mm:h, er:e, f_GHz:f } = p;
  const width = p.solve === 'W';
  if (!width && (!whMin(x,h) || !whMax(x,h))) return ratioError();
  const fixed = limits(h,h,e);
  if (!allowed(f,fixed)) return frequencyError(fixed);
  // §6. Search the actual predicates, never the subtracted nominal limits.
  const P = width ? d=>wsMin(d,x) && whMin(d,h) : d=>wsMax(x,d);
  function Q(d) {
    const w = width ? d : x, s = width ? x : d;
    return (width ? wsMax(w,s) && whMax(w,h) : wsMin(w,s)) &&
      thick(w,s,h) && allowed(f,limits(Math.max(w+2*s,h),h,e));
  }
  const range = ranges[width ? 'W_mm' : 'S_mm'];
  const span = boundaries(range,P,Q);
  if (!span) return fail('GEOMETRY_INFEASIBLE',['fixed_mm','h_mm','f_GHz'],
    'No feasible dimension. Adjust the fixed dimension, thickness or frequency.',
    { solve:p.solve, absolute_mm:[...range] });
  const [lo_mm,hi_mm] = span;
  const endpoints = span.map(d=>analyze(geometry(p,d)));
  if (endpoints.some(r=>!r.ok)) return numerical('Feasible endpoints failed common analysis.');
  const [Zlo_ohm,Zhi_ohm] = endpoints.map(r=>r.data.Z0_ohm);
  return ok({ input:p, lo_mm,hi_mm,Zlo_ohm,Zhi_ohm,
    min_ohm:Math.min(Zlo_ohm,Zhi_ohm), max_ohm:Math.max(Zlo_ohm,Zhi_ohm) });
}

export function synthesize(designInput) {
  const interval = getFeasibleInterval(designInput);
  if (!interval.ok) return interval;
  const bounds = interval.data, p = bounds.input, target = p.target_ohm;
  const candidate = (d,z) => ({d, r:z-target, a:Math.abs(z-target)});
  let left = candidate(bounds.lo_mm,bounds.Zlo_ohm);
  let right = candidate(bounds.hi_mm,bounds.Zhi_ohm);
  let best = preferred(left,right), iterations = 0;
  const failure = () => fail('SOLVER_FAILURE',['target_ohm'],
    'Root verification failed. Review target and interval.',{bounds,iterations});
  function finish(point,termination) {
    const result = analyze(geometry(p,point.d));
    if (!result.ok) return failure();
    const residual_ohm = result.data.Z0_ohm-target;
    if (!(Math.abs(residual_ohm)<=ROOT)) return failure();
    return ok({ ...result.data, designInput:p, bounds, target_ohm:target,
      dimension_mm:point.d, residual_ohm, absoluteResidual_ohm:Math.abs(residual_ohm),
      iterations, termination, bracketWidth_mm:right.d-left.d });
  }
  if (best.a<=ROOT) return finish(best,'endpoint');
  if (left.d===right.d || target<bounds.min_ohm || target>bounds.max_ohm)
    return fail('TARGET_INFEASIBLE',['target_ohm'],
      'Choose a target within the achievable bounds or change the fixed geometry, material or frequency.',bounds);
  for (iterations=1; iterations<=128; iterations++) {
    const d = left.d+(right.d-left.d)/2;
    if (d===left.d || d===right.d)
      return interiorAccepted(best,right.d-left.d) ? finish(best,'stagnation') : failure();
    const result = analyze(geometry(p,d));
    if (!result.ok) return result;
    const mid = candidate(d,result.data.Z0_ohm);
    best = preferred(best,mid);
    if (mid.r===0) return finish(mid,'exact');
    if (interiorAccepted(mid,right.d-left.d)) return finish(mid,'converged');
    if ((left.r<0)===(mid.r<0)) left=mid;
    else right=mid;
  }
  iterations=128;
  return failure();
}

export function sweep(baseInput, variable, start, stop, count) {
  if (!variables.includes(variable)) return typeError(['variable']);
  if (![start,stop,count].every(Number.isFinite)) return typeError(['start','stop','count']);
  const base = read(baseInput);
  if (base.error) return base;
  const [min,max] = ranges[variable];
  if (!Number.isInteger(count) || count<2 || count>1001)
    return fail('INPUT_RANGE',['count'],'Use an integer count from 2 to 1001.',{min:2,max:1001});
  if (start<min || stop>max || stop<=start)
    return fail('INPUT_RANGE',['start','stop'],'Use increasing bounds within the absolute range.',{min,max});
  const checked = validateAnalysis(base);
  if (!checked.ok) return checked;
  const points = Array.from({length:count},(_,i)=>{
    const x = i===0 ? start : i===count-1 ? stop : start+(stop-start)*i/(count-1);
    const point = analyze({...base,[variable]:x});
    return point.ok ? {x,...point} : {x,...point,data:null};
  });
  return ok({input:base, variable,start,stop,count,points});
}
