# PLAN_A_01 — Tab realtime (async) cho nhạc công
**Version:** 3.1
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
| 11 | Supercap 0.1F "đủ 1.5s" | **1F + power-fail detect + cắt nguồn màn hình bằng MOSFET, mục tiêu shutdown ≤600ms** | 0.1F chỉ chứa 0.24J → 5W tải thì cạn sau ~47ms. Số cũ sai một bậc |
| 12 | ADC slave, MCLK từ osc ngoài | **ADC = I2S master (SCKI 12.288MHz), Pi = slave** | BCK/LRCK từ Pi mà SCKI từ osc khác = hai miền clock → trượt mẫu định kỳ, click, timestamp lệch |
| 13 | Solver Viterbi tuần tự từng nốt | **Cluster onset + beam tuple + DP cấp hợp âm** | Viterbi tuần tự không biểu diễn được "3 nốt cùng lúc", nên mọi ràng buộc vật lý của hợp âm đều vô hiệu |
| 14 | Thiếu THRU analog | **THRU buffer riêng, 0ms, độc lập hoàn toàn với ADC** | Sân khấu: amp phải nhận tiếng kể cả khi Pi treo. Đây là yêu cầu an toàn, không phải tính năng |
| 15 | Thiếu rail 5V analog + chế độ chân ADC | **LDO 5V riêng cho VCC, 3.3V riêng cho DVDD, bảng strap MD0/MD1/FMT** | Cấp VCC từ buck chung là nhiễu số đi thẳng vào ADC 24-bit |
| 16 | "export Guitar Pro 0đ" | **v0/v1: MIDI + JSON. Guitar Pro/MusicXML = v1.1 (+1 tuần), ngoài roadmap 13 tuần** | Bản cũ tự mâu thuẫn với §14 |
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
JACK IN ──► [ESD] ──► TL072-A ──► PAD switch ──► TL072-B ──► RC ──► PCM1808 AINL
   │        (1MΩ)      bias 4.5V    0/-10/-20dB   bias 2.5V          │
   │                                                                 │
   └──► TL072-C (thru buffer) ──► JACK THRU ──► amp / pedal          │
                                                                     │
                        I2S: SCKI 12.288MHz (osc) → ADC là MASTER    │
                                      BCK/LRCK/DATA → Pi là SLAVE ───┘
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
### 4.2 Analog front end

Chuỗi tín hiệu, đúng thứ tự:

```
JACK IN (6.35mm, mono)
  │
  ├─ TVS ESD xuống GND/5V  +  P-MOS chống đảo cực (nếu cấp nguồn qua jack)
  ├─ R 1MΩ xuống AGND                    ← trở kháng vào cho pickup
  │
  ├──────────────────────────────────────────────► nhánh THRU
  │                                                   │
  ▼                                                   ▼
TL072-A: buffer, gain=1                        TL072-C: buffer, gain=1
nguồn +9V, bias = 4.5V                          bias 4.5V
(divider 2×10k + 10µF)                                │
  │                                              AC 10µF + 100k xuống AGND
  ▼                                                   │
PAD switch  0dB / -10dB / -20dB                  R 1k series + 100pF
(R 0Ω / 3k3+1k / 10k+1k, công tắc cơ)                 │
  │                                                   ▼
AC coupling 1µF film + 100nF C0G                 JACK THRU ──► amp
  │
  ▼
TL072-B: buffer, bias = 2.5V  (= VCC_ADC / 2)
  │
  ├─ RC chống alias/EMI: 100Ω series + 1nF xuống AGND
  ▼
PCM1808 AINL   (AINR: nối 1µF xuống AGND = kênh dự phòng, có pad hàn ra ngoài)
```

**Vì sao 2 tầng buffer:** tầng A giữ trở kháng vào cao cho pickup; tầng B lái được tụ AC + trở vào của ADC mà không cắt bass. Một tầng vẫn chạy nhưng suy giảm ở 40Hz — đúng nốt E dây 6, nốt quan trọng nhất của guitar/bass.

**Bias — nói một lần cho hết nhầm lẫn (bản v2 viết sai chỗ này):**

| Tầng | Nguồn opamp | Bias | Vì sao |
|---|---|---|---|
| TL072-A (trước PAD) | +9V | **4.5V** | đối xứng quanh 9V → swing ±4.5V, đủ cho humbucker active và boost pedal |
| TL072-B (lái ADC) | +9V | **2.5V = VCC_ADC/2** | ADC chạy 5V thì điểm giữa là 2.5V. Lệch điểm này = mất nửa dải động |
| TL072-C (THRU) | +9V | 4.5V | chỉ cần đối xứng, không đi vào ADC |

Giữa A và B **bắt buộc có tụ AC** — đó là thứ cho phép hai tầng chạy hai bias khác nhau. Không có tụ thì 4.5V và 2.5V đánh nhau.

**Headroom (rủi ro số 2, §9):**

| Loại pickup | Đỉnh thực tế | PAD |
|---|---|---|
| Single coil vintage | 200–400mV | 0dB |
| Humbucker passive | 0.5–1.2V | 0 hoặc -10dB |
| Humbucker active (EMG) | 1.5–3V | -10 / -20dB |
| Có boost pedal trước | tới 5V | -20dB |

Không có PAD = clip khi khách cắm cây đàn active. Công tắc cơ 5k cứu cả sản phẩm. PAD đặt **sau** tầng A để không làm thay đổi trở kháng vào.

**THRU — bắt buộc, không phải tuỳ chọn:** nếu Pi treo giữa buổi diễn mà tiếng đàn đi qua Pi thì đó là thảm hoạ sân khấu. THRU lấy tín hiệu **trước** PAD và **trước** ADC, buffer riêng, AC couple ở ngõ ra để không mang DC 4.5V sang pedal của khách.
### 4.3 Nguồn

```
9V/2A DC jack ──► P-MOS đảo cực ──►┬──► MP1584 buck (9V→5.1V, 3A, 1.5MHz) ──► LC ──► 5V_SYS
                                   │                                                    │
                                   │                    ┌───────────────────────────────┼──────────────┐
                                   │                    ▼                               ▼              ▼
                                   │            5V_DISP (qua MOSFET              supercap 1F 5.5V   Pi qua USB-C
                                   │             + ferrite + 100n/10µ)            + ideal diode
                                   │
                                   ├──► LDO 5V analog (TPS7A4901, 150mA) ──► 5V_A ──► PCM1808 VCC
                                   │                                              │
                                   │                                              └──► LDO 3.3V (TPS7A2033) ──► PCM1808 DVDD, osc
                                   │
                                   ├──► RC (100Ω + 100µF) ──► 9V_A ──► opamp V+
                                   │
                                   └──► divider ──► comparator ──► GPIO "POWER_FAIL"
```

**Bốn rail, bốn mục đích:**

| Rail | Cấp cho | Nguồn | Vì sao tách |
|---|---|---|---|
| 5V_SYS | Pi, thẻ nhớ, supercap | buck | tải lớn, nhiễu số |
| 5V_DISP | màn 7" (backlight boost 100–500kHz) | buck + ferrite + MOSFET | **nguồn nhiễu số 1**. Cắt được bằng MOSFET khi mất điện |
| 5V_A | PCM1808 VCC | LDO tuyến tính từ 9V | 24-bit ADC mà ăn buck chung là mất 15–20dB noise floor |
| 3.3V_A | PCM1808 DVDD, osc 12.288MHz | LDO từ 5V_A | clock sạch = jitter thấp |

- **Bỏ LM2596.** 150kHz, hài rơi thẳng vào băng audio. MP1584 1.5MHz thì hài nằm trên băng, lọc LC là sạch.
- **Chân ADC phải strap đúng, không để nổi** (đọc datasheet trước khi layout, ghi bảng strap vào schematic):

| Chân | Giá trị v0 | Ý nghĩa |
|---|---|---|
| FMT | theo datasheet, chọn **I2S 24-bit** | định dạng bus |
| MD1/MD0 | theo datasheet, chọn **master, 256fs** | ADC phát BCK/LRCK |
| SCKI | 12.288MHz từ osc | 256 × 48k |
| BYPAS / OSR | mặc định (không bypass) | giữ filter nội |

  *(Điền số cụ thể từ datasheet TI PCM1808 vào schematic — **không đoán từ memory**.)*

**Power-fail detect (bản v2 thiếu hoàn toàn, đây là lỗi nghiêm trọng):**
Có supercap mà không có tín hiệu báo mất điện thì tụ chỉ kéo dài thêm 50ms trước khi chết — vô nghĩa. Cần:
1. Divider từ **9V trước buck** → comparator (nửa TL072-D còn thừa, hoặc MCP6541 8k) so với 3.3V ref → GPIO.
2. Cạnh xuống của GPIO đó (IRQ, không polling) → supervisor: **cắt MOSFET 5V_DISP ngay bằng phần cứng** (chân comparator cũng lái gate MOSFET), rồi `sync` + `poweroff`.
3. Đo lại: từ lúc rút jack đến lúc kernel dừng, bằng scope.

**Supercap — tính lại cho đúng (số của bản v2 sai một bậc):**

Năng lượng thực lấy ra: `E = ½·C·(V1² − V2²)`.
- 0.1F xả 5.0→4.5V: `E = 0.5 × 0.1 × (25 − 20.25) = 0.238 J` → tải 5W thì cạn sau **~48ms**. Không đủ để `sync`.
- Cần shutdown ≤600ms với tải Pi không màn hình (~2.5–3W): `E ≈ 3 × 0.6 = 1.8J` → với Δ(25−20.25)=4.75: `C ≥ 1.8/ (0.5×4.75) ≈ 0.76F`.
- **Chốt: 2× 5F 2.7V mắc nối tiếp (= 2.5F / 5.4V, ESR ≈ 60–100mΩ) + 2× 100kΩ cân bằng + trở hạn dòng 1Ω.** LÝ DO ĐỔI: 1F 5.5V dạng đồng xu có ESR 20–30Ω → ở 0.8A sụt 16–24V, KHÔNG cấp nổi 1A, chỉ dùng được cho backup RTC. Tụ 2.7V dạng trụ có ESR mΩ. Tính lại: xả 5.0→4.7V (Pi PMIC cảnh báo dưới 4.6V) → E = ½×2.5×(25−22.09) = 3.6J → tải 3W ≈ 1.2s (gấp đôi mục tiêu 600ms).
- Cắt màn hình là điều kiện của con số trên: màn 7" chiếm 50–65% tải. Không cắt thì 1F cũng không đủ.
- Cộng thêm: rootfs read-only + `/data` mount `commit=1` + fsync ở biên segment → lúc mất điện chỉ cần sync phần dở, không cần ghi lại gì lớn.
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
- **ADC = I2S master.** Osc 12.288MHz → SCKI; PCM1808 tự chia ra BCK/LRCK.
- **Pi = I2S slave.** Một miền clock duy nhất, không trượt.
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

### 4.7 BOM (giá tham khảo VN, 1 bộ mẫu — **verify lại từng dòng trước khi đặt**)

| Nhóm | Linh kiện | Giá (VND) | Nguồn |
|---|---|---|---|
| SBC | Orange Pi Zero 3 2GB | 650k | Shopee/Lazada |
| Màn hình | 7" HDMI + touch USB, bare PCB, 1024×600 | 520k | Shopee |
| ADC | PCM1808 module | 60k | Thegioiic |
| Clock | Osc 12.288MHz | 25k | Shopee/Mouser |
| Opamp | TL072CD ×2 | 10k | Banlinhkien |
| Nguồn analog | LDO 5V (TPS7A4901) | 30k | Mouser |
| Nguồn số | LDO 3.3V (TPS7A2033) | 20k | Mouser |
| Buck | MP1584 module | 18k | Hshop |
| Supercap | 1F 5.5V | 40k | Shopee |
| Diode/MOS | ideal diode + P-MOS + 1N5819 | 15k | Hshop |
| Power-fail | MCP6541 (hoặc dùng TL072-D) | 8k | Mouser |
| Passives | R/C film/C0G/ferrite/TVS | 25k | nhiều shop |
| Jack | 2× 6.35mm (IN + THRU) + MIDI TRS | 20k | Nshop |
| PCB | 2 lớp 5 pcs (JLCPCB) | 120k | JLCPCB |
| Lưu trữ | microSD 32GB **High Endurance** | 160k | Shopee Mall |
| Tản nhiệt | nhôm 20×20×10 + pad nhiệt | 30k | Shopee |
| Cơ khí | hộp ABS + mặt acrylic laser + standoff | 175k | Nshop + xưởng laser |
| Adapter | 9V/2A (bản v2 thiếu dòng này) | 90k | Shopee |
| Cáp | mini-HDMI, USB-C, ribbon, header | 40k | Shopee |
| Nút | tactile + nút nguồn + công tắc PAD | 25k | Nshop |
| **TỔNG (1 bộ mẫu)** | | **~2.08M** | ≈ €70 |
| **+ dự phòng 10%** (cháy, mua sai, ship 2 lần) | | **~2.29M** | |

**Cho 500 bộ:** SBC ~520k, màn ~420k, PCB ~25k, linh kiện ~250k, cơ khí ép nhựa ~50k (khuôn 2.5M/500), adapter ~60k, thẻ ~95k, lắp+test ~80k → **~1.35–1.45M/bộ**.
Cho 3.000 bộ: ~1.15M/bộ.

> ⚠️ **Đừng cố xuống dưới 2.0M ở bản mẫu.** Cắt vào tản nhiệt / supercap / mặt laser-cut / LDO analog là tự bắn vào chân: máy throttle, mất bản thu, hoặc noise floor không bao giờ đạt.
> Đừng so BOM mẫu với BOM 500 bộ — mẫu luôn đắt hơn 35–45% vì mua lẻ 1 con.
### 4.8 Thiết bị đo cần mua (không tính vào BOM)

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
   ├─► 6× high-Z buffer (3× TL072, bias 2.5V)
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
| NFR-11a | Tính nhất quán khi cắt điện | 0 file corrupt, 0 DB inconsistent tại MỌI thời điểm, không phụ thuộc năng lượng tụ | 30 lần rút ĐANG KHI GHI, sau đó boot và verify DB + đọc lại 10 session |
| NFR-11b | Vai trò thực của supercap | Chỉ đóng segment cuối + fsync ≤ 150ms (KHÔNG yêu cầu poweroff hoàn chỉnh) | scope đo thời gian từ POWER_FAIL tới khi tiến trình capture exit |
| NFR-11c | Worst case mất dữ liệu | ≤ 1 segment chưa đóng (≤ 10s audio) | kiểm bằng cách rút giữa segment |
| NFR-12 | Dung lượng | 1 giờ ≈ 1.0GB; giữ 10 session gần nhất, cảnh báo < 2GB trống | df + retention job |
| NFR-13 | PIR | < 0.5% | dataset hex |
| NFR-14 | String / fret accuracy | ≥ 0.85 / ≥ 0.85 | dataset hex |

> **Ghi chú:** Kiến trúc đảm bảo nhất quán bằng fsync biên segment + DB transaction fsync + re-index lúc boot (§3.3). Supercap là bảo hiểm, KHÔNG phải cơ chế chính. Không được thiết kế phụ thuộc vào thời gian tụ.
## 9. Rủi ro & cách chặn

| # | Rủi ro | Mức | Hậu quả | Cách chặn |
|---|---|---|---|---|
| R1 | Ground loop từ màn 7" + USB touch | Cao | Ù, noise floor không đạt | LDO riêng cho analog, star ground 1 điểm, ferrite + 100n/10µ trên 5V_DISP, ADC đặt xa connector màn |
| R2 | Input headroom | Cao | Clip, F1 sụp | PAD cơ 0/-10/-20dB + công tắc mặt máy |
| R3 | SD corruption khi mất điện | Cao | Mất bản thu → mất khách | rootfs ro, /data `commit=1`, fsync biên segment, **supercap 1F + power-fail detect** |
| R4 | Thermal throttling | Cao | 1.5→1.0GHz sau 8–15 phút | Tản nhiệt + pad, **đo 30 phút sustained**, log clock 10s |
| R5 | Beat grid ảo | Cao | Tab sai be bét | Free-time là mặc định |
| R6 | Polyphony + méo | TB | Note rác | Chỉ nhận DI trước pedal, single-note mặc định |
| R7 | License model | TB | Không bán được | `models/LICENSE.md`, review trước khi nhúng |
| R8 | H618 không chạy I2S slave | TB | Không có đường ADC | Verify Gate 0. Fallback: RP2040 UAC2 ngay từ v0 |
| R9 | Màn 7" 450k kém | TB | UX tệ | Mua 2 mẫu 2 shop, chọn |
| R10 | CE-RED nếu có WiFi | Chắc chắn | €1.5–3k | Bán devkit, không hàn anten |
| **R11** | **`rename()` xuyên filesystem → EXDEV** | **Cao** | Mất điện lúc copy = WAV cụt, DB tin là xong | staging nằm trên cùng partition /data (§3.3) + re-index lúc boot |
| **R12** | **Supercap không đủ năng lượng** | **Cao** | Không kịp sync = hỏng DB | 1F + cắt màn hình bằng MOSFET + comparator §4.3 |
| **R13** | **SD stall do GC (thẻ rẻ)** | TB | Drop mẫu, mất tiếng | Thẻ High Endurance, ring buffer ≥ 5s (1.5MB), giới hạn ghi |
| **R14** | **Touch không khớp trục trên DRM** | TB | Không bấm được gì | Test `libinput debug-events` ở G0; `LIBINPUT_CALIBRATION_MATRIX` qua udev rule (không cần X11) |
| **R15** | **Hai miền clock (SCKI vs BCK)** | **Cao** | Click lẻ, timestamp trượt dần | ADC master, Pi slave (§4.4.1) |
| **R16** | **Thiếu adapter / inrush supercap** | TB | Sập nguồn lúc cắm | Adapter 9V/2A trong BOM, trở hạn dòng 10Ω |
| **R17** | **Tuple nổ tổ hợp ở hợp âm dày** | TB | Solver treo | Beam 24 + loại sớm theo span/số ngón (§6.3.3) |
| **R18** | **Panel 7" trả EDID sai/không có** | TB | Không có mode, màn đen | Force mode qua kernel cmdline `video=HDMI-A-1:1024x600@60`, fallback 800×480 |
| **R19** | **Thẻ đầy giữa buổi diễn** | TB | Dừng thu, mất đoạn sau | Retention 10 session + cảnh báo < 2GB + log kích thước mỗi phút |
| **R20** | **Model load lại mỗi segment** | TB | Cộng 1–3s vô ích mỗi lần | worker load 1 lần lúc start, ở lại resident |
## 10. Roadmap 13 tuần (có gate)

| Tuần | Việc | Deliverable | Gate |
|---|---|---|---|
| **1–2** | **GATE 0**: breadboard PCM1808 + TL072, ALSA thu trên chính SBC, đo noise/sustained/chậm | 60 phút thu 0 overrun; noise floor; R của Basic Pitch trên 30s | **G0** |
| 2 | Hex bench rig (6 piezo + RP2040), thu take đầu | 6 wav đồng bộ | — |
| 2–7 | Thu DI + hex đều mỗi tuần: 4h/tuần (scale, lick, chord, improv, cả sạch và méo nhẹ) | ≥ 25h có ground truth từng dây trước G2a | — |
| 3 | `proto` + `store` (sqlite schema, WAL, re-index lúc boot) + `audio-capture` (alsa mmap, segment writer) | Ghi 60 phút, 0 drop, kill -9 không mất segment | **G1a** |
| 4 | UI: DRM/KMS dumb buffer + page flip kép + đo fps + libinput | Scroll 500 dòng @60/30fps, touch đúng trục | **G1b** |
| 5–6 | `tabrender`: tiny-skia + swash, khuông tab, số thế tay, free-time scroll | Vẽ 1 tab từ JSON | — |
| 7 | `solver`: cluster + beam + DP, tuning/capo, PIR | PIR < 0.5%, string acc ≥ 0.85 trên dataset hex | **G2a** |
| 8 | `infer`: ort load-dynamic + Basic Pitch + YIN + int8 nếu cần; pipeline đầy đủ | Đánh đàn → tab hiện, R ≤ 0.7 | **G2b** |
| 9–10 | PCB rev A (analog + nguồn 4 rail + power-fail + supercap + header hex/RP2040/PCM5102), đóng hộp, đo nhiệt | 1 bộ, 30 phút không throttle, noise < -90dBFS | **G3** |
| 11 | Field test 3–5 nghệ sĩ, thu correction pairs | Log sửa tay + video | **G4** |
| 12 | Build 5 bộ, fix theo G3/G4 | 5 unit | — |
| 13 | Viết bài publish + hồ sơ grant | Draft HardwareX / Hackaday | — |

> **Ghi chú:** G2a ở tuần 7 cần ≥25h dataset hex. Nếu chỉ thu ở tuần 2 thì G2a không thể đạt và phải dời gate không được hạ ngưỡng PIR để cho kịp.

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
| BOM 1 bộ mẫu | ~2.08M |
| Dự phòng 10% | ~0.21M |
| Thiết bị đo (logic analyzer, scope cũ, đồng hồ) | ~800k |
| Hex bench rig | ~420k |
| **Vốn tối thiểu tới Gate 2** | **~3.5M (~€120)** |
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

**Mua**
1. [ ] Orange Pi Zero 3 2GB + 2 màn 7" từ 2 shop khác nhau + PCM1808 module
2. [ ] USB logic analyzer 8ch (nếu chưa có) + adapter 9V/2A
3. [ ] Osc 12.288MHz, TL072 ×2, LDO 5V/3.3V, MCP6541, supercap 1F

**Đo (đây là phần quyết định sống còn)**
4. [ ] Breadboard: jack → TL072-A → PAD → TL072-B → PCM1808 → I2S vào Pi
5. [ ] `arecord -D hw:X -f S24_3LE -r 48000 -c 2` 60 phút → 0 overrun?
6. [ ] I2S **slave** có chạy không (`bitclock-master` trỏ về codec)?
7. [ ] Noise floor khi màn bật vs tắt (FFT, pad -20dB)
8. [ ] Ground loop: thu im lặng, so phổ khi cắm/rút HDMI
9. [ ] Thermal: stress 30 phút, log clock mỗi 10s
10. [ ] Touch: `libinput debug-events`, calibration matrix
11. [ ] USB-C có OTG thật? (`dmesg` khi cắm vào laptop)
12. [ ] HDMI: force `1024x600@60`, thử fallback 800×480

**Đo phần mềm**
13. [ ] Basic Pitch ONNX trên chính con Pi, 30s audio, 5 lần → R
14. [ ] Nếu R > 0.8: quantize int8, đo lại
15. [ ] Thu 20 take DI thật (sạch / méo nhẹ / có pedal), gán ground truth tay
16. [ ] Tính F1 onset/note → **quyết định go/no-go**

**Chuẩn bị cho solver**
17. [ ] Dựng hex rig, thu 1 giờ đầu, kiểm tra 6 kênh tách được nốt
18. [ ] Viết `PIR` checker trước khi viết solver (đo trước, tối ưu sau)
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

---

*Hết PLAN_A_01 v3.0. Mọi số trong file này là mục tiêu cần đo, không phải kết quả đã đạt.*