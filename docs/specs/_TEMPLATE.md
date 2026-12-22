# Spec: [tên tính năng / module]

**Trạng thái:** Draft | Review | Approved  
**Liên quan:** `PLAN_UNO.md`, issue/Linear ID (nếu có)  
**Cập nhật:** YYYY-MM-DD

---

## 1. Mục tiêu

- Vấn đề cần giải quyết (một câu).
- Tiêu chí thành công đo được (accuracy, latency offline, độ dài clip, v.v.).

## 2. Kiến trúc & luồng dữ liệu

```mermaid
flowchart LR
  A[Input] --> B[Processing]
  B --> C[Output]
```

- Thành phần (host Python, UNO Q Linux, STM32 nếu có).
- Định dạng trung gian (WAV, note events, tab text).

## 3. Tham số tín hiệu & phần cứng

| Tham số | Giá trị / ràng buộc |
|--------|----------------------|
| Sample rate | Hz |
| Frame size / hop | samples |
| Bit depth / dtype | int16 / float32 |
| Protocol (UART/USB) | baud, framing |
| Memory budget | RAM trên board, buffer max |

## 4. Edge cases & lỗi phần cứng

- Clip quá ngắn, clipping, nhiễu, polyphony / bend.
- USB audio hub thiếu, eMMC đầy, SSH mất kết nối.
- Hành vi fail-closed vs degrade gracefully.

## 5. Kế hoạch kiểm thử

- [ ] Unit: thuật toán DSP trên vector đã biết.
- [ ] Integration: file WAV mẫu → tab kỳ vọng.
- [ ] Trên thiết bị (nếu áp dụng): đo latency / RAM peak.
- [ ] `ruff check`, `pyright`, `pytest` (hoặc lệnh build embedded).

## 6. Task checklist (trước khi code)

- [ ] Spec được review.
- [ ] Phụ thuộc / BOM / toolchain ghi rõ.
- [ ] Task nhỏ ≤ 1 commit logic (nếu theo policy repo).