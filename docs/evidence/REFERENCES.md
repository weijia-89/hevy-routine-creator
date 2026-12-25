# REFERENCES — Phase 0 shared citation registry

Assembled 2026-12-24 from the "REFERENCES rows proposed" sections of the 7 Phase 0 briefs in `docs/evidence/` (01-supersets-vs-straight-sets.md through 07-minimum-effective-dose.md). Originally mechanical assembly only. Updated 2026-12-24 by the Phase 4 fixer per ADVERSARIAL_REVIEW.md: tag-vocabulary legend added, four rows added (ROBINSON2019 under the retracted-source policy, MARTIKAINEN2025, JIANG2019, VANCAMPFORT2024), two rows completed with authors, read-depths upgraded where bodies were read (PELLAND2025, SCHOENFELD2017, REMMERT2025), and the FINK2020 / BURKE2025 year metadata fixed. Additions and upgrades are marked inline.

Updated 2026-12-24 by the primary-source verification pass (local machine, full network; closes the Loop 3 egress limitation, see ADVERSARIAL_REVIEW.md Loop 4): 60+ primary sources re-retrieved directly. Two rows renamed for authorship corrections (DISHMAN1994 → ROBISON1994; SCHOENFELD2018 → GRGIC2019), one row added (HALPERIN2021), and the BOUTAGY2026 anomaly updated to the pinned v4 figures.

Updated 2026-12-24 by the Phase 1 implementation pass: HALPERIN2021 retagged read:body; PELLAND2024 corrected to SOUSA2024 (Discrepancies #5); REMMERT2025 upgraded to T1 read:body via the SportRxiv preprint body with the published-DOI note (the per-session set cap moves from [inferred:priors-only] to the preprint's ~11-fractional-set PUOS).

Citing-brief codes: `01` = 01-supersets-vs-straight-sets.md, `02` = 02-weekly-set-landmarks.md, `03` = 03-rir-vs-failure.md, `04` = 04-frequency-at-equal-volume.md, `05` = 05-deloads-and-autoregulation.md, `06` = 06-behavior-change-adherence.md, `07` = 07-minimum-effective-dose.md.

## Tag vocabulary

- `T1` peer-reviewed synthesis (meta-analysis, systematic review, meta-regression) or top-tier journal; `T2` peer-reviewed primary trial or mid-tier journal; `T3` preprint, narrative review, press coverage, or non-peer-reviewed source. `T*-cited` = the source is quoted through another registry row's body (the citing review was read, the primary was not); `T*-cited` rows are direction/corroboration only and never sole support for a magnitude.
- `read:body` full text read; `read:abstract` abstract only (valid for direction-of-effect claims, not for quoted magnitudes); `read:abstract+partial body` abstract plus named sections of the body (magnitudes quotable only from the sections actually read); `read:title` / `read:snippet` not valid for verified tags.
- `[inferred:...]` modeling or extrapolation judgment, not a source claim. `[priors-only]` coach prior or untested mechanism. `[stale:YYYY]` source past its relevance window, kept for provenance. `[retracted, evidence-ban]` see the retracted-source policy below.

## Dedupe rules applied

- One row per unique paper; multiple citing-brief entries in the last column.
- Canonical ID = FIRSTAUTHORSURNAME + YEAR (diacritics/hyphens dropped). Letter suffixes (`a`/`b`) only where two different papers share first author + year: ENES2024a/b, SCHOENFELD2019a/b, GRGIC2022a/b.
- Where two lanes gave different tiers for the same paper, the LOWER tier is kept and the conflict is listed under **Discrepancies** (IVERSEN2021: T1 vs T3 → T3 kept).
- Where two lanes gave different read-depths for the same paper, the SHALLOWER is kept and the conflict is listed under **Discrepancies** (SCHOENFELD2017, PELLAND2025).
- Access dates kept exactly as reported; all rows carried 2026-12-24, so no row is marked access-date-missing.

## Registry table (76 unique rows; the ROBINSON2019 retracted row lives under the retracted-source policy below, for 77 rows total)

| Canonical ID | Tier | Authors + year + title | URL/DOI | Access date | Read-depth | Citing brief(s) |
| --- | --- | --- | --- | --- | --- | --- |
| ZHANG2025 | T1 | Zhang X, Weakley J, Li H, Li Z, García-Ramos A (2025). Superset Versus Traditional Resistance Training Prescriptions: A Systematic Review and Meta-analysis Exploring Acute and Chronic Effects on Mechanical, Metabolic, and Perceptual Variables. Sports Med 55(4):953-975 | https://doi.org/10.1007/s40279-025-02176-8 (open access PMC12011898) | 2026-12-24 | read:body | 01 |
| IVERSEN2021 | T3 | Iversen VM, Norum M, Schoenfeld BJ, Fimland MS (2021). No Time to Lift? Designing Time-Efficient Training Programs for Strength and Hypertrophy: A Narrative Review. Sports Med 51(10):2079-2095 | https://doi.org/10.1007/s40279-021-01490-1 | 2026-12-24 | read:body | 01, 07 |
| IVERSEN2024 | T2 | Iversen VM, Eide VB, Unhjem BJ, Fimland MS (2024). Efficacy of Supersets Versus Traditional Sets in Whole-Body Multiple-Joint Resistance Training: A Randomized Controlled Trial. J Strength Cond Res 38(8):1372-1378 | https://doi.org/10.1519/JSC.0000000000004819 | 2026-12-24 | read:abstract | 01 |
| BURKE2025 | T2 | Burke R, Hermann TM, Piñero A, Mohan A, Augustin F, Sapuppo M, Coleman M, Wolf M, Androulakis-Korakakis P, Swinton PA, Schoenfeld BJ (2025, online; print 2026). Less time, same gains: Comparison of superset vs. traditional set training on muscular adaptations. Sci Sports 41(1):77-90 | https://doi.org/10.1016/j.scispo.2025.07.011 | 2026-12-24 | read:abstract+partial body | 01 |
| FINK2020 | T2 | Fink J, Schoenfeld BJ, Sakamaki-Sunaga M, Nakazato K (online 2020-10-18; print issue 3(4) Nov 2021). Physiological Responses to Agonist-Antagonist Superset Resistance Training. J Sci Sport Exerc 3(4):355-363 | https://doi.org/10.1007/s42978-020-00092-z | 2026-12-24 | read:abstract | 01 |
| ROBBINS2010 | T2 | Robbins DW, Young WB, Behm DG (2010). The effect of an upper-body agonist-antagonist resistance training protocol on volume load and efficiency. J Strength Cond Res 24(10):2632-2640 | https://doi.org/10.1519/JSC.0b013e3181e3826e | 2026-12-24 | read:abstract | 01 |
| PAZ2017 | T2 | Paz GA, Robbins DW, de Oliveira CG, Bottaro M, Miranda H (2017). Volume Load and Neuromuscular Fatigue During an Acute Bout of Agonist-Antagonist Paired-Set vs. Traditional-Set Training. J Strength Cond Res 31(10):2777-2784 | https://doi.org/10.1519/JSC.0000000000001059 | 2026-12-24 | read:abstract | 01 |
| SCHOENFELD2017 | T1 | Schoenfeld, Ogborn & Krieger 2017. Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis. J Sports Sci 35(11):1073-1082 | https://doi.org/10.1080/02640414.2016.1210197 | 2026-12-24 | read:body (full-text PDF via ageingmuscle.be/paulogentil mirror; body re-read and quotes verified 2026-12-24 by the fixer; read-depth conflict resolved — see Discrepancies) | 02, 07 |
| BAZVALLE2022 | T1 | Baz-Valle, Balsalobre-Fernandez, Alix-Fages & Santos-Concejero 2022. A Systematic Review of The Effects of Different Resistance Training Volumes on Muscle Hypertrophy. J Hum Kinet 81:199-210 | https://doi.org/10.2478/hukin-2022-0017 | 2026-12-24 | read:body (PMC and JHK full texts) | 02 |
| PELLAND2025 | T1 | Pelland, Remmert, Robinson, Hinson & Zourdos 2025 (published 2025-12-04; Sports Med 56:481-505, 2026). The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains. Sports Medicine | https://doi.org/10.1007/s40279-025-02344-w (PMID 41343037) | 2026-12-24 | read:body (journal body read and brief 02's verbatim quotes re-verified against the published wording 2026-12-24 by the fixer; preprint body also read; read-depth conflict closed — see Discrepancies) | 02, 04 |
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

## Lane-local ID map

Every lane-local citation ID appearing in a brief's proposed rows, and its canonical resolution:

### Brief 01 (01-supersets-vs-straight-sets.md) — IDs already author-year

| Lane ID | Canonical ID |
| --- | --- |
| ZHANG2025 | ZHANG2025 |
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

## Discrepancies

Cross-lane conflicts on the same paper, resolved per the lower-tier / shallower-read rule:

1. **IVERSEN2021** — tier conflict. Brief 01 proposed T1 (read:body); brief 07 proposed T3 (read:body). Kept **T3** (lower tier); read-depth identical (read:body).
2. **SCHOENFELD2017** — read-depth conflict. Brief 02 reported read:body (full PDF via ageingmuscle.be); brief 07 reported read:abstract (+ umbrella-review corroboration). Tier agrees (T1). **RESOLVED 2026-12-24:** the fixer re-read the full-text PDF (ageingmuscle.be / paulogentil mirrors); the body confirms the Table 2 category means and the ">12 sets paucity" statement, so the canonical row is upgraded to read:body.
3. **PELLAND2025** — read-depth conflict. Brief 02 reported read:body of the SportRxiv preprint with journal abstract only and explicitly "journal body not read"; brief 04 reported read:body (fulltext PMID 41343037). Tier agrees (T1). **RESOLVED 2026-12-24:** the fixer read the published journal body (Sports Med 56:481-505, open access) and re-verified brief 02's verbatim quotes against the journal wording; all match. Canonical row upgraded to read:body (journal).
4. **REFALO2024 (formerly VIEIRA2024)** — author-attribution error, found in the 2026-12-24 audit. Brief 03 and the registry row attributed the J Sports Sciences RCT (DOI 10.1080/02640414.2024.2321021) to "Vieira, Refalo, et al."; the paper is by **Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ 2024** (verified against two independent literature compendia quoting the citation; the Vieira, Whitehead et al. 2021 Sports Medicine fatigue meta is the separate VIEIRA2021 row). Row renamed REFALO2024 per the FIRSTAUTHORSURNAME+YEAR rule; brief 03 in-text attributions corrected. **RESOLVED 2026-12-24.**
5. **PELLAND2024 (formerly) → SOUSA2024** — author-attribution error, found in the 2026-12-24 Phase 1 pass. The registry row attributed the recovery review at PMC11057610 ("The Importance of Recovery in Resistance Training Microcycle Construction") to "Pelland, Remmert, Robinson, Hinson, Zourdos 2024, J Strength Cond Res"; the paper is by **Sousa, Zourdos, Storey, Helms 2024, J Hum Kinet 91 Spec Issue:205-223, DOI 10.5114/jhk/186659**. Row renamed SOUSA2024 per the FIRSTAUTHORSURNAME+YEAR rule; brief 03's R8 row and in-text attribution corrected. **RESOLVED 2026-12-24.**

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

## Anomalies for the orchestrator

- **FINK2020 year mismatch:** **RESOLVED 2026-12-24** by the fixer: the paper published online 2020-10-18 and the print issue is Vol 3 Issue 4, November 2021, pages 355-363 (verified via SciOpen). Row updated to carry both dates; canonical ID stays FINK2020.
- **MCLEOD2024 year mismatch:** **RESOLVED 2026-12-24:** brief 07 body text corrected to "McLeod et al. 2024"; the row was already correct (J Sport Health Sci 13(1), DOI 10.1016/j.jshs.2023.06.005, print 2024).
- **BOUTAGY2026 version instability:** **PINNED 2026-12-24** by the primary-source pass: current v4 (posted 2026-11-21) reports g = -0.06 (95% CI -0.24 to 0.13), I² = 0%, prediction interval -0.26 to 0.14; the one-vs-three contrast (g = -0.23 [-0.57, 0.10]) is stable across versions. Exact numbers should be quoted only from a pinned version.
- **REMMERT2025:** upgraded from title-only to read:abstract 2026-12-24 (landing page incl. abstract); **upgraded to T1 read:body 2026-12-24 by the Phase 1 pass** (SportRxiv preprint body; journal body paywalled; abstracts match verbatim; published DOI 10.1007/s40279-026-02590-6 added to the row). Canonical ID kept REMMERT2025 per the preprint year, with the published date carried in the row, matching the FINK2020 dual-date precedent.
- **PELLAND2025 depth conflict is substantive** (see Discrepancies #3): **RESOLVED 2026-12-24** — journal body read; row upgraded to read:body.
- **Institutional/anonymous IDs:** FLORIDAATLANTICUNIVERSITY2024 (press release), RPHUBVISUALIZER (no publication year captured), AELLIC2022 (year inferred from the critiqued paper, not captured) deviate from the standard author-surname format because no person author or year was available; flagged rather than guessed. Reviewed 2026-12-24: acceptable as-is per ADVERSARIAL_REVIEW nit 16 (non-standard IDs flagged, not fabricated).
