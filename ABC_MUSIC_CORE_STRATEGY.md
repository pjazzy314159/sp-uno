# A + B + C — Music Core: Three Products, One Core

> Strategic summary of v0.1 dated 8 December 2026. Market figures, prices and timelines are assumptions from the original document and remain unverified.

## 1. Product strategy

Build one music-processing core, develop A+B first, and pursue C after obtaining market signals. Do not combine every workflow into one UI.

| Product | Workflow | Output | Role |
|---|---|---|---|
| A — Live Take | Record the phrase just played (30–60s), transcribe asynchronously | TAB, MIDI, MusicXML | Main product |
| B — Loop Recall | Select 2–16 bars, loop, slow down 0.5–1x without changing pitch, highlight | Practice kit: audio/click/TAB/MIDI | Retention |
| C — Studio Batch | Separate a 3–6 minute song into stems, transcribe each layer | WAV, MIDI, TAB, DAW import | Producers and extension of A |

A is detailed in [A_README_PLAN.md](A_README_PLAN.md). B is expected to add approximately 1–2 weeks once A has a foundation; test time-stretch synchronization at 0.5x/0.75x and cache note events ±2s around segment boundaries. C uses local batch processing to protect unreleased audio; A's pass 3 can reuse stems.

## 2. Music Core and API contract

```mermaid
flowchart TD
  A[Live Take A+B] --> K[Music Core]
  C[Studio Batch C] --> K
  S[Core SDK for manufacturers] --> K
  K --> I[Ingest / capture / queue]
  I --> G[Beat grid / alignment]
  I --> T[Stem separation]
  I --> N[Note events]
  T --> N
  N --> F[Fingering / quantize]
  G --> F
  F --> E[Structured output / export]
  E --> D[Sessions / SQLite / model versions]
```

```text
core.ingest(audio_path | stream)          -> source_id
core.grid(source_id, method)              -> BeatGrid
core.notes(source_id, opts)               -> NoteEvent[]
core.stems(source_id, model)              -> StemSet
core.tab(notes, instrument, tuning, opts) -> TabScore
core.align(source_a, source_b)            -> Alignment
core.export(result, fmt)                  -> path
```

Core has no UI, no hard-coded guitar assumptions, and an external renderer. Use files/queues instead of global state; separate worker; outputs reproducible from audio + config + model version. Support offline and incremental modes; low latency is a future goal. Prototype in Python/ONNX; later port to C++/Rust, x86_64 Windows/Linux/macOS and ARM64, ONNX Runtime/TFLite, without mandatory CUDA. AGPL/commercial dual licensing is an undecided proposal.

| Module | Used by |
|---|---|
| Capture, segmenter, queue, storage | A/B/C |
| Beat grid, quantization, alignment | A/B/C |
| Note extraction, fingering, TAB renderer | A/B; C for structured export |
| Stem separation | C, pass 3 of A |
| Timeline/playback | A/B/C, separate UI per workflow |
| DAW integration | C |

The source estimates ~60% shared core, ~13,000 lines of code, ~700 lines for the solver, 3–4 additional weeks for C level 1, and 8–12 additional weeks for the SDK. These estimates have not been benchmarked.

## 3. C — Three levels of DAW integration

1. Export 24bit WAV, standardized stem names, MIDI/TAB per layer; drag and drop into a DAW. Prioritize this level.
2. Offline VST3 plugin: 2–3 months according to the source, only when >100 paying customers request it.
3. ARA2 timeline integration: 3–6 months according to the source; verify SDK/licensing requirements and partnerships.

Demucs/BS-RoFormer are candidates. No commitment to real-time stem separation; verify guitar/bass stem quality and F1 before/after separation. The proposed differentiator is not plain WAV stems, but structured layers, local processing and editing through MIDI/TAB.

## 4. Market and revenue

Competitors mentioned: Moises (stems/chords/practice), Chordify (chords), AnthemScore (score), RipX/Melodyne (post-production), NeuralNote (MIDI), Guitar Pro (notation), Rocksmith+ (practice). Guitar Pro is considered an export destination and complementary channel. Market gaps and user counts in the source require further research.

| Revenue stream | Proposed price |
|---|---:|
| A+B Pro | €7–9/month or €69/year |
| Studio C | €149 one-time or €19/month |
| Teachers/schools | €15–25/month/seat |
| Kits/accessories | €29–59 |
| Core SDK B2B | €10–30k/contract |

Customers: musicians with 3+ years of experience/bands/churches; teachers; producers/mixers; pedal manufacturers, notation and music education app companies. Channels: YouTube/TikTok demos, Discord, producer communities, teachers, AES/NAMM. Original target €1,500/month = 200 users × €7.5, gross revenue before expenses. Estimated cost €1,000 + development labor, unverified.

## 5. Technology assets and legal considerations

Proposed assets: fingering engine, hexaphonic dataset + evaluation harness, on-device note engine on ARM. Sell SDK after obtaining reference customers and benchmarks; publish methods/dataset at ISMIR/AES/HardwareX.

- [ ] Audit code, weights, dataset, runtime, ffmpeg, time-stretch and renderer licenses; maintain LICENSES.txt; do not use NC assets commercially without permission.
- [ ] Verify VST3/ARA2/AudioUnit and actual distribution requirements; do not assume old licensing information remains valid.
- [ ] Verify code signing/notarization and Windows/macOS costs.
- [ ] Local-first; for cloud sync, determine GDPR requirements, privacy policy, data deletion and access rights.
- [ ] Recording rights, trial participant data, copyrighted music, ToS; do not treat ToS as immunity from legal liability.

## 6. 18-month roadmap from ABC

| Weeks | Phase | Milestone |
|---|---|---|
| 1–2 | 10–20h dataset, hex GT | Evaluation set |
| 3–14 | A: capture, passes, grid, solver, UI/export | F1 0.85, readability 3.8, 5 trial users |
| 15–16 | B: loop, slow-down, highlight, kit, installer | Retention |
| 17–22 | Market trial with 30 users, charge for product | Pricing and 7-day retention |
| 23–30 | C level 1 + A pass 3 | Studio batch |
| 31–46 | Port core to C++/Rust, SDK, benchmark | Cross-platform SDK |
| 47–60 | Partnerships, licensing, publication | Contract or paper/grant |
| 61–72 | VST3 depending on demand | Plugin if sufficient requests |

Source ABC estimates a 1.6x multiplier when working alongside other commitments. Stop criteria: week 4 F1 <0.75 and still below target after two additional weeks of fixes; week 16 <5/30 users return; week 30 <20 paying users, consider pivoting to dataset/licensing. Do not expand into hardware before 50 paying customers, according to the source proposal.

## 7. First-week checklist

- [ ] Day 1: select electric guitar DI or bass, tuning, buy/borrow hex pickup/interface, create repo and README with scope/gates.
- [ ] Days 2–3: make_dataset.py, record 2h of scales/chords/licks/improvisation, manually verify labels.
- [ ] Days 4–5: pYIN + Basic Pitch, measure F1, classify noise/clipping/polyphony/tuning errors.
- [ ] Days 6–7: if F1 ≥0.75, prepare capture; otherwise fix input and record again. No PCB/UI work before baseline.

## 8. Points requiring alignment between the two documents

- A includes the dataset within 12 weeks and B/installer in weeks 10–11; ABC adds the dataset before A and B/installer after A. There is no single agreed schedule; choose one before assigning work to an agent.
- ABC describes B as an early feature but places it after A in the roadmap; an early audio-only loop and later TAB-synchronized loop could be separated, but this is a proposal, not a decision.
- The 30-user trial gate at week 16 does not align with the weeks 17–22 phase; the target of 50 paying customers from 30 trial users requires cohort clarification.
- €10–30k is not equivalent to 10 years of subscriptions from 200 users at €7.5/month (10 years = €180k gross revenue). Do not use the original comparison for decisions.
- VST3 licensing, ARA2 approval, alphaTab GP export, model/weights licenses, competitor figures and commercial feasibility require verification; no external research was conducted for this summary.
- Claims such as 'nobody does this', 'real-time is impossible', significant F1 improvement after stem separation and dataset advantages are hypotheses, not experimental results.

## 9. Proposed decisions, not approved

Electric guitar DI first (or bass if prioritizing lower monophonic risk); A+B as MVP, defer C/SDK/hardware; Tauri + Rust capture + Python worker as candidate stack; English first, Vietnamese as needed. Next step: measure baseline on 2h of labeled data before deciding on further investment.
