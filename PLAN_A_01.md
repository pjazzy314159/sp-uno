# PLAN_A_01 — Tab realtime (async) cho nhạc công
**Version:** 3.3
**Ngày:** 2026-12-14
**Trạng thái:** Draft để review trước khi code
**Phạm vi:** Sản phẩm A (tab hiển thị khi/ngay sau khi chơi) + B (recall lại đoạn vừa chơi). C (tách stem) chỉ nằm ở roadmap, không nằm trong v1.

---

## 0. Changelog

### 0.1 v1 → v2

| # | v1 | v2 | Vì sao |
|---|---|---|---|
| 1 | "Realtime, trễ 100–250ms" | **Async: segment đóng → xử lý → hiện sau vài giây** | Bỏ ràng buộc audio realtime → bỏ chip audio xịn, RTOS, jitter <1ms |
| 2 | Orange Pi Zero 2W (1–1.5GB) | **Orange Pi Zero 3 (2GB)** | Zero 2W không có USB-A → touch + nguồn phải qua hub |
| 3 | Tauri 2 + alphaTab | **Custom DRM/KMS renderer (tiny-skia + swash)** — Slint chỉ là phương án dự phòng | Tauri 2 ngốn 180–350MB RAM. Slint có vấn đề license cho embedded (xem **§5.3**) |
| 4 | Rust core + C++ XNNPACK wrapper | **100% Rust, `ort` + `load-dynamic` + XNNPACK EP** | Một toolchain duy nhất khi cross-compile aarch64 |
| 5 | ADC PCM1808 stereo | **v0: PCM1808 stereo. v1: 6 kênh qua RP2040 → USB UAC2** | Xem §4.4 |
| 6 | BOM 1.31–1.51M | **BOM thực ~2.08M** | Bản cũ thiếu PCB, tản nhiệt, supercap, mặt laser-cut, adapter, LDO analog |
| 7 | LM2596 buck | **MP1584 + LC** | LM2596 chạy 150kHz, hài rơi vào băng audio |
| 8 | Hex = "giai đoạn 4" | **Hex là bench rig cho dataset, làm tuần 1** | Ground truth không cần nằm trong sản phẩm |
| 9 | Không có gate | **Gate 0 trước khi viết dòng Rust nào** | Validate tín hiệu trước, đừng làm vỏ |

### 0.2 v2 → v3 (sau review)

| # | v2 | v3 | Vì sao |
|---|---|---|---|
| 10 | `staging` trên tmpfs, `rename()` sang /data | **staging nằm trên cùng partition /data** | `rename()` xuyên filesystem = `EXDEV`, mất tính atomic → mất điện lúc copy = hỏng file |
| 11 | Supercap 0.1F "đủ 1.5s" | v3.2: BỎ supercap ở v0 → tuỳ chọn v1.1. Nhất quán dữ liệu do phần mềm đảm bảo (§3.3, §8 NFR-11) | 0.1F chỉ chứa 0.24J → 5W tải cạn sau ~47ms. Kể cả 2×5F cũng KHÔNG bắt buộc: fsync + re-index đã đủ |
| 12 | ADC slave, MCLK từ osc ngoài | **ADC = I2S master (SCKI 12.288MHz), Pi = slave** | BCK/LRCK từ Pi mà SCKI từ osc khác = hai miền clock → trượt mẫu định kỳ, click, timestamp lệch |
| 13 | Solver Viterbi tuần tự từng nốt | **Cluster onset + beam tuple + DP cấp hợp âm** | Viterbi tuần tự không biểu diễn được "3 nốt cùng lúc", nên mọi ràng buộc vật lý của hợp âm đều vô hiệu |
| 14 | Thiếu THRU analog | **THRU buffer riêng, 0ms, độc lập hoàn toàn với ADC** | Sân khấu: amp phải nhận tiếng kể cả khi Pi treo. Đây là yêu cầu an toàn, không phải tính năng |
| 15 | Thiếu rail 5V analog + chế độ chân ADC | **LDO 5V riêng cho VCC, 3.3V riêng cho DVDD, bảng strap MD0/MD1/FMT** | Cấp VCC từ buck chung là nhiễu số đi thẳng vào ADC 24-bit |
| 16 | "export Guitar Pro 0đ" | **v0/v1: MIDI + JSON. Guitar Pro/MusicXML = v1.1 (+1 tuần), ngoài roadmap 13 tuần** | Bản cũ tự mâu thuẫn với §14 |
| 17 | G0 gộp 1 gate | Tách G0a (chỉ Pi, đo metric R) và G0b (analog: noise, overrun) | G0a không cần mua linh kiện analog nào |
| 18 | BOM 1 bảng | 3 bảng: mua ngay / sau G0a / tuỳ chọn v1.1 | Không mua dư trước khi biết R |
| 19 | THRU buffer TL072-C | Chia passive 4.7k từ node input | Bớt 1 op-amp + 5 part; mất điện vẫn có tiếng ra amp |
| 20 | Nguồn 9V + buck 4 rail | Devkit 5V USB-C thuần; 9V chỉ ở rev A (chưa chốt) | Bớt 1 module buck + 1 adapter |
| 21 | TL072CD ×2 | TL072CD ×1 (A input buffer, B level shift) | Đủ kênh sau khi THRU thành passive |
| 22 | TL072 ±9V, 2 tầng buffer | 1 tầng TLV2372CD RRIO, nguồn 5V, bias 2.5V | TL072 nguồn tối thiểu ±3.5V → dải common-mode ở 5V đơn cực rỗng, không hoạt động |
| 23 | PAD "jumper 3 chân, bỏ jumper = 0dB", trở 3k3+1k | header 1×4 (0dB/COM/−10/−20), 220Ω+100Ω và 620Ω+68Ω, Rthev ≤ 100Ω | Bỏ jumper = hở mạch chứ không phải 0dB; Rthev 2.5k quá cao cho ADC switched-cap |
| 24 | Supercap / shutdown 600ms còn rải rác ở R3, §13 #11, G3 | Xoá hết, chỉ còn software guarantee (NFR-11) | v3.2 tự mâu thuẫn: 3 chỗ vẫn đòi supercap ở v0 |
## 1. Mục tiêu & phạm vi

### 1.1 Bài toán
Nhạc công chơi live, improvise, không nhớ mình vừa đánh gì. Cần:
- Nhìn lại **ngay** (không phải sau buổi diễn) đoạn vừa chơi dưới dạng tab có số dây + số phím.
- Đánh lại được đoạn đó (loop/recall).
- Không cần cắm laptop, không cần mở DAW.

### 1.2 Ràng buộc cốt lõi (đã chốt)

- **Không realtime audio.** Không có đường tín hiệu nào đi qua máy tính. Tai nhạc công nghe amp (analog, 0ms) qua đường THRU; máy chỉ nghe và vẽ.
- **Capture không bao giờ bị chặn** bởi xử lý. Nhạc công đánh tiếp trong lúc máy đang process là chuyện bình thường.
- **Metric duy nhất cho tốc độ: `R = thời gian xử lý / độ dài audio`.**
  - `R ≤ 0.7` = mục tiêu (10s nhạc → ≤7s xử lý, luôn đuổi kịp người chơi)
  - `R ≤ 1.0` = chấp nhận (vừa kịp, không tích luỹ)
  - `R > 1.0` = **bắt buộc bỏ segment** (§6.7), không được để hàng đợi phình
  - Người dùng chấp nhận 1–2 phút, nhưng R > 1 nghĩa là máy tụt lại vĩnh viễn → hỏng UX, không phải "chậm mà vẫn đúng"
- Thiết bị **đứng một mình trên sân khấu**: bật là chạy, không màn hình phụ, không chuột, không cần mạng.
- **Đường THRU analog là bắt buộc và không đi qua CPU.** Pi treo, kernel panic, mất điện → amp vẫn có tiếng.
- v0 KHÔNG có supercap, KHÔNG power-fail detect. Nhất quán dữ liệu là trách nhiệm của phần mềm (fsync biên segment + rename cùng partition + WAL + re-index lúc boot), không phải của linh kiện.
- Mọi linh kiện chỉ được thêm vào khi nó là yếu tố bắt buộc để đạt một NFR đã ghi số. "Cho chắc" không phải lý do.
### 1.3 Ngoài phạm vi v1
- Tách stem (C) — chỉ làm sau khi A+B bán được.
- Đa nhạc cụ cùng lúc (band) — thu DI từng người, không giải polyphony nhiều nguồn.
- Cloud, account, sync.

---

## 2. Nguyên tắc thiết kế (dùng để chặn mọi quyết định sau này)

| # | Nguyên tắc | Hệ quả |
|---|---|---|
| P1 | Capture là thiêng liêng | Không một dòng code nào trong đường capture được cấp phát bộ nhớ, chờ I/O, hay khoá mutex |
| P2 | Sai còn tệ hơn thiếu | Thà không hiện nốt hơn hiện nốt sai. Mọi nốt có confidence, dưới ngưỡng thì mờ/ẩn |
| P3 | Không bịa nhịp | Không có click → không vạch nhịp (free-time mode). Không suy diễn beat grid từ improvise |
| P4 | Tín hiệu sạch trước, model sau | Distortion phá pitch detection. Bắt buộc DI trước pedal |
| P5 | Mọi thứ đo được | Nếu không có số (fps, RAM, °C, F1) thì không được gọi là "xong" |
| P6 | Một toolchain | Cross-compile aarch64 đã đủ đau. Không thêm C++ nếu không có số chứng minh |

---

## 3. Kiến trúc tổng

### 3.1 Sơ đồ khối

Đường analog (không qua CPU, 0ms):

```
JACK IN (6.35mm mono)
  │
├─[TVS ESD + 1MΩ xuống AGND]──► TLV2372-A (buffer gain=1, RRIO, bias 2.5V = VCC_A/2)
  │                                      │
  │                                      ├─► PAD jumper 0/−10/−20dB (Rthev ≤ 100Ω)
  │                                      │        │
  │                                      │    C 2.2µF film (AC couple)
  │                                      │        │
  │                                      │    R 100Ω + 1nF xuống AGND ─► PCM1808 AINL
  │                                      │                               (AINR: 1µF xuống AGND, pad dự phòng)
  │
  └─[4.7k từ node input, TRƯỚC PAD]──► JACK THRU ──► amp / pedal    (passive, 0ms, không qua CPU)

I2S: SCKI 12.288MHz (osc onboard module) → ADC là MASTER
     BCK/LRCK/DATA → Pi là SLAVE
```

Đường số:

```
   ┌──────────────────── ORANGE PI ZERO 3 (2GB) ────────────────────┐
   │                                                                │
   │  [proc: capture]  ──► /data/staging/seg_XXXXX.wav             │
   │   SCHED_FIFO 20, mlockall, 0 alloc, chỉ ghi file              │
   │        │ close + fsync + rename (cùng partition)              │
   │        ▼                                                       │
   │  [proc: worker]  ──► đọc segment ĐÃ ĐÓNG (immutable)          │
   │   nice +5, cgroup mem 400M / cpu 250%                          │
   │   model load 1 lần lúc start (không load lại mỗi segment)      │
   │   pass-1: onsets + pitch + note events + solver                │
   │   pass-2: analysis-by-synthesis (confidence) — được phép bỏ   │
   │        │                                                       │
   │        ▼ sqlite (WAL)                                          │
   │  [proc: ui]  ──► DRM/KMS scanout, tiny-skia + swash           │
   │   page-flip kép, dirty-rect, evdev/libinput                    │
   │                                                                │
   └────────────────────────────────────────────────────────────────┘
        │ USB-C OTG: UAC2 gadget (2 in)          │ UART: MIDI out (+15k)
        ▼                                        ▼
     laptop / DAW                            synth / interface
```

**Đường nâng cấp v1 (hex, không có trong v0):** 3× PCM1808 → RP2040 (PIO, 3× I2S) → USB UAC2 6 kênh → Pi. Chỉ làm khi v0 đã bán được.
### 3.2 Bốn tiến trình, bốn mức ưu tiên

| Tiến trình | Priority | Quyền | Được phép | Bị cấm |
|---|---|---|---|---|
| `capture` | SCHED_FIFO 20, mlockall | user `audio` (group `audio`, `input`) | ghi file segment, fsync | cấp phát heap trong loop, log mỗi block, chờ worker |
| `worker` | SCHED_OTHER nice +5 | user `tab` | đọc segment đóng, ghi sqlite, chạy model | KHÔNG được đụng buffer capture; KHÔNG được ghi vào staging (chỉ capture ghi) |
| `ui` | SCHED_OTHER nice 0 | user `tab` | đọc sqlite (read-only), DRM master | ghi store khi worker đang migrate |
| `supervisor` (PID 1 phụ/systemd unit) | — | root | restart, watchdog, giám sát nhiệt | xử lý audio |

**Luật cứng (đưa nguyên vào code review checklist):**
1. `worker` **chỉ** đọc file đã `rename()` xong. Không đọc staging.
2. Nếu queue segment chưa xử lý > 6 → worker **bỏ pass-2**, chỉ chạy pass-1. Không bao giờ giảm tốc capture.
3. `capture` không log gì ngoài lỗi fatal, và dùng ring buffer tĩnh pre-allocated.
4. Mọi `fsync` xảy ra ở ranh giới segment, không phải giữa.

### 3.3 Vòng đời một segment

```
t=0s        capture mở /data/staging/seg_NNNNN.wav     ← CÙNG partition với /data/sessions
t=10s       close → fsync(file) → fsync(dir) → rename sang /data/sessions/<sid>/seg_NNNNN.wav
t=10.0s     capture báo (inotify hoặc unix socket) "segment đóng"
t=10.1s     worker mở, đọc 480k mẫu
t=13–17s    pass-1 xong → insert note_events (1 transaction) → UI hiện tab segment này
t=17–24s    pass-2 (nếu queue ≤ 2) → cập nhật confidence
```

**Luật bất di bất dịch:** `staging` và `sessions` phải cùng một filesystem, nếu không `rename()` trả `EXDEV` và "atomic" trở thành copy thường → mất điện giữa copy = file WAV cụt mà DB vẫn tin là xong.

**Phục hồi sau mất điện (bắt buộc có, chạy lúc boot):**
1. Quét `/data/sessions/**/*.wav`. File nào không có row trong DB → đọc header (size, sample rate, duration) và **re-index**, không xoá. Bản thu của nhạc công không được phép mất vì một dòng DB.
2. File có trong DB nhưng header sai/độ dài 0 → đánh dấu `corrupt`, giữ file, hiện tam giác vàng trong UI.
3. `staging/*.wav` còn sót → cùng xử lý như (1) nếu header hợp lệ, còn không thì xoá.
4. Speedy check: mỗi WAV ghi kèm `seg_NNNNN.sha256` sau khi fsync; boot không cần băm lại toàn bộ, chỉ băm file cuối.

Không có supercap là quyết định có chủ đích: quy trình 4 bước ở trên là cơ chế DUY NHẤT đảm bảo nhất quán. Hệ quả chấp nhận: rút điện giữa segment → mất tối đa 1 segment đang ghi (≤ 10s audio). DB không bao giờ corrupt. Cấm thiết kế bất kỳ thành phần nào phụ thuộc vào "tụ còn đủ điện để tắt máy".
## 4. Phần cứng

### 4.1 Chọn SBC

**Orange Pi Zero 3, 2GB.** Không phải Zero 2W.

| Tiêu chí | Vì sao quan trọng |
|---|---|
| ≥ 2GB RAM | model + sqlite + renderer + page cache. 1GB là sát trần, OOM giữa buổi diễn |
| Header GPIO có I2S (BCK/LRCK/DIN) | v0 đi đường này. **Phải verify bằng schematic chính thức + `gpioinfo` / device-tree overlay, không đoán theo ảnh chụp board** |
| USB host thật (Type-A) | touch 7" là thiết bị USB. Không có USB-A → hub → thêm nguồn, thêm điểm hỏng |
| HDMI 1024×600 | panel 7" rẻ nhất dùng mode này |
| Giá ~650k | giữ được mốc BOM |

**Bắt buộc verify trong Gate 0 (không được tin review trên mạng):**
- I2S chạy được ở chế độ **slave** dưới ALSA (`simple-audio-card` với `bitclock-master`/`frame-master` trỏ về codec). Đây là điều kiện sống còn — xem §4.4.
- USB-C có OTG thật (cho UAC2 gadget). Nếu không → bỏ tính năng gadget, không bỏ dự án.
- Nhiệt: đo sustained 30 phút, không đo burst.
- Đếm đúng số cổng: Orange Pi Zero 3 = 1× USB-A + 1× USB-C (KHÔNG phải 2× USB-A). v0 KHÔNG cần hub. USB-A → touch 7"; USB-C → UAC2 gadget + MIDI out.
- Nếu G0a cho thấy H618 không chạy được I2S slave → fallback RP2040 UAC2 bridge = PROTOTYPE ONLY, không dùng cho bản bán (thêm độ trễ USB + phụ thuộc scheduler host). Lúc đó mới cần hub.
### 4.2 Analog front end

Chuỗi tín hiệu, đúng thứ tự:

```
JACK IN (6.35mm, mono)
  │
  ├─ TVS ESD xuống GND/5V  +  P-MOS chống đảo cực (nếu cấp nguồn qua jack)
  ├─ R 1MΩ xuống AGND                    ← trở kháng vào cho pickup + đường DC về mass
  │
  ├──────────────────────────────────────────► nhánh THRU (passive, xem cuối mục)
  │
  ├─ C 100nF film (AC couple đầu vào, chặn bias 2.5V ra jack)
  ▼
TLV2372-A: buffer, gain=1, RRIO, nguồn 5V (VCC_A)
bias +IN = 2.5V (divider 2×10k + 10µF xuống AGND)
  │
  ▼
PAD jumper 1×4 chân: 0dB / −10dB / −20dB
(0dB = nối tắt; −10dB = 220Ω series + 100Ω shunt; −20dB = 620Ω series + 68Ω shunt)
  │
  ▼
C 2.2µF film (AC couple ra ADC)
  │
  ├─ R 100Ω series + 1nF C0G xuống AGND      ← RC chống alias/EMI, đặt sát chân ADC
  ▼
PCM1808 AINL   (AINR: nối 1µF xuống AGND = kênh dự phòng, có pad hàn ra ngoài)
```

**Vì sao 2 tầng buffer:** tầng A giữ trở kháng vào cao cho pickup; tầng B lái được tụ AC + trở vào của ADC mà không cắt bass. Một tầng vẫn chạy nhưng suy giảm ở 40Hz — đúng nốt E dây 6, nốt quan trọng nhất của guitar/bass.

**Bias — nói một lần cho hết nhầm lẫn (bản v2 viết sai chỗ này):**

| Tầng | Nguồn opamp | Bias | Vì sao |
|---|---|---|---|
| TLV2372-A (buffer duy nhất) | +5V (VCC_A) | 2.5V = VCC_A/2 | RRIO nên swing ±2.3V quanh 2.5V; humbucker 1.2V đỉnh vẫn dư headroom, boost pedal thì dùng PAD −10/−20dB |
| *Ghi chú IC* |  |  | 1× TLV2372CD, chỉ dùng kênh A. Kênh B để trống (dự phòng cho THRU buffer ở v1.1 nếu cần THRU không suy giảm — v0 dùng chia passive vì nó vẫn chạy khi mất điện). KHÔNG dùng TL072: nguồn tối thiểu ±3.5V → dải common-mode ở 5V đơn cực rỗng, không hoạt động. |

Giữa A và B **bắt buộc có tụ AC** — đó là thứ cho phép hai tầng chạy hai bias khác nhau. Không có tụ thì 4.5V và 2.5V đánh nhau.

**Headroom (rủi ro số 2, §9):**

| Loại pickup | Đỉnh thực tế | PAD |
|---|---|---|
| Single coil vintage | 200–400mV | 0dB |
| Humbucker passive | 0.5–1.2V | 0 hoặc -10dB |
| Humbucker active (EMG) | 1.5–3V | -10 / -20dB |
| Có boost pedal trước | tới 5V | -20dB |

PAD −10/−20dB: header 1×4 chân, thứ tự chân tap 0dB / COM / tap −10dB / tap −20dB; jumper nối cặp kề nhau: 1-2 = 0dB, 2-3 = −10dB, 3-4 = −20dB. Trở chia: −10dB = 220Ω series + 100Ω shunt; −20dB = 620Ω series + 68Ω shunt → trở kháng nguồn (Thevenin) ≤ 100Ω. KHÔNG dùng công tắc xoay.
Lý do con số: PCM1808 là ADC switched-cap, cần trở kháng nguồn thấp (≈100Ω) để tụ lấy mẫu settle kịp; bản v3.2 ghi 3k3+1k → Rthev ≈ 2.5k → sai gain + méo ở tần số cao (NFR-6 không đạt). Và "bỏ jumper = 0dB" là SAI — bỏ jumper là tap hở, mất tín hiệu; 0dB phải là cặp 1-2.

THRU (đường tiếng ra amp, 0ms, không qua CPU): chia passive 1 trở 4.7k nối từ node input (trước PAD) ra jack THRU, song song với trở 1M xuống mass. KHÔNG dùng op-amp buffer. Lý do: (a) bớt 1 op-amp + 4R + 2C; (b) an toàn hơn mất điện đột ngột vẫn có tiếng ra amp, buffer thì mất; (c) trở 4.7k đủ thấp để không suy giảm tín hiệu guitar (trở kháng vào amp ~1M).
### 4.3 Nguồn

v0 (devkit) một rail duy nhất: 5V USB-C.

- 5V USB-C (5V/3A) → Pi Zero 3 → thẻ microSD → màn 7" + touch (khi có).
- KHÔNG buck 9V · KHÔNG adapter 9V · KHÔNG supercap · KHÔNG MOSFET cắt màn · KHÔNG comparator power-fail.
- Lý do: mỗi linh kiện thêm vào là một điểm hỏng + một dòng BOM. G0a chưa cần analog nên chưa cần rail analog.

Rail analog chỉ từ G0b (khi đã có PCM1808):

| Rail | Cấp cho | Linh kiện | Lý do |
|---|---|---|---|
| 5V_A | VCC PCM1808 | TPS7A4901 (từ 5V) | PSRR cao, tách nhiễu màn/buck |
| 3.3V_A | VDD + VREF PCM1808 | TPS7A2033 (từ 5V_A) | Cách ly nhiễu số |

Bản bán (rev A) CHƯA CHỐT: 5V USB-C thuần hay 9V pedalboard center-negative.
- 5V USB-C: ít part nhất, nhưng không gắn được pedalboard.
- 9V center-negative: +1 buck (MP1584/TPS5430) + LC + adapter ≈ +90–150k, gắn được pedalboard.
- Chỉ ảnh hưởng rev A và giá bán, KHÔNG ảnh hưởng devkit. Ghi vào §14.

Độ bền khi mất điện không dùng tụ:
1. Capture ghi segment ra /data/staging/ (CÙNG partition với /data/sessions/) → fsync → rename() (atomic, không EXDEV).
2. SQLite WAL + fsync mỗi transaction.
3. Boot lên quét staging/, đối chiếu DB, xử lý phần dở (quy trình §3.3).
→ Rút điện bất kỳ lúc nào: mất tối đa 1 segment đang ghi (≤10s). DB không bao giờ corrupt. KHÔNG cần tụ.
→ Supercap (nếu có ở v1.1) chỉ đổi "mất 10s cuối" thành "mất 0s" là TÍNH NĂNG, không phải YÊU CẦU.

### 4.4 ADC & clock domain

| | 2 kênh (PCM1808) | 6 kênh (hex) |
|---|---|---|
| Polyphonic transcription | ❌ Bài toán mở với guitar méo | ✅ Không tồn tại — 6 kênh đơn âm |
| Gán dây | ❌ Suy luận, sai 20–30% | ✅ Chính xác 100% |
| Ra phím | ❌ Mơ hồ | ✅ `fret = round(12·log2(f/f0))` |
| Model | Basic Pitch CNN | YIN/McLeod, nhẹ hơn ~20× |
| CPU trên A53 | 300–500ms / cửa sổ 2s | ~5% một core |
| Chi phí thêm | 0 | +230–280k |

**Quyết định: v0 = 2 kênh. Hex chỉ sống trong bench rig (§7.1), không sống trong sản phẩm.**
Lý do không phải tiền, mà là: hex trên sản phẩm đòi hỏi pickup 6 kênh gắn được vào mọi cây đàn → bài toán cơ khí 6 tháng, không phải bài toán điện tử 6 tuần.

### 4.4.1 Clock domain — chỗ bản v2 sai và sẽ gây click

ADC cần SCKI (256/384/512 × fs). Nếu **Pi phát BCK/LRCK** mà **SCKI lấy từ osc riêng** thì tồn tại **hai miền clock không đồng bộ** → tích luỹ trượt pha → định kỳ mất/trùng mẫu, nghe như click lẻ tẻ, timestamp onset lệch dần. Rất khó truy vì nó không sai ngay, sai sau 20–40 giây.

**Chốt:**
PCM1808 module (loại bán sẵn) phần lớn ĐÃ có osc 12.288MHz onboard → module là I2S MASTER, Pi là SLAVE.
Việc cần làm ở G0b: xác nhận module có osc onboard hay không.
- Có → không mua osc rời, không hàn gì thêm.
- Không có → mới mua osc 12.288MHz rời và cấp SCKI cho ADC.
Không bao giờ để Pi phát BCK/LRCK trong khi SCKI lấy từ osc rời hai miền clock = trượt mẫu định kỳ (R15).
- Verify ở Gate 0: ALSA `simple-audio-card` với `bitclock-master = <&codec>`, `frame-master = <&codec>`. Nếu H618 không chạy nổi slave → **fallback ngay sang RP2040 UAC2 bridge cho cả v0** (+150k, +1 tuần firmware), và lúc đó vấn đề clock biến mất vì USB async dùng feedback endpoint.

**PCB rev A phải có cả hai đường**: header I2S 2×5 (đường trực tiếp) **và** header cho RP2040 Zero. Chi phí ~2k, cứu bạn khỏi làm lại board lần 2.

**Kênh 2 của PCM1808 (bản v2 bỏ lửng):** AINR nối 1µF xuống AGND (đúng bias), đồng thời đưa ra một pad 2 chân trên PCB. v0 chỉ dùng kênh 1; nếu sau này muốn thêm input thứ 2 (bass + guitar, hoặc vocal) thì chỉ cần hàn jack, không sửa board.
### 4.5 PCB

- 2 lớp, 1.6mm, HASL, JLCPCB 5 pcs ≈ 120–150k.
- **Bắt buộc PCB thật, không perfboard.** ADC 24-bit + opamp + I2S 12MHz trên perfboard = nhiễu và timing sai. Đừng tiết kiệm 120k ở đây.
- Quy tắc layout (bản v2 viết "không nối analog GND vào digital GND ở chỗ nào khác" — **câu đó sai và sẽ làm board không chạy**):

| Quy tắc | Đúng phải là |
|---|---|
| Ground | **Một mặt phẳng GND liên tục** dưới toàn board. Vùng analog là một "đảo" trên mặt phẳng đó, nối vào phần số tại **đúng một điểm** ngay dưới ADC. Không cắt đôi mặt phẳng, không để hai khối GND rời nhau |
| Nguồn analog | 5V_A và 3.3V_A đi như trace riêng từ LDO, star tại chân LDO, không dùng chung via với 5V_SYS |
| I2S | 3 dây đi sát nhau, mỗi dây trở series **33Ω tại nguồn (phía ADC)**, có GND guard 2 bên, tuyệt đối không băng qua vùng analog |
| Vị trí | ADC + LDO analog đặt **xa connector màn hình và xa cáp USB touch nhất** có thể. Đây là quy tắc số 1 |
| Decoupling | 100nF sát từng chân nguồn ADC/opamp, 10µF bulk mỗi rail, 1µF film + 100nF C0G ở ngõ vào |
| Footprint để sẵn | PCM1808 **và** PCM3168A; header hex 6 chân; PCM5102 (DAC, không hàn ở v0); header RP2040 Zero; pad AINR |
### 4.6 Cơ khí & nhiệt

- Hộp ABS 200×120×75mm (45k) — phải khoét, không có cách nào khác.
- **Mặt trước laser-cut acrylic 3mm hoặc nhôm 2mm (130k) + 4 standoff.** Màn 7" bare-PCB không tự đứng được, và mặt khoét tay bằng dao là thảm hoạ. Đây là 130k mua lấy sự chuyên nghiệp.
- **Tản nhiệt nhôm 20×20×10mm + pad nhiệt (25k).** H618 trong hộp kín: 1.5GHz → 1.0GHz sau 8–15 phút. Xem §9.4.
- Quạt 5V 30mm (tuỳ chọn, +25k) nếu đo sustained vẫn throttle.

### 4.7 BOM (chia 3 bảng theo gate)

**Bảng A — MUA NGAY (đủ cho G0a, không có analog)**

| Món | Spec | Giá VN | Ghi chú |
|---|---|---|---|
| Orange Pi Zero 3 | 2GB | ~700k | Không có thì không đo được gì |
| microSD | 32GB High Endurance | ~120–150k | Có sẵn thì thôi |
| Nguồn USB-C | 5V/3A | ~90k | Thường đi kèm |
| **Tổng** | | **~900k** | Đây là toàn bộ chi phí trước khi biết R |

**Bảng B — CHỈ MUA SAU KHI G0a ĐẠT (R ≤ 1.0)**

| Món | Spec | Giá VN |
|---|---|---|
| Module PCM1808 | có/không osc onboard (verify) | ~120k |
| TLV2372CD (dual RRIO 2.7–16V) | ×1 — chỉ dùng kênh A | ~40k |
| Jack 6.35 mono | ×2 (IN + THRU) | ~40k |
| Trở/tụ analog + jumper PAD | 1%, 1/4W | ~60k |
| **Tổng G0b** | | **~235k** |

**Bảng C — TUỲ CHỌN / GIAI ĐOẠN SAU**

| Món | Khi nào | Giá VN |
|---|---|---|
| Màn 7" + touch | Tuần 4 (trước đó dùng màn/micro-HDMI có sẵn) | ~450–600k |
| PCB rev A + đóng hộp | Tuần 9, chỉ sau G2b | ~300–500k |
| Supercap 2× 5F 2.7V + trở + ideal diode | v1.1, KHÔNG bắt buộc | ~120k |
| Osc 12.288MHz rời | Chỉ nếu module không có osc | ~30k |

> Không mua món nào ở Bảng B trước khi G0a in ra metric R. Đây là quy tắc chống đốt tiền, không phải gợi ý.

### 4.8 Bảng giảm part khi tự thiết kế board

| Chỗ | Bản cũ | Bản gọn | Tiết kiệm |
|---|---|---|---|
| THRU ra amp | Buffer TL072-C + 4R + 2C | Chia passive 1× 4.7k từ node input | 1 op-amp + 5 part, an toàn hơn khi mất điện |
| Cắt màn khi mất điện | MOSFET + comparator | Bỏ (không còn supercap) | 3 part |
| Nguồn | 9V + buck + 4 rail | Devkit 5V USB-C thuần | 1 module buck + 1 adapter |
| PAD −10/−20dB | Công tắc xoay | Jumper 3 chân + 2 trở | 1 switch cơ khí |
| Osc 12.288MHz | Mua rời | Dùng osc onboard của module PCM1808 | 1 part + 2 pad hàn |
| Op-amp | 2 tầng TL072 ±9V (A buffer + B level shift) | 1 tầng TLV2372 RRIO 5V | Bỏ tầng B + divider bias 4.5V (2 trở + 1 tụ). Linh kiện +25k (TLV đắt hơn TL072) — đổi lấy việc chạy được 5V |

### 4.9 Thiết bị đo cần mua (không tính vào BOM)

| Món | Giá | Dùng để |
|---|---|---|
| USB logic analyzer 8ch 24MHz | 150k | Verify I2S, TDM, timing |
| Đồng hồ vạn năng | 150–250k | Nguồn, bias |
| Sound card USB + phần mềm scope (hoặc scope cũ 20MHz) | 300–600k | Đo noise floor, ground loop |
| Mỏ hàn + thiếc + dây | 200k | — |

---

## 5. Software stack

### 5.1 Ngôn ngữ: 100% Rust

Bản v1 ghi "Rust + C++ XNNPACK" — đúng về hiệu năng, sai về chi phí solo dev. Cross-compile 2 toolchain cho aarch64 = mất 1–2 tuần cấu hình và mỗi lần build lại là một lần đau.

**Cách làm đúng:**

```toml
# Cargo.toml
ort = { version = "2.x", features = ["load-dynamic"] }
```

- `load-dynamic` = **không link ORT tĩnh**, thay vào đó `dlopen` file `libonnxruntime.so`.
- Ship sẵn `libonnxruntime.so` (aarch64, build với XNNPACK EP) trong rootfs tại `/usr/lib/`.
- Kết quả: **một toolchain duy nhất** (`cargo build --target aarch64-unknown-linux-gnu`), vẫn dùng XNNPACK/NEON đầy đủ.
- Chỉ hạ xuống C++ nếu profiling chứng minh >30% thời gian nằm ngoài ORT. 99% là không cần.

**Crate chính:**

| Việc | Crate | License |
|---|---|---|
| ALSA capture (mmap) | `alsa` | MIT/Apache |
| Ring buffer lock-free | `rtrb` | MIT |
| ONNX inference | `ort` (load-dynamic) | MIT/Apache |
| Pitch (YIN/McLeod) | `pitch-detection` | MIT |
| Render | `tiny-skia`, `swash` | BSD-3 / MIT |
| Font music | Bravura (SMuFL) | SIL OFL |
| DRM/KMS | `drm` crate + `libinput` | MIT |
| DB | `rusqlite` (bundled) | MIT |
| WAV | `hound` | Apache |
| Config | `serde` + `ron` | MIT/Apache |

**Tránh tuyệt đối:** `aubio` (GPL-3.0). Nếu link vào sản phẩm thương mại → toàn bộ sản phẩm thành GPL. Dùng `pitch-detection` (MIT) hoặc CREPE qua ONNX.

### 5.2 Model & license (quan trọng cho việc bán)

| Việc | Model | License | Ghi chú |
|---|---|---|---|
| Mono pitch | CREPE / CREPE-tiny | MIT ✅ | ONNX, chính xác nhất |
| Mono nhẹ | YIN/McLeod (thuần thuật toán) | MIT ✅ | 0 model, 0 license risk, chạy CPU |
| Poly / note event | Basic Pitch (Spotify) | Apache-2.0 ✅ | ONNX, XNNPACK, chạy được trên A53 |
| Piano | Onsets & Frames | Apache-2.0 ✅ | không dùng v1 |
| Đa nhạc cụ | MT3 | Apache-2.0 ✅ | không dùng v1 |
| Tách stem (C) | htdemucs | MIT ✅ | **tránh MDX23 winning** — nhiều weight là CC-BY-NC |
| **Tránh** | Demucs weight non-commercial, MDX23 | CC-BY-NC ❌ | Không bán được |

**Kiểm tra license của mọi weight trước khi nhúng vào sản phẩm.** Đây là lỗi chết người mà nhiều dev Việt mắc: dùng model SOTA tải trên HuggingFace, bán được 3 tháng rồi bị claim.

### 5.3 UI: custom DRM/KMS renderer (không dùng toolkit)

**Lý do bỏ Slint:**

| Vấn đề | Chi tiết |
|---|---|
| License | Slint là GPLv3 hoặc commercial. Bản "royalty-free" của họ (từ 1.3) nhắm desktop/mobile/web — **embedded device thường phải mua commercial**. Phải verify với họ trước khi cam kết. |
| RAM | 15–40MB — chấp nhận được, nhưng không rẻ hơn custom |
| Kiểm soát | Tab renderer vẫn phải tự viết bằng tiny-skia vì Slint không có layout nhạc |

Kết luận: **Slint không mang lại gì đủ để đổi lấy rủi ro license.** Nếu sau này cần widget phức tạp, cân nhắc `egui` (MIT/Apache, nhưng cần GPU/softbuffer) hoặc mua license Slint.

**Kiến trúc UI v1:**

```
DRM/KMS: /dev/dri/card0, dumb buffer, page flip
  └─ 2 buffer (double buffer), dirty-rect update
      └─ tiny-skia: vẽ nốt, khuông, đường dây
          └─ swash: layout + raster glyph (SMuFL Bravura)
              └─ state machine: session list / tab view / settings
                  └─ input: libinput (touch) + evdev (encoder/nút)
```

Ước lượng: **1.500–2.500 dòng** cho renderer + input. Không nhỏ, nhưng đổi lấy 0 license risk và RAM ~30MB.

**Phải đo tuần 1 (Gate 0):** 1024×600×4B = 2.4MB/frame, 60fps = 147MB/s memcpy. A53 + LPDDR4 làm được nhưng ăn 5–7% bandwidth. **Bắt buộc dirty-rect**, cấm full repaint khi scroll tab.

Nếu < 25fps → xuống **800×480** (rẻ hơn ~200k, vẫn đọc tab tốt ở 30cm).

### 5.4 Cấu trúc workspace Rust

```
tabcore/
├── Cargo.toml                 # workspace
├── crates/
│   ├── proto/                 # types dùng chung (serde): Segment, NoteEvent, TabPos, Session
│   ├── audio-capture/         # alsa mmap, ring buffer, segment writer, fsync logic
│   ├── audio-dsp/             # resample, onset (spectral flux), chroma, noise gate
│   ├── infer/                 # ort load-dynamic, model registry, batch scheduler
│   ├── solver/                # fingering Viterbi, tuning, capo, beat grid / free-time
│   ├── store/                 # sqlite schema + migration, session management
│   ├── tabrender/             # tiny-skia + swash, layout engine, scroll viewport
│   ├── ui/                    # DRM/KMS, libinput, screens, state machine
│   └── app/                   # supervisor, config ron, logging, watchdog
├── models/                    # *.onnx, LICENSE riêng cho từng cái
├── scripts/
│   ├── gate0/                 # python: record, run model, tính F1
│   └── deploy/                # cross-compile, tạo rootfs image
└── docs/
    ├── PLAN_A_01.md           # file này
    ├── ADR/                   # mỗi quyết định 1 file, đánh số
    └── BENCH.md               # mọi số đo, có ngày
```

### 5.5 Cấu hình hệ thống

| Hạng mục | Giá trị |
|---|---|
| Boot | systemd minimal, 4 unit: `tab-capture`, `tab-worker`, `tab-ui`, `tab-supervisor` |
| Rootfs | **read-only** (squashfs hoặc ext4 với `ro`), overlay tmpfs cho `/var` |
| `/data` | ext4 mount `commit=1`, riêng partition |
| Seat | `seatd` để `ui` lấy DRM master mà không cần root; nếu không chạy được thì udev rule + chạy root |
| User | `audio` (group `audio`, `input`), `tab` |
| Log | `/data/log/`, rotate 7 ngày, chỉ worker ghi |
| Autostart | `tab-ui.service` sau `tab-capture.service` |

---

## 6. Data model & pipeline

### 6.1 Kiểu dữ liệu (`proto` crate)

```rust
struct Segment {
    id: u32,
    session_id: Uuid,
    t_start_ms: i64,      // monotonic clock
    t_end_ms: i64,
    sample_rate: u32,     // 48000
    channels: u8,         // 2 (v0) | 6 (v1 hex)
    path: PathBuf,
    sha256: [u8; 32],
}

struct NoteEvent {
    t_on_ms: i32,         // tương đối segment start
    dur_ms: i32,          // BẮT BUỘC có (bản v2 dùng trong cost() nhưng không khai báo)
    midi: u8,
    conf: f32,
    src: NoteSrc,         // Mic | Hex(u8)
    bend: Vec<BendPoint>,
    cluster_id: u32,      // nốt cùng onset → cùng cluster (xem §6.3)
    tab: Option<TabPos>,
}

struct TabPos { string: u8, fret: u8, conf: f32, hand_pos: u8 }

// Tuning: mỗi chuỗi = MIDI của dây buông. index 0 = dây trầm nhất.
enum Tuning {
    Standard,   // E2 A2 D3 G3 B3 E4  = [40,45,50,55,59,64]
    DropD,      // D2 A2 D3 G3 B3 E4  = [38,45,50,55,59,64]   ← bản v2 ghi SAI (trùng Standard)
    DADGAD,     // D2 A2 D3 G3 A3 D4  = [38,45,50,55,57,62]
    Bass4,      // E1 A1 D2 G2        = [28,33,38,43]
    Custom([u8; 6]),
}
```

**Ghi chú:** trường `dur_ms` không phải "nice to have" — hàm `cost()` ở §6.3 đọc nó để thưởng dây buông cho nốt ngân dài. Bản v2 thiếu khai báo → pseudo-code không compile được.
### 6.2 Pipeline worker

```
segment.wav
   │
   ├─► [noise gate]        RMS < -60dBFS liên tục 200ms → bỏ đoạn đó
   │
   ├─► [onset detect]      spectral flux trên 43–2048Hz, hop 10ms
   │
   ├─► [pitch per note]    YIN (mono) hoặc Basic Pitch (poly)
   │      └─ nếu hex: 6 kênh, mỗi kênh YIN → note list
   │
   ├─► [note segmentation] onset + pitch → NoteEvent thô
   │
   ├─► [beat grid]         FreeTime → bỏ qua. Grid → căn theo click/user tap
   │
   ├─► [fingering solver]  NoteEvent → TabPos   (xem §6.3)
   │
   └─► [confidence]        pass-2: analysis-by-synthesis (xem §6.6)
            │
            ▼
        sqlite (WAL)
```

### 6.3 Fingering solver — đây là hào thật của sản phẩm

Model phát hiện "C4" thì ai cũng làm được. Ghi đúng **dây 3 phím 5** mới là thứ bán được. Đây không phải AI, đây là tối ưu tổ hợp.

Bản v2 giải bằng Viterbi **tuần tự từng nốt** — cách đó không biểu diễn được "3 nốt cùng lúc", nên mọi luật vật lý của hợp âm (không trùng dây, span ≤5 phím, ≤4 ngón) đều **không thể áp dụng**. Phải làm ở **cấp cluster**.

#### 6.3.1 Sinh ứng viên

```rust
fn candidates(midi: u8, tuning: &[u8], capo: u8, max_fret: u8) -> SmallVec<[Cand; 6]> {
    let mut out = SmallVec::new();
    for s in 0..tuning.len() {                 // 0..6 cho guitar (bản v2 viết 0..5 → mất 1 dây)
        let open = tuning[s] as i16 + capo as i16;
        let fret = midi as i16 - open;
        if (0..=max_fret as i16).contains(&fret) {
            out.push(Cand { string: s as u8, fret: fret as u8, hand_pos: hand_pos(fret as u8) });
        }
    }
    out
}

fn hand_pos(fret: u8) -> u8 {                  // vị trí bàn tay: 1..=4
    if fret <= 4 { 1 } else { (fret.saturating_sub(1)) / 4 + 1 }
}
```

#### 6.3.2 Gom cluster

```rust
// Nốt cùng onset (≤ 35ms) hoặc chồng lấn → một cluster = một "sự kiện tay"
fn cluster(notes: &[NoteEvent], win_ms: i32) -> Vec<Cluster>
```

`win_ms = 35` — dưới ngưỡng đó là cùng một cú gảy; trên đó là hai nốt khác nhau. Với v0 (single-note) mọi cluster có size 1 → cùng một code path, không cần if-else.

#### 6.3.3 Ứng viên bậc hợp âm (tuple) + beam

```rust
struct ClusterCand {
    notes: SmallVec<[Cand; 6]>,   // đã sort theo string
    span: u8,                     // max_fret - min_fret (bỏ dây buông)
    fretted: u8,                  // số nốt phải bấm (fret > 0)
    emit: f32,                    // tổng emission
}

fn tuples(c: &Cluster, tuning: &[u8], capo: u8, k: usize) -> Vec<ClusterCand>
```

Luật sinh tuple (loại ngay, không đưa vào beam):

| Luật | Ngưỡng |
|---|---|
| Không hai nốt cùng dây | tuyệt đối |
| `span ≤ 5` phím (bỏ dây buông) | tuyệt đối |
| Số nốt phải bấm `≤ 4` (trừ khi tất cả cùng phím → barre) | tuyệt đối |
| Fret > 22 | loại |
| Tổ hợp vượt 24 ứng viên | beam, giữ 24 theo `emit + 0.1·span + 0.05·fretted` |

Beam 24 là điểm cân bằng: với cluster 6 nốt, không gian thô là C(6,6)×~20⁶ ≈ hàng triệu; beam 24/cluster × 24 = 576 phép so mỗi bước → 10s nhạc (~40 cluster) chạy dưới 1ms.

#### 6.3.4 Chi phí chuyển vị (cấp cluster)

```rust
fn transition(a: &ClusterCand, b: &ClusterCand, dt_ms: i32) -> f32 {
    let mut c = 0.0;

    // 1. Dịch bàn tay
    c += 2.0 * (hand_center(a) as f32 - hand_center(b) as f32).abs();

    // 2. Ngón giữ / trượt trên cùng dây
    for (ca, cb) in zip_by_string(a, b) {
        if ca.string == cb.string {
            c += 0.4 * (ca.fret as f32 - cb.fret as f32).abs();
        }
    }

    // 3. Nhảy dây
    c += 0.8 * string_distance(a, b) as f32;

    // 4. Thưởng dây buông khi cần ngân dài  ← cần dur_ms, đây là chỗ bản v2 thiếu
    if b.notes.iter().all(|n| n.fret == 0) && b_dur_ms(b, cur_notes) > 600 { c -= 1.5; }

    // 5. Phạt phím cao
    c += 0.5 * b.fret_max().saturating_sub(12) as f32;

    // 6. Tốc độ: đổi thế tay nhanh thì đắt
    if dt_ms < 120 { c += 1.5 * string_distance(a, b) as f32; }

    // 7. Ưu tiên vị trí thấp (đọc dễ)
    c += 0.05 * b.fret_max() as f32;

    c
}
```

`emission(cand, notes)` = `Σ (1 − conf)` + 0.3×(fret>12) − 0.2×(fret==0). Điểm cộng dồn **phải chia cho số nốt** khi so giữa hai bản dị để không phạt bài dài.

#### 6.3.5 DP

```rust
fn solve(clusters: &[Cluster]) -> Option<Vec<ClusterCand>> {
    let layers: Vec<Vec<ClusterCand>> = clusters.iter().map(|c| tuples(c, .., 24)).collect();
    if layers.iter().any(|l| l.is_empty()) { return None; }  // cluster bất khả thi → đánh "?"

    let mut dp = vec![vec![f32::INFINITY; layers[0].len()]; clusters.len()];
    let mut back = vec![vec![0usize; layers[0].len()]; clusters.len()];
    // khởi tạo + chuyển tiếp giống Viterbi, nhưng đơn vị là ClusterCand
    // trả về chuỗi thế tay tối ưu
}
```

**Luật cứng (đây là "tab đọc được" vs "tab đúng nhưng vô dụng"):**

| Luật | Vì sao |
|---|---|
| Không 2 nốt cùng dây cùng thời điểm | vật lý |
| `span ≤ 5` phím trong 1 cluster | bàn tay người |
| `≤ 4` nốt phải bấm (barre là ngoại lệ hợp lệ) | 4 ngón |
| Tôn trọng capo (dịch candidate xuống `capo` phím) | không thì lệch cả cây đàn 1–2 phím |
| Tuning preset ảnh hưởng candidate | Drop D, DADGAD |
| Cluster bất khả thi → `?`, không bịa | bịa thì nhạc công mất tin ngay |
| Mọi cluster phải ghi `hand_pos` để UI vẽ số thế tay | thứ phân biệt tab thật với list nốt |

#### 6.3.6 Vì sao solver này bán được

Không cần dataset khổng lồ, chỉ cần luật + ground truth để **đánh giá**, và ground truth lấy từ hex rig (§7.1). Khi publish, thứ bạn công bố là **method + dataset + số đo PIR** — không ai công bố được con số PIR vì không ai có ground truth theo từng dây.
### 6.4 Chế độ thời gian

| Mode | Điều kiện | Hiển thị |
|---|---|---|
| **Free-time** (mặc định) | Không có click/backing | Không vạch nhịp. Chỉ khuông + nốt + mốc thời gian (mỗi 5s một vạch mờ) |
| **Grid** | Có click, hoặc user tap tempo, hoặc beat detect tự tin >90% | Vạch nhịp, quantize 1/16 |

**Không bao giờ suy diễn grid từ improvise.** Đây là rủi ro §9.5. Improvise tự do không quantize được — ép vào grid thì tab sai be bét và nhạc công mất niềm tin ngay lần đầu.

### 6.5 Tính năng "gần như miễn phí"

| Tính năng | Chi phí | Giá trị |
|---|---|---|
| **Streaming partial tab** — đẩy tab mỗi segment đóng | 0đ | Cảm giác nhanh gấp 10 lần, không tốn gì |
| **Confidence gating** — nốt dưới ngưỡng vẽ mờ, không ẩn | 0đ | Nhạc công ghét "mất nốt" hơn "nốt mờ" |
| **Analysis-by-synthesis** — render lại tab → so với input → residual | 0đ (CPU) | Gần như không ai làm; đây là thứ khiến tab tin được |
| **MIDI out** (UART + 2 trở + jack TRS) | +15k | Xuất nốt → synth/DAW. Chính là "core tech" để license |
| **USB Audio Class gadget** (`f_uac2`) | 0đ nếu USB-C có OTG | Cắm laptop → interface 2-in |
| **Recall / loop 16–32 bars** | 0đ (dữ liệu đã có) | Nền của sản phẩm B |
| **Export MIDI + JSON/CSV** | 0đ | v0/v1 có |
| **Export Guitar Pro / MusicXML** | **+1 tuần — v1.1, KHÔNG nằm trong 13 tuần** | Bản v2 ghi 0đ là sai, tự mâu thuẫn với §14 |
| **Phát lại audio trên máy** | **chưa có ở v0** — cần DAC PCM5102 (45k) + jack. Footprint để sẵn, hàn ở rev B nếu G4 đòi | Bản v2 hứa "recall" mà không có đường ra tiếng |
### 6.6 Analysis-by-synthesis (chi tiết)

```
tab đã giải (chuỗi NoteEvent + TabPos)
   │
   ├─► render lại audio: Karplus-Strong (mỗi dây 1 delay line riêng, đúng tuning)
   │   hoặc sample-based (đơn giản hơn, ít RAM hơn)
   │
   ├─► so với input: onset envelope (spectral flux) + chroma (12 bin)
   │
   └─► residual > ngưỡng → nốt đó conf -= 0.3, hoặc bỏ hẳn nếu < 0.3
```

Chỉ chạy khi worker rảnh (queue < 3). Không bao giờ chặn pass-1.

---

### 6.7 Chính sách bỏ segment (bắt buộc, không phải tuỳ chọn)

Nếu `R > 1`, hàng đợi phình vô hạn và máy tụt lại vĩnh viễn — nhạc công đánh 10 phút, tab hiện tới phút thứ 2 rồi dừng. Tệ hơn cả không có tab.

| Điều kiện | Hành vi |
|---|---|
| queue ≤ 2 | xử lý mọi segment, chạy cả pass-2 |
| queue 3–4 | bỏ pass-2, chỉ pass-1 |
| queue ≥ 5 | **bỏ segment**: xử lý cách 1, cách 2, cách 4…; segment bị bỏ vẫn lưu WAV, ghi row `status=skipped` |
| queue ≥ 8 | chuyển chế độ "highlight": chỉ phân tích 1 cửa sổ 5s mỗi 20s, hiện timeline thưa |

UI phải hiện rõ chỗ bị bỏ (khoảng trống có gạch chéo + nhãn "chưa phân tích"), **không được nối liền hai bên** như thể liên tục — đó là bịa nhạc.

---

## 7. Dataset & ground truth

### 7.1 Hex bench rig (làm TUẦN 1, không phải giai đoạn 4)

Đây là sửa quan trọng thứ hai của v2. Ground truth không cần nằm trong sản phẩm.

```
6× piezo disc (27mm) gắn dưới 6 saddle (hoặc kẹp vào 6 dây sau nut)
   │
   ├─► 6× high-Z buffer (3× TLV2372, RRIO, nguồn 5V, bias 2.5V)
   │
   ├─► 3× PCM1808 (mỗi con 2 kênh), I2S slave
   │
   └─► RP2040: 3 I2S receiver qua PIO → USB CDC → PC ghi 6 file wav đồng bộ
```

Chi phí: piezo 6×8k = 48k, TL072 ×3 = 18k, PCM1808 ×3 = 165k, RP2040 Zero = 150k, passives 40k → **~420k**. Không cần Roland GK-3.

**Vì sao piezo chứ không phải hex pickup từ tính:** piezo rẻ hơn 6×, gắn được vào đàn bất kỳ mà không khoét, và với mục đích ground truth thì chất lượng "đủ tách nốt trên từng dây" là đủ (nó không cần hay để nghe).

### 7.2 Thu dataset

| Hạng mục | Số lượng | Chi tiết |
|---|---|---|
| Người chơi | 3–5 | Trình độ khác nhau, ít nhất 1 người chơi lead tốt |
| Nhạc cụ | 2–3 cây | Single coil, humbucker passive, (nếu có) active |
| Nội dung | Scale, lick, chord, improv tự do | Mỗi người 5–8 giờ, tổng 20–40 giờ |
| Tín hiệu | **Song song 2 đường** | (a) DI sạch, (b) DI qua overdrive nhẹ |
| Ground truth | 6 kênh hex | Tự động, không gán tay |

→ Ground truth **hoàn hảo** cho bài toán fingering, tự động, không tốn công gán nhãn.

### 7.3 Chỉ số đánh giá

| Chỉ số | Định nghĩa | Ngưỡng |
|---|---|---|
| **F1 onset** | onset đúng trong ±50ms | ≥ 0.90 (DI sạch, mono) |
| **F1 note** | cao độ đúng | ≥ 0.85 |
| **String accuracy** | % nốt gán đúng dây (GT từ hex) | ≥ 0.85 |
| **Fret accuracy** | % nốt gán đúng phím | ≥ 0.85 |
| **PIR** — Playability Violation Rate | % cluster có thế tay **bất khả thi** (trùng dây / span > 5 / > 4 ngón không barre) | **< 0.5%** |
| **Correction rate** | % nốt nhạc công phải sửa tay trên 100 nốt | < 8% (G4) |
| **R** | thời gian xử lý / độ dài audio, p95 trên SBC | ≤ 0.7 |
| **Noise floor** | pad -20dB, không tín hiệu, màn hình bật | < -90 dBFS |

**PIR là chỉ số quan trọng nhất mà bản v2 thiếu.** Một solver có thể đạt string accuracy 0.9 mà vẫn vô dụng, vì 10% còn lại rơi đúng vào các hợp âm không ai bấm được. Đếm vi phạm vật lý trước, đếm độ chính xác sau.

**Kill criterion:** F1 onset < 0.85 trên DI sạch **và** đã thử preprocessing (noise gate, high-pass 60Hz, loại bỏ đoạn méo) mà không lên → dừng dự án.
## 8. NFR — có số

| # | Hạng mục | Ngưỡng | Cách đo |
|---|---|---|---|
| NFR-1 | Boot → sẵn sàng | < 10s | `systemd-analyze` + timestamp |
| NFR-2 | RAM tổng (4 process) | < 300MB | `smem -t` sau 30 phút |
| NFR-3 | CPU capture | < 5% 1 core | `pidstat -p $(pidof tab-capture) 1` |
| NFR-4 | Audio | 48kHz / 24-bit / 2ch, 0 overrun | `arecord` 60 phút liên tục |
| NFR-5 | Noise floor | < -90 dBFS (20Hz–20kHz, KHÔNG A-weight), màn hình bật, jack cắm guitar nhưng không chơi | FFT 60s, pad -20dB, đo cả khi màn hình đang sáng nền trắng (worst case) |
| NFR-6 | THD+N | > 85dB @1kHz -6dBFS | đo nếu có thiết bị |
| NFR-7 | R (xử lý/độ dài) | **p95 ≤ 0.7**, hard limit 1.0 | log timestamp trong worker |
| NFR-8 | Độ trễ cảm nhận | segment đóng → tab hiện ≤ 12s, queue ≤ 2 | log |
| NFR-9 | UI fps | ≥ 30 @1024×600, ≥ 24 @800×480 | frame time log |
| NFR-10 | Nhiệt sustained | SoC ≥ 1.0GHz sau 30 phút, vỏ < 45°C | stress + sysfs |
| NFR-11a | Tính nhất quán khi cắt điện | 0 file corrupt, 0 DB inconsistent tại MỌI thời điểm KHÔNG phụ thuộc năng lượng tụ | 30 lần rút ĐANG KHI GHI, boot lại, verify DB + đọc lại 10 session |
| NFR-11b | Worst case mất dữ liệu | ≤ 1 segment chưa đóng (≤ 10s audio) | Rút giữa segment |
| NFR-11c | Cơ chế đảm bảo | fsync biên segment + rename() cùng partition + WAL fsync + re-index lúc boot | review code + test rút điện |
| NFR-12 | Dung lượng | 1 giờ ≈ 1.0GB; giữ 10 session gần nhất, cảnh báo < 2GB trống | df + retention job |
| NFR-13 | PIR | < 0.5% | dataset hex |
| NFR-14 | String / fret accuracy | ≥ 0.85 / ≥ 0.85 | dataset hex |
| NFR-15 | Phụ thuộc linh kiện | 0 linh kiện ngoài (tụ, UPS, mạch ngoài) được là điều kiện để đạt NFR-11 | review BOM |

> **Ghi chú:** Kiến trúc đảm bảo nhất quán bằng fsync biên segment + DB transaction fsync + re-index lúc boot (§3.3). Supercap là bảo hiểm, KHÔNG phải cơ chế chính. Không được thiết kế phụ thuộc vào thời gian tụ.
## 9. Rủi ro & cách chặn

| # | Rủi ro | Mức | Hậu quả | Cách chặn |
|---|---|---|---|---|
| R1 | Ground loop từ màn 7" + USB touch | Cao | Ù, noise floor không đạt | LDO riêng cho analog, star ground 1 điểm, ferrite + 100n/10µ trên rail 5V cấp màn hình, ADC đặt xa connector màn |
| R2 | Input headroom | Cao | Clip, F1 sụp | PAD header 1×4 chân 0/−10/−20dB, Rthev ≤ 100Ω (§4.2). KHÔNG dùng công tắc xoay |
| R3 | SD corruption khi mất điện | Cao | Mất bản thu → mất khách | rootfs ro, /data `commit=1`, fsync biên segment, **supercap 1F + power-fail detect** |
| R4 | Thermal throttling | Cao | 1.5→1.0GHz sau 8–15 phút | Tản nhiệt + pad, **đo 30 phút sustained**, log clock 10s |
| R5 | Beat grid ảo | Cao | Tab sai be bét | Free-time là mặc định |
| R6 | Polyphony + méo | TB | Note rác | Chỉ nhận DI trước pedal, single-note mặc định |
| R7 | License model | TB | Không bán được | `models/LICENSE.md`, review trước khi nhúng |
| R8 | H618 không chạy I2S slave | TB | Không có đường ADC | Verify ở G0a. Fallback: RP2040 UAC2 = PROTOTYPE ONLY, không dùng cho bản bán |
| R9 | Màn 7" 450k kém | TB | UX tệ | Mua 2 mẫu 2 shop, chọn |
| R10 | CE-RED nếu có WiFi | Chắc chắn | €1.5–3k | Bán devkit, không hàn anten |
| **R11** | **`rename()` xuyên filesystem → EXDEV** | **Cao** | Mất điện lúc copy = WAV cụt, DB tin là xong | staging nằm trên cùng partition /data (§3.3) + re-index lúc boot |
| R12 | Mất segment cuối khi rút điện | TB | Mất tối đa 10s bản thu | Chấp nhận ở v0 (NFR-11b). Giảm bằng thẻ High Endurance + ring buffer ≥3s. Supercap chỉ là v1.1 |
| **R13** | **SD stall do GC (thẻ rẻ)** | TB | Drop mẫu, mất tiếng | Thẻ High Endurance, ring buffer ≥ 5s (1.5MB), giới hạn ghi |
| **R14** | **Touch không khớp trục trên DRM** | TB | Không bấm được gì | Test `libinput debug-events` ở G0; `LIBINPUT_CALIBRATION_MATRIX` qua udev rule (không cần X11) |
| **R15** | **Hai miền clock (SCKI vs BCK)** | **Cao** | Click lẻ, timestamp trượt dần | ADC master, Pi slave (§4.4.1) |
| R16 | Inrush khi cắm adapter | Thấp | Sập nguồn lúc cắm | Ở v0 không còn supercap → không còn inrush. Nếu lên v1.1 (2×5F) thì thêm trở hạn dòng 2.2Ω |
| **R17** | **Tuple nổ tổ hợp ở hợp âm dày** | TB | Solver treo | Beam 24 + loại sớm theo span/số ngón (§6.3.3) |
| **R18** | **Panel 7" trả EDID sai/không có** | TB | Không có mode, màn đen | Force mode qua kernel cmdline `video=HDMI-A-1:1024x600@60`, fallback 800×480 |
| **R19** | **Thẻ đầy giữa buổi diễn** | TB | Dừng thu, mất đoạn sau | Retention 10 session + cảnh báo < 2GB + log kích thước mỗi phút |
| **R20** | **Model load lại mỗi segment** | TB | Cộng 1–3s vô ích mỗi lần | worker load 1 lần lúc start, ở lại resident |
| R21 | Module PCM1808 không có osc onboard | TB | Phải mua osc rời + hàn pad | Verify ở G0b trước khi đặt PCB |
| R22 | Devkit 5V không đủ cho màn 7" + touch | TB | Sụt áp, màn nháy | Đo droop 5V bằng scope khi gắn màn (tuần 4) |
| R23 | Op-amp không RRIO / không đủ slew ở 5V | Cao | Clip sớm, mất nửa dải động, méo | Dùng TLV2372 (RRIO, 2.7–16V, 2.4V/µs); verify swing ±2.2V + THD ở cả 3 nấc PAD tại G0b |
## 10. Roadmap 13 tuần (có gate)

| Tuần | Việc | Deliverable | Gate |
|---|---|---|---|
| 1 | GATE G0a: cài Armbian, chạy Basic Pitch ONNX trên 30s WAV, đo metric R + nhiệt sustained 30 phút + verify I2S slave | R, nhiệt độ | G0a |
| 2 | GATE G0b (chỉ khi G0a ĐẠT): breadboard PCM1808 + TLV2372, ALSA thu 48k/24bit, đo noise floor + overrun | 60 phút 0 overrun; noise < −90dBFS | G0b |
| 2 | Hex bench rig (6 piezo + RP2040), thu take đầu | 6 wav đồng bộ | — |
| 2–7 | Thu DI + hex đều mỗi tuần: 4h/tuần (scale, lick, chord, improv, cả sạch và méo nhẹ) | ≥ 24h (6 tuần × 4h) có ground truth từng dây trước G2a mức TỐI THIỂU, không phải mục tiêu | — |
| 3 | `proto` + `store` (sqlite schema, WAL, re-index lúc boot) + `audio-capture` (alsa mmap, segment writer) | Ghi 60 phút, 0 drop, kill -9 không mất segment | **G1a** |
| 4 | UI: DRM/KMS dumb buffer + page flip kép + đo fps + libinput | Scroll 500 dòng @60/30fps, touch đúng trục | **G1b** |
| 5–6 | `tabrender`: tiny-skia + swash, khuông tab, số thế tay, free-time scroll | Vẽ 1 tab từ JSON | — |
| 7 | `solver`: cluster + beam + DP, tuning/capo, PIR | PIR < 0.5%, string acc ≥ 0.85 trên dataset hex | **G2a** |
| 8 | `infer`: ort load-dynamic + Basic Pitch + YIN + int8 nếu cần; pipeline đầy đủ | Đánh đàn → tab hiện, R ≤ 0.7 | **G2b** |
| 9–10 | PCB rev A (analog + nguồn + header hex/RP2040/PCM5102), đóng hộp, đo nhiệt | 1 bộ, 30 phút không throttle, noise < -90dBFS | **G3** |
| 11 | Field test 3–5 nghệ sĩ, thu correction pairs | Log sửa tay + video | **G4** |
| 12 | Build 5 bộ, fix theo G3/G4 | 5 unit | — |
| 13 | Viết bài publish + hồ sơ grant | Draft HardwareX / Hackaday | — |

> **Ghi chú:** G2a ở tuần 7 cần ≥25h dataset hex. Nếu chỉ thu ở tuần 2 thì G2a không thể đạt và phải dời gate không được hạ ngưỡng PIR để cho kịp.

> **Ghi chú G0a:** G0a KHÔNG ĐẠT (R > 1.0) → dừng dự án, không mua Bảng B, không đặt PCB.

### Gate criteria

| Gate | Phải đạt hết |
|---|---|
| **G0** | 60 phút thu 0 overrun; noise floor < -90dBFS **khi màn bật**; I2S slave chạy; F1 onset ≥ 0.90 / F1 note ≥ 0.85 trên DI sạch mono; **R ≤ 0.8 cho 30s audio trên SBC**; không ground loop |
| **G1a** | 60 phút, 0 drop; `kill -9` giữa segment → boot lại re-index được, 0 mất |
| **G1b** | ≥ 30fps scroll @1024×600; touch đúng trục sau calibration |
| **G2a** | PIR < 0.5%; string acc ≥ 0.85; fret acc ≥ 0.85 |
| **G2b** | R p95 ≤ 0.7 end-to-end; 3 nghệ sĩ đọc được tab; correction < 15% |
| **G3** | 30 phút sustained ≥ 1.0GHz, vỏ < 45°C; 30 lần rút điện 0 corrupt, shutdown ≤ 600ms |
| **G4** | Correction < 8%; ≥ 2/5 nói "sẽ dùng"; ≥ 3/5 nói "không cần DAC" (nếu không → rev B có DAC) |

**Thang fallback khi R không đạt (theo thứ tự, không nhảy bước):**
`R > 0.8` → int8 quantize + cắt context window → `R vẫn > 1.0` → chỉ chạy YIN mono (v0 vốn single-note) → `R vẫn > 1.5` → mới xét đổi SBC (Radxa Zero 3W) và **chấp nhận BOM +200k, mất mốc €110**.
## 11. Chi phí & thương mại

| Hạng mục | Số tiền |
|---|---|
| Vốn tối thiểu tới G0a | ~900k (Pi + thẻ + nguồn). Chưa mua gì analog |
| Tới G0b | +~260k |
| Tới G2b | +màn 7" ~450–600k |
| Tới G3 (PCB rev A) | +~300–500k |
| **Tổng tới bản mẫu hoàn chỉnh** | **~1.9–2.2M** (đã giảm ~150–200k so với v3.1 nhờ bỏ supercap + TL072 ×2 + buck 9V) |
| BOM 500 bộ | ~1.35–1.45M |
| BOM 3.000 bộ | ~1.15M |

**Bảng giá (hai thị trường, hai câu chuyện):**

| SKU | VN | Quốc tế | Ghi chú |
|---|---|---|---|
| Devkit (board + Pi + panel + firmware, không vỏ) | 3.9M | €149 | Bán cho maker / giảng viên / người muốn tự in vỏ |
| Boxed | 6.5M | €229 | Kênh: TikTok Shop + group nhạc công (VN), Reverb + Etsy (EU/US) |
| So sánh định vị | "ngang giá Boss RC-500" | "same price as a looper, does what a looper can't" | Looper không cho bạn biết bạn vừa đánh gì |

**Chiến lược:**
1. Bán **devkit** trước — không vỏ, không CE-RED (không hàn anten), 20–50 bộ, thu feedback.
2. Đóng hộp sau khi G4 đạt.
3. **Margin thật nằm ở phụ kiện + dịch vụ**: preset pack, IR, "phân tích bản thu của bạn", bản màu giới hạn.

**Về license core tech:** đừng bán license khi chưa có sản phẩm chứng minh. Nhưng publish paper + đăng ký bảo hộ kiểu dáng sớm để có dấu thời gian.
## 12. Việc phải làm ngay (tuần này)

1. [ ] Đặt Bảng A: Orange Pi Zero 3 2GB + microSD 32GB High Endurance + nguồn USB-C 5V/3A
2. [ ] Cài Armbian, SSH vào được, cập nhật, đo nhiệt idle
3. [ ] Chuẩn bị 1 file WAV 30s bất kỳ (không cần guitar, không cần ADC)
4. [ ] Chạy Basic Pitch ONNX trên file đó, đo thời gian xử lý → tính R = t_xử_lý / 30
5. [ ] Stress CPU 30 phút, ghi lại xung nhịp sustained + nhiệt vỏ
6. [ ] Đọc tài liệu H618: xác nhận I2S slave có hỗ trợ hay không
7. [ ] Chưa mua: PCM1808, TLV2372, jack, màn, osc, PCB (supercap đã bị bỏ khỏi thiết kế)

> **GHI CHÚ:** 7 việc trên là toàn bộ G0a. Xong mới được mua Bảng B.


## 13. Những điểm CHƯA chắc — phải verify, KHÔNG được tin

| # | Điểm | Cách verify | Ảnh hưởng nếu sai |
|---|---|---|---|
| 1 | Giá linh kiện trong BOM | Check từng shop trước khi đặt | BOM ±20% |
| 2 | H618 chạy I2S **slave** | Logic analyzer + ALSA `simple-audio-card` | Phải dùng RP2040 từ v0 (+150k, +1 tuần) |
| 3 | Chân I2S trên header (BCK/LRCK/DIN) | **Schematic chính thức + `gpioinfo`**, không theo ảnh board | Board rev A sai chân → làm lại |
| 4 | PCM1808: VCC/DVDD, full-scale, bảng strap FMT/MD0/MD1 | **Datasheet TI**, đọc trước khi layout | Sai strap = không ra data; sai full-scale = mất headroom |
| 5 | USB-C của Zero 3 có OTG | Thực nghiệm | Mất tính năng UAC2 gadget |
| 6 | Slint license cho embedded | Hỏi sales nếu muốn dùng (khuyến nghị: không dùng) | Không bán được ở EU |
| 7 | PCM3168A có hàng VN | Thegioiic / Mouser | Chỉ ảnh hưởng v1 |
| 8 | R của Basic Pitch trên A53 | Đo thật ở G0 | Quyết định có phải xuống mono |
| 9 | Màn 7" 450–550k đủ tốt | Mua 2 mẫu | UX |
| 10 | Panel trả EDID gì | `modetest` / kernel log | Màn đen, phải force mode |
| 11 | Năng lượng supercap đủ 600ms | **Đo bằng scope**, không tính giấy | Hỏng DB khi mất điện |
| 12 | Piezo dưới saddle tách được nốt | Test trước khi làm hex rig | Không có ground truth |
| 13 | `rename()` cùng filesystem | `df` hai đường dẫn trước khi code | EXDEV, mất atomic |
| 14 | Module PCM1808 có osc 12.288MHz onboard? | Nhìn module thật ở G0b | Mua thừa osc hoặc thiếu clock |
| 15 | Zero 3 có đúng 1× USB-A + 1× USB-C? | Nhìn board thật | Thiết kế thừa hub |
| 16 | Rút điện giữa segment có mất DB không? | Test 30 lần ở G1a | Mất bản thu của khách |
| 17 | Op-amp 5V swing ±2.2V và THD ổn ở cả 3 nấc PAD? | Scope + loopback ở G0b | Clip sớm / méo, phải đổi op-amp |

---

## 14. Câu hỏi — ĐÃ CHỐT

| Câu hỏi | Chốt |
|---|---|
| Nhạc cụ nào trước? | **Guitar.** Bass là biến thể cấu hình (`Tuning::Bass4`), không phải sản phẩm thứ hai. Keyboard: không làm |
| Hiện tên hợp âm song song với tab? | **v1.1**, +1 tuần UI. Không nằm trong 13 tuần |
| Export Guitar Pro / MusicXML? | **v1.1**, +1 tuần. v0/v1 chỉ MIDI + JSON/CSV |
| Ngôn ngữ UI? | **Tiếng Việt + tiếng Anh**, chuyển trong settings. Chuỗi lưu trong `i18n/*.toml`, không hard-code |
| v0 poly hay single? | **Single-note ship, poly sau flag** (§0 Q1) |
| Màn cảm ứng sửa nốt? | **v0 read-only** (§0 Q2) |
| Phát lại audio trên máy? | **v0 không DAC**, footprint để sẵn (§0 Q3) |
| Nếu Basic Pitch chậm? | int8 → YIN mono → mới đổi SBC (§0 Q4) |
| Nguồn bản bán rev A | 5V USB-C thuần (ít part) hay 9V pedalboard center-negative (+1 buck, gắn được pedalboard)? **CHƯA CHỐT** — chỉ ảnh hưởng rev A và giá bán |

---

*Hết PLAN_A_01 v3.3. Mọi số trong file này là mục tiêu cần đo, không phải kết quả đã đạt.*