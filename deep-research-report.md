# Đánh giá tính khả thi và bản nâng cấp kỹ thuật cho A_README_PLAN.md

## Kết luận khả thi

Mình đã đọc trực tiếp đúng file `/mnt/data/en/A_README_PLAN.md`; file ABC không được dùng làm đối tượng chỉnh sửa. Bản A hiện tại có hướng kiến trúc đúng ở ba điểm quan trọng: tách capture khỏi inference, xử lý transcription bất đồng bộ thay vì cố làm hard realtime, và coi fingering/string-fret assignment là một bài toán riêng sau note transcription. Tuy nhiên, file đang đánh giá quá lạc quan độ khó của guitar polyphony, string/fret recovery, tiến độ 12 tuần và một số mục tiêu accuracy. fileciteturn0file0

**Sản phẩm khả thi cho một solo developer, nhưng phải định nghĩa MVP hẹp hơn.** MVP nên là: một guitar hoặc bass riêng lẻ, tín hiệu pickup sạch hoặc tương đối sạch, tuning/capo do người dùng khai báo, capture không mất dữ liệu, tạo draft TAB nhanh, tạo TAB cuối có tính “playable”, cho phép sửa cực nhanh và export. Không nên hứa rằng từ mono audio có thể biết chính xác người chơi vừa dùng dây/phím nào, bởi cùng một pitch có thể tồn tại ở nhiều vị trí trên cần đàn; nghiên cứu guitar-to-tab năm 2026 vẫn coi string/fret assignment là một trong các bài toán chính chưa giải quyết hoàn toàn. TART tại ISMIR 2026 báo cáo trung bình 81,35% audio-to-MIDI F50 nhưng chỉ 71,8% string-fret Tab F1 và 54,08% end-to-end Tab F1 trên bốn benchmark của họ. citeturn273336academia9turn273336search0

Điều này làm gate `Note F1 >= 0.85`, `string accuracy >= 0.85`, `fret accuracy >= 0.85` trong file gốc không nên được dùng như một bộ mục tiêu chung cho cả monophonic lẫn polyphonic guitar. Các metric đó nên tách theo input profile và tách rõ **note transcription**, **observed fingering**, và **playable fingering**. Các dự án guitar-tab công khai gần đây cũng cho thấy khoảng cách này: TabVision công bố pitch/onset khá cao nhưng aggregate Tab F1 quanh 0,60–0,68 tùy cấu hình và người chơi; đây không phải benchmark trực tiếp cho sản phẩm của bạn, nhưng là bằng chứng thực tế rằng string assignment khó hơn pitch detection đáng kể. citeturn273336search4

Thị trường cũng không còn “trống” theo cách file A mô tả. Guitar2Tabs hiện quảng bá trực tiếp audio guitar/bass → TAB/notation, hỗ trợ chords/polyphonic playing, chỉnh sửa và export PDF, MIDI, MusicXML, Guitar Pro; vì vậy moat không thể chỉ là “audio → TAB”. citeturn419768search0 Điểm khác biệt nên chuyển thành **local-first rehearsal capture + không mất take + progressive draft/final + fingering alternatives + cực nhanh để sửa + privacy/offline**, thay vì tuyên bố category chưa có đối thủ.

## Tech stack nên chốt

Khuyến nghị của mình là **Rust-first cho sản phẩm, Python cho research, ONNX Runtime cho inference, C++ chỉ ở boundary DSP khi thực sự có lợi**. Đây không phải lựa chọn dựa trên microbenchmark “ngôn ngữ nào nhanh nhất”, mà dựa trên latency capture, safety, portability, packaging và năng suất phát triển.

Rust phù hợp với capture/backend vì CPAL cung cấp audio streams callback-driven đa nền tảng; trên các nền tảng hiện đại callback được gọi trên thread ưu tiên cao và stream không block caller. Điều đó phù hợp trực tiếp với yêu cầu callback chỉ copy buffer sang ring và không malloc/lock/I/O. citeturn196261search0turn196261search15 Tauri 2 dùng Rust cho native backend nhưng frontend có thể là TypeScript/web technology, tận dụng system WebView thay vì bundle cả browser engine; đây là stack hợp lý cho standalone app hơn là tự xây native UI framework. citeturn196261search4

Python vẫn nên tồn tại mạnh trong `research/`: Basic Pitch, librosa/pYIN, mir_eval, dataset analysis và model comparison đều giúp thử nghiệm nhanh. Nhưng mình không khuyến nghị Python trở thành dependency bắt buộc của release cuối vì packaging ML dependencies qua Windows/macOS làm tăng complexity. Basic Pitch chính thức đã cung cấp model qua TensorFlow, CoreML, TensorFlow Lite và ONNX tùy nền tảng, đồng thời mô hình hỗ trợ polyphonic instrument và pitch bends; nó cũng ghi rõ mô hình hoạt động tốt nhất khi xử lý từng nhạc cụ riêng. citeturn225992search0turn419768search4

ONNX Runtime là lựa chọn inference đáng ưu tiên vì cùng API có thể chạy qua CPU, CUDA, TensorRT, DirectML, OpenVINO, CoreML và các execution provider khác, cho phép một artifact model phục vụ nhiều máy mà không ép người dùng phải có NVIDIA GPU. citeturn225992search5turn225992search7 Khuyến nghị workflow là: dùng Python để chứng minh model → đóng băng một corpus reference → port inference/decoder sang native → yêu cầu output parity trước khi bỏ Python khỏi public build.

C++ vẫn rất hữu ích tại các điểm mà ecosystem audio có library tốt sẵn. NeuralNote là ví dụ hiện tại của audio-to-MIDI chạy local dùng C++/native stack; repo của họ dùng một C++/ggml port cho model và JUCE cho plugin/app. Tuy nhiên, model weights MuScriptor mà NeuralNote sử dụng là CC BY-NC 4.0, nên chính dự án đó cũng phân biệt rõ “code open-source” và “weights không được dùng thương mại”. citeturn419768search2turn419768search3 Đây chính là kiểu audit A cần áp dụng cho từng code package, weight và dataset riêng biệt.

Stack mình đã chốt trong bản nâng cấp là:

| Thành phần | Lựa chọn |
|---|---|
| Capture/backend/core | Rust |
| Audio API | CPAL |
| UI | Tauri 2 + TypeScript |
| Research/evaluation | Python |
| Production inference | ONNX Runtime |
| Job journal/storage | SQLite WAL |
| IPC | local pipe/socket + JSONL hoặc MessagePack versioned |
| Time-stretch | Signalsmith Stretch |
| Sample-rate conversion | libsamplerate khi cần |
| Archive audio | libFLAC |
| TAB rendering/export | alphaTab |
| CI | GitHub Actions public hoặc self-hosted |
| Release hosting | GitHub Releases |

SQLite WAL phù hợp cho queue local vì reader và writer có thể hoạt động đồng thời tốt hơn so với rollback journal; SQLite ghi rõ WAL cho phép reader không block writer và ngược lại trong các trường hợp thông thường. citeturn196261search13 Không có lý do kỹ thuật để thêm Redis, Kafka, cloud queue hay hosted DB vào sản phẩm này.

## Những thay đổi kỹ thuật quan trọng

Thay đổi lớn nhất là **capture path được nâng lên thành một subsystem có crash recovery**, không chỉ là `ring buffer -> FLAC`. File gốc đúng khi yêu cầu không allocation, lock hay I/O trong callback, nhưng chưa đi đủ xa về durability. fileciteturn0file0 Bản nâng cấp dùng callback → preallocated SPSC ring → writer thread → các PCM chunk ngắn → atomic finalize/rename → take manifest. Sau khi take đóng, job nền mới nén sang FLAC. libFLAC được Xiph cấp phép BSD-style và được thiết kế để dùng được trong cả sản phẩm proprietary. citeturn827861search7turn827861search8 Tradeoff là tốn temporary disk hơn, đổi lại forced crash không làm mất cả take hoặc để lại một FLAC khó xác định trạng thái.

Mình cũng bỏ cấu trúc “Basic Pitch/pYIN pass 1 → CREPE full pass 2” như pipeline mặc định cho guitar polyphonic. CREPE chính thức là **monophonic pitch tracker**, không phải polyphonic note transcription engine. citeturn225992search2 Nó vẫn rất hữu ích cho bass, lead guitar monophonic, intonation và theo dõi bend, nhưng không nên là final pass cho chord guitar. Basic Pitch, ngược lại, được Spotify mô tả là instrument-agnostic, polyphonic, có pitch bend và làm tốt nhất trên một nhạc cụ tại một thời điểm. citeturn419768search4 Vì vậy draft/final phải là hai mức decoder/model quality của một pipeline polyphonic phù hợp, còn CREPE trở thành auxiliary channel.

Fingering solver cũng được nâng từ Viterbi `(string,fret)` đơn giản thành **event/chord-state search**. Một state cần biết cả assignment của chord, hand anchor, span, barre, string đang ngân và constraints của technique. Noise2Fret tại ISMIR 2026 cũng đưa các yếu tố playability như positional distance, string similarity và hand-span feasibility vào objective của audio-to-tab model, cho thấy playability không thể chỉ là một penalty `|Δfret|` đơn giản. citeturn662644academia9turn662644search0

File gốc còn có giả định “open string nên được ưu tiên” hơi quá cứng. fileciteturn0file0 Trong sản phẩm thật, open string có thể tốt hoặc xấu tùy sustain, muting, timbre, phrase continuity và technique. Vì vậy bản mới dùng context-dependent cost và cho solver trả **N-best alternatives**, thay vì ép một kết quả. Đây cũng là UX tốt hơn: khi mono audio không cung cấp đủ bằng chứng, UI có thể cho người chơi chọn giữa hai vị trí hợp lý thay vì giả vờ confidence cao.

Phần rhythm cũng được hạ từ “auto beat grid là một bước bắt buộc” thành hierarchy: click track > tap tempo/bar-one marker > automatic estimate > unquantized fallback. Đây là quyết định sản phẩm chứ không chỉ DSP: quantize sai làm TAB khó đọc hơn raw timing. `mir_eval` định nghĩa note matching phổ biến với onset tolerance mặc định 50 ms và pitch tolerance 50 cents; bản nâng cấp dùng đúng metric định nghĩa rõ ràng này và yêu cầu lưu raw timing riêng với symbolic quantized timing. citeturn141393search3

Hex pickup vẫn là hướng dataset rất đáng giá, và GuitarSet đã chứng minh cách dùng hexaphonic pickup để có từng string channel và tạo annotation pitch/string/fret phong phú. citeturn141393search0turn141393search9 Nhưng mình bỏ câu “hex = ground truth tự động tuyệt đối”. GuitarSet bản thân có string bleed, và dataset distribution phải được kiểm tra license riêng với paper. Bản Zenodo được tìm thấy hiện gắn CC BY-NC 4.0, trong khi paper hiển thị CC BY 4.0 cho bài báo; vì vậy không được suy ra quyền commercial training từ license của paper. citeturn141393search0turn141393search9 IDMT-SMT-Guitar cũng công bố rõ dataset cho evaluation dưới CC BY-NC-ND 4.0, nên không phù hợp để lấy làm commercial training corpus. citeturn141393search1

## Zero recurring cost và license

Mục tiêu **0 EUR recurring software/service cost** là khả thi cho core product nếu app hoàn toàn local. Basic Pitch repo mang Apache-2.0; CREPE repo MIT; ONNX Runtime có deployment stack phù hợp local; alphaTab hiện công bố MPL-2.0 và hỗ trợ Guitar Pro 7+ export, MIDI và nhiều format notation. citeturn225992search0turn225992search3turn225992search5turn196261search2turn196261search3 Từng model weight vẫn phải được pin bằng checksum và lưu snapshot license tại thời điểm release; “library license” không tự động chứng minh mọi weight/download liên quan có cùng quyền.

Một thay đổi quan trọng là **không dùng Rubber Band trong proprietary zero-cost build**. Rubber Band được phát hành GPL cho open-source usage; tác giả yêu cầu commercial license nếu muốn phân phối proprietary, với commercial license hiện là một khoản trả phí. citeturn827861search0turn827861search1 Signalsmith Stretch là lựa chọn sạch hơn cho mục tiêu của bạn vì upstream công bố MIT, có implementation C++ header-only cho time stretch/pitch shifting và không tạo recurring license. citeturn627056search0turn627056search2

Một thông tin trong tài liệu chiến lược cũ của dự án cũng cần được cập nhật về sau nếu nó xuất hiện ở A: **VST3 hiện không còn yêu cầu mua commercial SDK license**. Steinberg công bố VST3 SDK từ version 3.8 dùng MIT, không cần fee, membership hay ký agreement; thay đổi này có hiệu lực từ SDK licensing mới và rất có lợi nếu sau này làm plugin. citeturn284022search0 JUCE lại khác: Starter hiện miễn phí dưới ngưỡng revenue/funding nhất định, còn Indie/Pro có phí; JUCE cũng có AGPL alternative. Vì vậy JUCE không cần thiết cho standalone MVP và chỉ nên xem lại khi thật sự làm plugin. citeturn284022search1turn284022search2

GitHub cũng có một đường zero-cost rõ ràng. Standard GitHub-hosted Actions miễn phí cho public repositories, và self-hosted runners không tính Actions usage charge; nếu bạn muốn giữ repo private thì có thể build trên máy của chính mình thay vì phụ thuộc quota cloud. citeturn851111search0 GitHub Releases hiện cho phép tối đa 1000 assets mỗi release, mỗi file dưới 2 GiB, và tài liệu chính thức nói không giới hạn tổng dung lượng release hoặc bandwidth sử dụng. citeturn851111search2 Do đó model binaries/installer có thể được phát hành mà không cần CDN trả phí ở giai đoạn đầu.

Điểm duy nhất làm “0 recurring” xung đột mạnh với consumer distribution là macOS. Apple Developer Program hiện có phí 99 USD/năm. citeturn284022search3 Vì vậy mình đề xuất **Windows-first + Linux optional** cho release đầu. Có thể tạo macOS technical build không ký cho tester, nhưng không nên coi nó tương đương trải nghiệm consumer signed/notarized.

Hardware cũng không nhất thiết phải tốn thêm như A hiện giả định. Một interface có Hi-Z/instrument input có thể nhận guitar/bass trực tiếp; Focusrite Scarlett Solo có dedicated Hi-Z guitar input, còn Behringer UMC202HD có line/instrument selector cho instrument cắm thẳng. citeturn586490search0turn586490search1 Vì thế **DI box nên là optional**, không phải purchase bắt buộc. Nếu người dùng đã có interface phù hợp thì software MVP có thể có thêm chi phí phần cứng bằng 0. Hex pickup chỉ đáng mua sau khi transcription/solver feasibility gate đã qua.

## Roadmap và go/no-go mới

12 tuần trong file gốc nên được xem là lịch prototype aggressive hơn là lịch production release. fileciteturn0file0 Mình nâng kế hoạch thành khoảng **14–18 tuần full-time cho Windows-first MVP**; đây là ước lượng kỹ thuật của mình dựa trên scope bổ sung về crash recovery, benchmark automation và export testing, không phải một benchmark đã được đo. Phần khó được tăng lên có chủ đích, nhưng không đưa VST3, stem separation, custom hardware hay custom foundation model vào trước product gate.

Roadmap mới là một chuỗi gate thay vì một danh sách feature. Trong ba tuần đầu chỉ làm benchmark và solver prototype; chưa làm UI đẹp. Gate đầu yêu cầu clean single-note pipeline đạt mức đủ tốt trên dữ liệu của chính bạn. Gate thứ hai đo end-to-end usable tab và correction burden, không chỉ pitch F1. Gate thứ ba đo latency trên một CPU reference không GPU. Chỉ khi qua ba gate đó mới bắt đầu Rust capture/storage.

Capture được dành riêng ba tuần tiếp theo để đạt stress criterion: record nhiều giờ trong khi worker saturate CPU, forced worker/UI crash, disk pressure, sleep/wake và device errors. Thay vì tuyên bố `drop rate = 0.00%` tuyệt đối, acceptance trở thành **0 observed discontinuities trong một test matrix được version hóa**, vì đó là claim có thể tái kiểm chứng. CPAL có abstraction callback tốt, nhưng behavior backend vẫn phụ thuộc platform nên Windows/CoreAudio/PipeWire phải được test độc lập. citeturn196261search0turn196261search25

Từ tuần 7–11 mới dựng draft worker, Tauri UI, solver advanced, loop/slow-down và export. alphaTab hiện có outbound path cho Guitar Pro 7, MIDI và serialization, nên `.gp` không còn là mục “nếu hỗ trợ” mơ hồ như bản gốc. citeturn196261search2turn196261search11 Technique detection được đẩy sang advanced: bends/slides có thể bootstrap từ pitch curves, nhưng TART 2026 cho thấy expressive technique classification vẫn là một stage riêng trong hệ thống guitar-to-tab hiện đại. citeturn273336academia9

Các gate chất lượng mình đưa vào file mới không phải claim rằng sản phẩm hiện đã đạt chúng. Đó là target ban đầu để quyết định tiếp tục hay dừng. Quan trọng nhất là thêm **user corrections / 100 notes**, playability violations, confidence interval và end-to-end Tab F1. Đây là các metric gần với giá trị sản phẩm hơn việc chỉ tối ưu note F1.

## File A đã nâng cấp và việc cần làm

Mình đã tạo bản nâng cấp hoàn chỉnh bằng tiếng Anh, chỉ dựa trên và thay thế logic của **A_README_PLAN.md**; `ABC_MUSIC_CORE_STRATEGY.md` không bị chỉnh sửa.

**[A_README_PLAN_UPGRADED.md](sandbox:/mnt/data/en/A_README_PLAN_UPGRADED.md)**

Trong file mới mình đã thay đổi cụ thể: DI box từ bắt buộc thành optional khi interface có Hi-Z; CREPE không còn là universal pass-2; Rust/Tauri được chốt cho production; Python chuyển sang research/eval; ONNX Runtime là inference boundary; capture chuyển sang crash-safe PCM chunk journal rồi mới FLAC; solver chuyển thành chord/event beam/Viterbi với N-best; confidence được tách thành note/onset/technique/fingering; metric được tách mono/poly/tab/playability/edit-rate; Rubber Band được thay bằng Signalsmith Stretch để tránh commercial license; macOS được dời khỏi zero-cost public MVP; CI/CD được chốt public GitHub Actions hoặc self-hosted; benchmark suite, deterministic manifests, automated QA, crash recovery và property tests được thêm vào. Các quyết định chưa được bạn xác nhận được đánh dấu rõ trong file thay vì tự coi là đã chốt.

Việc nên làm đầu tiên không phải viết UI. Hãy chạy đúng ba thí nghiệm go/no-go đầu trong file mới: benchmark Basic Pitch/pYIN/CREPE trên audio thật của bạn, dựng solver playable-fingering độc lập với audio, rồi đo end-to-end Tab F1 + correction rate + latency trên một máy CPU-only. Chỉ sau khi ba con số đó đủ tốt mới đầu tư vào capture production, hex hardware hoặc model nâng cao. Đây là cách giữ software/service cost ở 0 EUR nhưng vẫn tăng độ khó ở những phần tạo giá trị thực sự.