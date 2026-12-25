# METHODOLOGY AUDIT — Phase 0 sources backing engine decision-rules

Reviewer: Phase 3 REVIEW subagent, fresh-context, 2026-12-24. Companion to ADVERSARIAL_REVIEW.md. Findings folded back 2026-12-24 by the Phase 4 FIX subagent; changed verdicts are marked **[folded back]** inline, and the finding-by-finding log lives in ADVERSARIAL_REVIEW.md.

Scope: full rows for sources that back engine decision-rules (the load-bearing core). One-line rows for T2/T3 sources used only as context. COI column states what was actually verified this pass; "not verified" means no funder statement was retrieved, not that no COI exists. The fixer should pull funding/COI statements for every "not verified" full row before Phase 1.

Independence note: the Zourdos-lab meta-regression family (ROBINSON2024, SOUSA2024, PELLAND2025, REMMERT2025) is load-bearing in three briefs (02, 03, 04); REMMERT2025 is also the source behind brief 04's per-session set cap (~11 fractional sets). This is the run's largest shared-source cluster and is treated in ADVERSARIAL_REVIEW.md Pass 2; see the COI notes on the ROBINSON2024 and PELLAND2025 rows below. REMMERT2025's own declarations (https://link.springer.com/article/10.1007/s40279-026-02590-6, accessed 2026-12-25): funding "Not applicable"; the five authors are coaches and writers in the fitness industry.

Industry ties named in Michael C. Zourdos's CV (https://old.fau.edu/science/departments/eshp/documents/michael-c-zourdos-cv-ada-2026.pdf, accessed 2026-12-25). The CV lists him as principal investigator on the Tonal Systems grant ($120,000, October 2024–October 2025) and on three Renaissance Periodization grants. The same CV lists Seth R. Hinson, Zac P. Robinson, Joshua C. Pelland and Jacob F. Remmert as co-authors on the 2025 ACSM presentation "The Effect of the Tonal Continuous Drop-Set Mode on Elbow Flexor Hypertrophy." ROBINSON2024 and PELLAND2025 name all five authors on their fitness-industry disclosure; the CV does not tie those co-authors to Elemental Formulations, RepOne, MASS or Tonal beyond the ACSM line above. None of the industry pages below say they funded ROBINSON2024 or PELLAND2025.

- Zourdos, Elemental Formulations: listed on its Scientific Advisory Board. The page is marked 2020, so current status is not confirmed. Source: https://eformulations.co/pages/about-ef (accessed 2026-12-25).
- Zourdos, RepOne Strength (velocity-based training products): called "our Science Advisor" in a company post dated 2023-12-20. Current status is not confirmed. Source: https://www.reponestrength.com/repone-blog/repone-connected-fitness-reinvented (accessed 2026-12-25).
- Zourdos, MASS Research Review (subscription research review): listed on its team page. Source: https://massresearchreview.com/about-mass/ (accessed 2026-12-25).
- Zourdos, Tonal Systems: principal investigator on a $120,000 grant for a drop-set study, October 2024 to October 2025. Source: his CV, https://old.fau.edu/science/departments/eshp/documents/michael-c-zourdos-cv-ada-2026.pdf (accessed 2026-12-25).
- Zourdos, Renaissance Periodization: principal investigator on three grants of $6,000, $8,000 and $2,000, October 2022 to October 2025. Source: his CV, https://old.fau.edu/science/departments/eshp/documents/michael-c-zourdos-cv-ada-2026.pdf (accessed 2026-12-25).

## Full rows (decision-rule backing)

### ZHANG2025 — briefs 01 (central)
- What it tests: acute and chronic effects of superset vs traditional set prescriptions; subgroup analysis by pairing type (agonist-antagonist vs similar-biomechanical).
- Sample scope: 19 studies, 313 participants; chronic subset only 3 trials (Fink n=23, Merrigan n=32 women, Iversen n=26), only 2 with direct CSA.
- Methodology transparency: high. PRISMA-style SR/MA, random-effects models, subgroup analyses, open access. Verified this pass against the Springer page: all SMDs quoted in brief 01 (1.74 efficiency, 0.05 volume load, 0.68 AA reps, -1.08 same-muscle volume, -0.05 hypertrophy, 0.77 RPE) match the published abstract exactly.
- Independence/COI: not verified this pass. Open-access Sports Medicine (publish date 2025-02-04, print 55(4):953-975 confirmed via Crossmark).
- Verdict: sound backbone for brief 01's engine rule. Chronic-equivalence claim rests on 3 small trials; brief 01 says so. No change needed.

### IVERSEN2021 — briefs 01, 07
- What it tests: narrative review of time-efficient training design (supersets, drop sets, rest intervals, frequency, maintenance).
- Sample scope: narrative, non-systematic; no pooled estimates.
- Methodology transparency: moderate. Narrative review with cited trials; not preregistered (normal for the genre).
- Independence/COI: not verified. Tier conflict in registry (T1 from lane 01 vs T3 from lane 07, T3 kept) is defensible given genre.
- Verdict: acceptable as directional support and for maintenance claims (brief 07), not as a magnitude source. Briefs use it that way.

### IVERSEN2024 — brief 01
- What it tests: 10-week RCT, supersets vs traditional in whole-body multi-joint training; pull-strength outcome.
- Sample scope: small RCT (n=26 per registry description of the chronic subset; abstract-level read).
- Methodology transparency: abstract-only read. Brief 01 quoted 5.2 kg and 4.8 kg magnitudes from read:abstract — gate-letter violation (see ADVERSARIAL_REVIEW F5). **[folded back 2026-12-24]:** body remains paywalled (no accessible full text found); brief 01's IVERSEN2024 bullets retagged [T2-verified, read:abstract; direction-only, single study — class letter corrected from T2-cited in the 2026-12-24 audit] with the time-saving corroboration (BURKE2025, IVERSEN2021) noted and the pull-strength deficit marked single-source.
- Independence/COI: not verified.
- Verdict: sole direct RCT behind the "strength blocks: straight sets, always" rule. Single small trial; the rule is conservative, but the brief should mark it single-study. **[audit 2026-12-24]:** the abstract was read directly, so the retag below is [T2-verified, read:abstract; direction-only] (the `T*-cited` class is reserved for sources quoted only through another row's body).

### BURKE2025 — brief 01
- What it tests: 8-week RCT, superset vs traditional, 43 resistance-trained participants (34 men, 9 women), 36% session-time saving, Bayesian equivalence framing.
- Sample scope: n=43, twice weekly, 6 exercises, 8-12RM to failure.
- Methodology transparency: high. Verified this pass: DOI resolves (Science & Sports, online 2025-08-30; print 2026, 41(1):77-90); the 9.2% vs 10.4% bench-press figures quoted in brief 01 appear verbatim in the body ("Both SS and TRAD experienced similar increases in 1RM bench press across the study period (9.2% vs. 10.4%, respectively)").
- Independence/COI: not verified. Schoenfeld is a co-author (also on ZHANG2025 and IVERSEN2021) — an author-overlap cluster worth one COI check, not a defect.
- Verdict: verified real; **[folded back 2026-12-24]:** registry row updated to print the year 2026 and volume/pages (Sci Sports 41(1):77-90).

### FINK2020 — brief 01
- What it tests: 8-week AA-superset vs traditional trial in 23 athletes using elastic-band loads; CSA outcomes.
- Sample scope: n=23, band resistance (not free weights), large between-group variance (triceps SD 9.3%).
- Methodology transparency: abstract-only read.
- Independence/COI: not verified.
- Verdict: weakest chronic trial in brief 01's Position B. Used correctly as directional only. Year anomaly **[folded back 2026-12-24]:** resolved via SciOpen — online 2020-10-18, print issue Vol 3(4) Nov 2021; row updated to carry both dates. Full text not retrievable this run; brief 01's FINK2020 bullets retagged direction-only with ZHANG2025 read:body corroboration noted.

### ROBBINS2010 / PAZ2017 — brief 01
- What they test: acute paired-set vs traditional-set volume load and efficiency in small male samples (n=16, n=15) at heavy loads (4RM, 10RM).
- Methodology transparency: abstract-only reads; brief 01's own evidence table labels them weakest and quotes them verbatim.
- Verdict: correctly scoped as acute mechanism support, not outcome evidence.

### PELLAND2025 — briefs 02, 04 (central; the run's deepest citation)
- What it tests: Bayesian multilevel meta-regressions of weekly volume and frequency on hypertrophy and strength; fractional vs total vs direct set quantification.
- Sample scope: 67 studies, 2,058 participants; frequency-hypertrophy model 35 studies/220 effects; frequency-strength model 66 studies/490 effects.
- Methodology transparency: high. Verified this pass: journal version published online 2025-12-04, Sports Medicine vol 56:481-505 (2026), DOI 10.1007/s40279-025-02344-w, PMID 41343037, full text openly retrievable on Springer. Numbers in briefs 02 and 04 (0.24%/set volume slope, 0.32% [-0.14, 0.82] frequency-hypertrophy slope with 91.3% posterior, 3.27% [2.74, 3.84] frequency-strength slope with 100% posterior) match the retrieved full text exactly.
- Independence/COI: verified against the paper's own declarations (https://link.springer.com/article/10.1007/s40279-025-02344-w, accessed 2026-12-25). Funding: "No funds, grants, or other support were received for the conduct of this study or the preparation of this article." Conflicts: the authors declare none specific to the article and note that all five authors (Pelland, Remmert, Robinson, Hinson and Zourdos) "are coaches and writers in the fitness industry." Zourdos's separate industry ties are listed under the independence note above. No confidence change to engine rules; never sole-support a magnitude on this cluster.
- Registry-integrity action: the read-depth conflict (Discrepancy #3) is resolvable now — the journal body IS accessible, so lane 04's read:body claim is plausible and the row can be upgraded after the fixer reads the journal body and re-checks brief 02's verbatim quotes against the journal text (preprint wording may differ). **[folded back 2026-12-24]:** done — journal body read (open access, Sports Med 56:481-505); row upgraded to read:body; Discrepancy #3 closed; brief 02's verbatim quotes all re-verified against the published wording.

### ROBINSON2024 — brief 03 (central)
- What it tests: meta-regressions of estimated RIR (proximity to failure) on strength and hypertrophy.
- Sample scope: strength 243 effects / 55 studies; hypertrophy 140 effects / 26 studies.
- Methodology transparency: verified this pass from the Abertay accepted manuscript: "This exploratory meta-analysis was performed without a systematic search and was not preregistered." Studies were assembled from prior meta-analyses plus author awareness. Brief 03 treats it as T1 without recording this limit. **[folded back 2026-12-24]:** caveat added to brief 03 at the 0-5 RIR quote and in the contested sub-claim weighting line.
- Independence/COI: verified against the declarations the publisher deposited with Crossmark (https://crossmark.crossref.org/dialog/?doi=10.1007%2Fs40279-024-02069-2, accessed 2026-12-25). Funding: "No funds, grants, or other support was received for this study." Conflicts: Robinson, Pelland, Remmert and Zourdos "are all coaches and writers in the fitness industry"; Refalo, Jukic and Steele declare no conflicts of interest relevant to the review. Zourdos's separate industry ties are listed under the independence note above. No confidence change to engine rules; never sole-support a magnitude on this cluster.
- Verdict: real and correctly quoted (β = -0.019 [-0.035, -0.004] verified verbatim), but the brief must carry the exploratory/non-preregistered caveat; it weakens the "authors suggest 0-5 RIR" recommendation more than brief 03 lets on.

### REFALO2022 / GRGIC2022a / REFALO2024 / CARROLL2019 — brief 03
- All read:body per registry, all real, all consistent with brief 03's quotes. REFALO2022 and GRGIC2022a are preregistered SR/MAs (high transparency). REFALO2024 is a within-participant unilateral RCT (strong internal validity, quadriceps-only external validity); **[audit 2026-12-24]:** its authors corrected from "Vieira, Refalo" to "Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ" (see REFERENCES.md Discrepancies #4); canonical ID renamed VIEIRA2024 → REFALO2024. CARROLL2019 is a 10-week trained-men trial (PMC open access).
- COI: not verified for any.
- Verdict: sound. No changes beyond tag grammar.

### VIEIRA2021 / MORANNAVARRO2017 — brief 03
- Fatigue-cost evidence. Both abstract-depth (Vieira full text paywalled). The 24-48 h recovery claim in brief 03's engine rule (48 h spacing) traces to Morán-Navarro's abstract, which does contain "slows down recovery up to 24-48h post-exercise" (verified via brief's verbatim snippet and the Springer record).
- Verdict: engine rule built on one RCT + one meta's abstracts. Mark the 48 h constant as provisional in the engine, sourced to a single trial. **[folded back 2026-12-24]:** done — brief 03's 48 h spacing rule now carries "provisional, sourced to a single RCT with review-level corroboration"; Vieira 2021 and Moran-Navarro bullets retagged [T2-verified, read:abstract; direction-only — class letter corrected from T2-cited in the 2026-12-24 audit] with the PELLAND2024 body-depth corroboration noted.

### COLEMAN2024 / PANCAR2026 / HALONEN2024 — brief 05 (deload rule backbone)
- COLEMAN2024: PeerJ, open access, read:body. Bayesian RCT, n=39, 9 weeks, <= 90 sets/week scope limit quoted by the authors themselves.
- PANCAR2026: verified this pass. Real; Scientific Reports, published 2026-02-24, DOI matches registry. n=19 untrained men, within-subject limb-assigned design, deload = reduced volume+frequency weeks 4 and 8 (~18% lower total volume), NOT full cessation. All between-condition 95% CIs included zero (verified). Caveat the brief misses: between-condition effect sizes ran up to ηp² = 0.076, which the paper's own thresholds call medium for two outcomes; "identical gains" slightly overstates.
- HALONEN2024: read:body; press-release corroboration came from the authors' own institution (University of Jyvaskyla) — circular for independence purposes, noted.
- Verdict: deload-null evidence is real but thin (two small RCTs, one untrained within-subject, one <= 9-week supervised). The engine rule "no scheduled deloads" is supportable; the brief's one-sided "folklore" verdict is the problem, not the direction (see ADVERSARIAL_REVIEW Pass 1 brief 05). **[folded back 2026-12-24]:** brief 05 now carries a two-sided contested block (Position A / Position B / ~0.7 vs ~0.3 weighting); "identical gains" tempered to "statistically indistinguishable" with the eta-p^2 up to 0.076 disclosure; "unlock" verdict line reworded; Ogasawara/Gentil retagged [T3-cited, read:body of citing review].

### HICKMOTT2022 / HELMS2018 / MANN2010 — brief 05 (autoregulation rule)
- HICKMOTT2022: SR/MA, 15 studies, read:body, null-to-equivalence finding with CI touching zero. Sound.
- HELMS2018: RPE vs %1RM RCT, read:body, magnitude-based inference (dated method) leaned small RPE advantage. Fine as equivalence evidence.
- MANN2010: read:body; brief itself flags the fatal design flaw (consecutive-year cohorts, no concurrent randomization, volume unmatched). Correctly demoted to contested.
- Verdict: equivalence claim holds on Hickmott + Helms; Mann is decorative. No change.

### MICHIE2009 / ECKERSTORFER2018 / CHAUDHRY2020 — brief 06 (self-monitoring rule)
- All T1 meta-regressions, read:body, real, effect sizes in brief match their published abstracts as quoted. Michie 2009 covers healthy eating AND physical activity (diet content present in the source; the brief uses only the physical-activity technique coefficients — fence should be stated in the registry row, see ADVERSARIAL_REVIEW F20).
- Independence/COI: not verified. Eckerstorfer/Chaudhry are JMIR/IJBNPA open access.
- Verdict: self-monitoring evidence is broad-behavior, self-reported outcomes; brief 06 says so. Sound.

### MILKMAN2021 — brief 06 (planning+reminders rule, megastudy)
- What it tests: 61,293 members of a commercial gym chain (24 Hour Fitness partnership), 53 treatment conditions plus a placebo control over 4 weeks. **[audit 2026-12-24]:** the treatment-condition count was corrected from "52" to "53" (54 conditions total including placebo; consistent with the paper's "45% of interventions" carry-over figure = 24 of 53).
- Methodology transparency: high (Nature, preregistered megastudy design).
- Independence/COI: industry partnership with the gym chain is intrinsic to the design; incentive conditions were funded by the researchers. Not a defect, but the commercial setting limits transferability to an app context — brief 06 partially acknowledges this via the relative-percent framing.
- Verdict: real, correctly quoted (+0.14 visits/week, +9% relative, all 24 significant conditions include the package). The strongest gym-specific evidence in the run. **[folded back 2026-12-24, loop 2]:** brief 06's Position B and engine rule 2 no longer imply the megastudy isolated components — all 53 intervention conditions ran the full planning+reminders+microincentives package (no alone-arms), so the package is the tested unit and component attribution is untested.

### BELANGERGRAVEL2013 / SHEERAN2025 / SILVA2011 / TEIXEIRA2012 / MOSSMAN2022 / RYAN2023 — brief 06
- Implementation-intention and SDT lines. All real; Sheeran 2025 (642 tests) is the current meta-of-meta and brief 06 uses its d=0.14 physical-activity figure correctly. SILVA2011 row title contains "weight loss" — exercise outcomes only per the brief; fence belongs in the row.
- MOSSMAN2022: read:abstract, correlational only — correctly not used causally.
- RYAN2023: "read:body (partial; page numbers unverified)" — honest, keep.

### BICKEL2011 / SPIERING2021 / ANDROULAKISKORAKAKIS2020 / 2021 / MCLEOD2024 — brief 07 (maintenance + growth-floor rules)
- BICKEL2011: **[folded back 2026-12-24, loop 2]:** full body read via a public PDF mirror (paulogentil.com) after the publisher page proved abstract-only — no deferral needed. The one-ninth-dose preservation claim in young adults is verified verbatim in the body ("young only—MFA remained above baseline (P < 0.05) throughout phase 2 for both maintenance doses"; one-ninth arm = 1 d·wk−1, 1 set/exercise; one-third arm = 1 d·wk−1, 3 sets/exercise); registry row upgraded to read:body.
- SPIERING2021: T3 narrative, two abstract retrievals, quotes verbatim. Fine as directional.
- AK2020/2021: read:body, Springer/Frontiers, real, correctly scoped (trained men, no women, no deadlift).
- MCLEOD2024: umbrella review, read:body, PMC open. Year mismatch with body text (2023 vs 2024) needs one check. **[folded back 2026-12-24]:** brief 07 body corrected to "McLeod et al. 2024" (row was already correct).
- Verdict: brief 07's maintenance claim is honest about the novice-only, 32-week-horizon limits. Good.

## One-line rows (context, not decision-rule backing)

### Loop 4 — primary-source verification pass (2026-12-24, local machine with full network)

Closes the Loop 3 egress limitation: primaries re-retrieved directly instead of through compendia. Outcome by row:

- Verified against the primary with no change needed (abstract or full text re-retrieved this pass): ZHANG2025 (PMC body), PELLAND2025 (preprint body + journal abstract via Europe PMC — the Springer journal body itself was unreachable this pass, returning 503 to this network; all quoted figures verified in the preprint body, whose wording the fixer previously confirmed matches the journal), ROBINSON2024 (Abertay accepted manuscript + PubMed abstract + FAU press release), REFALO2022 (PMC body), GRGIC2022a (PMC body), BAZVALLE2022 (PMC body), COLEMAN2024 (PeerJ body), MILKMAN2021 (PMC body), IVERSEN2024/FINK2020/ROBBINS2010/PAZ2017/IVERSEN2021 (publisher or PMC), KRIEGER2010, RALSTON2017, AK2020 (PubMed), AK2021 (Frontiers abstract), MCLEOD2024 (PMC body), ENCARNAO2022 (MDPI body), SPIERING2021, BOSQUET2013 (PubMed), SCHOENFELD2019a (PMC body), ENES2024a/b, BRIGATTO2022, SCHOENFELD2019b, GRGIC2018, CUTHBERT2021, SCHOENFELD2016, ZARONI2019, BRIGATTO2019, GOMES2019, THOMAS2016, CURRIER2023, VIEIRA2021, MORANNAVARRO2017, MANN2010, HELMS2018, HICKMOTT2022, MARTIKAINEN2025, BELL2025, AUBRY2014 (PubMed), PANCAR2026 (PMC body), HALONEN2024 (abstract), MICHIE2009, ECKERSTORFER2018 (PMC body), CHAUDHRY2020 (PMC body), BELANGERGRAVEL2013 (T&F abstract), SHEERAN2025 (T&F body), MILNE2002 (Wiley body), SILVA2011 (SDT PDF body), MOSSMAN2022 (S2 abstract), HABLA2021 (S2 abstract), GAVANDA2025 (PMC body), LINKE2011 (PMC body), VANCAMPFORT2024 (PubMed), JIANG2019 (HICSS full text), REMMERT2025 (SportRxiv abstract), BOUTAGY2026 (medRxiv v4 abstract, pinned).
- Corrections folded into briefs (details in ADVERSARIAL_REVIEW.md Loop 4): REFALO2024 magnitudes restated as 0.181 vs 0.182 cm; Halperin 2021 pinned as the RIR-underprediction primary (new row HALPERIN2021, resolves NEEDS-CITATION #4); VIEIRA2021 RPE-subgroup caveat added; Aubry infection figures restated as prevalences; Martikainen quote corrected to abstract wording; Krieger trend values corrected to 0.24/0.34; Iversen 2021 quote scope widened to supersets + drop sets + rest-pause; Boutagy pinned to v4 g = -0.06 [-0.24, 0.13]; Jiang main-vs-subgroup figures corrected; Silva sample corrected to 258 randomized / 221 analyzed; megastudy caveat refined (planning+reminders in all 53, microincentives in most).
- Authorship/registry corrections: DISHMAN1994 → ROBISON1994; SCHOENFELD2018 → GRGIC2019 (authors, journal, year corrected; tier T1 → T2 as a narrative review).
- Changed tags/read-depth: HALPERIN2021 added [T1, read:abstract]; GRGIC2019 tier changed; no other tier or read-depth changed.
- Unreachable this pass: PELLAND2025 Springer journal full text (HTTP 503 to this network) and PANCAR2026 nature.com (503; PMC mirror used instead — that is the primary deposit). No source was silently left on its prior tag without this note.

### Original one-line rows (pre-Loop-4, retained)

- IVERSEN2021 (also full row above) — narrative; context for 07.
- SCHOENFELD2017 — T1 meta-regression, 15 studies; **[folded back 2026-12-24]:** read:body canonical (full-text PDF re-read by the fixer; Table 2 and the ">12 sets paucity" statement verified verbatim); now safe to quote 0.37%/set engine-facing.
- BRIGATTO2022 — T2 abstract; single trial, direction only.
- ENES2024a / ENES2024b — T2 abstracts; per-muscle null context for brief 02.
- ISRAETEL2017 / NUCKOLS2022 / AELLIC2022 / RPHUBVISUALIZER — T3 commercial/fan sources; used as coach-construct context, correctly never load-bearing; RPHUBVISUALIZER and AELLIC2022 carry unverified provenance (fan site, uncaptured year).
- BAZVALLE2022 — T1 SR, 6 RCTs, read:body; binning-limitation critique of it (AELLIC) is non-peer-reviewed; brief 02 handles this correctly.
- SOUSA2024 (recovery review; formerly PELLAND2024, see REFERENCES.md Discrepancies #5) — T3, PMC, read:body; secondary support for 24-48 h claim.
- FLORIDAATLANTICUNIVERSITY2024 — press coverage of ROBINSON2024; direction-only; correctly never sole support.
- SCHOENFELD2019b / GRGIC2018 / SCHOENFELD2016 / SCHOENFELD2018 — abstract-depth metas for brief 04; magnitudes corroborated via PELLAND2025 read:body; acceptable as handled.
- CUTHBERT2021 / ZARONI2019 / BRIGATTO2019 / THOMAS2016 / GOMES2019 — brief 04 trial base; Zaroni via third-party PDF mirror (paulogentil.com) with DOI abstract confirming quotes; acceptable, note mirror provenance.
- CURRIER2023 / BERNARDEZVAZQUEZ2022 — T1 syntheses, context for frequency/load entanglement.
- BOUTAGY2026 — unrefereed preprint with version instability (g = -0.06 vs -0.02 on same page); correctly flagged; never sole support.
- REMMERT2025 — **[folded back 2026-12-24]:** read:abstract (landing page read; PUOS ~11 fractional sets/session hypertrophy, ~2 direct strength); the per-session set cap constant renamed `per_session_set_cap` and tagged [inferred:priors-only] in brief 04's engine rule with a Phase 1 recalibration note; still not sole support for any verified magnitude.
- AUBRY2014 / BELL2025 — cross-domain direction-only support for reactive-deload gap.
- HELMS/RPE line, Ogasawara/Gentil trials, Silva 2010, Graves et al., Robinson 2019 (retracted) — body-cited with no registry rows; see NEEDS-CITATION handling, ADVERSARIAL_REVIEW F7/F16.
- HABLA2021 / GAVANDA2025 / LINKE2011 / DISHMAN1994 / MILNE2002 — brief 06 supporting trials; all real as quoted; Dishman 1994 **[folded back 2026-12-24]:** tagged [stale:1994] in brief 06 and the engine-rule baseline reworded to "older reviews estimated"; the two orphan baseline claims now resolve to LINKE2011 and a new VANCAMPFORT2024 row.
- KRIEGER2010 / RALSTON2017 / BOSQUET2013 / GRGIC2022b / ENCARNAO2022 — brief 07 metas; all real as quoted. **[folded back 2026-12-24, loop 2]:** GRGIC2022b upgraded read:abstract → read:body (MDPI full text; the −0.60 and −1.11 subgroup d values verified verbatim).
