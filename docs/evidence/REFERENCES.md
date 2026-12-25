# REFERENCES — Phase 0 shared citation registry

Assembled 2026-12-24 from the "REFERENCES rows proposed" sections of the 7 Phase 0 briefs in `docs/evidence/` (01-supersets-vs-straight-sets.md through 07-minimum-effective-dose.md). Originally mechanical assembly only. Updated 2026-12-24 by the Phase 4 fixer per ADVERSARIAL_REVIEW.md: tag-vocabulary legend added, four rows added (ROBINSON2019 under the retracted-source policy, MARTIKAINEN2025, JIANG2019, VANCAMPFORT2024), two rows completed with authors, read-depths upgraded where bodies were read (PELLAND2025, SCHOENFELD2017, REMMERT2025), and the FINK2020 / BURKE2025 year metadata fixed. Additions and upgrades are marked inline.

Updated 2026-12-24 by the primary-source verification pass (local machine, full network; closes the Loop 3 egress limitation, see ADVERSARIAL_REVIEW.md Loop 4): 60+ primary sources re-retrieved directly. Two rows renamed for authorship corrections (DISHMAN1994 → ROBISON1994; SCHOENFELD2018 → GRGIC2019), one row added (HALPERIN2021), and the BOUTAGY2026 anomaly updated to the pinned v4 figures.

Updated 2026-12-24 by the Phase 1 implementation pass: HALPERIN2021 retagged read:body; PELLAND2024 corrected to SOUSA2024 (Discrepancies #5); REMMERT2025 upgraded to T1 read:body via the SportRxiv preprint body with the published-DOI note (the per-session set cap moves from [inferred:priors-only] to the preprint's ~11-fractional-set PUOS).

Updated 2026-12-25 at integration of the Phase 0 extension briefs (08-lbp-movement-options.md, 09-shoulder-strengthening-options.md, 10-back-strengthening-options.md), so the registry now covers briefs 01 through 10: their proposed rows are merged, identifiers were looked up at PubMed, CrossRef, doi.org and publisher or repository pages, and citation errors found that way are listed under Discrepancies #6 onward. Tiers and read-depths are carried as the briefs proposed them.

Updated 2026-12-25 by the second registry pass: HAYDEN2021b and WIELAND2022 added after live PubMed and CrossRef confirmation; WIELAND2017 kept as superseded provenance; brief 08 lane IDs L9 and L18 remapped; leftover in-text tier tags in briefs 09 and 10 aligned to registry tiers.

Citing-brief codes: `01` = 01-supersets-vs-straight-sets.md, `02` = 02-weekly-set-landmarks.md, `03` = 03-rir-vs-failure.md, `04` = 04-frequency-at-equal-volume.md, `05` = 05-deloads-and-autoregulation.md, `06` = 06-behavior-change-adherence.md, `07` = 07-minimum-effective-dose.md, `08` = 08-lbp-movement-options.md, `09` = 09-shoulder-strengthening-options.md, `10` = 10-back-strengthening-options.md.

## Tag vocabulary

- `T1` peer-reviewed synthesis (meta-analysis, systematic review, meta-regression) or top-tier journal; `T2` peer-reviewed primary trial or mid-tier journal; `T3` preprint, narrative review, press coverage, or non-peer-reviewed source. `T*-cited` = the source is quoted through another registry row's body (the citing review was read, the primary was not); `T*-cited` rows are direction/corroboration only and never sole support for a magnitude.
- `read:body` full text read; `read:body (third-party copy)` full text read via a non-publisher mirror (magnitudes quotable only if verified in that copy); `read:abstract` abstract only (valid for direction-of-effect claims, not for quoted magnitudes); `read:abstract+partial body` abstract plus named sections of the body (magnitudes quotable only from the sections actually read); `read:title` / `read:snippet` not valid for verified tags.
- `[inferred:...]` modeling or extrapolation judgment, not a source claim. `[priors-only]` coach prior or untested mechanism. `[stale:YYYY]` source past its relevance window, kept for provenance. `[retracted, evidence-ban]` see the retracted-source policy below.

## Dedupe rules applied

- One row per unique paper; multiple citing-brief entries in the last column.
- Canonical ID = FIRSTAUTHORSURNAME + YEAR (diacritics/hyphens dropped). Letter suffixes (`a`/`b`) only where two different papers share first author + year: ENES2024a/b, SCHOENFELD2019a/b, GRGIC2022a/b, ZHANG2025a/b.
- Where two lanes gave different tiers for the same paper, the LOWER tier is kept and the conflict is listed under **Discrepancies** (IVERSEN2021: T1 vs T3 → T3 kept).
- Where two lanes gave different read-depths for the same paper, the SHALLOWER is kept and the conflict is listed under **Discrepancies** (SCHOENFELD2017, PELLAND2025).
- Access dates kept exactly as reported; all rows carried 2026-12-24, so no row is marked access-date-missing.

## Registry table (163 unique rows; the ROBINSON2019 retracted row lives under the retracted-source policy below, for 164 rows total)

| Canonical ID | Tier | Authors + year + title | URL/DOI | Access date | Read-depth | Citing brief(s) |
| --- | --- | --- | --- | --- | --- | --- |
| ZHANG2025a | T1 | Zhang X, Weakley J, Li H, Li Z, García-Ramos A (2025). Superset Versus Traditional Resistance Training Prescriptions: A Systematic Review and Meta-analysis Exploring Acute and Chronic Effects on Mechanical, Metabolic, and Perceptual Variables. Sports Med 55(4):953-975 | https://doi.org/10.1007/s40279-025-02176-8 (open access PMC12011898) | 2026-12-24 | read:body | 01 |
| IVERSEN2021 | T3 | Iversen VM, Norum M, Schoenfeld BJ, Fimland MS (2021). No Time to Lift? Designing Time-Efficient Training Programs for Strength and Hypertrophy: A Narrative Review. Sports Med 51(10):2079-2095 | https://doi.org/10.1007/s40279-021-01490-1 | 2026-12-24 | read:body | 01, 07 |
| IVERSEN2024 | T2 | Iversen VM, Eide VB, Unhjem BJ, Fimland MS (2024). Efficacy of Supersets Versus Traditional Sets in Whole-Body Multiple-Joint Resistance Training: A Randomized Controlled Trial. J Strength Cond Res 38(8):1372-1378 | https://doi.org/10.1519/JSC.0000000000004819 | 2026-12-24 | read:abstract | 01 |
| BURKE2025 | T2 | Burke R, Hermann TM, Piñero A, Mohan A, Augustin F, Sapuppo M, Coleman M, Wolf M, Androulakis-Korakakis P, Swinton PA, Schoenfeld BJ (2025, online; print 2026). Less time, same gains: Comparison of superset vs. traditional set training on muscular adaptations. Sci Sports 41(1):77-90 | https://doi.org/10.1016/j.scispo.2025.07.011 | 2026-12-24 | read:abstract+partial body | 01 |
| FINK2020 | T2 | Fink J, Schoenfeld BJ, Sakamaki-Sunaga M, Nakazato K (online 2020-10-18; print issue 3(4) Nov 2021). Physiological Responses to Agonist-Antagonist Superset Resistance Training. J Sci Sport Exerc 3(4):355-363 | https://doi.org/10.1007/s42978-020-00092-z | 2026-12-24 | read:abstract | 01 |
| ROBBINS2010 | T2 | Robbins DW, Young WB, Behm DG (2010). The effect of an upper-body agonist-antagonist resistance training protocol on volume load and efficiency. J Strength Cond Res 24(10):2632-2640 | https://doi.org/10.1519/JSC.0b013e3181e3826e | 2026-12-24 | read:abstract | 01 |
| PAZ2017 | T2 | Paz GA, Robbins DW, de Oliveira CG, Bottaro M, Miranda H (2017). Volume Load and Neuromuscular Fatigue During an Acute Bout of Agonist-Antagonist Paired-Set vs. Traditional-Set Training. J Strength Cond Res 31(10):2777-2784 | https://doi.org/10.1519/JSC.0000000000001059 | 2026-12-24 | read:abstract | 01 |
| SCHOENFELD2017 | T1 | Schoenfeld, Ogborn & Krieger 2017. Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis. J Sports Sci 35(11):1073-1082 | https://doi.org/10.1080/02640414.2016.1210197 | 2026-12-24 | read:body (full-text PDF via ageingmuscle.be/paulogentil mirror; body re-read and quotes verified 2026-12-24 by the fixer; read-depth conflict resolved — see Discrepancies) | 02, 07 |
| BAZVALLE2022 | T1 | Baz-Valle, Balsalobre-Fernandez, Alix-Fages & Santos-Concejero 2022. A Systematic Review of The Effects of Different Resistance Training Volumes on Muscle Hypertrophy. J Hum Kinet 81:199-210 | https://doi.org/10.2478/hukin-2022-0017 | 2026-12-24 | read:body (PMC and JHK full texts) | 02 |
| PELLAND2025 | T1 | Pelland, Remmert, Robinson, Hinson & Zourdos 2025 (published 2025-12-04; Sports Med 56:481-505, 2026). The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains. Sports Medicine | https://doi.org/10.1007/s40279-025-02344-w (PMID 41343037) | 2026-12-24 | read:body (journal body read and brief 02's verbatim quotes re-verified against the published wording 2026-12-24 by the fixer; preprint body also read; read-depth conflict closed — see Discrepancies) | 02, 04, 10 |
| ENES2024a | T2 | Enes, de Souza & Souza-Junior 2024. Effects of Different Weekly Set Progressions on Muscular Adaptations in Trained Males: Is There a Dose-Response Effect? Med Sci Sports Exerc 56(3):553-563 | https://doi.org/10.1249/mss.0000000000003317 | 2026-12-24 | read:abstract | 02 |
| ENES2024b | T2 | Enes et al. 2024. Training volume increases or maintenance based on previous volume: the effects on muscular adaptations in trained males. J Appl Physiol | https://doi.org/10.1152/japplphysiol.00476.2024 | 2026-12-24 | read:abstract | 02 |
| ISRAETEL2017 | T3 | Israetel 2017 (RP Strength). Training Volume Landmarks for Muscle Growth | https://rpstrength.com/blogs/articles/training-volume-landmarks-muscle-growth | 2026-12-24 | read:body | 02 |
| NUCKOLS2022 | T3 | Nuckols 2022 (Stronger by Science). When does training volume reach the point of diminishing returns? | https://www.strongerbyscience.com/research-spotlight-volume-returns/ | 2026-12-24 | read:body | 02 |
| AELLIC2022 | T3 | Aellic Evidence registry, critique entry for Baz-Valle 2022 (entry publication year not captured; 2022 inferred from the critiqued paper) | https://aellic.com/evidence/bazvalle2022/ | 2026-12-24 | read:snippet | 02 |
| RPHUBVISUALIZER | T3 | RP Hypertrophy Hub Visualizer (fan-built landmark table, unaffiliated; no publication year captured) | https://catchingknives.github.io/RP-Hypertrophy-Hub-Visualizer/ | 2026-12-24 | read:snippet | 02 |
| SCHOENFELD2019a | T1 | Schoenfeld et al. 2019. Resistance Training Volume Enhances Muscle Hypertrophy but Not Strength in Trained Men. Med Sci Sports Exerc 51(1):94-103 | https://doi.org/10.1249/MSS.0000000000001764 (full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC6303131/) | 2026-12-24 | read:body (PMC) | 02 |
| BRIGATTO2022 | T2 | Brigatto et al. 2022. High Resistance-Training Volume Enhances Muscle Thickness in Resistance-Trained Men. J Strength Cond Res 36(1):22-30 | https://pubmed.ncbi.nlm.nih.gov/31868813/ | 2026-12-24 | read:abstract | 02 |
| ROBINSON2024 | T1 | Robinson, Pelland, Remmert, Refalo, Jukic, Steele, Zourdos 2024. Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions. Sports Medicine 54:2209-2231 | https://doi.org/10.1007/s40279-024-02069-2 | 2026-12-24 | read:body (Springer full text + Abertay accepted-manuscript PDF + PubMed) | 03 |
| REFALO2022 | T1 | Refalo, Helms, Trexler, Hamilton, Fyfe 2022. Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis. Sports Medicine 53(3):649-665 | https://doi.org/10.1007/s40279-022-01784-y (PMCID PMC9935748) | 2026-12-24 | read:body (PMC full text + PubMed) | 03 |
| GRGIC2022a | T1 | Grgic, Schoenfeld, Skrepnik, Rinaldi, ... 2022. Effects of resistance training performed to repetition failure or non-failure on muscular strength and hypertrophy: A systematic review and meta-analysis. J Sport Health Sci | https://pmc.ncbi.nlm.nih.gov/articles/PMC9068575/ | 2026-12-24 | read:body (PMC full text) | 03 |
| REFALO2024 | T1 | Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ 2024. Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals. J Sports Sciences | https://doi.org/10.1080/02640414.2024.2321021 | 2026-12-24 | read:body (Taylor & Francis full text; authors corrected from "Vieira, Refalo" to "Refalo, Helms, Robinson, Hamilton, Fyfe" in the 2026-12-24 audit — see Discrepancies #4) | 03 |
| VIEIRA2021 | T2 | Vieira, Whitehead, ... 2021. Effects of Resistance Training to Muscle Failure on Acute Fatigue: A Systematic Review and Meta-Analysis. Sports Medicine | https://pubmed.ncbi.nlm.nih.gov/34881412/ | 2026-12-24 | read:abstract + institutional-repository copy (full text paywalled) | 03 |
| MORANNAVARRO2017 | T2 | Morán-Navarro et al. 2017. Time course of recovery following resistance training leading or not to failure. Eur J Appl Physiol | https://doi.org/10.1007/s00421-017-3725-7 | 2026-12-24 | read:abstract | 03 |
| CARROLL2019 | T1 | Carroll, Bazyler, Bernards, Taber, Stuart, DeWeese, Sato, Stone 2019. Skeletal Muscle Fiber Adaptations Following Resistance Training Using Repetition Maximums or Relative Intensity. Sports 7(7):169 | https://doi.org/10.3390/sports7070169 (PMCID PMC6680702) | 2026-12-24 | read:body (PMC full text) | 03 |
| SOUSA2024 | T3 | Sousa, Zourdos, Storey, Helms 2024. The Importance of Recovery in Resistance Training Microcycle Construction. J Hum Kinet 91 Spec Issue:205-223 | https://doi.org/10.5114/jhk/186659 (PMC11057610) | 2026-12-24 | read:body (PMC full text; corrected from PELLAND2024 — see Discrepancies #5) | 03 |
| FLORIDAATLANTICUNIVERSITY2024 | T3 | Florida Atlantic University 2024 (press coverage of ROBINSON2024). How training to failure affects muscle growth and strength. ScienceDaily | https://www.sciencedaily.com/releases/2024/07/240731140409.htm | 2026-12-24 | read:body (full article) | 03 |
| SCHOENFELD2019b | T1 | Schoenfeld BJ, Grgic J, Krieger J. 2019. How many times per week should a muscle be trained to maximize muscle hypertrophy? A systematic review and meta-analysis. J Sports Sci 37(11):1286-1295 | https://doi.org/10.1080/02640414.2018.1555906 (PMID 30558493) | 2026-12-24 | read:abstract (magnitude corroborated via PELLAND2025 read:body) | 04 |
| GRGIC2018 | T1 | Grgic J, Schoenfeld BJ, Davies TB, Lazinica B, Krieger JW, Pedisic Z. 2018. Effect of Resistance Training Frequency on Gains in Muscular Strength: A Systematic Review and Meta-Analysis. Sports Med 48:1207-1220 | https://doi.org/10.1007/s40279-018-0872-x (PMID 29470825) | 2026-12-24 | read:abstract (volume-equated p = 0.421 corroborated via PELLAND2025 read:body) | 04 |
| CUTHBERT2021 | T1 | Cuthbert M, Haff GG, Arent SM, Ripley N, McMahon JJ, Evans M, Comfort P. 2021. Effects of Variations in Resistance Training Frequency on Strength Development in Well-Trained Populations and Implications for In-Season Athlete Training: A Systematic Review and Meta-analysis. Sports Med 51:1967-1982 | https://doi.org/10.1007/s40279-021-01460-7 (PMID 33886099) | 2026-12-24 | read:body (results and Table 1) | 04 |
| ZARONI2019 | T1 | Zaroni RS, Brigatto FA, Schoenfeld BJ, Braz TV, Benvenutti JC, Germano MD, Marchetti PH, Aoki MS, Lopes CR. 2019. High Resistance-Training Frequency Enhances Muscle Thickness in Resistance-Trained Men. J Strength Cond Res 33(7S):S140-S151 | https://doi.org/10.1519/JSC.0000000000002643 (PMID 31260419); full PDF mirror: https://paulogentil.com/pdf/High%20Resistance-Training%20Frequency%20Enhances%20Muscle%20Thickness%20in%20Resistance-Trained%20Men.pdf | 2026-12-24 | read:body (third-party PDF mirror; DOI abstract confirms quotes) | 04 |
| BRIGATTO2019 | T1 | Brigatto FA, Braz TV, Zanini TCdC, Germano MD, Aoki MS, Schoenfeld BJ, Marchetti PH, Lopes CR. 2019. Effect of Resistance Training Frequency on Neuromuscular Performance and Muscle Morphology After 8 Weeks in Trained Men. J Strength Cond Res 33(8):2104-2116 | https://pubmed.ncbi.nlm.nih.gov/29528962/ | 2026-12-24 | read:abstract | 04 |
| THOMAS2016 | T1 | Thomas MH, Burns SP. 2016. Increasing Lean Mass and Strength: A Comparison of High Frequency Strength Training to Low Frequency Strength Training. Int J Exerc Sci 9(2):159-167 | https://pmc.ncbi.nlm.nih.gov/articles/PMC4836564/ (PMID 27182422) | 2026-12-24 | read:body | 04 |
| GOMES2019 | T1 | Gomes GK, Franco CM, Nunes PRP, Orsatti FL. 2019. High-Frequency Resistance Training Is Not More Effective Than Low-Frequency Resistance Training in Increasing Muscle Mass and Strength in Well-Trained Men. J Strength Cond Res 33(Suppl 1):S130-S139 | https://pubmed.ncbi.nlm.nih.gov/29489727/ | 2026-12-24 | read:abstract | 04 |
| SCHOENFELD2016 | T1 | Schoenfeld BJ, Ogborn D, Krieger JW. 2016. Effects of Resistance Training Frequency on Measures of Muscle Hypertrophy: A Systematic Review and Meta-Analysis. Sports Med 46:1689-1697 | https://doi.org/10.1007/s40279-016-0543-8 (PMID 27102172) | 2026-12-24 | read:abstract | 04 |
| GRGIC2019 | T2 | Grgic J, Schoenfeld BJ, Latella C. 2019 (online 2018). Resistance training frequency and skeletal muscle hypertrophy: A review of available evidence. J Sci Med Sport 22(3):361-370 (renamed from SCHOENFELD2018 in the 2026-12-24 primary-source pass: PMID 30236847 is a Grgic/Schoenfeld/Latella narrative review in J Sci Med Sport, not a Schoenfeld & Grgic Sports Medicine paper; tier lowered T1 → T2 to match a narrative review) | https://pubmed.ncbi.nlm.nih.gov/30236847/ | 2026-12-24 | read:abstract | 04 |
| CURRIER2023 | T1 | Currier BS, McLeod JC, Banfield L, Beyene J, Welton NJ, D'Souza AC, et al. 2023. Resistance training prescription for muscle strength and hypertrophy in healthy adults: a systematic review and Bayesian network meta-analysis. Br J Sports Med 57(18):1211-1220 | https://pmc.ncbi.nlm.nih.gov/articles/PMC10579494/ | 2026-12-24 | read:body | 04 |
| BERNARDEZVAZQUEZ2022 | T1 | Bernárdez-Vázquez R, Raya-González J, Castillo D, Beato M. 2022. Resistance Training Variables for Optimization of Muscle Hypertrophy: An Umbrella Review. Front Sports Act Living 4:949021 | https://oars.uos.ac.uk/2612/1/Resistance%20Training%20Variables--.pdf | 2026-12-24 | read:body | 04 |
| BOUTAGY2026 | T2 | Boutagy AG, McKean M. 2026. Resistance Training Frequency and Muscle Hypertrophy: A Systematic Review and Meta-Analysis of Volume-Equated Trials. medRxiv v4 (preprint, not peer reviewed) | https://doi.org/10.64898/2026.10.07.26365015 | 2026-12-24 | read:body (abstract + methods; pooled estimate changed between preprint versions — flagged by lane 04) | 04 |
| REMMERT2025 | T1 | Remmert J, Pelland J, Robinson Z, Hinson S, Zourdos M. 2025 (preprint; published 2026 as Remmert et al., Sports Medicine, DOI 10.1007/s40279-026-02590-6). Is there too much of a good thing?: meta-regressions of the effect of per-session volume on hypertrophy and strength. SportRxiv | https://sportrxiv.org/index.php/server/preprint/view/537/version/689 | 2026-12-24 | read:body (SportRxiv preprint body read; journal body paywalled; the preprint abstract matches the published abstract verbatim; PUOS ~11 fractional sets/session for hypertrophy, ~2 direct for strength; supports brief 04's per-session set cap of 11, upgraded from [inferred:priors-only] in the 2026-12-24 Phase 1 pass; not sole support for any other magnitude) | 04 |
| COLEMAN2024 | T1 | Coleman M et al. 2024. Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. PeerJ 12:e16777 | https://doi.org/10.7717/peerj.16777 | 2026-12-24 | read:body | 05 |
| PANCAR2026 | T1 | Pancar Z et al. 2026. Effects of deload periods in resistance training on muscle hypertrophy and strength endurance in untrained young men using a randomized within subject design. Scientific Reports | https://doi.org/10.1038/s41598-026-40612-5 | 2026-12-24 | read:body | 05 |
| HALONEN2024 | T1 | Halonen EJ et al. (incl. Ahtiainen JP) 2024. Does Taking a Break Matter: Adaptations in Muscle Strength and Size Between Continuous and Periodic Resistance Training. Scand J Med Sci Sports | https://doi.org/10.1111/sms.14739 | 2026-12-24 | read:body | 05 |
| HICKMOTT2022 | T1 | Hickmott LM, Chilibeck PD, Shaw KA, Butcher SJ 2022. The Effect of Load and Volume Autoregulation on Muscular Strength and Hypertrophy: A Systematic Review and Meta-Analysis. Sports Medicine Open | https://doi.org/10.1186/s40798-021-00404-9 | 2026-12-24 | read:body | 05 |
| HELMS2018 | T2 | Helms ER et al. 2018. RPE vs. Percentage 1RM Loading in Periodized Programs Matched for Sets and Repetitions. Frontiers in Physiology 9:247 | https://doi.org/10.3389/fphys.2018.00247 | 2026-12-24 | read:body | 05 |
| MANN2010 | T2 | Mann JB, Thyfault JP, Ivey PA, Sayers SP 2010. The Effect of Autoregulatory Progressive Resistance Exercise vs. Linear Periodization on Strength Improvement in College Athletes. J Strength Cond Res 24(7):1718-1723 | https://pubmed.ncbi.nlm.nih.gov/20543732/ | 2026-12-24 | read:body | 05 |
| BELL2025 | T3 | Bell L, Darragh IAJ, Travis SK 2025. A Practical Approach to Deloading: Recommendations and Considerations for Strength and Physique Sports. Strength and Conditioning Journal | https://doi.org/10.1519/ssc.0000000000000910 | 2026-12-24 | read:body | 05 |
| AUBRY2014 | T1 | Aubry A, Hausswirth C, Louis J, Coutts AJ, Le Meur Y 2014. Functional Overreaching: The Key to Peak Performance during the Taper? Med Sci Sports Exerc 46(9):1769-1777 | https://doi.org/10.1249/mss.0000000000000301 | 2026-12-24 | read:body (abstract plus body excerpts via DOI page) | 05 |
| MARTIKAINEN2025 | T2 | Martikainen M, Niiranen A, Rytkönen T, Schoenfeld BJ, Ahtiainen JP, Hulmi JJ 2025. Influence of Varying Proximity-to-Failure on Muscular Adaptations and Repetitions-in-Reserve Estimation Accuracy in Resistance-Trained Individuals. J Sci Sport Exerc | https://doi.org/10.1007/s42978-025-00338-8 | 2026-12-24 | read:abstract (authors captured by the fixer 2026-12-24; resolves the former authorless brief-05 R9) | 05 |
| MICHIE2009 | T1 | Michie, Abraham, Whittington, McAteer and Gupta 2009. Effective techniques in healthy eating and physical activity interventions: a meta-regression. Health Psychology 28(6) (exercise outcomes only; diet/weight content outside repo scope) | https://doi.org/10.1037/a0016136 | 2026-12-24 | read:body | 06 |
| ECKERSTORFER2018 | T1 | Eckerstorfer, Tanzer, Vogrincic-Haselbacher, Kedia, Brohmer, Dinslaken and Corcoran 2018. Key elements of mHealth interventions to successfully increase physical activity: meta-regression. JMIR mHealth uHealth | https://doi.org/10.2196/10076 | 2026-12-24 | read:body | 06 |
| CHAUDHRY2020 | T1 | Chaudhry, Wahlich, Fortescue, Cook, Knightly and Harris 2020. The effects of step-count monitoring interventions on physical activity: systematic review and meta-analysis. Int J Behav Nutr Phys Act 17:129 | https://doi.org/10.1186/s12966-020-01020-8 | 2026-12-24 | read:body | 06 |
| BELANGERGRAVEL2013 | T2 | Belanger-Gravel, Godin and Amireault 2013. A meta-analytic review of the effect of implementation intentions on physical activity. Health Psychology Review 7(1):23-54 | https://doi.org/10.1080/17437199.2011.560095 | 2026-12-24 | read:body | 06 |
| SHEERAN2025 | T1 | Sheeran, Listroma and Gollwitzer 2025. The when and how of planning: meta-analysis of the scope and components of implementation intentions in 642 tests. European Review of Social Psychology 36(1):162-194 | https://doi.org/10.1080/10463283.2024.2334563 | 2026-12-24 | read:body | 06 |
| MILNE2002 | T2 | Milne, Orbell and Sheeran 2002. Combining motivational and volitional interventions to promote exercise participation. Br J Health Psychol 7(2) | https://doi.org/10.1348/135910702169420 | 2026-12-24 | read:body | 06 |
| SILVA2011 | T1 | Silva, Markland, Carraca, Vieira, Coutinho, Minderico, Matos, Sardinha and Teixeira 2011. Exercise autonomous motivation predicts 3-yr weight loss in women. Med Sci Sports Exerc 43(4):728-737 (exercise outcomes only; diet/weight content outside repo scope) | https://selfdeterminationtheory.org/SDT/documents/2011_SilvaEtAl_MSSE.pdf | 2026-12-24 | read:body | 06 |
| TEIXEIRA2012 | T2 | Teixeira, Carraca, Markland, Silva and Ryan 2012. Exercise, physical activity, and self-determination theory: a systematic review. Int J Behav Nutr Phys Act 9:78 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3441783/ | 2026-12-24 | read:body | 06 |
| MOSSMAN2022 | T2 | Mossman, Slemp, Lewis, Colla and O'Halloran 2022. Autonomy support in sport and exercise settings: a systematic review and meta-analysis. Int Rev Sport Exerc Psychol 17(1) | https://doi.org/10.1080/1750984X.2022.2031252 | 2026-12-24 | read:abstract | 06 |
| MILKMAN2021 | T1 | Milkman and colleagues (large multi-author team, senior author Duckworth) 2021. Megastudies improve the impact of applied behavioural science. Nature | https://doi.org/10.1038/s41586-021-04128-4 | 2026-12-24 | read:body | 06 |
| HABLA2021 | T2 | Habla and Muller 2021. Experimental evidence of limited attention at the gym. Experimental Economics 24:1156-1184 | https://doi.org/10.1007/s10683-020-09693-5 | 2026-12-24 | read:body | 06 |
| GAVANDA2025 | T2 | Gavanda, Held, Schrey, Oberwetter, Lazzaro, Pergelt and Geisler 2025. Optimizing resistance training outcomes: comparing in-person supervision, online coaching, and self-guided approaches. J Strength Cond Res 39(11):1129-1137 | https://pmc.ncbi.nlm.nih.gov/articles/PMC12529976/ | 2026-12-24 | read:body | 06 |
| LINKE2011 | T1 | Linke, Gallo and Norman 2011. Attrition and adherence rates of sustained vs intermittent exercise interventions. Ann Behav Med 42(2):197-209 | https://doi.org/10.1007/s12160-011-9279-8 | 2026-12-24 | read:body | 06 |
| VANCAMPFORT2024 | T2 | Vancampfort D et al. 2024. Dropout From Exercise Interventions in Adults With Knee or Hip Osteoarthritis: A Systematic Review and Meta-analysis. Arch Phys Med Rehabil 105(12) | https://pubmed.ncbi.nlm.nih.gov/38484833/ | 2026-12-24 | read:abstract (added by the fixer 2026-12-24; attributes brief 06's supervised 13.2% vs 20.8% dropout baseline; OA populations, mean age 64, direction evidence only) | 06 |
| JIANG2019 | T2 | Jiang J, Cameron AF 2019. IT-Based Self-Monitoring Interventions to Promote Physical Activity and Weight Loss: A Meta-Analysis of Change-from-Baseline Effects. HICSS-52 proceedings, 3878-3887 (exercise outcomes only; diet/weight content outside repo scope; main pooled PA effects verified in the 2026-12-24 primary pass: time-based g = -0.63 [-0.81, -0.46], step-based g = -0.34 [-0.55, -0.13]; the 0.70/0.57 figures are subgroup analyses) | https://doi.org/10.24251/hicss.2019.470 | 2026-12-24 | read:body (authors captured by the fixer 2026-12-24; resolves the former authorless brief-06 BC-04; full proceedings text re-read in the 2026-12-24 primary-source pass) | 06 |
| HALPERIN2021 | T1 | Halperin I, Malleron T, Har-Nir I, Androulakis-Korakakis P, Wolf M, Fisher J, Steele J 2021 (print 2022). Accuracy in Predicting Repetitions to Task Failure in Resistance Exercise: A Scoping Review and Exploratory Meta-analysis. Sports Med 52:377-390 (underprediction of reps to task failure = 0.95 [95% CI 0.17-1.73], I2 = 97.9%, 12 studies / 414 participants / 262 effect sizes; row added in the 2026-12-24 primary-source pass to resolve former NEEDS-CITATION #4; read-depth upgraded from read:abstract in the 2026-12-24 Phase 1 pass) | https://doi.org/10.1007/s40279-021-01559-x | 2026-12-24 | read:body | 03 |
| ROBISON1994 | T2 | Robison JI, Rogers MA 1994. Adherence to exercise programmes: recommendations. Sports Med 17(1):39-52 (renamed from DISHMAN1994 in the 2026-12-24 primary-source pass: PMID 8153498 is by Robison and Rogers, not Dishman) | https://pubmed.ncbi.nlm.nih.gov/8153498/ | 2026-12-24 | read:abstract | 06 |
| RYAN2023 | T2 | Ryan, Duineveld, Di Domenico, Hardin, Bagley and Deci 2023. Meta-analysis within self-determination theory. (PDF hosted at selfdeterminationtheory.org) | https://selfdeterminationtheory.org/wp-content/uploads/2023/01/2023_RyanDuineveldDiDomenicoEtAl_Meta.pdf | 2026-12-24 | read:body (partial; page numbers unverified) | 06 |
| ANDROULAKISKORAKAKIS2020 | T1 | Androulakis-Korakakis, Fisher, Steele 2020. The Minimum Effective Training Dose Required to Increase 1RM Strength in Resistance-Trained Men: A Systematic Review and Meta-Analysis. Sports Medicine 50:751-765 | https://doi.org/10.1007/s40279-019-01236-0 | 2026-12-24 | read:body (Springer full page) | 07 |
| ANDROULAKISKORAKAKIS2021 | T2 | Androulakis-Korakakis et al. 2021. The Minimum Effective Training Dose Required for 1RM Strength in Powerlifters. Frontiers in Sports and Active Living | https://doi.org/10.3389/fspor.2021.713655 | 2026-12-24 | read:body (full page) | 07 |
| BICKEL2011 | T2 | Bickel, Cross, Bamman 2011. Exercise Dosing to Retain Resistance Training Adaptations in Young and Older Adults. Med Sci Sports Exerc 43(7):1177-87 | https://doi.org/10.1249/MSS.0b013e318207c15d | 2026-12-24 | read:body (full-text PDF mirror read by the fixer 2026-12-24; one-ninth arm = 1 d·wk−1, 1 set/exercise, one-third arm = 1 d·wk−1, 3 sets/exercise, and young-adult myofiber area above baseline throughout the 32-wk maintenance phase — all verified verbatim in the body; UAB press release no longer load-bearing) | 07 |
| SPIERING2021 | T3 | Spiering et al. 2021. Maintaining Physical Performance: The Minimal Dose of Exercise Needed to Preserve Endurance and Strength Over Time. J Strength Cond Res | https://doi.org/10.1519/JSC.0000000000003964 | 2026-12-24 | read:abstract (2 independent abstract retrievals) | 07 |
| KRIEGER2010 | T1 | Krieger 2010. Single vs. multiple sets of resistance exercise for muscle hypertrophy: a meta-analysis. J Strength Cond Res 24(4):1150-9 | https://doi.org/10.1519/JSC.0b013e3181d4d436 | 2026-12-24 | read:body (LWW full page) | 07 |
| RALSTON2017 | T1 | Ralston et al. 2017. The Effect of Weekly Set Volume on Strength Gain: A Meta-Analysis. Sports Medicine 47:2585-2601 | https://doi.org/10.1007/s40279-017-0762-7 | 2026-12-24 | read:body (Springer full page + umbrella-review summary) | 07 |
| BOSQUET2013 | T1 | Bosquet et al. 2013. Effect of training cessation on muscular performance: a meta-analysis. Scand J Med Sci Sports 23(3):e140-9 | https://doi.org/10.1111/sms.12047 | 2026-12-24 | read:abstract (PubMed + Wiley + Crossref) | 07 |
| GRGIC2022b | T1 | Grgić et al. 2022. Use It or Lose It? A Meta-Analysis on the Effects of Resistance Training Cessation (Detraining) on Muscle Size in Older Adults. Int J Environ Res Public Health 19(21):14048 | https://doi.org/10.3390/ijerph192114048 | 2026-12-24 | read:body (MDPI full text read by the fixer 2026-12-24; subgroup d = −0.60 [−1.21, 0.01] at 12–24 wk and d = −1.11 [−1.75, −0.47] at 31–52 wk verified verbatim) | 07 |
| ENCARNAO2022 | T1 | Encarnação, Viana, Soares, Freitas, de Lira, Ferreira-Junior 2022. Effects of Detraining on Muscle Strength and Hypertrophy Induced by Resistance Training: A Systematic Review. Muscles 1(1):1-15 | https://doi.org/10.3390/muscles1010001 | 2026-12-24 | read:body (MDPI full page) | 07 |
| MCLEOD2024 | T1 | Mcleod, Currier, Lowisz, Phillips 2024. The influence of resistance exercise training prescription variables on skeletal muscle mass, strength, and physical function in healthy adults: An umbrella review. J Sport Health Sci 13(1):47-60 | https://doi.org/10.1016/j.jshs.2023.06.005 | 2026-12-24 | read:body (PMC full page) | 07 |
| HAYDEN2021 | T1 | Hayden JA, Ellis J, Ogilvie R, Malmivaara A, van Tulder MW 2021. Exercise therapy for chronic low back pain. Cochrane Database Syst Rev 9(9):CD009790 | https://doi.org/10.1002/14651858.CD009790.pub2 | 2026-12-25 | read:abstract+partial body (PMC full text; results, subgroup, applicability sections) | 08 |
| HAYDEN2021b | T1 | Hayden JA, Ellis J, Ogilvie R, Stewart SA, Bagg MK, Stanojevic S, Yamato TP, Saragiotto BT 2021. Some types of exercise are more effective than others in people with chronic low back pain: a network meta-analysis. J Physiother 67(4):252-262 | https://doi.org/10.1016/j.jphys.2021.09.004 (PMID 34538747) | 2026-12-25 | read:body (brief 08 reported a full-text read; registry vocabulary stores that as read:body) | 08 |
| POCOVI2024 | T2 | Pocovi NC, Lin CC, French SD, et al. 2024. Effectiveness and cost-effectiveness of an individualised, progressive walking and education intervention for the prevention of low back pain recurrence in Australia (WalkBack): a randomised controlled trial. Lancet 404(10448):134-144 | https://doi.org/10.1016/S0140-6736(24)00755-4 | 2026-12-25 | read:body (Lancet full text) | 08 |
| STEFFENS2016 | T1 | Steffens D, Maher CG, Pereira LS, et al. 2016. Prevention of Low Back Pain: A Systematic Review and Meta-analysis. JAMA Intern Med 176(2):199-208 | https://doi.org/10.1001/jamainternmed.2015.7431 | 2026-12-25 | read:body (JAMA full text) | 08, 10 |
| SARAGIOTTO2016 | T1 | Saragiotto BT, Maher CG, Yamato TP, et al. 2016. Motor control exercise for chronic non-specific low-back pain. Cochrane Database Syst Rev 2016(1):CD012004. Spine companion: Spine 41(16):1284-1295, https://doi.org/10.1097/BRS.0000000000001645, PMID 27128390, same authors, 32 trials, n=2628, acute and chronic | https://doi.org/10.1002/14651858.CD012004 | 2026-12-25 | read:abstract+partial body (Cochrane DOI page + Spine PDF) | 08 |
| WANG2012 | T1 | Wang XQ, Zheng JJ, Yu ZW, et al. 2012. A meta-analysis of core stability exercise versus general exercise for chronic low back pain. PLoS One 7(12):e52082 | https://doi.org/10.1371/journal.pone.0052082 | 2026-12-25 | read:body (PMC full text) | 08 |
| HALLIDAY2019 | T1 | Halliday MH, Garcia AN, Amorim AB, et al. 2019. Treatment Effect Sizes of Mechanical Diagnosis and Therapy for Pain and Disability in Patients With Low Back Pain: A Systematic Review. J Orthop Sports Phys Ther 49(4):219-229 | https://doi.org/10.2519/jospt.2019.8734 | 2026-12-25 | read:body (JOSPT full page) | 08 |
| SANCHISSANCHEZ2020 | T1 | Sanchis-Sánchez E, Lluch-Girbés E, Guillart-Castells P, Georgieva S, García-Molina P, Blasco JM 2020 (online; print 2021). Effectiveness of mechanical diagnosis and therapy in patients with non-specific chronic low back pain: a literature review with meta-analysis. Braz J Phys Ther 25(2):117-134 | https://doi.org/10.1016/j.bjpt.2020.07.007 | 2026-12-25 | read:body (PMC full text) | 08 |
| GARCIA2018 | T1 | Garcia AN, Costa LDCM, de Souza FS, et al. 2018. Reliability of the Mechanical Diagnosis and Therapy System in Patients With Spinal Pain: A Systematic Review. J Orthop Sports Phys Ther 48(12):923-933 | https://doi.org/10.2519/jospt.2018.7876 | 2026-12-25 | read:body (JOSPT page + PubMed) | 08 |
| WIELAND2017 | T1 | Wieland LS, Skoetz N, Pilkington K, Vempati R, D'Adamo CR, Berman BM 2017. Yoga treatment for chronic non-specific low back pain. Cochrane Database Syst Rev 1(1):CD010671 | https://doi.org/10.1002/14651858.CD010671.pub2 | 2026-12-25 | read:abstract+partial body (PMC full text; superseded by .pub3 (2022), PMID 36398843) | 08 |
| WIELAND2022 | T1 | Wieland LS, Skoetz N, Pilkington K, Harbin S, Vempati R, Berman BM 2022. Yoga for chronic non-specific low back pain. Cochrane Database Syst Rev 2022;11(11):CD010671 | https://doi.org/10.1002/14651858.CD010671.pub3 (PMID 36398843; PMC9673466) | 2026-12-25 | read:body | 08 |
| MIYAMOTO2013 | T1 | Miyamoto GC, Costa LO, Cabral CM 2013. Efficacy of the Pilates method for pain and disability in patients with chronic nonspecific low back pain: a systematic review with meta-analysis. Braz J Phys Ther 17(6):517-32 | https://doi.org/10.1590/S1413-35552012005000127 | 2026-12-25 | read:body (PMC + SciELO full texts) | 08 |
| LOPEZDEURALDEVILLANUEVA2016 | T1 | López-de-Uralde-Villanueva I, Muñoz-García D, Gil-Martínez A, et al. 2016. A Systematic Review and Meta-Analysis on the Effectiveness of Graded Activity and Graded Exposure for Chronic Nonspecific Low Back Pain. Pain Med 17(1):172-88 | https://doi.org/10.1111/pme.12882 | 2026-12-25 | read:body (third-party copy) | 08 |
| VANDERGIESSEN2011 | T1 | van der Giessen RN, Speksnijder CM, Helders PJ 2011 (online; print 2012). The effectiveness of graded activity in patients with non-specific low-back pain: a systematic review. Disabil Rehabil 34(13):1070-6 | https://doi.org/10.3109/09638288.2011.631682 | 2026-12-25 | read:abstract (DOI page only) | 08 |
| HENSCHKE2010 | T1 | Henschke N, Ostelo RW, van Tulder MW, et al. 2010. Behavioural treatment for chronic low-back pain. Cochrane Database Syst Rev 2010(7):CD002014 | https://doi.org/10.1002/14651858.CD002014.pub3 | 2026-12-25 | read:abstract+partial body (PMC full text loaded) | 08 |
| IJZELENBERG2023 | T1 | IJzelenberg W, Oosterhuis T, Hayden JA, et al. 2023. Exercise therapy for treatment of acute non-specific low back pain. Cochrane Database Syst Rev 8(8):CD009365 | https://doi.org/10.1002/14651858.CD009365.pub2 | 2026-12-25 | read:abstract+partial body (PMC + Cochrane summary) | 08 |
| DAHM2010 | T1 | Dahm KT, Brurberg KG, Jamtvedt G, Hagen KB 2010. Advice to rest in bed versus advice to stay active for acute low-back pain and sciatica. Cochrane Database Syst Rev 2010(6):CD007612 | https://doi.org/10.1002/14651858.CD007612.pub2 | 2026-12-25 | read:abstract+partial body | 08 |
| FOSTER2018 | T3 | Foster NE, Anema JR, Cherkin D, et al. 2018. Prevention and treatment of low back pain: evidence, challenges, and promising directions. Lancet 391(10137):2368-2383 | https://doi.org/10.1016/S0140-6736(18)30489-6 | 2026-12-25 | read:abstract+partial body | 08 |
| KARLSSON2020 | T2 | Karlsson M, Bergenheim A, Larsson MEH, Nordeman L, van Tulder M, Bernhardsson S 2020. Effects of exercise therapy in patients with acute low back pain: a systematic review of systematic reviews. Syst Rev 9(1):182 | https://pmc.ncbi.nlm.nih.gov/articles/PMC7427286/ (DOI 10.1186/s13643-020-01412-8) | 2026-12-25 | read:abstract+partial body | 08 |
| ISMAILY2026 | T1 | Ismaily HA, Elsaid TF, Alabid I, et al. 2026. Shoulder-Focused Exercise for External-Rotator Capacity and Rotator-Cuff Strength Balance in Overhead Athletes: A Systematic Review and Meta-Analysis. Med Sci (Basel) 14(7):696 (PROSPERO CRD420261506247) | https://doi.org/10.3390/medsci14070696 (PMC: https://pmc.ncbi.nlm.nih.gov/articles/PMC13805469/) | 2026-12-24 | read:body (PMC full text; handball-cohort introduction statements are T1-cited through this row) | 09 |
| GANDERTON2013 | T1 | Ganderton C, Pizzari T 2013. A Systematic Literature Review of the Resistance Exercises That Promote Maximal Muscle Activity of the Rotator Cuff in Normal Shoulders. Shoulder Elbow 5(2):120-135 | https://journals.sagepub.com/doi/10.1111/sae.12010 | 2026-12-24 | read:abstract (exercise identification only) | 09 |
| MONCRIEF2002 | T2 | Moncrief SA, Lau JD, Gale JR, Scott SA 2002. Effect of Rotator Cuff Exercise on Humeral Rotation Torque in Healthy Individuals. J Strength Cond Res 16(2):262-270 | https://doi.org/10.1519/00124278-200205000-00015 (PMID 11991780) | 2026-12-24 | read:abstract (direction + magnitude from abstract, corroborated by PMC5031522; not an RCT) | 09 |
| LIN2016 | T2 | Lin YL, Karduna A 2016. Four-week exercise program does not change rotator cuff muscle activation and scapular kinematics in healthy subjects. J Orthop Res 34(12):2079-2088 | https://pmc.ncbi.nlm.nih.gov/articles/PMC5031522/ (DOI 10.1002/jor.23234) | 2026-12-24 | read:body (PMC full text) | 09 |
| MELO2024 | T1 | Melo ASC, Moreira JS, Afreixo V, et al. 2024. Effectiveness of specific scapular therapeutic exercises in patients with shoulder pain: a systematic review with meta-analysis. JSES Rev Rep Tech 4(2):161-174 | https://pmc.ncbi.nlm.nih.gov/articles/PMC11065746/ (DOI 10.1016/j.xrrt.2023.12.006) | 2026-12-24 | read:body (PMC full text incl. sensitivity analyses) | 09 |
| KHODAVERDIZADEH2023 | T2 | Khodaverdizadeh M, Mohammad Rahimi N, Esfahani M 2023. A Systematic Review and Meta-analysis: The Effect of Scapular-focused Exercise Therapy on Shoulder Pain and Function and Scapular Positioning in People With Scapular Dyskinesia. Iran Rehabil J 21(4):577-590 | https://irj.uswr.ac.ir/article-1-1793-en.pdf (DOI 10.32598/irj.21.4.1933.1) | 2026-12-24 | read:body (PDF) | 09 |
| CHO2021 | T2 | Cho IK, Park HK, Lee WH 2021. The Effectiveness of Selective Lower Trapezius Strengthening Exercises on Pain, Muscle Function, and Scapular Position in Patients with Rounded Shoulder and Chronic Neck Pain. Phys Ther Rehabil Sci 10(4):503-511 | https://www.jptrs.org/journal/view.html?doi=10.14474/ptrs.2021.10.4.503 | 2026-12-24 | read:body (full text) | 09 |
| PARK2020 | T2 | Park SH, Lee MM 2020. Effects of Lower Trapezius Strengthening Exercises on Pain, Dysfunction, Posture Alignment, Muscle Thickness and Contraction Rate in Patients with Neck Pain; Randomized Controlled Trial. Med Sci Monit 26:e920208 | https://pmc.ncbi.nlm.nih.gov/articles/PMC7115121/ (DOI 10.12659/MSM.920208) | 2026-12-24 | read:body | 09 |
| YU2025 | T2 | Yu IY, Lim ND, Kim GB, et al. 2025. Effectiveness of the scapular depression strategy to activate the lower trapezius during prone Y exercise. Isokinet Exerc Sci 33(3):183-191 | https://doi.org/10.1177/09593020251323792 | 2026-12-24 | read:abstract | 09 |
| NAUNTON2020 | T1 | Naunton J, Street G, Littlewood C, Haines T, Malliaras P 2020. Effectiveness of progressive and resisted and non-progressive or non-resisted exercise in rotator cuff related shoulder pain: a systematic review and meta-analysis of randomized controlled trials. Clin Rehabil 34(9):1198-1216 | https://pubmed.ncbi.nlm.nih.gov/32571081/ (DOI 10.1177/0269215520934147) | 2026-12-24 | read:body (third-party copy) | 09 |
| LARSSON2019 | T1 | Larsson R, Bernhardsson S, Nordeman L 2019. Effects of eccentric exercise in patients with subacromial impingement syndrome: a systematic review and meta-analysis. BMC Musculoskelet Disord 20(1):446 | https://doi.org/10.1186/s12891-019-2796-5 (PMC: https://pmc.ncbi.nlm.nih.gov/articles/PMC6792214/) | 2026-12-24 | read:body (PMC full text; body re-read in 2026-12-24 fix pass, MD -12.3 confirmed in Results) | 09 |
| MALLIARAS2020 | T1 | Malliaras P, Johnston R, Street G, et al. 2020. The Efficacy of Higher Versus Lower Dose Exercise in Rotator Cuff Tendinopathy: A Systematic Review of Randomized Controlled Trials. Arch Phys Med Rehabil 101(10):1822-1834 | https://doi.org/10.1016/j.apmr.2020.06.013 | 2026-12-24 | read:body (journal PDF, third-party copy) | 09 |
| ZHANG2025b | T1 | Zhang W, Du M, Xia L, Hao F, Tian M 2025. Effects of seven types of exercise in the treatment of rotator cuff-related shoulder pain (RCRSP): a systematic review and Bayesian network meta-analysis. J Orthop Surg Res 20(1):1075 | https://link.springer.com/article/10.1186/s13018-025-06514-4 (PMC12715924) | 2026-12-24 | read:body | 09 |
| KVALVAAG2020 | T3 | Kvalvaag E, Høiland HHF, Johnsen MB, et al. 2020. Feasibility of Heavy Slow Resistance Training in patients with subacromial shoulder pain. A single-blind, randomized pilot study (preprint) | https://doi.org/10.21203/rs.2.20336/v2 | 2026-12-24 | read:body | 09 |
| KONGSGAARD2009 | T2 | Kongsgaard M, Kovanen V, Aagaard P, et al. 2009. Corticosteroid injections, eccentric decline squat training and heavy slow resistance training in patellar tendinopathy. Scand J Med Sci Sports 19(6):790-802 | https://onlinelibrary.wiley.com/doi/10.1111/j.1600-0838.2009.00949.x | 2026-12-24 | read:body (journal PDF, third-party copy) | 09 |
| BEYER2015 | T2 | Beyer R, Kongsgaard M, Hougs Kjær B, Øhlenschlæger T, Kjær M, Magnusson SP 2015. Heavy Slow Resistance Versus Eccentric Training as Treatment for Achilles Tendinopathy: A Randomized Controlled Trial. Am J Sports Med 43(7):1704-11 | https://journals.sagepub.com/doi/10.1177/0363546515584760 | 2026-12-24 | read:body (journal PDF, third-party copy) | 09 |
| CAMPOS2020 | T2 | Campos YAC, Vianna JM, Guimarães MP, et al. 2020. Different Shoulder Exercises Affect the Activation of Deltoid Portions in Resistance-Trained Individuals. J Hum Kinet 75:5-14 | https://pmc.ncbi.nlm.nih.gov/articles/PMC7706677/ (DOI 10.2478/hukin-2020-0033) | 2026-12-24 | read:body (PMC full text) | 09 |
| LUCZAK2013 | T2 | Luczak J, Bosak A, Riemann BL 2013. Shoulder Muscle Activation of Novice and Resistance Trained Women during Variations of Dumbbell Press Exercises. J Sports Med (Hindawi Publ Corp) 2013:612650 | https://pmc.ncbi.nlm.nih.gov/articles/PMC4590897/ (DOI 10.1155/2013/612650) | 2026-12-24 | read:body | 09 |
| NOTEBOOM2024 | T1 | Noteboom L, Belli I, Hoozemans MJM, Seth A, Veeger HEJ, Van Der Helm FCT 2024. Effects of bench press technique variations on musculoskeletal shoulder loads and potential injury risk. Front Physiol 15:1393235 | https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2024.1393235/full (PMC11224528) | 2026-12-24 | read:body | 09 |
| FUKUNAGA2022 | T2 | Fukunaga T, Fedge C, Tyler T, et al. 2022. Band Pull-Apart Exercise: Effects of Movement Direction and Hand Position on Shoulder Muscle Activity. Int J Sports Phys Ther 17(3):400-408 | https://pmc.ncbi.nlm.nih.gov/articles/PMC8975561/ (DOI 10.26603/001c.33026) | 2026-12-24 | read:body (PMC full text incl. EMG tables) | 09 |
| JOSEPH2019 | T2 | Joseph R, Alenabi T, Lulic T, Dickerson CR 2019. Activation of Supraspinatus and Infraspinatus Partitions and Periscapular Musculature During Rehabilitative Elastic Resistance Exercises. Am J Phys Med Rehabil 98(5):407-415 | https://pubmed.ncbi.nlm.nih.gov/30550457/ (DOI 10.1097/PHM.0000000000001116) | 2026-12-24 | read:abstract | 09 |
| BERGQUIST2015 | T3 | Bergquist R 2015. Assessment of muscle activity using elastic resistance in strength exercise (master's thesis, Norwegian University of Science and Technology) | https://hdl.handle.net/11250/300749 | 2026-12-24 | read:body | 09 |
| SEIDLER2020 | T1 | Seidler A, Romero Starke K, Freiberg A, Hegewald J, Nienhaus A, Bolm-Audorff U 2020. Dose-Response Relationship between Physical Workload and Specific Shoulder Diseases-A Systematic Review with Meta-Analysis. Int J Environ Res Public Health 17(4):1243 | https://pmc.ncbi.nlm.nih.gov/articles/PMC7068556/ (DOI 10.3390/ijerph17041243) | 2026-12-24 | read:body (PMC full text) | 09 |
| VANDERMOLEN2017 | T1 | van der Molen HF, Foresti C, Daams JG, et al. 2017. Work-related risk factors for specific shoulder disorders: a systematic review and meta-analysis. Occup Environ Med 74(10):745-755 | https://oem.bmj.com/content/74/10/745 (DOI 10.1136/oemed-2017-104339) | 2026-12-24 | read:abstract (direction-only) | 09 |
| KJELLBERG2025 | T3 | Kjellberg K, Dalbøge A, Descatha A, et al. 2025. Cumulative occupational exposure to high physical load and shoulder diseases: meta-analysis of four national register-based cohorts (conference abstract). Occup Environ Med 82(Suppl 2):A60.1 | https://doi.org/10.1136/oemed-2025-epicohabstracts.143 | 2026-12-24 | read:abstract (conference abstract; magnitude values quoted from the retrieved abstract page) | 09 |
| FREDRIKSEN2021 | T2 | Fredriksen H, Cools A, Myklebust G 2021. No Added Benefit of 8 Weeks of Shoulder External Rotation Strength Training for Youth Handball Players Over Usual Handball Training Alone: A Randomized Controlled Trial. J Orthop Sports Phys Ther 51(4):174-187 | https://www.jospt.org/doi/full/10.2519/jospt.2021.9957 | 2026-12-24 | read:body (JOSPT full text) | 09 |
| MASCARIN2017 | T2 | Mascarin NC, de Lira CAB, Vancini RL, da Silva AC, Andrade MS 2017. The effects of preventive rubber band training on shoulder joint imbalance and throwing performance in handball players: A randomized and prospective study. J Bodyw Mov Ther 21(4):1017-1023 | https://pubmed.ncbi.nlm.nih.gov/29037617/ (DOI 10.1016/j.jbmt.2017.01.003) | 2026-12-24 | read:abstract (direction-only) | 09 |
| AGREBI2024 | T2 | Agrebi B, Dhahbi W, Abidi H, et al. 2024. Isokinetic Peak Torque Improvement and Shoulder Muscle Ratios Imbalance Correction After Specific Strength Training on a New Ballistic Throwing Device: A Randomized Controlled Trial. J Sport Rehabil 33(6):423-436 | https://doi.org/10.1123/jsr.2023-0253 | 2026-12-24 | read:abstract (direction-only) | 09 |
| HOTTA2020 | T2 | Hotta GH, Gomes de Assis Couto A, Cools AM, McQuade KJ, Siriani de Oliveira A 2020. Effects of adding scapular stabilization exercises to a periscapular strengthening exercise program in patients with subacromial pain syndrome: A randomized controlled trial. Musculoskelet Sci Pract 49:102171 | https://pubmed.ncbi.nlm.nih.gov/32861372/ (DOI 10.1016/j.msksp.2020.102171) | 2026-12-24 | read:abstract; mechanism corroborated read:body via HOTTA2022 | 09 |
| HOTTA2022 | T1 | Hotta GH, Alaiti RK, Ribeiro DC, McQuade KJ, de Oliveira AS 2022. Causal mechanisms of a scapular stabilization intervention for patients with subacromial pain syndrome: a secondary analysis of a randomized controlled trial. Arch Physiother 12(1):13 | https://pmc.ncbi.nlm.nih.gov/articles/PMC9158354/ (DOI 10.1186/s40945-022-00138-1) | 2026-12-24 | read:body (PMC full text) | 09 |
| TURGUT2017 | T2 | Turgut E, Duzgun I, Baltaci G 2017. Effects of Scapular Stabilization Exercise Training on Scapular Kinematics, Disability, and Pain in Subacromial Impingement: A Randomized Controlled Trial. Arch Phys Med Rehabil 98(10):1915-1923.e3 | https://pubmed.ncbi.nlm.nih.gov/28652066/ (DOI 10.1016/j.apmr.2017.05.023) | 2026-12-24 | read:body (third-party copy) | 09 |
| PANARIELLO2020 | T3 | Panariello R 2020. Should the Overhead Athlete (or Any Athlete) Lift Weights Overhead? SimpliFaster blog | https://simplifaster.com/articles/should-overhead-athletes-lift-overhead/ | 2026-12-24 | read:abstract (article summary and opening only; context only, discarded as evidence) | 09 |
| AASA2015 | T2 | Aasa B, Berglund L, Michaelson P, Aasa U 2015. Individualized low-load motor control exercises and education versus a high-load lifting exercise and education to improve activity, pain intensity, and physical performance in patients with low back pain: a randomized controlled trial. J Orthop Sports Phys Ther 45(2):77-85, B1-4 | https://doi.org/10.2519/jospt.2015.5021 | 2026-12-24 | read:body (JOSPT full text) | 10 |
| MICHAELSON2016 | T2 | Michaelson P, Holmberg D, Aasa B, Aasa U 2016. High load lifting exercise and low load motor control exercises as interventions for patients with mechanical low back pain: A randomized controlled trial with 24-month follow-up. J Rehabil Med 48(5):456-63 | https://doi.org/10.2340/16501977-2091 | 2026-12-24 | read:body (publisher PDF + thesis synthesis) | 10 |
| PARRY2016 | T3 | Parry NM 2016. Exercise Reduces Risk for Low Back Pain. Medscape Medical News (news report of STEFFENS2016, as described by brief 10) | https://www.medscape.com/viewarticle/857228 | 2026-12-24 | read:body | 10 |
| STOCK2014 | T2 | Stock MS, Thompson BJ 2014. Sex comparisons of strength and coactivation following ten weeks of deadlift training. J Musculoskelet Neuronal Interact 14(3):387-97 | https://pubmed.ncbi.nlm.nih.gov/25198235/ (full PDF: https://jmni.hylonome.net/published/57/17STOCK.pdf) | 2026-12-24 | read:body | 10 |
| THOMPSON2015 | T2 | Thompson BJ, Stock MS, Shields JE, et al. 2015. Barbell deadlift training increases the rate of torque development and vertical jump performance in novices. J Strength Cond Res 29(1):1-10 | https://doi.org/10.1519/jsc.0000000000000691 | 2026-12-24 | read:abstract+partial body | 10 |
| PETRIZZO2017 | T3 | Petrizzo J, Feigenbaum J, Page R, et al. 2017. Effects of Full-body Barbell-based Linear Progression Resistance Training Program on Healthy Untrained Participants. Med Sci Sports Exerc 49(5S):126 (conference abstract; 51 participants, 11 weeks) | https://doi.org/10.1249/01.mss.0000517172.28850.24 | 2026-12-24 | read:abstract only (conference abstract; publisher page shows no abstract; text from a search-tool record) | 10 |
| HAGERUPSEN2024 | T2 | Hagerupsen K, Pedersen S, Giller NB, et al. 2024. Comparison of resistance training using barbell half squats and trap bar deadlifts on maximal strength, power performance, and lean mass in recreationally active females: an eight-week randomised trial. BMC Sports Sci Med Rehabil 16(1):124 | https://doi.org/10.1186/s13102-024-00911-8 (PMC: https://pmc.ncbi.nlm.nih.gov/articles/PMC11140948/) | 2026-12-24 | read:body (PMC) | 10 |
| FISCHER2021 | T2 | Fischer SC, Calley DQ, Hollman JH 2021. Effect of an Exercise Program That Includes Deadlifts on Low Back Pain. J Sport Rehabil 30(4):672-675 (clinical review of 3 studies) | https://journals.humankinetics.com/view/journals/jsr/30/4/article-p672.xml (DOI 10.1123/jsr.2020-0324) | 2026-12-24 | read:body | 10 |
| TRAINERFYI2026 | T3 | Trainer.fyi 2026 (byline "Avia, Trainer founder"). Lat Exercises: Best Moves for Your Lats, by the Evidence | https://trainer.fyi/blog/lat-exercises/ | 2026-12-24 | read:body | 10 |
| DEARMER2026 | T3 | Dearmer A 2026. Lat Pulldown vs Pull-Up: Which Should You Do? IronLedger blog | https://www.ironledger.app/blog/lat-pulldown-vs-pull-up | 2026-12-24 | read:body | 10 |
| DIFONZA2026 | T3 | Di Fonza D, Di Claudio G, Colantuono G, et al. 2026. Electromyographic Analysis of Latissimus Dorsi Activation During Common Resistance Training Exercises: A Narrative Review. J Funct Morphol Kinesiol 11(3):315 | https://doi.org/10.3390/jfmk11030315 (PMC13510307) | 2026-12-24 | read:abstract+partial body | 10 |
| YOUDAS2010 | T2 | Youdas JW, Amundson CL, Cicero KS, et al. 2010. Surface electromyographic activation patterns and elbow joint motion during a pull-up, chin-up, or perfect-pullup rotational exercise. J Strength Cond Res 24(12):3404-3414 | https://doi.org/10.1519/JSC.0b013e3181f1598c | 2026-12-24 | read:abstract | 10 |
| LEHMAN2004 | T2 | Lehman GJ, Buchan DD, Lundy A, Myers N, Nalborczyk A 2004. Variations in muscle activation levels during traditional latissimus dorsi weight training exercises: An experimental study. Dyn Med 3(1):4 | https://doi.org/10.1186/1476-5918-3-4 (PMC: https://pmc.ncbi.nlm.nih.gov/articles/PMC449729/) | 2026-12-24 | read:body (PMC) | 10 |
| PARKKOLA1992 | T2 | Parkkola R, Kujala U, Rytökoski U 1992. Response of the trunk muscles to training assessed by magnetic resonance imaging and muscle strength. Eur J Appl Physiol Occup Physiol 65(5):383-7 | https://pubmed.ncbi.nlm.nih.gov/1425640/ (DOI 10.1007/BF00243501) | 2026-12-24 | read:abstract | 10 |
| LI1998 | T3 | Li Y, Ploutz-Snyder L, Graves J, Mayer J 1998. Neuromuscular adaptations to lumbar extension strength gain. Med Sci Sports Exerc 30(Supplement):207 (conference abstract 1177; MedX dynamometer, 12 weeks, 1x vs 3x weekly) | https://doi.org/10.1097/00005768-199805001-01177 | 2026-12-24 | read:abstract only (conference abstract; publisher page shows no abstract; text from a search-tool record) | 10 |
| FORTIN2023 | T2 | Fortin M, Rye M, Roussac A, et al. 2023. The Effects of Combined Motor Control and Isolated Extensor Strengthening versus General Exercise on Paraspinal Muscle Morphology, Composition, and Function in Patients with Chronic Low Back Pain: A Randomized Controlled Trial. J Clin Med 12(18):5920 | https://www.mdpi.com/2077-0383/12/18/5920 (DOI 10.3390/jcm12185920) | 2026-12-24 | read:abstract+partial body | 10 |
| MORIN2025 | T2 | Morin T, Caillet AH, Nordez A, Doguet V, Lacourpaille L 2025. Robustness of hamstring muscle activation strategies following selective hypertrophy induced by Nordic hamstring curl and stiff-leg deadlift exercises. J Appl Physiol (1985) 139(1):296-307 | https://doi.org/10.1152/japplphysiol.00237.2025 | 2026-12-24 | read:abstract+partial body | 10 |
| CRAWFORD2025 | T2 | Crawford SK, Sandberg C, Vlisides J, et al. 2025. Hamstrings Muscle Architecture and Morphology Following 6 wk of an Eccentrically Biased Romanian Deadlift or Nordic Hamstring Exercise Intervention. Med Sci Sports Exerc 57(8):1799-1809 | https://pmc.ncbi.nlm.nih.gov/articles/PMC13588141/ (DOI 10.1249/MSS.0000000000003701) | 2026-12-24 | read:abstract+partial body | 10 |
| ZEBIS2012 | T2 | Zebis MK, Skotte J, Andersen CH, et al. 2012 (online; print 2013). Kettlebell swing targets semitendinosus and supine leg curl targets biceps femoris: an EMG study with rehabilitation implications. Br J Sports Med 47(18):1192-8 | https://pubmed.ncbi.nlm.nih.gov/22736206/ (DOI 10.1136/bjsports-2011-090281) | 2026-12-24 | read:abstract | 10 |
| KORAK2026 | T3 | Korak A, Paquette M 2026. Knee Flexion Exercises Are Superior To Hip Extension Exercises On Muscle Activation Of Biceps Femoris. Med Sci Sports Exerc 58(10S) (conference supplement DOI) | https://doi.org/10.1249/01.mss.0001261188.55208.ef | 2026-12-24 | read:abstract | 10 |
| MAEO2021 | T2 | Maeo S, Huang M, Wu Y, et al. 2021. Greater Hamstrings Muscle Hypertrophy but Similar Damage Protection after Training at Long versus Short Muscle Lengths. Med Sci Sports Exerc 53(4):825-837 | https://pmc.ncbi.nlm.nih.gov/articles/PMC7969179/ (DOI 10.1249/MSS.0000000000002523) | 2026-12-24 | read:abstract+partial body | 10 |
| FENWICK2009 | T2 | Fenwick CM, Brown SH, McGill SM 2009. Comparison of different rowing exercises: trunk muscle activation and lumbar spine motion, load, and stiffness. J Strength Cond Res 23(2):350-8 | https://doi.org/10.1519/jsc.0b013e3181942019 (full PDF: https://www.backfitpro.com/medical-scientific-articles/2009/[80]Fenwick,C.M.J.(2009)Comparison-of-different-rowing-exercises[J.Strength-and-Cond.].pdf) | 2026-12-24 | read:body (full PDF; load and MVC figures verified in text) | 10 |
| EDINGTON2017 | T3 | Edington CP 2017. Lumbar spine kinematics and kinetics during heavy barbell squat and deadlift variations (master's thesis, University of Saskatchewan, n = 17, 85 percent 1RM) | https://hdl.handle.net/10388/8539 | 2026-12-24 | read:abstract+partial body (handle page + thesis PDF; not peer-reviewed) | 10 |
| SHOJI2024 | T2 | Shoji K, Nakayama K, Shiouchi M, Manabe Y 2024. Quantitative Evaluation of Spinal Kinematics during High-Load Squat and Deadlift Exercises in the Sagittal Plane. Int J Sport Health Sci 22:149-157 | https://www.jstage.jst.go.jp/article/ijshs/22/0/22_202412/_article/-char/en (DOI 10.5432/ijshs.202412) | 2026-12-24 | read:body | 10 |
| CHOLEWICKI1991 | T2 | Cholewicki J, McGill SM, Norman RW 1991. Lumbar spine loads during the lifting of extremely heavy weights. Med Sci Sports Exerc 23(10):1179-1186 | https://doi.org/10.1249/00005768-199110000-00012 | 2026-12-24 | read:abstract (PubMed + DOI record) | 10 |
| WADE2014 | T2 | Wade KR, Robertson PA, Thambyah A, Broom ND 2014. How healthy discs herniate: a biomechanical and microstructural study investigating the combined effects of compression rate and flexion. Spine (Phila Pa 1976) 39(13):1018-28 | https://doi.org/10.1097/brs.0000000000000262 | 2026-12-24 | read:abstract (PubMed) | 10 |
| WADE2015 | T2 | Wade KR, Robertson PA, Thambyah A, Broom ND 2015. "Surprise" Loading in Flexion Increases the Risk of Disc Herniation Due to Annulus-Endplate Junction Failure: A Mechanical and Microstructural Investigation. Spine (Phila Pa 1976) 40(12):891-901 | https://doi.org/10.1097/brs.0000000000000888 | 2026-12-24 | read:abstract (PubMed) | 10 |
| SLATER2025 | T1 | Slater TD, Wilke HJ, Gurusamy G, Rajasekaran S, Newell N 2025. Lumbar disc herniation modelling: a review of ex-vivo mechanical models and a comparison with clinical data. Eur Spine J 34(10):4353-4368 | https://pmc.ncbi.nlm.nih.gov/articles/PMC12496270/ (DOI 10.1007/s00586-025-09054-x) | 2026-12-24 | read:abstract+partial body | 10 |
| SARACENI2020 | T1 | Saraceni N, Kent P, Ng L, Campbell A, Straker L, O'Sullivan P 2020. To Flex or Not to Flex? Is There a Relationship Between Lumbar Spine Flexion During Lifting and Low Back Pain? A Systematic Review With Meta-analysis. J Orthop Sports Phys Ther 50(3):121-130 | https://doi.org/10.2519/jospt.2020.9218 | 2026-12-24 | read:body (JOSPT full text) | 10 |
| HAMBERGVANREENEN2007 | T1 | Hamberg-van Reenen HH, Ariëns GA, Blatter BM, van Mechelen W, Bongers PM 2007. A systematic review of the relation between physical capacity and future low back and neck/shoulder pain. Pain 130(1-2):93-107 | https://doi.org/10.1016/j.pain.2006.11.004 | 2026-12-24 | read:abstract+partial body | 10 |
| RANZANI2025 | T1 | Ranzani M, Pozzi A, Fornasari D, Ristori D, Testa M 2025. Is resistance training with external loads superior to unloaded exercise in the management of chronic low back pain? A systematic review and meta-analysis. Arch Physiother 15:297-313 | https://doi.org/10.33393/aop.2025.3533 | 2026-12-24 | read:abstract+partial body | 10 |
| TATARYN2021 | T1 | Tataryn N, Simas V, Catterall T, Furness J, Keogh JWL 2021. Posterior-Chain Resistance Training Compared to General Exercise and Walking Programmes for the Treatment of Chronic Low Back Pain in the General Population: A Systematic Review and Meta-Analysis. Sports Med Open 7(1):17 | https://doi.org/10.1186/s40798-021-00306-w | 2026-12-24 | read:abstract+partial body | 10 |
| DALBOGE2026 | T1 | Dalbøge A, Hasting R, Pan KY, Descatha A, Evanoff BA, Kjellberg K, Viikari-Juntura E, Jahn A, et al. 2026. Association between cumulative occupational mechanical exposures and soft-tissue shoulder disease: a meta-analysis of four Nordic register-based cohorts. Occup Environ Med, online 2026-12-24 | https://doi.org/10.1136/oemed-2026-110914 | 2026-12-25 | read:abstract | 09 |
| LUEDEKA2026 | T3 | Luedeka D, Strick K, Roche N, Williams C 2026. Shoulder Complex Dysfunction Through an Evolutionary Lens: The Need for Closed Kinetic Chain Loading in Upper Extremity Program Design. J Funct Morphol Kinesiol 11(2):131 | https://doi.org/10.3390/jfmk11020131 | 2026-12-25 | read:abstract | 09 |
| PAOLI2016 | T2 | Paoli A, Pacelli QF, Cancellara P, Toniolo L, Moro T, Canato M, Miotti D, Neri M, Morra A, Quadrelli M, et al. 2016. Protein Supplementation Does Not Further Increase Latissimus Dorsi Muscle Fiber Hypertrophy after Eight Weeks of Resistance Training in Novice Subjects, but Partially Counteracts the Fast-to-Slow Muscle Fiber Transition. Nutrients 8(6):331 | https://doi.org/10.3390/nu8060331 | 2026-12-25 | read:abstract+partial body | 10 |


## Lane-local ID map

Every lane-local citation ID appearing in a brief's proposed rows, and its canonical resolution:

### Brief 01 (01-supersets-vs-straight-sets.md) — IDs already author-year

| Lane ID | Canonical ID |
| --- | --- |
| ZHANG2025 | ZHANG2025a |
| IVERSEN2021 | IVERSEN2021 |
| IVERSEN2024 | IVERSEN2024 |
| BURKE2025 | BURKE2025 |
| FINK2020 | FINK2020 |
| ROBBINS2010 | ROBBINS2010 |
| PAZ2017 | PAZ2017 |

### Brief 02 (02-weekly-set-landmarks.md)

| Lane ID | Canonical ID |
| --- | --- |
| E1 | SCHOENFELD2017 |
| E2 | BAZVALLE2022 |
| E3 | PELLAND2025 |
| E4 | ENES2024a |
| E5 | ENES2024b |
| E6 | ISRAETEL2017 |
| E7 | NUCKOLS2022 |
| E8 | AELLIC2022 |
| E9 | RPHUBVISUALIZER |
| E10 | SCHOENFELD2019a |
| E11 | BRIGATTO2022 |
| Robinson 2019 (screened-and-rejected source note) | ROBINSON2019 (retracted, evidence-ban — see retracted-source policy) |

### Brief 03 (03-rir-vs-failure.md)

| Lane ID | Canonical ID |
| --- | --- |
| R1 | ROBINSON2024 |
| R2 | REFALO2022 |
| R3 | GRGIC2022a |
| R4 | REFALO2024 |
| R5 | VIEIRA2021 |
| R6 | MORANNAVARRO2017 |
| R7 | CARROLL2019 |
| R8 | SOUSA2024 |
| R9 | FLORIDAATLANTICUNIVERSITY2024 |

### Brief 04 (04-frequency-at-equal-volume.md)

| Lane ID | Canonical ID |
| --- | --- |
| R1 | PELLAND2025 |
| R2 | SCHOENFELD2019b |
| R3 | GRGIC2018 |
| R4 | CUTHBERT2021 |
| R5 | ZARONI2019 |
| R6 | BRIGATTO2019 |
| R7 | THOMAS2016 |
| R8 | GOMES2019 |
| R9 | SCHOENFELD2016 |
| R10 | GRGIC2019 |
| R11 | CURRIER2023 |
| R12 | BERNARDEZVAZQUEZ2022 |
| R13 | BOUTAGY2026 |
| R14 | REMMERT2025 |

### Brief 05 (05-deloads-and-autoregulation.md)

| Lane ID | Canonical ID |
| --- | --- |
| R1 | COLEMAN2024 |
| R2 | PANCAR2026 |
| R3 | HALONEN2024 |
| R4 | HICKMOTT2022 |
| R5 | HELMS2018 |
| R6 | MANN2010 |
| R7 | BELL2025 |
| R8 | AUBRY2014 |
| R9 | MARTIKAINEN2025 |

### Brief 06 (06-behavior-change-adherence.md)

| Lane ID | Canonical ID |
| --- | --- |
| BC-01 | MICHIE2009 |
| BC-02 | ECKERSTORFER2018 |
| BC-03 | CHAUDHRY2020 |
| BC-04 | JIANG2019 |
| BC-05 | BELANGERGRAVEL2013 |
| BC-06 | SHEERAN2025 |
| BC-07 | MILNE2002 |
| BC-08 | SILVA2011 |
| BC-09 | TEIXEIRA2012 |
| BC-10 | MOSSMAN2022 |
| BC-11 | MILKMAN2021 |
| BC-12 | HABLA2021 |
| BC-13 | GAVANDA2025 |
| BC-14 | LINKE2011 |
| BC-15 | ROBISON1994 |
| BC-16 | RYAN2023 |

### Brief 07 (07-minimum-effective-dose.md)

| Lane ID | Canonical ID |
| --- | --- |
| E1 | ANDROULAKISKORAKAKIS2020 |
| E2 | ANDROULAKISKORAKAKIS2021 |
| E3 | BICKEL2011 |
| E4 | SPIERING2021 |
| E5 | IVERSEN2021 |
| E6 | KRIEGER2010 |
| E7 | RALSTON2017 |
| E8 | SCHOENFELD2017 |
| E9 | BOSQUET2013 |
| E10 | GRGIC2022b |
| E11 | ENCARNAO2022 |
| E12 | MCLEOD2024 |

### Brief 08 (08-lbp-movement-options.md)

| Lane ID | Canonical ID |
| --- | --- |
| L1 | HAYDEN2021 |
| L2 | POCOVI2024 |
| L3 | STEFFENS2016 |
| L4 | SARAGIOTTO2016 |
| L5 | WANG2012 |
| L6 | HALLIDAY2019 |
| L7 | SANCHISSANCHEZ2020 |
| L8 | GARCIA2018 |
| L9 | WIELAND2022 |
| L10 | MIYAMOTO2013 |
| L11 | LOPEZDEURALDEVILLANUEVA2016 |
| L12 | VANDERGIESSEN2011 |
| L13 | HENSCHKE2010 |
| L14 | IJZELENBERG2023 |
| L15 | DAHM2010 |
| L16 | FOSTER2018 |
| L17 | KARLSSON2020 |
| L18 | HAYDEN2021b |

### Brief 09 (09-shoulder-strengthening-options.md)

| Lane ID | Canonical ID |
| --- | --- |
| ER-SR-2026 | ISMAILY2026 |
| GANDERTON-2013 | GANDERTON2013 |
| MONCRIEF-2002 | MONCRIEF2002 |
| DE-KERANGAT-2016 | LIN2016 |
| SCAP-SR-2024 | MELO2024 |
| SCAP-DYSK-SR | KHODAVERDIZADEH2023 |
| LT-RCT-2021 | CHO2021 |
| LT-RCT-2020 | PARK2020 |
| PRONE-Y-2025 | YU2025 |
| TENDON-SR-2020 | NAUNTON2020 |
| ECC-SR-2019 | LARSSON2019 |
| DOSE-SR-2020 | MALLIARAS2020 |
| NMA-2025 | ZHANG2025b |
| HSR-PILOT-2020 | KVALVAAG2020 |
| KONGSGAARD-2009 | KONGSGAARD2009 |
| BEYER-2015 | BEYER2015 |
| DELT-EMG-2020 | CAMPOS2020 |
| PRESS-WOMEN-2013 | LUCZAK2013 |
| BENCH-MODEL-2024 | NOTEBOOM2024 |
| PULLAPART-2022 | FUKUNAGA2022 |
| YTWL-2018 | JOSEPH2019 |
| ELASTIC-THESIS-2015 | BERGQUIST2015 |
| OCC-DOSE-2020 | SEIDLER2020 |
| VAN-DER-MOLEN-2017 | VANDERMOLEN2017 |
| NORDIC-2025 | KJELLBERG2025 |
| NORDIC-2026 | DALBOGE2026 (match inferred from publisher, year, and topic) |
| FREDRIKSEN-2021 | FREDRIKSEN2021 |
| MASCARIN-2017 | MASCARIN2017 |
| AGREBI-2024 | AGREBI2024 |
| HOTTA-2020 | HOTTA2020 |
| MEDIATION-2022 | HOTTA2022 |
| KINEMATICS-RCT-2017 | TURGUT2017 |
| SIMPLIFASTER-2020 | PANARIELLO2020 |
| CLOSED-KC-2026 | LUEDEKA2026 (match inferred from publisher, year, and topic) |

### Brief 10 (10-back-strengthening-options.md)

| Lane ID | Canonical ID |
| --- | --- |
| E1 | AASA2015 |
| E2 | MICHAELSON2016 |
| E3 | STEFFENS2016 |
| E4 | PARRY2016 |
| E5 | STOCK2014 |
| E6 | THOMPSON2015 |
| E7 | PETRIZZO2017 |
| E8 | HAGERUPSEN2024 |
| E9 | FISCHER2021 |
| E10 | TRAINERFYI2026 |
| E11 | DEARMER2026 |
| E12 | DIFONZA2026 |
| E13 | YOUDAS2010 |
| E14 | LEHMAN2004 |
| E16 | PARKKOLA1992 |
| E17 | LI1998 |
| E18 | FORTIN2023 |
| E19 | MORIN2025 |
| E20 | CRAWFORD2025 |
| E21 | ZEBIS2012 |
| E22 | KORAK2026 |
| E23 | MAEO2021 |
| E24 | FENWICK2009 |
| E25 | EDINGTON2017 |
| E26 | SHOJI2024 |
| E27 | CHOLEWICKI1991 |
| E28 | WADE2014 |
| E29 | WADE2015 |
| E30 | SLATER2025 |
| E31 | SARACENI2020 |
| E32 | HAMBERGVANREENEN2007 |
| E33 | RANZANI2025 |
| E34 | TATARYN2021 |
| brief02-E3 | PELLAND2025 |

## Discrepancies

Cross-lane conflicts on the same paper, resolved per the lower-tier / shallower-read rule:

1. **IVERSEN2021** — tier conflict. Brief 01 proposed T1 (read:body); brief 07 proposed T3 (read:body). Kept **T3** (lower tier); read-depth identical (read:body).
2. **SCHOENFELD2017** — read-depth conflict. Brief 02 reported read:body (full PDF via ageingmuscle.be); brief 07 reported read:abstract (+ umbrella-review corroboration). Tier agrees (T1). **RESOLVED 2026-12-24:** the fixer re-read the full-text PDF (ageingmuscle.be / paulogentil mirrors); the body confirms the Table 2 category means and the ">12 sets paucity" statement, so the canonical row is upgraded to read:body.
3. **PELLAND2025** — read-depth conflict. Brief 02 reported read:body of the SportRxiv preprint with journal abstract only and explicitly "journal body not read"; brief 04 reported read:body (fulltext PMID 41343037). Tier agrees (T1). **RESOLVED 2026-12-24:** the fixer read the published journal body (Sports Med 56:481-505, open access) and re-verified brief 02's verbatim quotes against the journal wording; all match. Canonical row upgraded to read:body (journal).
4. **REFALO2024 (formerly VIEIRA2024)** — author-attribution error, found in the 2026-12-24 audit. Brief 03 and the registry row attributed the J Sports Sciences RCT (DOI 10.1080/02640414.2024.2321021) to "Vieira, Refalo, et al."; the paper is by **Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ 2024** (verified against two independent literature compendia quoting the citation; the Vieira, Whitehead et al. 2021 Sports Medicine fatigue meta is the separate VIEIRA2021 row). Row renamed REFALO2024 per the FIRSTAUTHORSURNAME+YEAR rule; brief 03 in-text attributions corrected. **RESOLVED 2026-12-24.**
5. **PELLAND2024 (formerly) → SOUSA2024** — author-attribution error, found in the 2026-12-24 Phase 1 pass. The registry row attributed the recovery review at PMC11057610 ("The Importance of Recovery in Resistance Training Microcycle Construction") to "Pelland, Remmert, Robinson, Hinson, Zourdos 2024, J Strength Cond Res"; the paper is by **Sousa, Zourdos, Storey, Helms 2024, J Hum Kinet 91 Spec Issue:205-223, DOI 10.5114/jhk/186659**. Row renamed SOUSA2024 per the FIRSTAUTHORSURNAME+YEAR rule; brief 03's R8 row and in-text attribution corrected. **RESOLVED 2026-12-24.**
6. **WANG2012** (brief 08 L5): wrong DOI. The proposed 10.1371/journal.pone.0052074 resolves to Martin-Ordas, Schumacher & Call 2012, "Sequential tool use in great apes" (PLoS One 7(12):e52074). The core-stability meta-analysis is e52082, DOI 10.1371/journal.pone.0052082 (PMID 23284879); its abstract carries the 5 trials, 414 participants, MD -1.29 and MD -7.14 that brief 08 quotes. Registry row uses the correct DOI. **RESOLVED 2026-12-25** (brief 08 L5 matches).
7. **SARAGIOTTO2016** (brief 08 L4): the proposed DOI suffix .pub3 is not registered at doi.org; the registered DOI is 10.1002/14651858.CD012004. **RESOLVED in the registry 2026-12-25.** Brief row matches the registered DOI. **RESOLVED 2026-12-25**.
8. **HENSCHKE2010** (brief 08 L13): wrong authors and DOI. Proposed "van Tulder, Koes, Assendelft et al." with .pub4; PubMed 20614428 gives Henschke N, Ostelo RW, van Tulder MW et al., DOI .pub3, and .pub4 is not registered. **RESOLVED 2026-12-25** (brief 08 L13 matches).
9. **HALLIDAY2019** (brief 08 L6): wrong first author and pagination. Proposed "Garcia, Costa, Hancock et al." 49(3):137-146; PubMed 30759358 gives Halliday MH, Garcia AN, Amorim AB et al., 49(4):219-229. **RESOLVED 2026-12-25** (brief 08 body cites Halliday et al. 2019).
10. **SANCHISSANCHEZ2020** (brief 08 L7): wrong authors. Proposed "Garcia AN, Costa LOP, da Cunha Menezes Costa LC"; PubMed 32773288 gives Sanchis-Sánchez E, Lluch-Girbés E, Guillart-Castells P et al. (same DOI, volume and pages). **RESOLVED 2026-12-25** (brief 08 body cites Sanchis-Sánchez et al. 2020).
11. **GARCIA2018** (brief 08 L8): pages proposed 931-941; PubMed 29932871 gives 923-933. **RESOLVED in the registry 2026-12-25.**
12. **HAYDEN2021, WIELAND2017, FOSTER2018** (brief 08 L1, L9, L16): co-authors named in the proposed rows are not on the records. L1 "Copeland" (record: Hayden, Ellis, Ogilvie, Malmivaara, van Tulder); L9 "Pilla" (record: Wieland, Skoetz, Pilkington, ...); L16 "Delitto" is on neither author list, and "Pransky" appears only in the CrossRef working-group list (record: Foster, Anema, Cherkin, ...). First authors and canonical IDs are unaffected. **RESOLVED in the registry 2026-12-25.**
13. **LOPEZDEURALDEVILLANUEVA2016** (brief 08 L11): proposed co-authors "Acasuso-Díaz, Fuentes-Gallardo"; PubMed 26235368 lists Muñoz-García, Gil-Martínez, Pardo-Montero, Muñoz-Plata and others. **RESOLVED in the registry 2026-12-25.**
14. **VANDERGIESSEN2011** (brief 08 L12): proposed co-authors "van der Vleuten, Kool"; PubMed 22148906 gives van der Giessen RN, Speksnijder CM, Helders PJ. **RESOLVED in the registry 2026-12-25.**
15. **IJZELENBERG2023** (brief 08 L14): wrong first author. Proposed "Hayden, Wilson, Stewart et al."; PubMed 37646368 gives IJzelenberg W, Oosterhuis T, Hayden JA et al. **RESOLVED 2026-12-25** (brief 08 cites IJzelenberg et al. 2023).
16. **DAHM2010** (brief 08 L15): wrong year. Proposed 2022, issue 3; PubMed 20556780 and CrossRef give 2010, issue 6, for DOI 10.1002/14651858.CD007612.pub2. **RESOLVED 2026-12-25** (brief 08 cites Dahm et al. 2010).
17. **KARLSSON2020** (brief 08 L17): wrong authors and journal. Proposed "Saraceni, Kent, Campbell et al.", Clin Rehabil 34(5):601-612; the proposed PMC7427286 is Karlsson M, Bergenheim A, Larsson MEH et al., Syst Rev 9(1):182, DOI 10.1186/s13643-020-01412-8. Brief 08 body cites it only as an umbrella review, so no in-text name is wrong; **RESOLVED 2026-12-25** (brief 08 L17 matches).
18. **LIN2016** (brief 09 DE-KERANGAT-2016): the lane ID names no author of the paper. PMC5031522 is Lin YL, Karduna A, J Orthop Res 34(12):2079-2088. **RESOLVED in the registry 2026-12-25.**
19. **NAUNTON2020** (brief 09 TENDON-SR-2020): wrong journal. Proposed Br J Sports Med; PubMed 32571081 is Clin Rehabil 34(9):1198-1216. **RESOLVED in the registry 2026-12-25.** **RESOLVED 2026-12-25** (brief 09 TENDON-SR-2020 row matches).
20. **KHODAVERDIZADEH2023** (brief 09 SCAP-DYSK-SR): wrong year. Proposed 2022; the journal page gives 2023, Iran Rehabil J 21(4):577-590. **RESOLVED 2026-12-25** (brief 09 SCAP-DYSK-SR row is 2023).
21. **KVALVAAG2020** (brief 09 HSR-PILOT-2020): proposed title begins "Effectiveness and feasibility"; the CrossRef title begins "Feasibility". **RESOLVED in the registry 2026-12-25.**
22. **MASCARIN2017** (brief 09): wrong journal. Proposed J Strength Cond Res; PubMed 29037617 is J Bodyw Mov Ther 21(4):1017-1023. **RESOLVED 2026-12-25** (brief 09 MASCARIN-2017 row matches).
23. **TURGUT2017** (brief 09 KINEMATICS-RCT-2017): wrong journal. Proposed Phys Ther; PubMed 28652066 is Arch Phys Med Rehabil 98(10):1915-1923. **RESOLVED 2026-12-25** (brief 09 KINEMATICS-RCT-2017 row matches).
24. **JOSEPH2019** (brief 09 YTWL-2018): PubMed 30550457 and CrossRef date the article May 2019, 98(5):407-415 (record created December 2018); the lane ID and row say 2018. Canonical ID uses 2019. **RESOLVED in the registry 2026-12-25.**
25. **BERGQUIST2015** (brief 09 ELASTIC-THESIS-2015): wrong institution. Proposed Norwegian School of Sport Sciences; the repository record at the proposed handle gives Norwegian University of Science and Technology. **RESOLVED 2026-12-25** (brief 09 ELASTIC-THESIS-2015 row matches NTNU).
26. **STOCK2014** (brief 10 E5): wrong first author and journal. Proposed "Thompson, Stock, Shields et al.", J Strength Cond Res; PubMed 25198235 is Stock MS, Thompson BJ, J Musculoskelet Neuronal Interact 14(3):387-397. The abstract carries the d = 0.43, 0.48 and 0.45 values brief 10 quotes. **RESOLVED 2026-12-25** (brief 10 cites Stock and Thompson 2014).
27. **STEFFENS2016** (merge of brief 08 L3 and brief 10 E3): E3 lists co-authors "Teixeira-Pinto, Share, Carvalho e Silva, Costa, Carvalho, Oliveira, Latimer"; PubMed 26752509 has 8 authors (Steffens, Maher, Pereira, Stevens, Oliveira, Chapple, Teixeira-Salmela, Hancock). Tier and read-depth agree. **RESOLVED in the registry 2026-12-25.** **RESOLVED 2026-12-25** (brief 10 E3 author list matches PubMed).
28. **MICHAELSON2016** (brief 10 E2): proposed title differs from the record's, "High load lifting exercise and low load motor control exercises as interventions for patients with mechanical low back pain" (same DOI, authors and pages). **RESOLVED in the registry 2026-12-25.**
29. **PARKKOLA1992** (brief 10 E16): proposed co-author "Kormano"; PubMed 1425640 gives Parkkola R, Kujala U, Rytökoski U. **RESOLVED 2026-12-25** (brief 10 E16 matches).
30. **KORAK2026** (brief 10 E22): wrong year. Proposed 2025; CrossRef gives 2026, 58(10S), and a title ending "On Muscle Activation Of Biceps Femoris". **RESOLVED 2026-12-25** (brief 10 E22 is 2026).
31. **EDINGTON2017** (brief 10 E25): wrong institution. Proposed University of Alberta; the repository record is University of Saskatchewan. **RESOLVED 2026-12-25** (brief 10 E25 is University of Saskatchewan).
32. **WADE2014, WADE2015** (brief 10 E28, E29): E28 issue is 39(13), not 39(14). E29 proposed "Wade, Hernandez-Hann, Broom"; PubMed 25803222 gives Wade KR, Robertson PA, Thambyah A, Broom ND. **RESOLVED 2026-12-25** (brief 10 E28/E29 match records).

## Shared-source dependency note

The Zourdos-lab cluster (ROBINSON2024, SOUSA2024, PELLAND2025) is load-bearing in briefs 02, 03, and 04; a systematic error in that lab's modeling approach would fail three briefs together. Mitigation: briefs 02/04 cite independent corroboration (Schoenfeld 2017/2019a/b, Grgic 2018, Cuthbert 2021, Baz-Valle 2022). Residual risk accepted; named in ADVERSARIAL_REVIEW.md Pass 2. See METHODOLOGY_AUDIT.md for the cluster COI notes.

## Retracted-source policy

Retracted sources get a registry row tagged `retracted, evidence-ban`. They are citable only to document an evidence gap (why a question lacks direct evidence), never as support for any magnitude, direction, or engine rule. Any brief citing a retracted source must label the citation as gap-documentation.

| Canonical ID | Tier | Authors + year + title | URL/DOI | Access date | Read-depth | Citing brief(s) |
| --- | --- | --- | --- | --- | --- | --- |
| ROBINSON2019 | retracted, evidence-ban | Robinson ZP, Pelland JC, Remmert JF, et al. 2019. Evidence of a Ceiling Effect for Training Volume in Resistance-Trained Males? Less is More? Int J Sports Physiol Perform (RETRACTED; PMID 31188644, DOI 10.1123/ijspp.2018-0914) | https://doi.org/10.1123/ijspp.2018-0914 | 2026-12-24 | read:abstract (screened and rejected; cited only to document why chest has no usable direct volume trial) | 02 |

## NEEDS-CITATION

Citations appearing in briefs that do not resolve through the registry:

**Proposed rows whose canonical ID could not be formed (author not captured by the lane):**

1. Brief 05, lane ID R9 — **RESOLVED 2026-12-24:** authors captured (Martikainen M, Niiranen A, Rytkönen T, Schoenfeld BJ, Ahtiainen JP, Hulmi JJ 2025); registry row MARTIKAINEN2025 added.
2. Brief 06, lane ID BC-04 — **RESOLVED 2026-12-24:** authors captured (Jiang J, Cameron AF 2019); registry row JIANG2019 added.

**Body-cited sources with no proposed REFERENCES row and no lane-local ID:**

3. Brief 02 — Robinson et al. 2019 (IJSPP), retracted — **RESOLVED 2026-12-24:** registry row ROBINSON2019 added under the retracted-source policy.
4. Brief 03 — Helms/RPE-scale line of work ("Under-prediction of RIR by ~1 rep"), tagged [T3-cited], cited within REFALO2024 full text; no specific paper identified. **RESOLVED 2026-12-24** by the primary-source pass: the primary is Halperin et al. 2021 (scoping review + exploratory meta-analysis, Sports Med 52:377-390, underprediction 0.95 reps [95% CI 0.17-1.73]); registry row HALPERIN2021 added; brief 03's finding 4 now cites it directly at [T1-verified, read:abstract].
5. Brief 05 — Ogasawara trials and Gentil trial (periodic-training breaks), tagged [T3-cited, read:body of citing review]; secondhand through HALONEN2024. **Policy note:** stays row-less under the `T*-cited` class for the same reason.
6. Brief 06 — Silva 2010 (J Behav Med), companion autonomy-support RCT. **Policy note:** stays row-less, cited through SILVA2011's row.
7. Brief 07 — Graves et al. (leg-extension maintenance trial), tagged [T3-cited, read:body of citing review], cited inside IVERSEN2021. **Policy note:** stays row-less, cited through IVERSEN2021's row.
8. Brief 09: CLOSED-KC-2026. **RESOLVED 2026-12-25:** registry row LUEDEKA2026 added; lane ID map CLOSED-KC-2026 to LUEDEKA2026 (match inferred from publisher, year, and topic).
9. Brief 10: screened, not load-bearing sources (Greg Lehman 2016 blog, Zelos Strength blog, NCT07360236 registry page) stay row-less. Author lists confirmed at Crossref 2026-12-25: Rodríguez-Domínguez Á-J, Moral-Munoz JA, Guzmán-Gómez J-D, Valero-Ortiz J, González-Gómez L, Cardellat-González M (Disabil Rehabil 48(6):1532-1545, https://doi.org/10.1080/09638288.2025.2566275); Syroyid Syroyid I, Cavero-Redondo I, Syroyid Syroyid B (J Geriatr Phys Ther 46(3):E113-E126, Effects of Resistance Training on Pain Control and Physical Function in Older Adults With Low Back Pain). The brief names them under screened sources; they stay row-less.
10. Brief 10: Paoli 2016. **RESOLVED 2026-12-25:** registry row PAOLI2016 added (Nutrients 8(6):331, https://doi.org/10.3390/nu8060331).

## Anomalies for the orchestrator

- **FINK2020 year mismatch:** **RESOLVED 2026-12-24** by the fixer: the paper published online 2020-10-18 and the print issue is Vol 3 Issue 4, November 2021, pages 355-363 (verified via SciOpen). Row updated to carry both dates; canonical ID stays FINK2020.
- **MCLEOD2024 year mismatch:** **RESOLVED 2026-12-24:** brief 07 body text corrected to "McLeod et al. 2024"; the row was already correct (J Sport Health Sci 13(1), DOI 10.1016/j.jshs.2023.06.005, print 2024).
- **BOUTAGY2026 version instability:** **PINNED 2026-12-24** by the primary-source pass: current v4 (posted 2026-11-21) reports g = -0.06 (95% CI -0.24 to 0.13), I² = 0%, prediction interval -0.26 to 0.14; the one-vs-three contrast (g = -0.23 [-0.57, 0.10]) is stable across versions. Exact numbers should be quoted only from a pinned version.
- **REMMERT2025:** upgraded from title-only to read:abstract 2026-12-24 (landing page incl. abstract); **upgraded to T1 read:body 2026-12-24 by the Phase 1 pass** (SportRxiv preprint body; journal body paywalled; abstracts match verbatim; published DOI 10.1007/s40279-026-02590-6 added to the row). Canonical ID kept REMMERT2025 per the preprint year, with the published date carried in the row, matching the FINK2020 dual-date precedent.
- **PELLAND2025 depth conflict is substantive** (see Discrepancies #3): **RESOLVED 2026-12-24** — journal body read; row upgraded to read:body.
- **Institutional/anonymous IDs:** FLORIDAATLANTICUNIVERSITY2024 (press release), RPHUBVISUALIZER (no publication year captured), AELLIC2022 (year inferred from the critiqued paper, not captured) deviate from the standard author-surname format because no person author or year was available; flagged rather than guessed. Reviewed 2026-12-24: acceptable as-is per ADVERSARIAL_REVIEW nit 16 (non-standard IDs flagged, not fabricated).
- **Row count (2026-12-25):** `/tmp/hrer2_review_fixes_recount.py` counted 163 unique main-table rows and 164 including ROBINSON2019. The heading matches that recount.
- **ZHANG2025 suffix (2026-12-25):** the superset meta-analysis (Zhang X) is now ZHANG2025a and the rotator-cuff network meta-analysis (Zhang W) is ZHANG2025b. Brief 01, ADVERSARIAL_REVIEW.md and METHODOLOGY_AUDIT.md still write ZHANG2025, which means ZHANG2025a (see the brief 01 ID map).
- **Non-standard ID (2026-12-25):** TRAINERFYI2026. The page byline reads "Avia, Trainer founder"; the site markup names the founder Avia Chen but does not give a surname in the byline, so the ID names the source. Flagged, not guessed.
- **ISMAILY2026 surname form (2026-12-25):** PubMed and CrossRef index the first author as surname Ismaily (Habib Al); brief 09 writes "Al Ismaily". The ID follows the index.
- **Tier versus vocabulary (2026-12-25):** DIFONZA2026, KVALVAAG2020 and EDINGTON2017 are T3 in the registry and in briefs 09 and 10. PANARIELLO2020 is read:abstract in the registry and in brief 09.
- **Blocked pages (2026-12-25):** the J Sport Rehabil page for FISCHER2021 returned 403 and the University of Saskatchewan page for EDINGTON2017 returned a bot check to a plain fetch. Metadata came from PubMed and from web-search text of the repository record. Read-depths are the briefs' own.
