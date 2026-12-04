import type {
  AssignmentItem,
  FlashcardItem,
  MaterialItem,
  Semester,
  StudySession,
  Subject,
} from '../types'

function offsetDate(daysFromToday: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysFromToday)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const now = Date.now()
const hour = 3600 * 1000
const day = 24 * hour

export const SEED_SEMESTERS: Semester[] = [
  { id: 'sem-2627-1', name: 'Học kỳ 1', academicYear: '2026–2027', isCurrent: true },
  { id: 'sem-2526-2', name: 'Học kỳ 2', academicYear: '2025–2026' },
]

export const SEED_SUBJECTS: Subject[] = [
  {
    id: 'sub-dsa',
    semesterId: 'sem-2627-1',
    code: 'INT2210',
    name: 'Cấu trúc dữ liệu & Giải thuật',
    shortName: 'CTDL & GT',
    credits: 4,
    lecturer: 'TS. Nguyễn Hải Châu',
    room: '302-G2',
    schedule: 'T2 (1–3) · T5 (4–5)',
    color: 'blue',
    icon: 'code',
    description: 'Cây nhị phân tìm kiếm, AVL, Heap, Đồ thị, Quy hoạch động và phân tích độ phức tạp thuật toán.',
    midtermDate: offsetDate(11),
    finalDate: offsetDate(38),
    weights: { attendance: 10, midterm: 30, final: 60 },
    scores: { attendance: 9.5, midterm: 8.8, final: null },
    pinned: true,
    createdAt: now - 30 * day,
  },
  {
    id: 'sub-calc2',
    semesterId: 'sem-2627-1',
    code: 'MAT1042',
    name: 'Giải tích 2',
    shortName: 'Giải tích 2',
    credits: 4,
    lecturer: 'PGS.TS. Lê Phê Đô',
    room: '205-GĐ2',
    schedule: 'T3 (1–3) · T6 (1–2)',
    color: 'indigo',
    icon: 'sigma',
    description: 'Hàm nhiều biến, tích phân bội, tích phân đường, tích phân mặt và chuỗi số — chuỗi hàm.',
    midtermDate: offsetDate(6),
    finalDate: offsetDate(34),
    weights: { attendance: 10, midterm: 30, final: 60 },
    scores: { attendance: 9.0, midterm: 8.2, final: null },
    createdAt: now - 29 * day,
  },
  {
    id: 'sub-arch',
    semesterId: 'sem-2627-1',
    code: 'INT2212',
    name: 'Kiến trúc máy tính',
    shortName: 'Kiến trúc MT',
    credits: 3,
    lecturer: 'TS. Bùi Duy Hiếu',
    room: '401-G2',
    schedule: 'T2 (7–9)',
    color: 'cyan',
    icon: 'cpu',
    description: 'Tập lệnh MIPS/RISC-V, Pipeline, Hazard, Bộ nhớ Cache phân cấp và tối ưu luồng lệnh.',
    midtermDate: offsetDate(15),
    finalDate: offsetDate(41),
    weights: { attendance: 20, midterm: 20, final: 60 },
    scores: { attendance: 10, midterm: 8.5, final: null },
    createdAt: now - 28 * day,
  },
  {
    id: 'sub-oop',
    semesterId: 'sem-2627-1',
    code: 'INT2204',
    name: 'Lập trình hướng đối tượng',
    shortName: 'OOP / Java',
    credits: 3,
    lecturer: 'TS. Trần Thị Minh Châu',
    room: '308-GĐ3',
    schedule: 'T4 (1–3) · Lab T6 (7–9)',
    color: 'emerald',
    icon: 'terminal',
    description: 'SOLID, Design Patterns, JavaFX, Đa luồng và xây dựng dự án phần mềm nhóm theo chuẩn Clean Code.',
    midtermDate: offsetDate(18),
    finalDate: offsetDate(44),
    weights: { attendance: 10, midterm: 30, final: 60 },
    scores: { attendance: 10, midterm: 9.2, final: 9.0 },
    createdAt: now - 27 * day,
  },
  {
    id: 'sub-prob',
    semesterId: 'sem-2627-1',
    code: 'MAT1101',
    name: 'Xác suất thống kê',
    shortName: 'Xác suất TK',
    credits: 3,
    lecturer: 'TS. Phạm Trọng Tiến',
    room: '104-GĐ2',
    schedule: 'T4 (7–9)',
    color: 'amber',
    icon: 'compass',
    description: 'Biến ngẫu nhiên, phân phối chuẩn, ước lượng tham số, kiểm định giả thuyết và hồi quy tuyến tính.',
    midtermDate: offsetDate(9),
    finalDate: offsetDate(36),
    weights: { attendance: 10, midterm: 30, final: 60 },
    scores: { attendance: 9.0, midterm: 7.8, final: null },
    createdAt: now - 26 * day,
  },
  {
    id: 'sub-net',
    semesterId: 'sem-2627-1',
    code: 'INT2213',
    name: 'Mạng máy tính',
    shortName: 'Mạng MT',
    credits: 3,
    lecturer: 'TS. Nguyễn Đại Thọ',
    room: '204-G2',
    schedule: 'T5 (7–9)',
    color: 'violet',
    icon: 'network',
    description: 'Mô hình OSI & TCP/IP, Socket Programming, Định tuyến Dijkstra/BGP, Wireshark packet capture.',
    midtermDate: offsetDate(21),
    finalDate: offsetDate(47),
    weights: { attendance: 10, midterm: 30, final: 60 },
    scores: { attendance: 9.5, midterm: null, final: null },
    createdAt: now - 25 * day,
  },
  {
    id: 'sub-db',
    semesterId: 'sem-2627-1',
    code: 'INT2211',
    name: 'Cơ sở dữ liệu',
    shortName: 'Cơ sở DL',
    credits: 3,
    lecturer: 'TS. Dư Phương Hạnh',
    room: '305-G2',
    schedule: 'T3 (7–9)',
    color: 'rose',
    icon: 'database',
    description: 'Mô hình ER, Đại số quan hệ, SQL nâng cao, Dạng chuẩn 3NF/BCNF, Indexing B+Tree và Transaction ACID.',
    midtermDate: offsetDate(13),
    finalDate: offsetDate(40),
    weights: { attendance: 10, midterm: 30, final: 60 },
    scores: { attendance: 9.5, midterm: 8.6, final: 8.8 },
    createdAt: now - 24 * day,
  },
  {
    id: 'sub-intro-cs',
    semesterId: 'sem-2526-2',
    code: 'INT1008',
    name: 'Nhập môn lập trình (C++)',
    shortName: 'Nhập môn LT',
    credits: 3,
    lecturer: 'TS. Lê Đức Trọng',
    room: '201-G2',
    schedule: 'Hoàn thành HK2',
    color: 'blue',
    icon: 'book',
    description: 'Con trỏ, quản lý bộ nhớ động, đệ quy và lập trình giải quyết bài toán cơ bản bằng C++.',
    weights: { attendance: 10, midterm: 30, final: 60 },
    scores: { attendance: 10, midterm: 9.0, final: 9.2 },
    createdAt: now - 160 * day,
  },
]

export const SEED_MATERIALS: MaterialItem[] = [
  {
    id: 'mat-1',
    subjectId: 'sub-dsa',
    title: 'Cheat Sheet Độ phức tạp & Cây cân bằng AVL / Red-Black',
    category: 'note',
    kind: 'note',
    status: 'studying',
    pinned: true,
    tags: ['AVL', 'Big-O', 'Ôn giữa kỳ'],
    summary: 'Tổng hợp 4 phép xoay AVL (LL, RR, LR, RL) và bảng so sánh độ phức tạp các cấu trúc dữ liệu trọng tâm.',
    content: `# Cheat Sheet CTDL & Giải Thuật

> **Mẹo nhớ nhanh thi giữa kỳ:** Khi hệ số cân bằng \`|h(left) - h(right)| > 1\`, luôn xét hướng lệch 2 bước từ node mất cân bằng đầu tiên tính từ dưới lên.

## 1. Bốn phép xoay Cây AVL
- **LL (Left-Left):** Xoay phải đơn tại node mất cân bằng.
- **RR (Right-Right):** Xoay trái đơn tại node mất cân bằng.
- **LR (Left-Right):** Xoay trái con trái -> sau đó xoay phải node gốc.
- **RL (Right-Left):** Xoay phải con phải -> sau đó xoay trái node gốc.

## 2. Mẫu code Dijkstra với Priority Queue
\`\`\`cpp
priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
dist[s] = 0;
pq.push({0, s});
while (!pq.empty()) {
  auto [d, u] = pq.top(); pq.pop();
  if (d > dist[u]) continue;
  for (auto [v, w] : adj[u]) {
    if (dist[u] + w < dist[v]) {
      dist[v] = dist[u] + w;
      pq.push({dist[v], v});
    }
  }
}
\`\`\`

## 3. Độ phức tạp bắt buộc thuộc
- **Merge Sort / Heap Sort:** luôn \`O(n log n)\` trong mọi trường hợp.
- **Quick Sort:** trung bình \`O(n log n)\`, xấu nhất \`O(n^2)\` khi chọn pivot tệ.
- **BFS / DFS trên danh sách kề:** \`O(V + E)\`.`,
    createdAt: now - 4 * day,
    updatedAt: now - 2 * hour,
    lastOpenedAt: now - 1 * hour,
  },
  {
    id: 'mat-2',
    subjectId: 'sub-dsa',
    title: 'Slide Chương 5 – Đồ thị, BFS/DFS & Đường đi ngắn nhất',
    category: 'slide',
    kind: 'file',
    status: 'mastered',
    pinned: false,
    tags: ['Đồ thị', 'Slide tuần 8'],
    summary: 'Bài giảng chính thức trên lớp kèm ví dụ mô phỏng thuật toán Prim, Kruskal và Dijkstra.',
    fileName: 'INT2210_Chuong05_DoThi.pdf',
    fileType: 'application/pdf',
    fileSize: 3_420_000,
    previewText: `Tài liệu mẫu minh họa (PDF Slide Chương 5 - Đồ thị).\n\nBạn có thể kéo thả file PDF / PPTX / ảnh thật từ máy tính trực tiếp vào cửa sổ web để lưu vĩnh viễn trong IndexedDB và xem PDF trực tiếp ngay tại đây!\n\nNội dung tóm tắt:\n- Biểu diễn đồ thị: Ma trận kề vs Danh sách kề\n- Duyệt BFS (tìm đường ngắn nhất không trọng số) & DFS (phát hiện chu trình, topo sort)\n- Cây khung nhỏ nhất: Kruskal (DSU) & Prim\n- Đường đi ngắn nhất: Dijkstra, Bellman-Ford, Floyd-Warshall`,
    createdAt: now - 8 * day,
    updatedAt: now - 6 * day,
    lastOpenedAt: now - 18 * hour,
  },
  {
    id: 'mat-3',
    subjectId: 'sub-dsa',
    title: 'Đề thi giữa kỳ CTDL & GT 2024–2025 (Có lời giải)',
    category: 'exam',
    kind: 'note',
    status: 'studying',
    pinned: true,
    tags: ['Đề cũ', 'Có đáp án'],
    summary: 'Tổng hợp 4 câu tự luận: tính Big-O vòng lặp lồng nhau, chèn/xóa Heap và tìm đường đi ngắn nhất.',
    content: `# Đề thi Giữa kỳ INT2210 (Tham khảo 2024–2025)

## Câu 1 (2.5đ) — Đánh giá độ phức tạp
Tìm cận chặt \`Theta(...)\` cho đoạn mã:
\`\`\`cpp
for (int i = 1; i <= n; i *= 2)
  for (int j = 0; j < i; j++)
    sum++;
\`\`\`
- Tổng số bước: \`1 + 2 + 4 + ... + n = 2n - 1\` => **\`Theta(n)\`** (không phải \`n log n\`!).

## Câu 2 (2.5đ) — Max-Heap
- Chèn lần lượt dãy \`15, 22, 8, 30, 18, 25\` vào Max-Heap rỗng.
- Minh họa quá trình \`extractMax()\` 2 lần liên tiếp.`,
    createdAt: now - 3 * day,
    updatedAt: now - 1 * day,
    lastOpenedAt: now - 5 * hour,
  },
  {
    id: 'mat-4',
    subjectId: 'sub-dsa',
    title: 'Visualgo — Mô phỏng trực quan Cây, Heap & Đồ thị',
    category: 'link',
    kind: 'link',
    status: 'mastered',
    pinned: false,
    tags: ['Trực quan', 'Công cụ'],
    summary: 'Trang mô phỏng từng bước xoay cây AVL, chạy Dijkstra và thuật toán sắp xếp cực dễ hiểu.',
    url: 'https://visualgo.net/en',
    createdAt: now - 12 * day,
    updatedAt: now - 12 * day,
  },
  {
    id: 'mat-5',
    subjectId: 'sub-calc2',
    title: 'Tóm tắt công thức Tích phân bội & Đổi biến tọa độ cực / cầu',
    category: 'note',
    kind: 'note',
    status: 'studying',
    pinned: true,
    tags: ['Công thức', 'Giữa kỳ'],
    summary: 'Định thức Jacobian cho tọa độ cực, trụ, cầu + mẹo xác định cận tích phân không bị nhầm.',
    content: `# Tích phân bội & Hệ tọa độ đặc biệt

## 1. Tọa độ cực (2D)
- \`x = r cos(phi)\`, \`y = r sin(phi)\`
- Jacobian: **\`dx dy = r dr d(phi)\`** (đừng bao giờ quên nhân thêm \`r\`!).

## 2. Tọa độ trụ (3D)
- \`x = r cos(phi)\`, \`y = r sin(phi)\`, \`z = z\`
- Jacobian: **\`dV = r dr d(phi) dz\`**

## 3. Tọa độ cầu (3D)
- \`x = rho sin(theta) cos(phi)\`, \`y = rho sin(theta) sin(phi)\`, \`z = rho cos(theta)\`
- Jacobian: **\`dV = rho^2 sin(theta) d(rho) d(theta) d(phi)\`**

> **Lưu ý khi thi:** Luôn phác thảo miền chiếu \`D\` lên mặt phẳng \`Oxy\` trước khi viết cận!`,
    createdAt: now - 5 * day,
    updatedAt: now - 6 * hour,
    lastOpenedAt: now - 3 * hour,
  },
  {
    id: 'mat-6',
    subjectId: 'sub-calc2',
    title: 'Giáo trình Giải tích 2 — Tập bài tập có hướng dẫn',
    category: 'textbook',
    kind: 'file',
    status: 'unread',
    pinned: false,
    tags: ['Giáo trình', 'Bài tập'],
    summary: 'Tổng hợp bài tập chương Hàm nhiều biến, Cực trị có điều kiện Lagrange và Tích phân đường loại 2.',
    fileName: 'MAT1042_BaiTap_GiaiTich2.pdf',
    fileType: 'application/pdf',
    fileSize: 5_180_000,
    previewText: `Giáo trình bài tập mẫu MAT1042 - Giải tích 2.\n\nDanh mục chương:\n1. Đạo hàm riêng, vi phân toàn phần & mặt phẳng tiếp diện\n2. Cực trị tự do và cực trị có điều kiện (nhân tử Lagrange)\n3. Tích phân kép và tích phân bội ba\n4. Tích phân đường loại 1, loại 2 & Công thức Green`,
    createdAt: now - 14 * day,
    updatedAt: now - 10 * day,
  },
  {
    id: 'mat-7',
    subjectId: 'sub-arch',
    title: 'Ghi chú Pipeline 5 tầng & Xử lý Data/Control Hazard',
    category: 'note',
    kind: 'note',
    status: 'studying',
    pinned: true,
    tags: ['Pipeline', 'RISC-V', 'Cache'],
    summary: 'IF -> ID -> EX -> MEM -> WB, cơ chế Forwarding, Load-Use Stall 1 chu kỳ và Branch Prediction.',
    content: `# Kiến trúc Pipeline 5 tầng (MIPS / RISC-V)

## 5 giai đoạn chuẩn
- **IF** (Instruction Fetch): Lấy lệnh từ Instruction Memory, tăng \`PC + 4\`.
- **ID** (Instruction Decode): Giải mã lệnh, đọc thanh ghi nguồn.
- **EX** (Execute): Tính ALU hoặc địa chỉ nhớ.
- **MEM** (Memory Access): Đọc/ghi Data Memory (\`lw\`, \`sw\`).
- **WB** (Write Back): Ghi kết quả ngược lại Register File.

## 3 loại Hazard chính
- **Structural Hazard:** Xung đột phần cứng (tách I-Cache và D-Cache để giải quyết).
- **Data Hazard:** Xung đột dữ liệu -> dùng **Forwarding (Bypassing)**; riêng **Load-Use** vẫn mất ít nhất **1 stall (bubble)**.
- **Control Hazard:** Lệnh rẽ nhánh -> dùng Branch Predictor (1-bit / 2-bit saturating counter).`,
    createdAt: now - 6 * day,
    updatedAt: now - 1 * day,
    lastOpenedAt: now - 8 * hour,
  },
  {
    id: 'mat-8',
    subjectId: 'sub-oop',
    title: 'Design Patterns thực chiến cho đồ án JavaFX (Singleton, Observer, Factory)',
    category: 'note',
    kind: 'note',
    status: 'mastered',
    pinned: true,
    tags: ['Design Pattern', 'Đồ án'],
    summary: 'Mẫu cài đặt gọn gàng cho Game Loop, Audio Manager và Event Bus trong đồ án cuối kỳ OOP.',
    content: `# Design Patterns hay dùng nhất trong đồ án OOP

## 1. Observer Pattern (Tách UI & Logic)
- Dùng để cập nhật HUD điểm số / thanh máu mà không gắn cứng Controller vào Model.

## 2. Factory Method
- Sinh đối tượng Enemy / Item theo level config mà không viết chuỗi \`if/else\` dài dòng.

## 3. Nguyên tắc SOLID nhớ nhanh
- **S:** Single Responsibility
- **O:** Open for extension, Closed for modification
- **L:** Liskov Substitution
- **I:** Interface Segregation
- **D:** Dependency Inversion`,
    createdAt: now - 10 * day,
    updatedAt: now - 3 * day,
  },
  {
    id: 'mat-9',
    subjectId: 'sub-prob',
    title: 'Bảng tra Phân phối Chuẩn Z, Student-t & Chi-Square',
    category: 'slide',
    kind: 'file',
    status: 'studying',
    pinned: true,
    tags: ['Bảng tra', 'Thống kê'],
    summary: 'Các mốc tới hạn quen thuộc: z(0.025) = 1.96, z(0.05) = 1.645, z(0.005) = 2.576.',
    fileName: 'MAT1101_BangTra_PhanPhoi.pdf',
    fileType: 'application/pdf',
    fileSize: 1_240_000,
    previewText: `Bảng tra nhanh Xác suất thống kê:\n- Độ tin cậy 90%: z = 1.645\n- Độ tin cậy 95%: z = 1.960\n- Độ tin cậy 99%: z = 2.576\n\nNhắc nhớ kiểm định giả thuyết:\n1. Đặt H0, H1\n2. Chọn thống kê kiểm định (Z khi biết sigma hoặc n >= 30; T khi chưa biết sigma & n nhỏ)\n3. So sánh |T_qs| với miền bác bỏ W_alpha`,
    createdAt: now - 7 * day,
    updatedAt: now - 5 * day,
  },
  {
    id: 'mat-10',
    subjectId: 'sub-net',
    title: 'Lab Wireshark — Phân tích bắt tay 3 bước TCP & gói tin HTTP/DNS',
    category: 'exercise',
    kind: 'note',
    status: 'unread',
    pinned: false,
    tags: ['Wireshark', 'TCP/IP', 'Lab 3'],
    summary: 'Bộ filter Wireshark cần dùng khi làm báo cáo thực hành mạng máy tính.',
    content: `# Bộ lọc Wireshark cho Lab 3

- Chỉ xem bắt tay TCP: \`tcp.flags.syn == 1 || tcp.flags.fin == 1\`
- Lọc theo địa chỉ IP đích: \`ip.addr == 142.250.199.78\`
- Chỉ xem truy vấn DNS: \`dns && udp.port == 53\`
- Theo dõi 1 phiên hoàn chỉnh: Click chuột phải vào gói tin -> **Follow -> TCP Stream**.`,
    createdAt: now - 2 * day,
    updatedAt: now - 2 * day,
  },
  {
    id: 'mat-11',
    subjectId: 'sub-db',
    title: 'Tối ưu câu truy vấn SQL & Quy trình chuẩn hóa 3NF / BCNF',
    category: 'note',
    kind: 'note',
    status: 'mastered',
    pinned: true,
    tags: ['SQL', 'BCNF', 'Thi cuối kỳ'],
    summary: 'Cách tìm khóa tối thiểu (Candidate Key), bao đóng tập thuộc tính X+ và tách quan hệ bảo toàn phụ thuộc hàm.',
    content: `# Thuật toán tìm Khóa & Chuẩn hóa CSDL

## Tìm khóa nhanh (Phương pháp 3 tập L - M - R)
- **TN (Nguồn):** Chỉ xuất hiện ở vế trái hoặc không xuất hiện -> **chắc chắn thuộc mọi khóa**.
- **TG (Trung gian):** Xuất hiện ở cả hai vế.
- Tính \`TN+\`: nếu đã phủ toàn bộ tập thuộc tính \`U\` thì \`TN\` là khóa duy nhất!

## BCNF vs 3NF
- **BCNF:** Mọi phụ thuộc hàm không tầm thường \`X -> A\` đều có \`X\` là siêu khóa.
- **3NF:** \`X\` là siêu khóa HOẶC \`A\` là thuộc tính khóa.`,
    createdAt: now - 9 * day,
    updatedAt: now - 4 * day,
  },
]

export const SEED_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'asg-1',
    subjectId: 'sub-dsa',
    title: 'Lab 07: Cài đặt Cây AVL & Dijkstra bằng C++',
    type: 'Lab',
    dueDate: offsetDate(1),
    dueTime: '23:59',
    status: 'doing',
    priority: 'high',
    weightPct: 10,
    notes: 'Pass toàn bộ 15 test case trên UET Code / CMS, không rò rỉ bộ nhớ (Valgrind clean).',
    subtasks: [
      { id: 'st-1', text: 'Viết đủ 4 hàm xoay LL, RR, LR, RL', done: true },
      { id: 'st-2', text: 'Tối ưu Dijkstra với min-heap O((V+E) log V)', done: true },
      { id: 'st-3', text: 'Kiểm tra edge case đồ thị không liên thông & nộp CMS', done: false },
    ],
    createdAt: now - 5 * day,
  },
  {
    id: 'asg-2',
    subjectId: 'sub-calc2',
    title: 'BTVN Tuần 9: Tích phân bội ba trong tọa độ trụ & cầu',
    type: 'BTVN',
    dueDate: offsetDate(2),
    dueTime: '18:00',
    status: 'todo',
    priority: 'high',
    weightPct: 5,
    notes: 'Làm các bài 4.12, 4.15, 4.19, 4.24 sách bài tập, scan PDF rõ nét nộp Courses.',
    subtasks: [
      { id: 'st-4', text: 'Vẽ miền tích phân & đổi sang tọa độ trụ', done: false },
      { id: 'st-5', text: 'Hoàn thiện bài 4.19 & 4.24 tọa độ cầu', done: false },
    ],
    createdAt: now - 3 * day,
  },
  {
    id: 'asg-3',
    subjectId: 'sub-net',
    title: 'Báo cáo Thực hành Lab 3: Phân tích gói tin TCP/HTTP bằng Wireshark',
    type: 'Báo cáo',
    dueDate: offsetDate(4),
    dueTime: '23:59',
    status: 'doing',
    priority: 'medium',
    weightPct: 10,
    notes: 'Chụp rõ ảnh Sequence/Ack number của quá trình 3-way handshake và RTT graph.',
    subtasks: [
      { id: 'st-6', text: 'Capture file .pcap truy cập trang HTTP & DNS', done: true },
      { id: 'st-7', text: 'Trả lời 8 câu hỏi phân tích trong báo cáo', done: false },
    ],
    createdAt: now - 4 * day,
  },
  {
    id: 'asg-4',
    subjectId: 'sub-arch',
    title: 'Bài tập lớn nhỏ: Mô phỏng Cache Direct-Mapped & Set-Associative',
    type: 'Lab',
    dueDate: offsetDate(7),
    dueTime: '22:00',
    status: 'todo',
    priority: 'medium',
    weightPct: 15,
    notes: 'So sánh tỉ lệ Cache Hit Rate giữa Direct-Mapped, 2-way và 4-way LRU.',
    subtasks: [
      { id: 'st-8', text: 'Đọc file trace địa chỉ bộ nhớ', done: false },
      { id: 'st-9', text: 'Cài đặt thuật toán thay thế LRU', done: false },
    ],
    createdAt: now - 2 * day,
  },
  {
    id: 'asg-5',
    subjectId: 'sub-oop',
    title: 'Milestone 2 Đồ án nhóm: Hoàn thiện UI JavaFX & Unit Test',
    type: 'Đồ án',
    dueDate: offsetDate(10),
    dueTime: '23:59',
    status: 'doing',
    priority: 'high',
    weightPct: 30,
    notes: 'Quay video demo 3 phút + đẩy nhánh release lên GitHub nhóm.',
    subtasks: [
      { id: 'st-10', text: 'Hoàn thiện màn hình chính và âm thanh', done: true },
      { id: 'st-11', text: 'Viết tối thiểu 12 unit test JUnit 5', done: false },
    ],
    createdAt: now - 9 * day,
  },
  {
    id: 'asg-6',
    subjectId: 'sub-db',
    title: 'Quiz Online Tuần 8: Câu truy vấn JOIN, GROUP BY & Subquery',
    type: 'Quiz',
    dueDate: offsetDate(-1),
    dueTime: '21:00',
    status: 'done',
    priority: 'low',
    weightPct: 5,
    notes: 'Đã hoàn thành 10/10 câu trên UET Courses.',
    subtasks: [],
    createdAt: now - 10 * day,
  },
]

export const SEED_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-1',
    subjectId: 'sub-dsa',
    front: 'Độ phức tạp thời gian của thuật toán Dijkstra khi dùng Binary Heap (Priority Queue) trên danh sách kề là bao nhiêu?',
    back: 'O((V + E) log V) — với điều kiện tất cả trọng số cạnh đều KHÔNG ÂM (w >= 0).',
    confidence: 'good',
    reviewCount: 4,
    createdAt: now - 5 * day,
  },
  {
    id: 'fc-2',
    subjectId: 'sub-dsa',
    front: 'Điều kiện cân bằng của cây AVL là gì? Chiều cao tối đa của cây AVL có n đỉnh?',
    back: 'Tại mọi nút, chênh lệch chiều cao cây con trái và phải |h(L) - h(R)| <= 1. Chiều cao luôn O(log n) (cụ thể < 1.44 log2(n)).',
    confidence: 'easy',
    reviewCount: 6,
    createdAt: now - 5 * day,
  },
  {
    id: 'fc-3',
    subjectId: 'sub-dsa',
    front: 'Khi nào nên dùng Bellman-Ford thay cho Dijkstra?',
    back: 'Khi đồ thị có cạnh trọng số ÂM hoặc cần phát hiện chu trình âm (độ phức tạp O(V · E)).',
    confidence: 'again',
    reviewCount: 2,
    createdAt: now - 3 * day,
  },
  {
    id: 'fc-4',
    subjectId: 'sub-calc2',
    front: 'Định thức Jacobian khi đổi sang tọa độ cầu (rho, theta, phi) bằng bao nhiêu?',
    back: '|J| = rho² · sin(theta), với theta là góc cực từ trục Oz (0 <= theta <= pi).',
    confidence: 'good',
    reviewCount: 3,
    createdAt: now - 4 * day,
  },
  {
    id: 'fc-5',
    subjectId: 'sub-arch',
    front: 'Vì sao Forwarding không thể loại bỏ hoàn toàn Load-Use Data Hazard trong pipeline 5 tầng?',
    back: 'Vì lệnh Load (lw) chỉ đọc xong dữ liệu ở cuối tầng MEM, trong khi lệnh liền sau đã cần dữ liệu ở đầu tầng EX -> bắt buộc phải chèn 1 chu kỳ stall (bubble).',
    confidence: 'new',
    reviewCount: 1,
    createdAt: now - 2 * day,
  },
  {
    id: 'fc-6',
    subjectId: 'sub-prob',
    front: 'Định lý Giới hạn Trung tâm (Central Limit Theorem) phát biểu điều gì?',
    back: 'Tổng (hoặc trung bình) của n biến ngẫu nhiên độc lập cùng phân phối có kỳ vọng μ và phương sai σ² hữu hạn sẽ xấp xỉ phân phối chuẩn khi n đủ lớn (thường n >= 30).',
    confidence: 'good',
    reviewCount: 2,
    createdAt: now - 4 * day,
  },
  {
    id: 'fc-7',
    subjectId: 'sub-db',
    front: '4 tính chất ACID của Transaction trong CSDL là gì?',
    back: 'Atomicity (Nguyên tử), Consistency (Nhất quán), Isolation (Cô lập), Durability (Bền vững).',
    confidence: 'easy',
    reviewCount: 5,
    createdAt: now - 6 * day,
  },
]

export const SEED_SESSIONS: StudySession[] = [
  { id: 'ses-1', subjectId: 'sub-dsa', minutes: 50, completedAt: now - 3 * hour, label: 'Ôn AVL & Dijkstra' },
  { id: 'ses-2', subjectId: 'sub-calc2', minutes: 25, completedAt: now - 22 * hour, label: 'Làm bài tập tọa độ cầu' },
  { id: 'ses-3', subjectId: 'sub-arch', minutes: 50, completedAt: now - 28 * hour, label: 'Đọc slide Pipeline & Cache' },
  { id: 'ses-4', subjectId: 'sub-oop', minutes: 45, completedAt: now - 52 * hour, label: 'Refactor JavaFX Controller' },
  { id: 'ses-5', subjectId: 'sub-prob', minutes: 25, completedAt: now - 74 * hour, label: 'Ôn kiểm định giả thuyết' },
]
