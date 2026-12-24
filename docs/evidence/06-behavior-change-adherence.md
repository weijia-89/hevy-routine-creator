# Behavior change: which interventions move gym adherence, and by how much?

## Load-bearing claim

Self-monitoring, if-then planning, and reminders each raise gym-session adherence by small
absolute amounts (a few percentage points up to roughly 10-15 points on a weak baseline,
relative gains of 9-27 percent in the largest gym field trial), the gains shrink or vanish
after the intervention ends, and autonomy support is the best-evidenced lever for keeping
people over months even though its causal effect is not quantified in percentage points.
Tag: [consensus for direction of all three, mixed for magnitude, contested for
self-monitoring as the single strongest lever].

ROADMAP tag check: confirms the ROADMAP's provisional tag on direction and magnitude, but
overturns the ROADMAP's self-monitoring-first provisional lever tag toward the
planning-plus-reminders package, per the contested block below.

## Pre-registration

- Predicted answer (stated before retrieval): self-monitoring would be best supported,
  with small effect sizes; implementation intentions would be small-to-moderate and
  conditional on existing motivation; autonomy support would have the strongest long-term
  correlation but the weakest causal adherence evidence. Confidence: ~70 percent.
- What would change my mind: a gym-specific randomized trial showing self-monitoring alone
  (no goals, reminders, or incentives) moves session attendance by more than ~5 percentage
  points over 3+ months; or a meta-analysis of autonomy-supportive RCTs reporting a
  causal adherence effect in absolute terms larger than the planning/reminders effects.
- Both outcomes remain open as of this retrieval; neither was found.

Definitions used throughout:

- Adherence: showing up and completing planned sessions, measured as attendance,
  completion rate, or minutes per week.
- Self-monitoring: the person records and reviews their own behavior (logged sessions,
  streaks, charts).
- Implementation intention: an if-then plan that names when and where the action happens
  ("after X, I train").
- Autonomy support: taking the person's perspective, offering choice and rationale, and
  minimizing controlling pressure (no "should", no guilt).
- Self-determination theory (SDT): motivation theory that separates autonomous motivation
  (chosen, valued) from controlled motivation (pressured, guilt-driven) and predicts only
  autonomous motivation lasts.

## Baseline: how much adherence there is to move

- About half of people who start an exercise program stop within 6 months. This figure
  comes from older reviews and is widely repeated; modern supervised RCT populations do
  better. [T2-verified, read:abstract, stale:1994] (ROBISON1994 / BC-15, Robison and
  Rogers 1994; quote verified verbatim in the 2026-12-24 primary-source pass; corroborated
  read:body in a 2011 review)
- Exercise RCT attrition runs 25-50 percent; completers average 66 percent adherence to prescribed sessions (14 trials, N=783). [T1-verified, read:body] (LINKE2011 / BC-14; both figures as reported in that review.)
- Supervised training dropout 13.2 percent vs 20.8 percent unsupervised across 209 RCTs; supervision is itself an adherence intervention. [T2-verified, read:abstract] (VANCAMPFORT2024; magnitudes are abstract-verbatim from knee or hip osteoarthritis trials, mean age 64, so treat as direction evidence, not a gym-population magnitude.)
- Gym-specific RCT (2025, n=79 trained adults, 10 weeks): in-person coaching 88.2 percent
  session adherence, app-guided 81.2 percent, self-guided PDF 52.2 percent. [T2-verified,
  read:body]

Framing note (repo anti-goal): non-adherence above is reported as a property of the plan
and its fit (no supervision, no cues, no feedback), not of the person. The engine treats a
missed session as a scheduling signal, never a character verdict.

## Findings

### 1. Self-monitoring

- Meta-regression of 122 evaluations (N=44,747), pooled effect d=0.31 [0.26, 0.36] for
  physical activity and healthy-eating interventions. Self-monitoring explained the most
  between-study heterogeneity (13 percent). Interventions combining self-monitoring with
  at least one other control-theory technique (goal setting, feedback) scored d=0.42 vs
  0.26 for the rest. [T1-verified, read:body; two independent retrievals of the abstract
  and full-text copy]
- mHealth meta-regression, 50 RCTs (N=5,997): overall effect Hedges g=0.29 [0.20, 0.37],
  g=0.22 after publication-bias correction. Interventions with neither behavioral goals
  nor self-monitoring had g=0.01; adding self-monitoring alone raised the effect by
  Delta g=0.17 [0.01, 0.34]; goals plus self-monitoring Delta g=0.36. [T1-verified,
  read:body]
- Step-count monitoring meta-analysis, 57 RCTs (N=16,355): +1,126 steps/day at 4 months,
  +1,050 at 6 months, +464 at 1 year, +121 at 2 years (not significant), +434 at 3-4
  years. The effect fades to roughly 40 percent of its short-term size by 1 year.
  [T1-verified, read:body]
- IT-based self-monitoring meta-analysis, 42 studies: main pooled effects are a moderate
  time-based activity effect (g = -0.63, 95% CI -0.81 to -0.46) and a small step-based
  effect (g = -0.34, 95% CI -0.55 to -0.13), with high heterogeneity and publication-bias
  signals; the larger figures sometimes quoted (time-based 0.70, step-based 0.57) are
  subgroup analyses (moderate-PA-only; one outlier study removed), not the main pooled
  estimates. [T2-verified, read:body]
- Absolute-term reading: d=0.31 on a ~50 percent baseline activity outcome converts to
  roughly 10-12 percentage points of behavior uptake [inferred:SMD-to-proportion
  conversion]; the gym-specific trials below put concrete percentage points on it.
- The gym evidence: in the megastudy below, planning, reminders, and microincentives
  added 0.14 visits/week (+9 percent relative) on a 1.48 visits/week baseline. No
  standalone self-monitoring arm was tested, so the attribution to self-monitoring alone
  in gym settings is [unknown]; how the package's components map onto self-monitoring
  surfaces is also untested.

### 2. Implementation intentions

- Meta-analysis of 26 studies: SMD 0.31 [0.11, 0.51] at post-intervention, 0.24
  [0.13, 0.35] at follow-up, on physical activity. Effects did not decay with follow-up
  length; larger in student and clinical samples and when barrier management was
  included. [T2-verified, read:body via open-access full-text copy; two independent
  retrievals]
- Newer meta-analysis of 642 tests (Sheeran, Listroma and Gollwitzer, 2025): physical
  activity effect d=0.14 across 64 tests, lower than other outcomes (d 0.27-0.66 overall).
  When participants had strong exercise intentions, d=0.31 [0.19, 0.44]; with weak
  intentions, d ~ 0. The authors attribute the weak physical activity effect to samples
  recruited without motivation to exercise. [T1-verified, read:body]
- Classic single RCT (N=248 students, 2 weeks): 91 percent of the if-then plan group
  exercised at least once in the final week vs 38 percent control and 35 percent
  motivation-only, a +53 percentage point gap. This is the most-cited number in the
  field and the largest outlier against the meta-analytic d of 0.14-0.31. [T2-verified,
  read:body; three independent retrievals]
- Absolute-term reading: SMD 0.31 near a 50 percent baseline is roughly +10-12
  percentage points [inferred:SMD-to-proportion conversion]; the meta-analytic d=0.14 for
  physical activity is roughly +5 points [inferred: same conversion]. The honest range
  is "about 5 to 10 points when the person already intends to train, near zero when they
  do not".

### 3. Autonomy support

- Meta-analysis of coach autonomy support (131 samples, N=38,844): autonomy support
  correlates with autonomous motivation rho=0.39, need satisfaction, and well-being; the
  review measured motivation and well-being, not session attendance. [T2-verified,
  read:abstract]
- SDT systematic review (66 studies): intrinsic motivation is the best predictor of
  long-term exercise adherence; identified regulation predicts short-term adoption.
  Mostly cross-sectional designs. [T2-verified, read:body]
- SDT mega-review (2023): autonomous motivation correlates with physical activity at
  r=0.27-0.38; controlled motivation correlates near zero or negative. [T2-verified,
  read:body (partial)]
- The one large RCT with autonomy support as the manipulated variable: 1-year
  autonomy-supportive program vs generic health education in overweight, sedentary
  women (258 randomized, 221 in the valid initial sample per the 2011 report). At
  12 months: 300 vs 162 minutes/week of moderate-plus-vigorous exercise (+138 min/week,
  both P<0.001); at 24 months: 272 vs 179 min/week, still significant (P=0.009). Session
  attendance for the intervention arm averaged ~87 percent [inferred:reported in the
  trial report; number taken from trial materials, not independently re-derived]. The
  population is overweight women in a weight-management context; the exercise outcome is
  reported here without the trial's body-composition outcomes, which stay outside this
  repo's scope. [T1-verified, read:body of both trial papers]
- Absolute-term reading: +138 min/week at 1 year and +93 min/week at 2 years. In
  adherence terms, autonomy support is the only lever here with evidence the effect
  survives a full year after people stop being pushed. No study reports its causal effect
  as percentage points of session attendance; that quantity is [unknown].

## Contested: which lever is strongest

- Position A (ROADMAP's provisional tag): self-monitoring is the best-supported
  adherence tool. Evidence: two meta-regressions put self-monitoring among the few
  techniques that lift intervention effects (Delta g=0.17-0.31, d=0.42 when combined
  with other control-theory techniques).
- Position B: in the only trial set with objective gym-attendance outcomes at scale,
  the winning package is planning prompts plus reminders plus small incentives
  (+9 to +27 percent relative attendance during the intervention); every one of the
  24 significant conditions included that package. Caveat: all 53 intervention
  conditions received the planning prompts and reminders, and most received
  microincentives (no alone-arms were tested), so the megastudy
  shows the package works as a unit; which component drives the effect is untested.
  Classic self-monitoring meta effects are comparable in size but measured on
  self-reported activity, not gym check-ins, and step-count gains fade to near zero by
  2 years.
- Weighting: Position B rests on objective attendance in the exact target setting
  (61,293 gym members) and is weighted heavier for gym-specific engine decisions.
  Position A rests on broader behavior-change literature with self-reported outcomes.
- Engine decision-rule for the conflict: build self-monitoring surfaces first because
  Hevy logs make them nearly free, then add planning prompts and reminders on top, which
  the megastudy says is the component that actually moves gym attendance.

## Supporting gym-specific trials

- Megastudy (Nature, 2021): 61,293 gym members, 53 four-week digital programs plus a
  placebo arm (54 conditions). Placebo
  baseline 1.48 visits/week. Planning + reminders + microincentives: b=0.14 extra
  visits/week (+9 percent, P=0.006). All 24 significant treatments ranged from +0.14 to
  +0.40 visits/week (+9 to +27 percent). Top performer: a small bonus for returning to
  the gym after a missed workout (+0.40 visits/week, +27 percent). Effects measured
  during the 4-week intervention. [T1-verified, read:body]
- Field experiment (n=2,463 gym members): weekly email reminders raised weekly exercise
  frequency 13 percent (19 percent for class-goers, 11 percent for free training),
  persisted through a 3-month post-treatment period, and had no effect on membership
  renewal. [T2-verified, read:body]

## Engine decision-rule for the roadmap

1. Ship self-monitoring surfaces first (streaks, completion rate, volume charts from
   Hevy data). Cost is near zero because the logs already exist. Expected effect: small,
   the difference between d=0.01 and d=0.29 in app-delivered interventions.
2. Add cue-anchored planning and reminders as the second surface. This is the only
   package with a replicated objective gym-attendance effect (+9 to +27 percent relative,
   roughly a few percentage points of weekly visit probability). The megastudy tested
   the package as a unit; which component drives the effect is untested.
3. Use the megastudy's top performer as the design template for streak forgiveness: the
   single biggest attendance lever tested was a bonus for returning after a missed
   workout. A forgiveness nudge ("next session is the one that counts") is the
   no-shame version of that finding.
4. Write all copy in autonomy-supportive form (choice, rationale, no "should"). This is
   the least costly constraint and the only lever with evidence of persistence at
   1-2 years.
5. State expected effects honestly: a few percentage points of adherence per surface,
   stacking maybe 10-15 points against a baseline that older reviews estimated at half
   of starters quitting within 6 months; modern supervised populations do better. No
   transformation claims in the UI.
6. Expect effects to fade. Reminders worked only while sent (3-month persistence in one
   trial); step-count effects dropped 60 percent by 1 year. The engine should keep
   prompting, not assume habits become self-sustaining.

## Falsifier

- If a gym-setting RCT with objective check-in data shows self-monitoring alone moving
  weekly attendance by more than 5 percentage points for 3+ months without goals,
  reminders, or incentives, Position A wins outright and the megastudy weighting above
  is wrong.
- If a trial shows implementation-intention prompts raise adherence equally for people
  with weak exercise intentions (d>0.15, CI excluding 0), the "planning only helps the
  already-motivated" gate on the reminder surface should be removed.
- If a meta-analysis of autonomy-supportive RCTs reports a causal session-attendance
  effect smaller than the planning/reminders effects in absolute terms, the Phase 3
  priority order inverts (reminders and planning first, autonomy copy last).
- If a replication of the megastudy finds no significant condition among the 53 treatment
  programs
  (0 of 53), the
  planning/reminders package loses its evidence base and only self-monitoring plus
  schedule-fit presets remain.

## Citation evidence table (verbatim snippets, 3 weakest citations)

- Dishman 1994 (read:abstract only, secondhand through search results): "Approximately
  50% of individuals who start an aerobic exercise programme will stop within the first
  6 months, even though it is well known that to obtain the health benefits associated
  with physical activity, participation must be maintained."
- Mossman 2022 (read:abstract only; correlational, no attendance outcome): "Consistent
  with SDT, meta-analyzed correlations were strongest for autonomous forms of athlete
  motivation (ρ = .39) and weaker for controlled forms of motivation (introjected
  regulation ρ = .16, external regulation ρ = −.01)".
- HICSS 2019 IT-based self-monitoring meta (read:body; conference paper, self-reported
  publication-bias warning in its own text): "Overall, a small effect size is found for
  body weight, BMI, waist circumferences, and step-based physical activity. The effect
  estimates on time-based physical activity are moderate. However, the effects on
  physical activity show variability and potential publication bias."

## RETRIEVAL-ORDER log

1. WebSearch: self-monitoring physical activity adherence meta-analysis effect size
   behavior change. Retrieved: Michie 2009 (pubmed + DOI), Eckerstorfer 2018 (PMC),
   HICSS 2019 (DOI), Chaudhry 2020 (PMC). All pages saved and grepped for numbers.
2. WebSearch: implementation intentions physical activity meta-analysis
   Belanger-Gravel effect size. Retrieved: Belanger-Gravel 2013 (tandfonline +
   academia.edu full text), Sheeran, Listroma and Gollwitzer 2025 (Konstanz repository
   full text), Ovid abstract of a 2025 BJHP commentary.
3. WebSearch: autonomy support exercise adherence meta-analysis self-determination
   theory. Retrieved: Mossman 2022 (tandfonline abstract), Ryan 2023 meta (SDT site
   PDF), Teixeira 2012 (PMC full text), Frontiers 2018 review.
4. WebSearch: Silva 2011 autonomy support RCT proportions. Retrieved: Silva 2011 MSSE
   PDF, Silva 2010 JBM PDF. Grepped for the 300 vs 162 min/week result at line level.
5. WebSearch: Milne Orbell Sheeran 2002 percentages. Retrieved: pubmed abstract,
   Konstanz-hosted Sheeran chapter PDF (91 vs 38 vs 35 percent quote verified), book
   chapter summary.
6. WebSearch: exercise dropout percentage six months. Retrieved: Dishman 1994 (pubmed
   abstract only), Linke 2011 (PMC full text), osteoarthritis dropout meta (abstract),
   depression dropout meta (DOI abstract).
7. WebSearch: large randomized trial gym attendance reminders planning adherence.
   Retrieved: Milkman 2021 megastudy (PMC full text, effect sizes grepped), Habla and
   Muller 2021 (Springer full text, authors verified), Gavanda 2025 RCT (PMC full text,
   adherence rates grepped), NIH summary of the megastudy.
8. Verification greps of saved page text for every magnitude quoted above (steps/day
   table, megastudy b coefficients, Silva min/week, adherence percentages). Numbers not
   found in saved text are tagged [inferred] or dropped.

Independent retrievals total: 22 distinct sources across 7 searches, 16 full page
fetches, plus line-level verification greps.

## REFERENCES rows proposed

- BC-01 | T1 | Michie, Abraham, Whittington, McAteer and Gupta 2009. Effective
  techniques in healthy eating and physical activity interventions: a meta-regression.
  Health Psychology 28(6) (exercise outcomes only; diet/weight content outside repo scope)
  | https://doi.org/10.1037/a0016136 | 2026-12-24 | read:body
- BC-02 | T1 | Eckerstorfer, Tanzer, Vogrincic-Haselbacher, Kedia, Brohmer, Dinslaken
  and Corcoran 2018. Key elements of mHealth interventions to successfully increase
  physical activity: meta-regression. JMIR mHealth uHealth | https://doi.org/10.2196/10076
  | 2026-12-24 | read:body
- BC-03 | T1 | Chaudhry, Wahlich, Fortescue, Cook, Knightly and Harris 2020. The effects
  of step-count monitoring interventions on physical activity: systematic review and
  meta-analysis. Int J Behav Nutr Phys Act 17:129 | https://doi.org/10.1186/s12966-020-01020-8
  | 2026-12-24 | read:body
- BC-04 | T2 | Jiang J, Cameron AF 2019. IT-Based Self-Monitoring Interventions to Promote
  Physical Activity and Weight Loss: A Meta-Analysis of Change-from-Baseline Effects.
  HICSS-52 proceedings, 3878-3887 (exercise outcomes only; diet/weight content outside
  repo scope)
  | https://doi.org/10.24251/hicss.2019.470 | 2026-12-24 | read:body (authors captured by
  the fixer 2026-12-24; canonical ID JIANG2019)
- BC-05 | T2 | Belanger-Gravel, Godin and Amireault 2013. A meta-analytic review of the
  effect of implementation intentions on physical activity. Health Psychology Review
  7(1):23-54 | https://doi.org/10.1080/17437199.2011.560095 | 2026-12-24 | read:body
- BC-06 | T1 | Sheeran, Listroma and Gollwitzer 2025. The when and how of planning:
  meta-analysis of the scope and components of implementation intentions in 642 tests.
  European Review of Social Psychology 36(1):162-194
  | https://doi.org/10.1080/10463283.2024.2334563 | 2026-12-24 | read:body
- BC-07 | T2 | Milne, Orbell and Sheeran 2002. Combining motivational and volitional
  interventions to promote exercise participation. Br J Health Psychol 7(2)
  | https://doi.org/10.1348/135910702169420 | 2026-12-24 | read:body
- BC-08 | T1 | Silva, Markland, Carraca, Vieira, Coutinho, Minderico, Matos, Sardinha
  and Teixeira 2011. Exercise autonomous motivation predicts 3-yr weight loss in women.
  Med Sci Sports Exerc 43(4):728-737 (exercise outcomes only; diet/weight content outside
  repo scope)
  | https://selfdeterminationtheory.org/SDT/documents/2011_SilvaEtAl_MSSE.pdf
  | 2026-12-24 | read:body
- BC-09 | T2 | Teixeira, Carraca, Markland, Silva and Ryan 2012. Exercise, physical
  activity, and self-determination theory: a systematic review. Int J Behav Nutr Phys
  Act 9:78 | https://pmc.ncbi.nlm.nih.gov/articles/PMC3441783/ | 2026-12-24 | read:body
- BC-10 | T2 | Mossman, Slemp, Lewis, Colla and O'Halloran 2022. Autonomy support in
  sport and exercise settings: a systematic review and meta-analysis. Int Rev Sport
  Exerc Psychol 17(1) | https://doi.org/10.1080/1750984X.2022.2031252 | 2026-12-24
  | read:abstract
- BC-11 | T1 | Milkman and colleagues (large multi-author team, senior author
  Duckworth) 2021. Megastudies improve the impact of applied behavioural science. Nature
  | https://doi.org/10.1038/s41586-021-04128-4 | 2026-12-24 | read:body
- BC-12 | T2 | Habla and Muller 2021. Experimental evidence of limited attention at the
  gym. Experimental Economics 24:1156-1184 | https://doi.org/10.1007/s10683-020-09693-5
  | 2026-12-24 | read:body
- BC-13 | T2 | Gavanda, Held, Schrey, Oberwetter, Lazzaro, Pergelt and Geisler 2025.
  Optimizing resistance training outcomes: comparing in-person supervision, online
  coaching, and self-guided approaches. J Strength Cond Res 39(11):1129-1137
  | https://pmc.ncbi.nlm.nih.gov/articles/PMC12529976/ | 2026-12-24 | read:body
- BC-14 | T1 | Linke, Gallo and Norman 2011. Attrition and adherence rates of sustained
  vs intermittent exercise interventions. Ann Behav Med 42(2):197-209
  | https://doi.org/10.1007/s12160-011-9279-8 | 2026-12-24 | read:body
- BC-15 | T2 | Robison JI, Rogers MA 1994. Adherence to exercise programmes:
  recommendations. Sports Med 17(1):39-52 (author attribution corrected from "Dishman"
  in the 2026-12-24 primary-source pass; PMID 8153498 is this paper)
  | https://pubmed.ncbi.nlm.nih.gov/8153498/ | 2026-12-24 | read:abstract
- BC-16 | T2 | Ryan, Duineveld, Di Domenico, Hardin, Bagley and Deci 2023. Meta-analysis
  within self-determination theory. (PDF hosted at selfdeterminationtheory.org)
  | https://selfdeterminationtheory.org/wp-content/uploads/2023/01/2023_RyanDuineveldDiDomenicoEtAl_Meta.pdf
  | 2026-12-24 | read:body (partial; page numbers unverified)
