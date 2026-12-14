=========================================================================
A — "TAI THỨ HAI"  |  TAB TỰ ĐỘNG CHO NHẠC CÔNG
README + PLAN  ·  v0.1  ·  08/12/2026
=========================================================================

MỤC LỤC
  0. Tóm tắt một trang
  1. Vấn đề
  2. Phạm vi (trong / ngoài)
  3. Quyết định thiết kế #1 — bỏ realtime, dùng async
  4. Kiến trúc hệ thống
  5. Tín hiệu & phần cứng tối thiểu
  6. Model & giấy phép
  7. Fingering solver — chỗ tạo ra hào
  8. Dữ liệu: note-event + take bundle
  9. UI / UX
 10. Đo lường & tiêu chí nghiệm thu (gate)
 11. Cấu trúc repo
 12. Chạy thử
 13. File cấu hình
 14. PLAN 12 tuần
 15. Rủi ro & cách chặn
 16. Kinh doanh (ngắn)
 17. Publish
 18. Câu hỏi mở

=========================================================================
0. TÓM TẮT MỘT TRANG
=========================================================================

Sản phẩm: một app/hộp ghi lại buổi chơi của nhạc công, tự động chuyển
thành TAB (dây nào, phím nào), hiển thị sau 30–120 giây, cho xem lại,
đánh lại, export MIDI / MusicXML / Guitar Pro.

Cam kết cốt lõi — và đây là chỗ khác biệt với mọi thứ trên thị trường:

    KHÔNG hứa "tab trong 100ms". Hứa "tab trong 1–2 phút".

Ràng buộc này làm dự án rẻ đi khoảng 10 lần và khó-xong-bởi-một-người
trở thành khó-xong-trong-12-tuần:

  - Không cần chip audio chuyên dụng, không Daisy, không FPGA, không RTOS.
  - Không cần codec 24/96 với clock chính xác ppm.
  - Không cần jitter < 1ms.
  - Chỉ cần: ghi âm ổn định + CPU/GPU + màn hình.

Đổi lại, độ khó chuyển sang chỗ khác: ĐỘ CHÍNH XÁC và ĐỘ ĐỌC ĐƯỢC
của tab, chứ không phải độ trễ. Đó là chỗ ta thắng, vì ta có thể dùng
model nặng (poly, beat grid, fingering DP) mà realtime không bao giờ
được phép.

Hào (moat) thật: bộ chuyển "nốt → ngón" (fingering solver) + dataset
thu bằng hex pickup + trải nghiệm trên sân khấu. Không phải model AI.

=========================================================================
1. VẤN ĐỀ
=========================================================================

Nhạc công improvise xong thường quên mình vừa đánh gì. Hệ quả:

  - Mất ý tưởng ngay tại chỗ (ý tưởng tốt nhất thường là cái không nhớ).
  - Không tái tạo được để luyện lại / thu lại / gửi cho band.
  - Chuẩn bị backing track phải ngồi transcribe bằng tai — chậm và sai.
  - Trong ban nhạc, người chơi không có cách nào nói "chỗ này tôi vừa
    đánh câu gì" mà không ngồi đàn lại.

Giải pháp hiện có và chỗ họ để trống:

  - Moises.ai        : tách stem, hợp âm, tempo. Không tab, không fingering.
  - AnthemScore      : audio → score. Chậm, thiên piano, không guitar-specific.
  - Chordify         : hợp âm từ YouTube. Chỉ hợp âm, không tab.
  - RipX / Melodyne  : sửa nốt hậu kỳ. Đắt, không live.
  - NeuralNote       : piano → MIDI plugin. Không dây/phím.

→ Khoảng trống: "tai thứ hai" cho người ĐANG CHƠI, hiểu nhạc cụ cụ thể
   (dây, phím, thế tay), phục vụ trên sân khấu và trong buổi tập.
   Moises phục vụ người đang mix. Ta phục vụ người đang đánh.

=========================================================================
2. PHẠM VI
=========================================================================

TRONG (v1):
  - Ghi âm liên tục, chia "take", không bao giờ mất audio.
  - Transcribe mono → note events (cao độ, onset, duration, velocity).
  - Chuyển note events → tab (dây + phím) cho guitar/bass với tuning preset.
  - Hiển thị tab sau khi xử lý, có timeline, có confidence.
  - Phát lại + highlight nốt đang nghe + slow-down để luyện.
  - Export MIDI / MusicXML / Guitar Pro.
  - Sửa tay vài nốt (human-in-the-loop), lưu lại làm eval set.

NGOÀI (không làm ở v1):
  - Tab bass/guitar realtime < 200ms (không hứa, không làm).
  - Poly trong ban nhạc đông (guitar + bass + trống cùng lúc).
  - Tách stem realtime (xem file ABC_tong_hop.txt — bất khả thi).
  - Nhận diện hợp âm phức tạp / hoà âm jazz đầy đủ.
  - Score nhạc cụ dây cổ điển (kỹ thuật notational khác hoàn toàn).
  - Hardware chuyên dụng (v1 chạy trên laptop của nhạc công).

=========================================================================
3. QUYẾT ĐỊNH THIẾT KẾ #1 — BỎ REALTIME, DÙNG ASYNC
=========================================================================

3.1 Ba mô hình độ trễ và cái giá của từng cái

  Mô hình                | Trễ        | Chi phí kỹ thuật      | Ai đang làm
  -----------------------+------------+-----------------------+--------------------
  Hard realtime          | 20–50ms    | RTOS/DSP, chip chuyên | gần như không ai
  Realtime mềm           | 100–250ms  | tối ưu model cực mạnh | research demo
  Async batch (CHỌN CÁI  | 30–120s    | web/desktop bình thường| CHƯA AI LÀM
  NÀY)                   |            |                       |

Hard realtime cần: block 32–64 mẫu, model lượng tử hoá mạnh, chip có
DSP hoặc M7, codebase C/C++ bare-metal. Với một người làm 12 tuần, đó là
án tử. Async batch chỉ cần: file WAV + Python/C++ worker + UI.

3.2 Vì sao 1–2 phút là điểm ngọt (không phải "chấp nhận được" mà là TỐT HƠN)

  Hành vi thật của nhạc công:
  - Đánh một câu → dừng → nghe lại → đánh lại. Chu kỳ tự nhiên 1–3 phút.
  - Trên sân khấu, tab không cần hiện khi đang chơi. Cần hiện SAU bài,
    để xem lại câu vừa rồi / để dựng lại intro.
  - Trong buổi tập, nhìn tab sau 60 giây hoàn toàn tự nhiên — như nhìn
    lại bản ghi âm.

  Vì vậy 1–2 phút không phải nhược điểm phải xin lỗi. Nó khớp đúng nhịp
  làm việc. Marketing nên nói thẳng: "tab của câu bạn vừa đánh, sẵn sàng
  khi bạn nghe lại".

3.3 Cái gì VẪN phải realtime

  Chỉ một thứ: WRITE PATH của audio capture.
  - Audio callback ghi vào ring buffer pre-allocated, không malloc trong
    callback, không lock, không I/O trong callback.
  - Sau đó writer thread (riêng) flush ra file segment.
  - Nếu writer chậm → ring buffer lớn (10–30s) hấp thụ, không drop mẫu.
  - Nếu vẫn tràn → ghi log và báo UI "thiếu 0.3s", không im lặng.

  Phần còn lại (transcribe, fingering, render) chạy ở worker process,
  ưu tiên thấp, có thể bị trễ bao nhiêu cũng được.

3.4 Nguyên tắc "đang xử lý thì vẫn đánh tiếp được"

  Đây là yêu cầu bạn nêu, và nó được bảo đảm bằng 4 luật cứng:

  1. Capture không bao giờ chờ worker. Capture thread chỉ ghi file.
  2. Worker chỉ đọc segment ĐÃ ĐÓNG (immutable). Không đọc file đang ghi.
  3. Worker chạy ở process riêng (không phải thread chung với UI/capture).
     Chết worker → capture vẫn sống, job retry sau.
  4. Đặt trần tài nguyên: worker dùng tối đa N-1 core, nice +10 (Linux) /
     below-normal (Windows), GPU chỉ dùng khi rảnh.
     Quá tải → tự bỏ pass-2 (xem 4.4), không bao giờ bỏ pass-1, không
     bao giờ ảnh hưởng capture.

  Kết quả: nhạc công đánh 30 phút liên tục, hệ thống vẫn ghi đủ 30 phút,
  tab hiện dần theo từng take, không giật, không mất tiếng.

=========================================================================
4. KIẾN TRÚC HỆ THỐNG
=========================================================================

4.1 Sơ đồ khối

  [DI box / hex pickup]
        |
        v   (analog, trước pedal — bắt buộc, xem 5.1)
  [Audio interface USB 48k/24bit]
        |
        v
  +-----------------------------+
  |  CAPTURE (process #1)       |
  |  callback -> ring buffer    |
  |  writer thread -> segment   |
  |  (10–30s/flac, immutable)   |
  +-----------------------------+
        |                        \
        | ghi file + INSERT job   \  UI đọc trực tiếp để vẽ waveform
        v                          v
  +---------------------+     +---------------------------+
  |  JOB QUEUE          |     |  UI (process #3)          |
  |  SQLite: jobs       |     |  timeline, take list,     |
  |  queued/running/    |<--->|  tab view, edit, export   |
  |  done/failed        |     +---------------------------+
  +---------------------+
        |
        v
  +=============================================+
  |  WORKER (process #2, nice +10, N-1 core)    |
  |                                             |
  |  PASS 1  (nhanh, 5–15s cho 60s audio)       |
  |    resample 22.05k                          |
  |    pYIN / Basic Pitch (ONNX, CPU)           |
  |    -> note events thô                       |
  |    -> render tab SƠ BỘ, hiện ngay           |
  |                                             |
  |  PASS 2  (chậm, 30–90s cho 60s audio)       |
  |    CREPE full (GPU nếu có)                  |
  |    onset refine + velocity                  |
  |    beat grid (click có sẵn | estimate)      |
  |    quantize theo grid                       |
  |    FINGERING SOLVER (DP/Viterbi)            |
  |    -> tab CHÍNH THỨC + confidence map       |
  |                                             |
  |  (tuỳ chọn) PASS 3: tách stem để lọc        |
  |    nhạc cụ khi nguồn là mix — xem file ABC  |
  +=============================================+
        |
        v
  [ take bundle: audio + notes.json + tab.musicxml + meta.json ]

4.2 Vì sao phải 2 pass (progressive refinement)

  Pass-1 cho cảm giác "nó đang làm việc" trong 10 giây. Pass-2 thay thế
  bằng bản đúng. UI không bao giờ trống, và người dùng học được rằng
  bản đầu là nháp, bản sau là bản chốt (đánh dấu rõ "nháp / chốt").

  Nếu chỉ có 1 pass chậm: 90 giây màn hình trống → người dùng tưởng hỏng.
  Nếu chỉ có 1 pass nhanh: tab sai nhiều → mất niềm tin.
  Hai pass giải quyết cả hai.

4.3 Biên segment — chỗ dễ hỏng nhất

  Vấn đề: cắt audio mỗi 30s cứng → nốt vắt qua biên bị đôi, đứt.
  Cách chặn (làm cả 3):
  a) Overlap: segment kế tiếp bắt đầu sớm hơn 1.5s so với điểm cắt, khi
     merge thì bỏ nốt trùng theo (pitch, onset±40ms).
  b) Cắt theo "silence gate": ưu tiên cắt ở chỗ năng lượng thấp nhất
     trong cửa sổ ±2s quanh mốc 30s. Không cắt giữa nốt ngân.
  c) Marker của người dùng thắng: khi user bấm "lấy tab từ đây", cắt
     segment tại đúng mốc đó (đã snap về silence gần nhất).

4.4 Suy giảm êm (graceful degradation)

  Điều kiện                    | Hành vi
  -----------------------------+------------------------------------------
  CPU worker > 85% trong 10s   | giảm pass-2 xuống CPU-only, giảm beam
  GPU không có / bận           | CREPE tiny thay full, chấp nhận chậm hơn
  Queue > 6 job                | chỉ chạy pass-1 cho take mới, pass-2 xếp sau
  Disk < 2GB                   | chặn ghi take mới, cảnh báo, không xoá audio cũ
  Worker crash                 | job -> failed, retry 2 lần, UI báo rõ

  Luật: KHÔNG BAO GIỜ hy sinh capture để cứu transcribe.

4.5 Sơ đồ thư mục dữ liệu

  data/
    sessions/2026-12-08_1930/
      take_0001/
        audio.flac           (48k/24bit, mono hoặc stereo)
        audio_22k.wav        (cache cho pass-1)
        notes_pass1.json
        notes_final.json
        tab.musicxml
        tab.gp               (nếu bật export Guitar Pro)
        meta.json            (tuning, capo, instrument, marks, versions)
      take_0002/
      session.json
    models/                  (weights, không commit)
    db.sqlite                (jobs, takes, edits)

4.6 Trạng thái một take (state machine)

  RECORDING -> CLOSED -> P1_QUEUED -> P1_DONE -> P2_QUEUED -> P2_DONE
                                 \-> FAILED (retry x2) -> hết
  Mọi chuyển trạng thái ghi vào db.sqlite, UI poll 500ms hoặc dùng
  notify. Take không bao giờ bị xoá tự động khi chưa P1_DONE.

=========================================================================
5. TÍN HIỆU & PHẦN CỨNG TỐI THIỂU
=========================================================================

5.1 Luật cứng: lấy tín hiệu DI, TRƯỚC pedal

  Distortion / overdrive / fuzz phá pitch detection (sóng bị cắt đỉnh
  thành dạng gần vuông, harmonic mất tương quan). Không có mẹo phần mềm
  nào cứu được ở mức dùng được.
  → V1 bắt buộc: DI out của amp, hoặc DI box trước pedal chain.
  Đây là ràng buộc thiết kế, phải nói rõ trong README cho người dùng.
  (Sau này: model hoá pedal bằng NAM rồi transcribe trên tín hiệu sạch
   là hướng nghiên cứu, không phải v1.)

5.2 Chuỗi tối thiểu để chạy v1

  Món                      | Giá (EU)  | Ghi chú
  -------------------------+-----------+---------------------------------
  Audio interface 1–2 in   | €60–120   | Behringer UMC22 / Focusrite Solo
  DI box (nếu chưa có)     | €25–40    | hoặc DI out của amp
  Dây jack                 | €10       |
  Laptop (đã có)           | —         | RTX 3060 dùng cho pass-2
  -------------------------+-----------+---------------------------------
  Tổng thêm                | €95–170   |

  Không cần Daisy, không cần Pi, không cần màn hình rời ở v1.

5.3 Đường nâng cấp (sau v1, khi có doanh thu)

  Cấp 2: mini PC / Pi 5 + màn hình 7" → hộp độc lập, ~€180 BOM.
         Chấp nhận pass-2 chậm hơn 3–4 lần; vẫn nằm trong 2–4 phút.
  Cấp 3: hex pickup (Roland GK-3 hoặc DIY 6 kênh) → mỗi dây 1 kênh.
         Đây là bước nhảy lớn: poly guitar trở nên dễ, fingering solver
         gần như trivial, VÀ ta có ground truth tự động (xem 7.4).

5.4 Vì sao hex pickup là món đáng đầu tư nhất về dài hạn

  Với 1 kênh mono, máy phải đoán: "nốt C4 này ở dây 2 phím 1, hay dây 3
  phím 5?" Không có cách nào biết chắc — chỉ có thể đoán bằng xác suất.
  Với 6 kênh, câu trả lời là sự thật vật lý. Cùng một phần cứng đó vừa
  là sản phẩm (poly tab) vừa là máy tạo dataset (xem 7.4). Một chi phí,
  hai giá trị.

=========================================================================
6. MODEL & GIẤY PHÉP
=========================================================================

  Việc                | Model                 | License     | Chạy
  --------------------+-----------------------+-------------+-------------
  Mono pitch (chính   | CREPE                 | MIT         | GPU/CPU
  xác nhất)           |                       |             |
  Mono pitch (nhẹ)    | pYIN (librosa)        | BSD-3       | CPU
  Note events / poly  | Basic Pitch (Spotify) | Apache-2.0  | ONNX CPU
  Piano / keys        | Onsets & Frames (Mag) | Apache-2.0  | CPU
  Đa nhạc cụ          | MT3                   | Apache-2.0  | GPU
  Tách stem           | htdemucs (Demucs v4)  | MIT         | GPU
  Tách stem SOTA      | BS-RoFormer           | kiểm tra    | GPU

  Luật giấy phép — KHÔNG đàm phán:
  - Chỉ dùng weight có license cho phép thương mại (MIT / Apache / BSD).
  - Model "SOTA" thắng benchmark thường là CC-BY-NC (phi thương mại).
    Dùng nó trong sản phẩm bán = rủi ro pháp lý. Muốn dùng → tự train lại
    trên dữ liệu của mình (đây lại là lý do nữa để có hex pickup).
  - Ghi rõ license từng model trong file LICENSES.txt của repo.
  - Nếu bán core tech cho hãng: họ sẽ audit license. Chuẩn bị sẵn.

=========================================================================
7. FINGERING SOLVER — CHỖ TẠO RA HÀO
=========================================================================

7.1 Vì sao đây là sản phẩm, không phải chi tiết phụ

  Mọi thứ trên đời đều detect được "C4". Nhưng tab chỉ có giá trị nếu
  nó ghi ĐÚNG dây, ĐÚNG phím, và chuyển tay HỢP LÝ. Cùng một câu nhạc
  có 5 cách bấm; 4 cách trong đó đọc lên là vô nghĩa với người chơi.
  Đây không phải bài toán AI — là bài toán tối ưu tổ hợp. Làm tốt được
  vì nó tất định, kiểm chứng được, và không ai làm (AnthemScore,
  Basic Pitch, NeuralNote đều thiên piano, không có khái niệm dây).

7.2 Mô hình bài toán

  Input : chuỗi nốt N1..Nk (pitch, onset, duration, velocity)
  Output: với mỗi nốt, chọn (dây s, phím f) sao cho tổng chi phí nhỏ nhất

  Ràng buộc cứng:
    - pitch(Ni) == open_pitch(s) + f        (tuning quyết định open_pitch)
    - 0 <= f <= fret_max (24 mặc định)
    - hai nốt cùng onset (hợp âm) không cùng dây
    - khoảng ngón trong 1 thế tay <= span_max (4–5 phím)

  Hàm chi phí (tổng, minimize):
    c = W_move  * |Δposition|             (đổi thế tay = đắt)
      + W_fret  * max(0, f - fret_comfort) (lên cao = đắt)
      + W_str   * |Δstring|                (nhảy dây xa = đắt)
      + W_open  * (1 nếu dùng dây buông ở nốt cần ngân dài, else 0)
      + W_barre * (1 nếu phải barre)
      + W_unplay* (10^6 nếu thế tay bất khả thi)   <- phạt cứng

7.3 Giải bằng DP (Viterbi trên đồ thị vị trí)

  states(t) = tập (dây, phím) khả thi cho nốt t   (thường 2–5 lựa chọn)
  cost(t, s) = min over s' in states(t-1) [ cost(t-1, s') + c(s', s) ]

  Độ phức tạp O(k * |states|^2) — với 5 state, 1000 nốt là 25k phép
  tính. Chạy dưới 1ms. KHÔNG cần GPU, không cần model.

  Pseudo-code:

    prev = {}                        # state -> (cost, backpointer)
    for n in notes:
        cur = {}
        for cand in candidates(n):              # (string, fret)
            if not playable(cand, prev_hand_pos): continue
            best = min(prev.items(), key=lambda kv: kv[1][0] + trans(kv[0], cand))
            cur[cand] = (best.cost + trans(best.state, cand), best.state)
        prev = cur
        if not prev:                            # không có đường đi
            prev = fallback_single_position(n)  # bỏ ràng buộc, đánh dấu "?"
    return traceback(prev)

  Chi tiết làm nên chất lượng (đừng bỏ):
  - Trạng thái "bàn tay" phải là (vị trí ngón 1, có barre hay không),
    không chỉ là phím. Nếu chỉ dùng phím, kết quả sẽ nhảy lung tung.
  - Nốt ngân dài ưu tiên dây buông (W_open) — đây là thói quen thật của
    người chơi, và làm tab đọc "giống người viết".
  - Chord: giải theo từng cụm onset, không theo từng nốt, để tránh
    hai nốt cùng dây.
  - Slope tuning / drop D / capo: chỉ cần đổi bảng open_pitch, solver
    không đổi. Đây là lý do tuning PHẢI là preset bắt buộc, không auto.

7.4 Ground truth tự động (đây là tài sản)

  Hex pickup → 6 kênh → mỗi kênh là 1 dây → biết chính xác nốt ở dây
  nào, phím nào, không cần gán nhãn tay.

  Quy trình tạo dataset:
  1. Cắm hex pickup, ghi 6 kênh + 1 kênh mix.
  2. Chơi 50–100 giờ có kiểm soát: scale các vị trí, lick, chord,
     improv, có cả sai/ồn.
  3. Tự động sinh nhãn (dây, phím) từ 6 kênh.
  4. Đó là eval set + training set cho solver và cho model.

  Giá trị: đây là thứ duy nhất trong dự án mà người khác không copy được
  trong 1 tuần. Có thể publish (ISMIR / AES), có thể bán kèm core tech,
  và có thể dùng để chứng minh "tab của tôi đúng 92% dây/phím" — con số
  mà đối thủ không có.

=========================================================================
8. DỮ LIỆU: NOTE-EVENT + TAKE BUNDLE
=========================================================================

8.1 notes_final.json

{
  "take_id": "2026-12-08_1930/take_0001",
  "instrument": "guitar",          // guitar | bass | keys
  "tuning": [40, 45, 50, 55, 59, 64],  // MIDI, low -> high
  "capo": 0,
  "tempo_bpm": 96.0,
  "beat_grid_source": "click",     // click | estimated | tapped
  "time_signature": [4, 4],
  "offset_ms": 128.4,              // audio start -> grid zero
  "notes": [
    {
      "onset": 0.512,              // giây, từ đầu take
      "dur": 0.240,
      "pitch": 45,                 // MIDI
      "velocity": 92,              // 1..127 (ước lượng)
      "confidence": 0.93,
      "string": 5,                 // 1 = dây cao nhất (e1) ... 6 = thấp
      "fret": 3,
      "finger": 2,                 // tuỳ chọn: 1..4 hoặc null
      "flags": []                  // ["bend","slide","hammer","muted"]
    }
  ],
  "unresolved": [ {"onset": 4.10, "reason": "poly_no_fingering"} ]
}

8.2 meta.json

{
  "take_id": "...",
  "created": "2026-12-08T19:31:04+02:00",
  "duration": 42.7,
  "sample_rate": 48000,
  "bit_depth": 24,
  "channels": 1,
  "input_source": "di",
  "gain_db": 6.0,
  "peak_dbfs": -3.2,
  "clipped_samples": 0,
  "model_versions": {"pass1":"basic_pitch-onnx-0.2","pass2":"crepe-full"},
  "marks": [ {"t": 12.5, "label": "câu chorus"} ],
  "user_edits": 3
}

8.3 Luật dữ liệu
  - Audio gốc KHÔNG BAO GIỜ bị sửa. Mọi xử lý ghi ra file mới.
  - notes_pass1.json giữ lại để so sánh (đo chất lượng pass-2 theo thời gian).
  - Mỗi lần user sửa nốt: ghi lại diff, không ghi đè mù.
    Diff này = eval set + nguyên liệu feedback loop (giống ý tưởng trợ lý
    cá nhân: 200 cặp sửa tay > 2 năm log).
  - Audio lưu flac (48k/24bit mono ~ 700KB/phút). 1 buổi 2 giờ = ~85MB.
    Không cần NAS. HDD rẻ là đủ.

=========================================================================
9. UI / UX
=========================================================================

9.1 Màn hình chính (3 vùng)

  +-----------------------------------------------------------+
  |  [● ĐANG GHI]  00:42:17   peak ▁▃▅▂  | Take list ▾  [Tab] |
  +-----------------------------------------------------------+
  |  waveform + markers + vùng đang xử lý (gạch chéo)         |
  |  ▓▓▓▓▓▓▓▓▓▓░░░░▒▒▒▒▒▒▒  (đã có tab / đang xử lý / trống)  |
  +-----------------------------------------------------------+
  |  TAB (alphaTab render)                                    |
  |  e|---3---5---7b---|                                      |
  |  B|---------------|   nốt đang phát sáng vàng             |
  |  G|-------5-------|   nốt confidence thấp: mờ + gạch chân  |
  +-----------------------------------------------------------+
  |  [Phát lại] [0.5x] [Loop] [Sửa] [Export ▾] [Tuning ▾]     |
  +-----------------------------------------------------------+

9.2 Năm chi tiết quyết định cảm giác sản phẩm

  1. Trạng thái take phải nhìn thấy được: "nháp" (pass-1) / "chốt"
     (pass-2). Hai màu khác nhau. Không bao giờ để người dùng tự đoán.
  2. Confidence hiển thị bằng độ đậm, không bằng số. Nốt < 0.6 làm mờ +
     gạch chân. Người chơi học được rằng "nốt mờ = kiểm tra lại".
  3. Không false positive: nếu nghi ngờ, hiện "?" thay vì đoán bừa.
     Trên sân khấu, tab sai tệ hơn tab trống.
  4. Loop + slow-down là tính năng chính, không phụ: bôi đen 2 ô nhịp →
     phát 0.6x → tab highlight theo. Đây là chỗ người chơi dùng nhiều
     nhất trong thực tế.
  5. Sửa nốt bằng cách kéo lên/xuống dây, không phải gõ số. Sửa 1 nốt
     3 giây. Mỗi lần sửa = 1 dòng eval.

9.3 Export
  - MIDI (cho DAW, cho plugin)
  - MusicXML (cho MuseScore / Dorico)
  - Guitar Pro (.gp) qua alphaTab / alphatex
  - PNG/PDF tab đã render (gửi qua chat cho band, dán vào setlist)
  - "Backing track kit": audio + click + tab, một zip

=========================================================================
10. ĐO LƯỜNG & TIÊU CHÍ NGHIỆM THU (GATE)
=========================================================================

10.1 Metric phải đo (không đo = không biết mình đang ở đâu)

  Metric                          | Định nghĩa                | Gate v1
  --------------------------------+---------------------------+----------
  Note F1 (onset±50ms, pitch)     | chuẩn MIREX               | >= 0.85
  Onset F1                        |                           | >= 0.90
  String accuracy (hex GT)        | % nốt đúng dây            | >= 0.85
  Fret accuracy (hex GT)          | % nốt đúng phím (±0)      | >= 0.85
  Tab readability (người chấm)    | 5 nhạc công, thang 1–5    | >= 3.8
  Time-to-tab 60s audio           | pass-1 / pass-2           | <= 15s / <= 120s
  Capture drop rate               | % mẫu mất                 | = 0.00
  CPU khi worker chạy             | 1 core còn trống cho UI   | luôn đúng
  User edit rate                  | số nốt sửa / 100 nốt      | <= 8

10.2 Gate quyết định (kill criteria)

  - Tuần 2: nếu tín hiệu DI không cho F1 >= 0.75 với pYIN/Basic Pitch
    → sai nguồn tín hiệu (thiếu DI, quá ồn, gain sai). Sửa trước khi
    viết thêm code.
  - Tuần 6: nếu note F1 < 0.85 → đổi model / thêm pass-3 lọc stem,
    KHÔNG làm UI đẹp thêm.
  - Tuần 9: nếu tab readability < 3.5 → solver sai ràng buộc, đọc lại
    dataset người thật bấm thế nào.
  - Bất kỳ lúc nào: nếu capture drop > 0 → dừng mọi thứ, sửa write path.

10.3 Cách đo string/fret accuracy khi chưa có hex pickup

  Bước 0 của plan (2 tuần) chính là để có cái này: mượn/mua 1 guitar
  có GK-3 hoặc DIY 6 kênh, thu 10–20 giờ. Trước đó chỉ đo được note F1.
  Đây là lý do bước 0 không được bỏ.

=========================================================================
11. CẤU TRÚC REPO
=========================================================================

  tai-thu-hai/
    README.md
    LICENSES.txt
    pyproject.toml
    config/default.yaml
    src/
      capture/
        device.py            # liệt kê & chọn interface
        ring.py              # ring buffer lock-free
        writer.py            # segment -> flac, immutable
        segmenter.py         # silence gate + overlap + marker
      queue/
        db.py                # SQLite schema + migrations
        worker_pool.py       # N-1 core, nice, retry, watchdog
      transcribe/
        pass1.py             # pYIN / basic_pitch onnx
        pass2.py             # crepe full + onset refine + velocity
        beatgrid.py          # click | estimate | tap
        quantize.py
      tab/
        tuning.py            # preset guitar/bass/drop D/DADGAD
        solver.py            # DP fingering  <- trái tim
        render.py            # musicxml + alphatex
      export/
        midi.py, musicxml.py, gp.py, png.py
      ui/
        main.py              # desktop (Tauri/Electron hoặc PySide)
        tabview.py           # alphaTab embed
    models/                  # không commit, tải bằng script
    scripts/
      fetch_models.sh
      make_dataset.py        # hex pickup -> ground truth
      eval.py                # chạy metric trên eval set
    data/                    # gitignore
    tests/
      test_solver.py         # unit test với 50 câu đã biết đáp án
      test_segmenter.py
      test_quantize.py

  Nguyên tắc: solver.py phải chạy được KHÔNG cần audio, không cần model,
  chỉ cần list nốt. Như vậy test được 100% và đó là phần bạn bán được.

=========================================================================
12. CHẠY THỬ
=========================================================================

  # 1. cài
  uv venv && source .venv/bin/activate
  uv pip install -e .
  bash scripts/fetch_models.sh

  # 2. kiểm tra interface
  python -m src.capture.device --list

  # 3. chạy full (ghi + hiển thị)
  python -m src.ui.main --config config/default.yaml

  # 4. transcribe một file có sẵn (không cần ghi)
  python -m src.transcribe.pass2 --in test.wav --tuning standard \
         --out out/ --render

  # 5. đo chất lượng trên eval set
  python scripts/eval.py --gt dataset/hex/gt.jsonl --pred out/

  # 6. unit test solver (nhanh, không cần model)
  pytest tests/test_solver.py -q

=========================================================================
13. FILE CẤU HÌNH
=========================================================================

  # config/default.yaml
  audio:
    device: "UMC22"
    sample_rate: 48000
    bit_depth: 24
    channels: 1
    gain_db: 6
    segment_seconds: 30
    overlap_seconds: 1.5
    silence_gate_db: -45

  instrument:
    type: guitar          # guitar | bass | keys
    tuning: standard      # standard | drop_d | dadgad | bass_4 | bass_5
    capo: 0
    fret_max: 24

  worker:
    max_cores: -1         # -1 = N-1
    nice: 10
    max_parallel_jobs: 2
    pass1_only_above_queue: 6
    retry: 2

  models:
    pass1: basic_pitch_onnx
    pass2: crepe_full
    device: auto          # auto | cuda | cpu
    fallback_cpu_on_oom: true

  tab:
    min_confidence: 0.60
    show_uncertain: true
    quantization: 1/16
    prefer_open_string: true
    span_max_frets: 5

  storage:
    root: ./data
    audio_format: flac
    min_free_gb: 2

  ui:
    poll_ms: 500
    theme: dark

=========================================================================
14. PLAN 12 TUẦN
=========================================================================

Tuần | Việc                                                  | Ra cái gì
-----+-------------------------------------------------------+---------------------------
 1   | Chốt nhạc cụ (guitar hay bass). Thu 10–20h audio có   | dataset/raw + note GT
     | ground truth. Mượn/mua hex pickup, dựng make_dataset. |
 2   | Baseline: pYIN + Basic Pitch trên dữ liệu thật. Đo    | F1, bảng lỗi
     | F1, phân loại lỗi (ồn, clipping, tuning sai, poly).   |
     | ✋ GATE 1: F1 >= 0.75 nếu không thì sửa nguồn tín hiệu  |
 3   | Capture pipeline: ring buffer, writer, segmenter,     | ghi 30 phút liên tục
     | overlap + silence gate. Test drop rate = 0.            | không mất mẫu
 4   | Job queue (SQLite) + worker process + retry + nice.   | "đang xử lý vẫn đánh
     | Test: đang transcribe, đánh thêm, capture vẫn sạch.   | tiếp được" ✓
 5   | pass1 nhanh (<=15s) + UI hiện tab nháp. alphaTab      | tab nháp hiện sau 15s
     | render, confidence bằng độ đậm.                       |
 6   | pass2: CREPE full + onset refine + velocity. So sánh  | F1 >= 0.85
     | pass1 vs pass2, log model version. ✋ GATE 2           |
 7   | Beat grid: click path (ưu tiên), estimate path, tap   | quantize đúng, tab
     | tempo + re-quantize. Đo trên 20 take có click.        | không lệch ô nhịp
 8   | FINGERING SOLVER: candidates, DP, cost, test 50 câu   | tab có dây/phím
     | đã biết đáp án. Đo string/fret accuracy.              |
 9   | Tinh chỉnh solver bằng dữ liệu người thật (open       | readability >= 3.8
     | string, barre, span). ✋ GATE 3                        |
10   | UX: loop + slow-down + highlight + sửa nốt + export   | bản dùng được hằng ngày
     | MIDI/MusicXML/GP. Đo user edit rate.                  |
11   | Đóng gói: installer macOS/Windows, không cần Python   | người khác cài được
     | của người dùng. Auto-update model. Onboarding 3 bước. |
12   | Thử 5 nhạc công thật (3 buổi tập + 1 live nhỏ). Đo    | quyết định: bán /
     | thời gian tới tab đầu tiên, số lần họ mở lại tab.     | publish / bỏ
     | Viết draft HardwareX / ISMIR.                         |

Tổng thời gian thực tế cho một người: 12 tuần nếu chỉ làm việc này,
16–18 tuần nếu làm song song. Đừng rút xuống 8 — gate ở tuần 2 và 6
là chỗ tiết kiệm 3 tháng.

=========================================================================
15. RỦI RO & CÁCH CHẶN
=========================================================================

  Rủi ro                                  | XS   | Cách chặn
  ----------------------------------------+------+----------------------------------
  Distortion phá pitch                    | Cao  | Bắt buộc DI trước pedal (5.1)
  False positive trên sân khấu            | Cao  | Confidence gate + hiện "?" (9.2)
  Poly trong ban nhạc đông                | Cao  | v1 chỉ nhận 1 nhạc cụ; nói rõ
  Tuning/capo không khai báo → lệch phím  | Cao  | Preset bắt buộc, không auto-detect
  Không có beat grid khi improvise        | Vừa  | click path + tap tempo + re-quantize
  Biên segment cắt đôi nốt                | Vừa  | overlap + silence gate (4.3)
  Worker ăn CPU làm giật UI               | Vừa  | process riêng, N-1 core, nice (3.4)
  Solver ra tab "đúng nhưng không ai đọc" | Vừa  | test với người thật tuần 9–12
  Model SOTA là CC-BY-NC                  | Vừa  | chỉ MIT/Apache, tự train nếu cần
  Người dùng không chịu cắm DI            | Vừa  | onboarding: nghe thử, so sánh 2 bản
  Scope creep sang groovebox              | Cao  | file này là phạm vi; ABC tách riêng

=========================================================================
16. KINH DOANH (NGẮN)
=========================================================================

  Định vị: KHÔNG phải "AI tab app". Là "cái tai thứ hai cho buổi tập và
  sân khấu, hiểu nhạc cụ của bạn".

  Giá dự kiến:
    Free      : 3 take/ngày, chỉ tab nháp, không export
    Pro       : €7–9/tháng hoặc €69/năm — take không giới hạn, export,
                loop + slow-down, multi-take session
    Studio    : €149 one-time — batch transcribe file có sẵn, export GP
    Kit       : €29 — hex pickup DIY guide + firmware đọc 6 kênh

  Kênh:
    - YouTube/TikTok demo "đánh xong 60 giây sau có tab" (định dạng video
      cực dễ viral vì kết quả nhìn thấy được ngay).
    - Group guitar/bass, Discord luyện tập, giáo viên dạy nhạc.
    - Bán kèm DI box đã chọn lọc (affiliate) — biên lợi nhuận không cần
      nhưng giảm support "tôi cắm sai".

  Lưu ý thật: đừng bán cho người mới tập. Người mới không có nhu cầu
  "nhớ lại câu vừa đánh" — họ chưa improvise. Bán cho người chơi 3+ năm,
  band cover, nhà thờ, giáo viên.

=========================================================================
17. PUBLISH
=========================================================================

  Không publish "tôi làm app tab". Publish "phương pháp + dataset":

  - HardwareX / Journal of Open Hardware: thiết bị + firmware + validation
    (đúng format "open hardware + đo latency + đo accuracy"). Dễ nhất.
  - ISMIR (late-breaking) hoặc AES Convention: "guitar fingering estimation
    with hexaphonic ground truth + DP solver, string accuracy 0.9x".
  - arXiv trước, hội nghị sau — để có trích dẫn sớm, dùng cho hồ sơ grant.

  Ở Phần Lan, một paper + một prototype + dataset mở = hồ sơ Business
  Finland / EIC mạnh hơn nhiều so với "tôi có ý tưởng". Đây là tài sản
  phụ nhưng miễn phí.

=========================================================================
18. CÂU HỎI MỞ (cần bạn chốt trước tuần 1)
=========================================================================

  1. Nhạc cụ nào trước?
     - Bass: mono, dễ nhất, ít đối thủ, thị trường nhỏ hơn.
     - Guitar: poly + fingering = hào mạnh nhất, khó hơn, thị trường lớn.
     - Keys: thị trường lớn nhất nhưng đầy đối thủ (NeuralNote free).
     Khuyến nghị: guitar điện, DI — vì fingering là chỗ tạo hào, và
     guitar điện gần như luôn có DI out.

  2. Hex pickup: mua (GK-3 ~€180) hay DIY 6 kênh (~€40, 1 tháng)?
     Mua trước để lấy dataset trong 2 tuần; DIY sau nếu muốn bán kit.

  3. Desktop app (Tauri) hay web + local server?
     Desktop: đọc audio trực tiếp, không cần cài driver lạ, cài đặt dễ
     hơn cho nhạc công. Web: dễ update nhưng WASAPI exclusive khó.
     Khuyến nghị: Tauri + Rust audio + Python worker (sidecar).

  4. Có làm "session mode" (ghi cả buổi 2 tiếng, tự chia take theo
     silence) ngay từ v1 không? Khuyến nghị: có — nó rẻ và là thứ
     khiến người dùng mở app mỗi lần tập.

  5. Ngôn ngữ UI v1: tiếng Anh + tiếng Việt? (thị trường bán: EU/US
     trước, VN sau — vì giá €7 ở VN là cao).

=========================================================================
HẾT FILE A
File tiếp theo: ABC_tong_hop.txt (A + B + C, lõi chung, thị trường,
lộ trình 18 tháng, mô hình doanh thu, pháp lý).
=========================================================================
