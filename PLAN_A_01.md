# PLAN_A_01 — Standalone Pre-MFX Guitar TAB Station (Core-Tech & Hardware)

> **Trạng thái:** Bản thảo Kiến trúc & Lộ trình Chuẩn hóa (Pre-Coding Blueprint)  
> **Mục tiêu cốt lõi:** Xây dựng Core-Technology xử lý tín hiệu sạch **Pre-MFX** (trước Multi-Effects) tích hợp trên **hardware nhỏ gọn có màn hình cảm ứng 7–8 inch**, tự động chuyển đổi tiếng đàn thành **TAB có thế tay hợp lý theo Scale & Improvisation** và hiển thị trực tiếp ngay trên thiết bị với chi phí tối ưu (price/performance).

---

## 1. Tóm tắt Nghiên cứu Thị trường & Lợi thế Cạnh tranh

### 1.1. Bức tranh đối thủ hiện tại
| Nhóm sản phẩm | Đại diện tiêu biểu | Giá bán | Điểm yếu / Khoảng trống |
| :--- | :--- | :--- | :--- |
| **Cloud AI Audio-to-TAB** | Guitar2Tabs (Klangio), Songscription, Note2Tabs, Songsterr AI | \$6 – \$30/tháng (SaaS) | Xử lý audio đã dính effect/mix (dễ nhiễu); bắt buộc upload cloud; giới hạn 20–30s bản free; phụ thuộc internet. |
| **Software Local Audio-to-MIDI** | NeuralNote (Apache-2.0 / weights CC BY-NC), Basic Pitch, Jam Origin MIDI Guitar 3 (\$149.95) | \$0 – \$150 | Chỉ xuất MIDI, **không có TAB/thế tay**; chạy trên PC/DAW, không phải thiết bị độc lập trên pedalboard. |
| **Hardware Guitar-to-MIDI** | Roland GM-800 + GK-5 (~\$1,000+), Boss SY-1000, Fishman TriplePlay (~\$155–\$470) | \$155 – \$1,150+ | Đòi hỏi gắn **hex pickup đắt tiền**; mục đích đánh synth, **không hiển thị TAB**. |
| **MFX Màn hình lớn** | HeadRush Prime (7"), Quad Cortex (7"), Fender Tone Master Pro (7"), Helix Stadium (8") | \$1,200 – \$2,200 | Màn hình chỉ dùng để chỉnh amp/FX và setlist; **không có tính năng xuất TAB**. |

### 1.2. Khe hở thị trường (Market Gap)
**Chưa có bất kỳ thiết bị phần cứng mainstream nào** đặt ở vị trí **Pre-MFX** để lấy tín hiệu Clean DI và hiển thị live/near-live TAB trực tiếp trên màn hình 7–10 inch.
- **Moat (Lợi thế độc tôn):**
  1. **Vật lý thắng AI nặng:** Lấy tín hiệu sạch trước MFX (tránh distortion, reverb, delay) giúp độ chính xác onset/pitch vượt trội mà không cần GPU đắt tiền.
  2. **Zero Divided-Pickup Tax:** Dùng jack 6.35mm (1/4") thông thường, tương thích mọi cây đàn.
  3. **Local-First & Zero SaaS:** Sở hữu 1 lần, không thu phí tháng, bảo mật tuyệt đối cho nhạc công sáng tác.
  4. **Scale-Aware + Improvisation Fingering:** Không chỉ ra nốt đúng, mà ra **thế tay đúng ngữ cảnh chơi**.

---

## 2. Kiến trúc Core-Technology & Phần cứng Tối ưu (Price/Performance)

### 2.1. Sơ đồ khối Hardware (Pre-MFX Edge Station)
```text
[Guitar / Bass (1/4" Jack)]
          │
          ▼
[1MΩ Hi-Z JFET Buffer (TI OPA1656)]
          │
          ├─────────────────────────────────────────► [1/4" Analog Thru Out] ──► [MFX / Amp]
          │  (0 ms latency, 100% analog,                                          (Giữ nguyên tone &
          │   Ground-lift / 1:1 Iso Transformer)                                   độ nhạy tay đàn)
          ▼
[Anti-Alias LPF] ──► [24-bit / 48kHz I2S ADC (TI PCM1808)]
                              │
                              ▼
[ARM64 SoC: Radxa Rock 5C (RK3588S2) hoặc Rock 4D (RK3576)]
  ├─ Capture Daemon (Rust): SPSC Ring Buffer -> PCM Chunks -> FLAC nền (0 drop, crash-safe)
  ├─ Inference Engine (LiteRT / ONNX Runtime + XNNPACK): Note Events (CQT + CNN)
  ├─ Scale & Key Estimator: Tự nhận diện hoặc theo Scale người dùng chọn
  ├─ Fingering Solver (Rust): Scale-Aware Beam Search / Minimax Viterbi -> N-best TAB
  └─ On-Device UI (Tauri 2 + alphaTab Kiosk): Hiển thị & sửa nhanh trên màn hình 7–8" cảm ứng
```

### 2.2. Lựa chọn Phần cứng & Ước tính BOM (Bill of Materials)
*Mục tiêu: Hiệu năng mạnh trên ARM64, không cần GPU rời, giá thành đủ tốt để bán lẻ cạnh tranh (mục tiêu \$249–\$349).*

| Thành phần | Lựa chọn tối ưu | Chi phí Prototype (1–5 cái) | Chi phí Small-Batch (100–500 cái) | Ghi chú kỹ thuật |
| :--- | :--- | :---: | :---: | :--- |
| **Compute (ARM64 SoC)** | **Radxa Rock 5C** (RK3588S2: 4×A76 + 4×A55, 6 TOPS NPU) hoặc **Rock 4D** (RK3576) | \$45 – \$55 | \$35 – \$55 | Rẻ hơn Raspberry Pi 5 (\$110–\$175) tới \$50–\$80/máy; chạy mượt `ort`/LiteRT trên 4×A76. |
| **Màn hình cảm ứng** | **7"–8" IPS (1024×600 hoặc 1280×800)** | \$30 – \$45 | \$15 – \$25 | Kích thước 7–8" vừa pedalboard, tiết kiệm \$25–\$40 so với 10.1". |
| **Audio Front-End** | **OPA1656** Hi-Z Buffer + **PCM1808** 24-bit I2S ADC + Iso Xformer | \$15 – \$30 | \$6 – \$12 | Tích hợp chung 1 Carrier PCB gọn nhẹ thay vì mua HAT đắt tiền. |
| **Nguồn & Vỏ máy** | Nguồn 9V–12V (chuẩn pedalboard) + LDO lọc nhiễu + Vỏ nhôm gấp | \$37 – \$60 | \$20 – \$33 | Nhôm gấp tiết kiệm 2–3× so với CNC nguyên khối. |
| **TỔNG BOM** | — | **\$130 – \$190** | **\$76 – \$125** | **Hiệu suất/giá thành tối ưu cho thương mại hóa.** |

---

## 3. Thiết kế Thuật toán Cốt lõi (DSP & Fingering Solver)

Nghiên cứu 2023–2026 (TART, Noise2Fret, GOAT, Basic-Pitch-LiteRT) cho thấy: không nên chạy các model Transformer/Diffusion quá nặng trên CPU ARM64. Thay vào đó, **tách rời Acoustic Tracking (nhẹ) khỏi Fingering Assignment (deterministic)**:

### 3.1. Tầng 1: Clean-DI Acoustic Tracking (Edge-Optimized)
- **Model:** Kiến trúc **Basic-Pitch-class CNN** (nhúng tầng CQT vào thẳng graph `.tflite`/`.onnx`, dung lượng ~0.84 MB FP32).
- **Hiệu năng tham chiếu:** Chạy trên 4 nhân Cortex-A76 với **XNNPACK (NEON)** mất khoảng **~24 ms** cho cửa sổ 2 giây (đủ sức chạy gần thời gian thực hoặc xuất Draft TAB chỉ trong vài giây).
- **Precision:** Dùng **FP32/FP16** cho đầu ra (onset, pitch bend) để không bị suy giảm độ nhạy khi lượng tử hóa INT8.
- **Bổ trợ:** Dùng **pYIN** hoặc **CREPE-tiny** cho các đoạn lead đơn âm / bass để bắt chính xác bend và vibrato.

### 3.2. Tầng 2: Scale & Key Context Estimator
- **Chế độ thủ công (Nhanh):** Người chơi chạm chọn Scale/Key ngay trên màn hình 7–8" (ví dụ: *A Minor Pentatonic*, *E Minor*, *C Major*).
- **Chế độ tự động (Auto-detect):** Cửa sổ trượt 8–16 nốt gần nhất so khớp với thư viện scale phổ biến để suy ra Top-2 Scale ứng viên.

### 3.3. Tầng 3: Scale-Aware + Improvisation Fingering Solver
Giải quyết triệt để bài toán *"cùng 1 nốt A: dây 5 phím 0 vs dây 6 phím 5"*:
- **Thuật toán:** **Beam Search ($K \approx 32\text{–}50$) / Minimax Viterbi** trên trạng thái bàn tay:
  $$S_t = (\text{chord\_assignment}, \text{hand\_anchor\_fret}, \text{active\_box}, \text{barre\_flag})$$
- **Hàm chi phí 4 thành phần:**
  1. **Scale-Box Affinity (In-Scale):** Nếu nốt nằm trong Scale đang chọn, ưu tiên tuyệt đối các thế bấm nằm gọn trong `active_box` (ví dụ: đang ở box 5–8 thì chọn **dây 6 phím 5** cho nốt A).
  2. **Improvise Fallback (Out-of-Scale):** Khi gặp nốt ngoài scale (chromatic, passing note, outside solo), tắt ưu tiên Box và chuyển sang **Hand-Anchor + Ergonomic Cost** (tìm phím gần `hand_anchor_fret` nhất trong tầm với 4–5 phím, hạn chế nhảy dây).
  3. **Open-String Context:** Không mặc định ưu tiên dây buông; chỉ ưu tiên khi đang chơi hợp âm mở (phím 0–3) hoặc nốt ngân dài (pedal tone).
  4. **N-best Alternatives:** Xuất ra **Top 2–3 phương án thế tay** cho mỗi câu nhạc để người dùng chạm đổi trực tiếp trên màn hình 7–8".

---

## 4. Lộ trình Thực thi 4 Giai đoạn ("Biết làm gì trước")

Tuyệt đối **không làm phần cứng/PCB hay UI trước khi lõi thuật toán qua Gate**.

| Giai đoạn | Mục tiêu & Công việc chính | Tiêu chuẩn qua Gate (Go/No-Go) |
| :--- | :--- | :--- |
| **Phase 0: Clean-DI Benchmark (PC - Python)** | Cắm đàn trực tiếp qua Hi-Z interface thu bộ dữ liệu chuẩn (Scale runs, Chords, Improvisation). Chạy benchmark `Basic Pitch` + `pYIN`. | • Monophonic Note F1 ≥ 0.90<br>• Polyphonic Note F1 ≥ 0.80 (`mir_eval`: ±50ms, ±50 cents) |
| **Phase 1: Scale-Aware Solver (PC - Python)** | Code độc lập Fingering Solver (Scale Box + Out-of-scale fallback + N-best). Test trên 50+ câu nhạc thật. | • Tỷ lệ user phải sửa tay ≤ 8–10 / 100 nốt<br>• Giữ đúng Box ≥ 85% với câu scale |
| **Phase 2: Edge Core Porting (Rust + ARM64)** | Port toàn bộ sang **Rust + LiteRT/ONNX Runtime (XNNPACK)**. Xây Capture crash-safe (SPSC Ring -> PCM -> FLAC) + SQLite WAL. Test trên Radxa Rock 5C / Pi 5. | • Output khớp 100% bản Python<br>• 0 drop frame khi stress test CPU<br>• Draft TAB ≤ 5–15s |
| **Phase 3: Hardware & Kiosk UI (7–8" Touch)** | Làm Carrier PCB (OPA1656 + PCM1808), gắn màn hình 7–8" chạy **Tauri 2 + alphaTab** (chạm đổi N-best, loop, slow-down bằng **Signalsmith Stretch** MIT). | • 0 ms trễ qua MFX Thru<br>• Độ dễ đọc TAB (user test) ≥ 3.8/5 |

---

## 5. Bước tiếp theo ngay lập tức (Actionable Next Step)
1. **Chưa đụng vào phần cứng hay UI.**
2. Bắt đầu **Phase 0**: Thiết lập thư mục `research/` bằng Python, thu 15–30 phút audio Clean DI từ cây đàn của bạn (chia rõ: Scale, Hợp âm, Improvise) và chạy benchmark đầu tiên để lấy con số F1 thực tế.
