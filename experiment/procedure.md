## Procedure

1. Open the **Coplanar Waveguide** simulator, read the **Concept** and **Why 50 Ω?** pages, and then select **Design and Simulation**.
2. Keep **Calculator mode** as **Design** and set: target impedance Z₀ = 50 Ω, **Solve for** = Strip width (W), slot gap S = 0.3 mm, substrate thickness h = 1.6 mm, relative permittivity εᵣ = 4.4, frequency f = 2 GHz and line length ℓ = 20 mm.
3. Press **Run Simulation** and record the strip width W, effective permittivity ε_eff, guided wavelength λg, phase velocity vp and electrical length θ from the **Results** tab. Run the simulation again after every change in the inputs.
4. Open **Additional results & limits** and note the phase constant, propagation delay, inductance and capacitance per metre, achievable impedance range and frequency ceiling.
5. Observe the designed line in **Cross-section**, **Top View** and **3D View**. The drawings are schematic and not to scale.
6. Select **Analysis** mode. Keep S = 0.3 mm, set W to 1, 2 and 3 mm in turn, and record Z₀ and ε_eff for each value.
7. Keep W = 2 mm, set S to 0.2, 0.5 and 1 mm in turn, and record Z₀ and ε_eff. Note how Z₀ changes with W and with S.
8. Open the **Parameter sweep** tab, choose a parameter under **Vary** and a quantity under **Measure**, and press **Plot**. Observe the effect of strip width, slot gap, substrate thickness, relative permittivity and frequency.
9. Press **Reset**, run the default design and open the **S-parameters** tab. Observe S₁₁ and S₂₁ as linear magnitude, magnitude in dB, power and phase, and observe the input VSWR.
10. Change the target impedance to 70 Ω, run the simulation and record S₁₁, S₂₁ and VSWR at 2 GHz. Then set the line length equal to the **Half wavelength** value (about 46.04 mm), run again and compare the reflection.
11. Press **Reset**, run the simulation and open the **Field distribution** tab. Observe the **E-field** and **H-field** around the strip, slots and ground conductors.
12. Open the **Equivalent circuit** tab, record L′, C′, the number of sections N and the section length Δz, and verify that Z₀ = √(L′/C′) and vp = 1/√(L′C′).
