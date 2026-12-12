/**
 * The full NIE GCE A/L Chemistry practical list (Practical Handbook, 2018), 45 practicals.
 * status: 'ready' labs have a data pack and runtime; the rest show as coming soon.
 * Which labs are free is set in config.ts, not here.
 */
import type { Reference } from '../toolkit/briefing';

/** Documents the chemistry list is drawn from, shown as links under the list. */
export const CHEM_SOURCES: Reference[] = [
  { title: 'G.C.E. (A/L) Chemistry Practical Handbook (2018)', publisher: 'National Institute of Education, Sri Lanka', url: 'https://aceacademy.lk/papers/content/files/2022/02/Chemistry-Resource-Book---Chemistry-Practical-Handbook---English-Medium-.pdf', note: 'All 45 practicals and their titles come from this handbook. Copy hosted by Ace Academy; the publisher\'s site is nie.lk.' },
];

export interface CatalogueEntry { id: string; number: number; title: string; unit: string; phase: 1 | 2 | 3; status: 'ready' | 'coming' }

const U = {
  u1: 'Atomic structure', u2: 'Structure and bonding', u3: 'Chemical calculations', u4: 'Gaseous state of matter',
  u5: 'Energetics', u67: 's, p and d block elements', u810: 'Organic chemistry', u11: 'Chemical kinetics',
  u12: 'Equilibrium', u13: 'Electrochemistry', u14: 'Industrial chemistry',
};

const RAW: [number, string, string, 1 | 2 | 3][] = [
  [1, 'Demonstrating properties of cathode rays', U.u1, 3],
  [2, 'Displaying the shapes of molecules and ions by using models', U.u2, 3],
  [3, 'Handling glassware and four beam balance', U.u3, 1],
  [4, 'Preparation of standard solutions', U.u3, 1],
  [5, 'Experimental determination of the molar volume of a gas', U.u4, 1],
  [6, 'Experimental determination of relative atomic mass of magnesium using molar volume of hydrogen gas', U.u4, 1],
  [7, 'Experimental determination of the enthalpy of acid/base neutralization', U.u5, 3],
  [8, 'Validation of Hess law through experiments', U.u5, 3],
  [9, 'Comparison of reactions of s block metals with air, water, and acids', U.u67, 3],
  [10, 'Identification of elements in compounds by the flame test (Li, Na, K, Ca, Ba, Sr)', U.u67, 2],
  [11, 'Identification of anions (halides, SO₄²⁻, SO₃²⁻, S₂O₃²⁻, S²⁻, CO₃²⁻, NO₃⁻)', U.u67, 2],
  [12, 'Showing the presence of nitrogen in air by experiment', U.u67, 3],
  [13, 'Identification of halides', U.u67, 2],
  [14, 'Standardization of a solution of thiosulphate ions using KIO₃ and KI', U.u67, 1],
  [15, 'Identification of ammonia gas and ammonium salts', U.u67, 2],
  [16, 'Testing solubility of salts of s block elements', U.u67, 2],
  [17, 'Testing thermal stability of nitrates and carbonates of s block elements', U.u67, 3],
  [18, 'Identification of the colours of complex ions in aqueous medium', U.u67, 2],
  [19, 'Determination of the concentration of a ferrous ion solution using acidified potassium permanganate', U.u67, 1],
  [20, 'Determination of the concentration of a KMnO₄ solution using acidified standard K₂C₂O₄ solution', U.u67, 1],
  [21, 'Observing the colours of the complexes of Cu(II), Ni(II) and Co(II) salts with hydrochloric acid and ammonia solutions', U.u67, 2],
  [22, 'Experimental observations of different oxidation states (+2, +4, +6, +7) of manganese-containing compounds using redox reactions', U.u67, 2],
  [23, 'Tests to identify Ni²⁺, Fe²⁺, Fe³⁺, Cu²⁺ and Cr³⁺ ions using NaOH and NH₃', U.u67, 2],
  [24, 'Observation of reactions and properties of alkenes and alkynes', U.u810, 2],
  [25, 'Examination of the properties of alcohols', U.u810, 2],
  [26, 'Examination of the properties of phenol', U.u810, 2],
  [27, 'Tests for aldehydes and ketones', U.u810, 2],
  [28, 'Examination of the properties of carboxylic acids', U.u810, 2],
  [29, 'Tests for aniline', U.u810, 2],
  [30, 'Experimental determination of the effect of acid concentration on the reaction rate between Mg and acids', U.u11, 3],
  [31, 'Experimental determination of the effect of concentration on the reaction rate between Na₂S₂O₃ and HNO₃', U.u11, 3],
  [32, 'Experimental determination of the order of reaction with respect to Fe³⁺ for the reaction between Fe³⁺ and I⁻', U.u11, 3],
  [33, 'Experimental study of the characteristics of a dynamic equilibrium system using the Fe³⁺ and SCN⁻ system', U.u12, 3],
  [34, 'Experimental study of the effect of temperature on the equilibrium system of NO₂ and N₂O₄', U.u12, 3],
  [35, 'Experimental determination of the acidic/basic/neutral nature of aqueous salt solutions by testing pH', U.u12, 3],
  [36, 'Titration between Na₂CO₃ and HCl using phenolphthalein and methyl orange', U.u12, 1],
  [37, 'Experimental determination of the solubility product of Ca(OH)₂', U.u12, 1],
  [38, 'Experimental determination of the distribution coefficient of ethanoic acid between water and 2-butanol', U.u12, 1],
  [39, 'Experimental determination of the relative position of commonly available metals in the electrochemical series', U.u13, 3],
  [40, 'Preparation of standard Ag(s), AgCl(s)|Cl⁻(aq) electrode', U.u13, 3],
  [41, 'Preparation of a soap sample in the laboratory', U.u14, 3],
  [42, 'Extracting essential oil by steam distillation', U.u14, 3],
  [43, 'Preparation of biodiesel', U.u14, 3],
  [44, 'Determination of the percentage of acetic acid in vinegar', U.u14, 1],
  [45, 'Determination of dissolved oxygen level in water by the Winkler method', U.u14, 1],
];

const READY = new Set([19]);

export const CATALOGUE: CatalogueEntry[] = RAW.map(([n, title, unit, phase]) => ({
  id: 'p' + String(n).padStart(2, '0'), number: n, title, unit, phase, status: READY.has(n) ? 'ready' : 'coming',
}));
export const UNITS = Object.values(U);
