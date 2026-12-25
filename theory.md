## Theory

### 1. Introduction

A coplanar waveguide (CPW) is a planar transmission line used to carry high-frequency electrical signals in microwave circuits. It consists of a central conducting strip separated from two ground conductors by narrow slots. All three conductors lie on the same surface of a dielectric substrate.

In the conventional CPW considered in this experiment, there is no conducting ground plane beneath the substrate. The electromagnetic fields extend into both the air and the dielectric. CPWs are widely used in microwave integrated circuits, RF interconnections and impedance-matching networks.

### 2. Structure of a Coplanar Waveguide

The electrical characteristics of a symmetric CPW depend on its dimensions and substrate properties.

| Symbol | Description |
| --- | --- |
| $W$ | Width of the central signal strip |
| $S$ | Width of each slot between the signal strip and a ground conductor |
| $h$ | Thickness of the dielectric substrate |
| $\varepsilon_r$ | Relative permittivity of the substrate |
| $f$ | Operating frequency |
| $\ell$ | Physical length of the transmission line |

The two ground conductors are at the same reference potential. In the fundamental quasi-TEM (transverse electromagnetic) mode, the electric and magnetic fields are predominantly transverse to the direction of signal propagation.

### 3. Characteristic Impedance and Effective Permittivity

The characteristic impedance, $Z_0$, is the ratio of voltage to current of a forward-travelling wave on the transmission line. It is expressed in ohms (Ω) and depends on the geometry and dielectric properties of the CPW.

Since the fields extend through both air and the dielectric, the wave experiences an effective relative permittivity, $\varepsilon_{\mathrm{eff}}$, rather than the substrate permittivity alone. For a conventional CPW with a finite substrate thickness, the simulation uses a quasi-static conformal mapping approximation.

The geometrical parameters are defined as

$$
k_1 = \frac{W}{W+2S}
$$

$$
k_2 = \frac{\sinh\left(\frac{\pi W}{4h}\right)}{\sinh\left(\frac{\pi(W+2S)}{4h}\right)}
$$

The effective relative permittivity is calculated using

$$
q = \frac{1}{2}\frac{K(k_2)}{K(k_2')}\frac{K(k_1')}{K(k_1)}
$$

$$
\varepsilon_{\mathrm{eff}} = 1+q(\varepsilon_r-1)
$$

The characteristic impedance is given by

$$
Z_0 = \frac{\eta_0}{4\sqrt{\varepsilon_{\mathrm{eff}}}}\frac{K(k_1')}{K(k_1)}
$$

where $K(k)$ is the complete elliptic integral of the first kind, $k'=\sqrt{1-k^2}$ is the complementary modulus, $q$ is the dielectric filling factor in this approximation, and $\eta_0\approx376.73\ \Omega$ is the wave impedance of free space. The simulation evaluates the elliptic integrals numerically.

For an air-filled structure ($\varepsilon_r=1$), $\varepsilon_{\mathrm{eff}}=1$. As the substrate becomes very thick, the model approaches $\varepsilon_{\mathrm{eff}}=(\varepsilon_r+1)/2$.

#### Effect of CPW parameters

When one parameter is increased while the others remain fixed, the following trends are observed within the permitted model range:

| Parameter increased | Effect on characteristic impedance |
| --- | --- |
| Strip width, $W$ | Decreases |
| Slot gap, $S$ | Increases |
| Substrate thickness, $h$ | Decreases for a dielectric with $\varepsilon_r>1$ |
| Relative permittivity, $\varepsilon_r$ | Decreases |
| Frequency, $f$ | Remains constant in the nondispersive model |

In Design mode, the required strip width or slot gap is calculated for a specified target impedance. In Analysis mode, the impedance and propagation characteristics are calculated for a given geometry. A target impedance is achievable only if the resulting dimensions satisfy the model limits.

### 4. Propagation Characteristics

The effective permittivity determines the speed and wavelength of the wave travelling along the CPW.

The phase velocity is

$$
v_p = \frac{c}{\sqrt{\varepsilon_{\mathrm{eff}}}}
$$

The guided wavelength is

$$
\lambda_g = \frac{v_p}{f} = \frac{c}{f\sqrt{\varepsilon_{\mathrm{eff}}}}
$$

where $c=299792458\ \mathrm{m/s}$ is the speed of light in free space.

The phase constant, electrical length and propagation delay are given by

$$
\beta = \frac{2\pi}{\lambda_g}
$$

$$
\theta = \beta\ell, \qquad \theta_{\mathrm{deg}}=\frac{360\ell}{\lambda_g}
$$

$$
t_d = \frac{\ell}{v_p}
$$

Here, $\beta$ is expressed in radians per metre, $\theta$ in radians and $t_d$ in seconds when SI units are used. The electrical length represents the phase accumulated by a travelling wave along the line. The propagation delay represents its travel time, excluding multiple reflections.

For a fixed geometry and substrate, increasing the frequency decreases the guided wavelength and increases the phase constant and electrical length. The characteristic impedance, effective permittivity and phase velocity remain constant in the ideal nondispersive model.

### 5. Impedance Matching and S-Parameters

Microwave systems commonly use a reference impedance of 50 Ω. Matching the characteristic impedance of a transmission line to the connected system reduces reflections and improves power transfer.

Scattering parameters (S-parameters) describe the reflection and transmission of waves in a two-port network:

- $S_{11}$: input reflection coefficient.
- $S_{21}$: forward transmission coefficient.

For a uniform lossless CPW section connected between two equal real reference impedances $Z_{\mathrm{ref}}=50\ \Omega$, let $r=Z_0/Z_{\mathrm{ref}}$. The analytical scattering parameters are

$$
D=2\cos\theta+j(r+1/r)\sin\theta
$$

$$
S_{11}=\frac{j(r-1/r)\sin\theta}{D},\qquad S_{21}=\frac{2}{D}
$$

where $j=\sqrt{-1}$. The magnitude in decibels is calculated as $20\log_{10}|S_{ij}|$.

The reflected and transmitted power percentages are

$$
P_R(\%)=100|S_{11}|^2,\qquad P_T(\%)=100|S_{21}|^2
$$

For the ideal lossless line, power is conserved:

$$
|S_{11}|^2+|S_{21}|^2=1
$$

The input voltage standing wave ratio (VSWR) is

$$
\mathrm{VSWR}=\frac{1+|S_{11}|}{1-|S_{11}|}
$$

When $Z_0=50\ \Omega$ exactly, the line is matched to both reference ports: $S_{11}=0$, $|S_{21}|=1$ and VSWR is 1. A mismatched line generally produces reflections. However, at particular electrical lengths (such as integer multiples of a half wavelength), reflections from its two ends can cancel. A single reflection minimum therefore does not necessarily indicate broadband impedance matching.

### 6. Electric and Magnetic Fields

For a positive voltage on the signal strip relative to the ground conductors, the electric field is directed from the signal strip towards both grounds through the air and dielectric regions.

The magnetic field circulates around the signal current and the opposing return currents according to the right-hand rule. In the symmetric fundamental CPW mode, the total return current is shared equally by the two ground conductors.

The field illustrations in the simulation show the qualitative direction and distribution of these fields. They do not represent numerically calculated field trajectories, field intensities or current densities.

### 7. Distributed Equivalent Circuit

A lossless transmission line can be represented by distributed series inductance $L'$ and shunt capacitance $C'$, both specified per unit length. The series inductance accounts for magnetic energy storage, while the shunt capacitance accounts for electric energy storage between the signal and the common ground conductors.

$$
L'=\frac{Z_0}{v_p},\qquad C'=\frac{1}{Z_0v_p}
$$

where $L'$ is in H/m and $C'$ is in F/m. The corresponding transmission-line relationships are

$$
Z_0=\sqrt{\frac{L'}{C'}},\qquad v_p=\frac{1}{\sqrt{L'C'}}
$$

For a short section of length $\Delta z$, the representative series inductance and shunt capacitance are $L'\Delta z$ and $C'\Delta z$, respectively. The simulation illustrates these sections using an LC ladder. The common electrical return represents the coplanar grounds, not a backside ground plane. The finite ladder is an educational approximation; the propagation and scattering results are calculated using the distributed transmission-line model.

### 8. Assumptions and Limitations

The simulation uses an ideal lossless, nondispersive quasi-TEM model with zero-thickness perfect conductors, equal-potential grounds of infinite lateral extent and a homogeneous dielectric substrate. Conductor and dielectric losses, frequency dispersion, higher-order modes and grounded CPW structures are not included.

The operating frequency is restricted to 0.1–10 GHz, subject to additional geometry- and substrate-dependent limits. These limits define the educational model's permitted range; they do not guarantee physical accuracy at every possible geometry or frequency. S-parameter magnitudes and phases are ideal analytical predictions, not measured or full-wave simulation results. The field diagrams are qualitative.
