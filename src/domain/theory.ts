export type TheoryPhotoKey =
  | 'intel'
  | 'amd'
  | 'board'
  | 'ddr4'
  | 'ddr5'
  | 'nvme'
  | 'sata'
  | 'psu'
  | 'socket'
  | 'cooler';

export type MsiDiagramKey =
  | 'msi_overview'
  | 'msi_cpu'
  | 'msi_dimm'
  | 'msi_pcie'
  | 'msi_m2'
  | 'msi_sata'
  | 'msi_power'
  | 'msi_fan';

export type StageVisualKey = TheoryPhotoKey | 'pc_cad' | 'pc_exploded' | MsiDiagramKey;

export type LessonSection = {
  id: string;
  title: string;
  body: string;
  bullets: readonly string[];
  image?: { key: StageVisualKey; caption: string };
};

export type QuizQuestion = {
  id: string;
  topic: string;
  question: string;
  options: readonly [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
};

export type TheoryModule = {
  id: 'board' | 'cpu' | 'cooler' | 'ram' | 'storage' | 'gpu' | 'psu';
  order: number;
  title: string;
  subtitle: string;
  manualRef: string;
  primaryPhoto: TheoryPhotoKey;
  secondaryPhoto?: TheoryPhotoKey;
  secondaryCaption?: string;
  summary: string;
  sections: readonly LessonSection[];
  specsToCheck: readonly { label: string; value: string }[];
  commonMistake: string;
  video: { id: string; title: string };
  quiz: readonly QuizQuestion[];
};

export type ProcessPhase = 'prepare' | 'bench' | 'chassis' | 'wiring';

export type ProcessStepNode = {
  id: string;
  stepNumber: number;
  phase: ProcessPhase;
  phaseLabel: string;
  short: string;
  title: string;
  summary: string;
  visuals: readonly { key: StageVisualKey; caption: string }[];
  checklist: readonly string[];
  caution: string;
};

export const theoryModules: readonly TheoryModule[] = [
  {
    id: 'board',
    order: 1,
    title: 'Bo mạch chủ MSI PRO B660M-A DDR4',
    subtitle: 'Kiến trúc tổng thể & bản đồ các đầu cắm chuẩn microATX',
    manualRef: 'MSI PRO B660M-A DDR4 User Guide · Trang 4–12',
    primaryPhoto: 'board',
    secondaryPhoto: 'socket',
    secondaryCaption: 'Socket LGA1700 và cụm linh kiện cấp nguồn quanh CPU trên bo mạch chủ',
    summary:
      'Bo mạch chủ MSI PRO B660M-A DDR4 sử dụng chipset Intel B660 chuẩn microATX, là nền tảng kết nối giữa CPU Intel thế hệ 12 (socket LGA1700), 4 khe RAM DDR4, 2 khe M.2, 3 khe PCIe và toàn bộ cổng giao tiếp ngoại vi.',
    sections: [
      {
        id: 'board-1',
        title: 'Phần 1 · Thông số nền tảng & khả năng mở rộng',
        body: 'Nắm được giới hạn phần cứng của bo mạch chủ giúp bạn chọn CPU, RAM, ổ cứng và vỏ máy không bị xung đột.',
        bullets: [
          'Chipset Intel B660, socket LGA1700 hỗ trợ CPU Intel Core thế hệ 12 (kèm 2 cổng HDMI 2.1 và 2 cổng DisplayPort 1.4 nếu CPU có đồ họa tích hợp).',
          'Trang bị 4 khe DDR4 hỗ trợ tối đa 128GB (Dual-Channel, XMP), 2 khe M.2 Key-M và 4 cổng SATA 6Gb/s (SATA5~8).',
          'Mạng có dây Realtek RTL8125BG 2.5Gbps LAN, âm thanh Realtek ALC897 7.1-Channel và 4 đèn chẩn đoán EZ Debug LED.',
        ],
      },
      {
        id: 'board-2',
        title: 'Phần 2 · Bản đồ chân cắm (Overview of Components)',
        body: 'Theo sơ đồ trang 12 trong tài liệu MSI, các đầu cắm được phân cụm theo từng cạnh bo mạch để đi dây gọn vào vỏ máy.',
        bullets: [
          'Cạnh trên trái: CPU_PWR1 (8-pin) & CPU_PWR2 (4-pin) cấp nguồn riêng cho CPU.',
          'Cạnh trên & phải: CPU_FAN1, PUMP_FAN1, đầu nguồn chính ATX_PWR1 (24-pin), JUSB3/JUSB4 (USB mặt trước).',
          'Cạnh dưới: PCI_E1~3, M2_1~2, SATA5~8, JFP1/JFP2 (nút nguồn & loa bíp), JBAT1 (xóa CMOS) và JAUD1 (âm thanh trước).',
        ],
        image: {
          key: 'msi_overview',
          caption: 'Sơ đồ Overview of Components (Trang 12 · MSI PRO B660M-A DDR4 User Guide)',
        },
      },
    ],
    specsToCheck: [
      { label: 'Socket & Chipset', value: 'LGA1700 · Intel B660 (microATX)' },
      { label: 'Bộ nhớ hỗ trợ', value: '4x DDR4 (tối đa 128GB · Dual Channel)' },
      { label: 'Lưu trữ', value: '2x M.2 (M2_1, M2_2) + 4x SATA 6Gb/s' },
      { label: 'Mạng & Âm thanh', value: '2.5Gbps LAN · Realtek ALC897 7.1' },
    ],
    commonMistake:
      'Bắt vít bo mạch trực tiếp lên khay thép mà thiếu chân đồng (standoff), hoặc lắp dư chân đồng sai lỗ gây chạm mạch mặt lưng PCB.',
    video: {
      id: 'YuwgePhM1f4',
      title: 'Video hướng dẫn: Định vị bo mạch chủ, chân đồng & đi dây trong vỏ máy',
    },
    quiz: [
      {
        id: 'L1-Q1',
        topic: 'Bo mạch MSI PRO B660M-A DDR4',
        question: 'Theo sơ đồ MSI PRO B660M-A DDR4, đầu cắm nguồn chính 24-pin (ATX_PWR1) và cụm đầu cắm nút nguồn vỏ máy (JFP1) nằm ở đâu?',
        options: [
          'ATX_PWR1 ở cạnh phải; JFP1 ở góc dưới phải của bo mạch',
          'Cả hai đều nằm ngay bên dưới socket CPU',
          'ATX_PWR1 nằm ở cụm cổng I/O mặt sau; JFP1 nằm ở cạnh trên',
          'Bo mạch chỉ dùng 1 đầu 8-pin và không có JFP1',
        ],
        correctIndex: 0,
        explanation: 'Trên sơ đồ Overview of Components (trang 12), ATX_PWR1 nằm dọc cạnh phải và JFP1 nằm ở mép dưới bên phải cạnh cụm cổng SATA.',
      },
      {
        id: 'L1-Q2',
        topic: 'An toàn lắp bo mạch',
        question: 'Vì sao phải kiểm tra đúng số lượng và vị trí chân đồng (standoff) trước khi đặt bo mạch chủ vào vỏ?',
        options: [
          'Để tăng xung nhịp cho chipset B660',
          'Để cách điện mặt lưng PCB với khay thép và giữ bo mạch cố định chắc chắn',
          'Để cấp nguồn cho đèn EZ Debug LED',
          'Để thay thế cho tản nhiệt M.2 Shield Frozr',
        ],
        correctIndex: 1,
        explanation: 'Chân đồng tạo khoảng hở cách điện giữa các mối hàn mặt sau bo mạch chủ và khung kim loại của vỏ máy.',
      },
    ],
  },
  {
    id: 'cpu',
    order: 2,
    title: 'Bộ vi xử lý (CPU) & Socket LGA1700',
    subtitle: 'Kiến trúc chân tiếp xúc và quy trình đặt CPU chuẩn MSI',
    manualRef: 'MSI PRO B660M-A DDR4 User Guide · Trang 13',
    primaryPhoto: 'intel',
    secondaryPhoto: 'amd',
    secondaryCaption: 'So sánh chân tiếp xúc phẳng Intel LGA (trên) và chân kim AMD PGA (dưới)',
    summary:
      'CPU là bộ não xử lý lệnh của máy tính. Bo MSI PRO B660M-A DDR4 sử dụng socket LGA1700 (chân tiếp xúc mảnh nằm trên mainboard), đòi hỏi thao tác thả thẳng và bảo quản nắp che socket cẩn thận.',
    sections: [
      {
        id: 'cpu-1',
        title: 'Phần 1 · Phân biệt kiến trúc chân LGA vs PGA',
        body: 'Hiểu đúng vị trí các chân tiếp xúc giúp tránh hỏng hóc không thể phục hồi khi cầm nắm và lắp đặt CPU.',
        bullets: [
          'LGA (Land Grid Array — Intel LGA1700): 1700 chân lò xo siêu mảnh nằm trên socket bo mạch chủ; mặt dưới CPU chỉ có các tiếp điểm đồng phẳng.',
          'PGA (Pin Grid Array — AMD AM4): hàng trăm chân kim đồng nằm ngay dưới bụng CPU, rất dễ cong nếu đặt lệch hoặc rơi.',
          'Dù chuẩn nào, luôn chỉ cầm ở hai cạnh bên của CPU, không chạm tay vào chân kim hay tiếp điểm vàng.',
        ],
      },
      {
        id: 'cpu-2',
        title: 'Phần 2 · 9 bước lắp CPU LGA1700 theo sách hướng dẫn MSI (Trang 13)',
        body: 'Tài liệu MSI nêu rõ quy trình mở ngàm, căn góc và lưu ý bảo hành với nắp bảo vệ socket.',
        bullets: [
          'Rút hoàn toàn dây nguồn khỏi ổ điện trước khi lắp hoặc tháo CPU.',
          'Mở cần gạt giữ và nhấc nắp khung kim loại (giữ nguyên nắp nhựa đen bảo vệ — nắp sẽ tự bung ra khi gài khóa sau khi đặt CPU).',
          'Căn dấu tam giác ở góc CPU trùng với dấu trên khung socket rồi đặt nhẹ thẳng đứng, không ép lực.',
          'Giữ lại nắp nhựa bảo vệ socket sau khi lắp: theo chính sách MSI (trang 13), khi gửi bảo hành RMA bắt buộc phải đậy lại nắp này.',
        ],
        image: {
          key: 'msi_cpu',
          caption: 'Minh họa 9 bước lắp CPU LGA1700 và lưu ý giữ nắp nhựa bảo vệ (Trang 13 User Guide)',
        },
      },
    ],
    specsToCheck: [
      { label: 'Socket bo mẫu', value: 'LGA1700 (chân tiếp xúc trên mainboard)' },
      { label: 'Dấu căn hướng', value: 'Dấu tam giác ở góc + 2 rãnh khuyết hai bên' },
      { label: 'Lưu ý bảo hành', value: 'Cất giữ nắp nhựa bảo vệ socket của MSI' },
    ],
    commonMistake:
      'Chạm tay làm cong chân đồng trong socket LGA1700 hoặc vứt bỏ nắp nhựa bảo vệ socket khiến khó gửi bảo hành bo mạch.',
    video: {
      id: 'OiCdrKT-1PE',
      title: 'Video hướng dẫn: Lắp CPU vào socket Intel LGA1700 chi tiết từng bước',
    },
    quiz: [
      {
        id: 'L2-Q1',
        topic: 'Socket LGA1700 · MSI tr.13',
        question: 'Theo hướng dẫn trang 13 của MSI PRO B660M-A DDR4, vì sao người dùng nên giữ lại nắp nhựa bảo vệ socket sau khi lắp CPU?',
        options: [
          'Để gắn đè lên lưng tản nhiệt CPU',
          'Để đậy bảo vệ chân socket khi tháo CPU và làm điều kiện tiếp nhận bảo hành (RMA) của hãng',
          'Để làm chân đỡ cho thanh RAM ở khe DIMMA2',
          'Để bịt khe M2_1 khi không dùng ổ cứng',
        ],
        correctIndex: 1,
        explanation: 'Trang 13 tài liệu MSI ghi rõ: giữ lại nắp bảo vệ socket vì MSI chỉ xử lý yêu cầu bảo hành RMA khi bo mạch có nắp bảo vệ che chân socket.',
      },
      {
        id: 'L2-Q2',
        topic: 'Lắp đặt CPU',
        question: 'Khi đặt CPU Intel LGA1700 vào socket, cần căn chuẩn theo dấu hiệu nào?',
        options: [
          'Cạnh nào của CPU đặt vào trước cũng được',
          'Dấu tam giác ở góc CPU trùng với dấu trên khung socket và khớp hai rãnh bên',
          'Đẩy mạnh CPU cho tới khi nắp nhựa tự vỡ ra',
          'Lắp tản nhiệt trước rồi mới đặt CPU vào sau',
        ],
        correctIndex: 1,
        explanation: 'Dấu tam giác định hướng cùng hai rãnh bên đảm bảo CPU chỉ nằm phẳng đúng một chiều duy nhất trong socket.',
      },
    ],
  },
  {
    id: 'cooler',
    order: 3,
    title: 'Tản nhiệt CPU & Chân cắm quạt (PWM / DC)',
    subtitle: 'Truyền nhiệt qua keo dẫn nhiệt và phân biệt CPU_FAN1, PUMP_FAN1, SYS_FAN',
    manualRef: 'MSI PRO B660M-A DDR4 User Guide · Trang 13 & Trang 20',
    primaryPhoto: 'cooler',
    summary:
      'MSI cảnh báo ở trang 13: luôn bắt buộc lắp tản nhiệt có keo tản nhiệt tiếp xúc kín với lưng CPU trước khi bật máy. Trên bo mạch có 3 loại đầu cắm quạt với chế độ điều tốc và công suất chịu tải khác nhau.',
    sections: [
      {
        id: 'cooler-1',
        title: 'Phần 1 · Cơ chế truyền nhiệt & Quy tắc lắp tản khí',
        body: 'Bề mặt kim loại của nắp CPU (IHS) và đế tản nhiệt luôn có các khe hở vi mô; keo tản nhiệt lấp đầy khoảng hở đó để dẫn nhiệt nhanh nhất.',
        bullets: [
          'Bóc sạch lớp tem nilon bảo vệ mặt đế đồng/nhôm của tản nhiệt trước khi đặt lên CPU.',
          'Phủ một lớp keo tản nhiệt đều (dạng hạt đậu ở giữa hoặc chữ X mỏng) nếu đế tản chưa có sẵn keo.',
          'Siết luân phiên các ốc gá theo đường chéo để đế tản áp phẳng đều lên mặt CPU.',
        ],
      },
      {
        id: 'cooler-2',
        title: 'Phần 2 · Chân cắm PWM vs DC trên MSI PRO B660M-A DDR4 (Trang 20)',
        body: 'Mặc dù đều có 4 chân vật lý, mỗi đầu cắm quạt trên bo mạch MSI có chế độ mặc định và dòng tối đa riêng:',
        bullets: [
          'CPU_FAN1: Mặc định chế độ PWM (chân 2 cố định +12V, chân 4 Speed Control Signal điều tốc), dòng tối đa 2A (24W).',
          'PUMP_FAN1: Mặc định PWM, dòng chịu tải lớn tới 3A (36W) dành riêng cho bơm tản nhiệt nước AIO.',
          'SYS_FAN1~2: Mặc định chế độ DC (chân 2 Voltage Control thay đổi điện áp để chỉnh tốc độ), tối đa 1A (12W) cho quạt vỏ máy.',
        ],
        image: {
          key: 'msi_fan',
          caption: 'Sơ đồ chân và bảng thông số CPU_FAN1, PUMP_FAN1, SYS_FAN1~2 (Trang 20 User Guide)',
        },
      },
    ],
    specsToCheck: [
      { label: 'CPU_FAN1', value: 'PWM Mode · Tối đa 2A / 24W' },
      { label: 'PUMP_FAN1', value: 'PWM Mode · Tối đa 3A / 36W (cho bơm AIO)' },
      { label: 'SYS_FAN1~2', value: 'DC Mode · Tối đa 1A / 12W (cho quạt vỏ)' },
    ],
    commonMistake:
      'Quên bóc nilon đáy tản nhiệt hoặc cắm nhầm bơm tản nhiệt nước công suất cao vào cổng SYS_FAN (chỉ chịu được 1A/12W).',
    video: {
      id: 'DgOXEE54l4Q',
      title: 'Video hướng dẫn: Lắp đặt CPU & gắn cụm tản nhiệt đúng lực ép',
    },
    quiz: [
      {
        id: 'L3-Q1',
        topic: 'Chân quạt · MSI tr.20',
        question: 'Theo bảng thông số trang 20 của MSI PRO B660M-A DDR4, chân cắm nào mặc định ở chế độ PWM và có công suất tối đa 3A (36W) để cấp cho bơm tản nhiệt nước?',
        options: ['SYS_FAN1', 'SYS_FAN2', 'PUMP_FAN1', 'JFP1'],
        correctIndex: 2,
        explanation: 'Bảng Fan connector specifications (trang 20) ghi rõ PUMP_FAN1 dùng PWM mode với dòng tối đa 3A / 36W (CPU_FAN1 là 2A/24W, SYS_FAN1~2 là 1A/12W).',
      },
      {
        id: 'L3-Q2',
        topic: 'Chế độ quạt PWM vs DC',
        question: 'Sự khác nhau cơ bản giữa chế độ PWM Mode và DC Mode trên đầu cắm quạt 4-pin là gì?',
        options: [
          'PWM cấp +12V cố định và điều chỉnh tốc độ qua tín hiệu chân 4; DC chỉnh tốc độ bằng cách thay đổi điện áp ở chân 2',
          'PWM chỉ chạy điện 5V còn DC chạy điện 220V',
          'DC dùng để cấp nguồn cho ổ SSD SATA',
          'PWM không cho phép theo dõi vòng quay quạt (Sense)',
        ],
        correctIndex: 0,
        explanation: 'Trang 20 giải thích: PWM giữ chân 2 ở +12V cố định và điều tốc bằng chân 4 (Speed Control Signal), trong khi DC thay đổi điện áp ở chân 2 (Voltage Control).',
      },
    ],
  },
  {
    id: 'ram',
    order: 4,
    title: 'Bộ nhớ RAM DDR4 & Quy tắc cắm khe DIMM',
    subtitle: 'Chuẩn DDR4 vs DDR5, kênh đôi Dual-Channel và thứ tự DIMMA2/DIMMB2',
    manualRef: 'MSI PRO B660M-A DDR4 User Guide · Trang 4 & Trang 14',
    primaryPhoto: 'ddr4',
    secondaryPhoto: 'ddr5',
    secondaryCaption: 'Rãnh khuyết ở chân thanh RAM DDR4 (trên) nằm khác vị trí so với DDR5 (dưới)',
    summary:
      'MSI PRO B660M-A DDR4 hỗ trợ tối đa 128GB RAM DDR4 trên 4 khe (từ 2133–3200 MHz JEDEC và ép xung XMP tới 4800+ MHz ở cấu hình 1DPC 1R). Việc cắm đúng thứ tự khe quyết định khả năng khởi động và chạy Dual-Channel.',
    sections: [
      {
        id: 'ram-1',
        title: 'Phần 1 · Phân biệt DDR4 vs DDR5 & thông số bộ nhớ B660M-A',
        body: 'Không thể lắp thanh DDR5 lên bo mạch DDR4 vì khác điện áp, giao thức và rãnh chống cắm ngược.',
        bullets: [
          'Bo mạch hỗ trợ 4 thanh DDR4 non-ECC, un-buffered, tối đa 128GB; hỗ trợ bật Intel XMP trong BIOS.',
          'Tốc độ tối đa phụ thuộc số thanh trên mỗi kênh (DPC) và số mặt chip nhớ (1R/2R): 1DPC 1R đạt tới 4800+ MHz, 2DPC 2R (4 thanh 2 mặt) đạt tới 3600 MHz.',
          'Luôn kiểm tra vị trí rãnh khuyết dưới chân RAM khớp đúng với gờ nổi trong khe DIMM trước khi ấn xuống.',
        ],
      },
      {
        id: 'ram-2',
        title: 'Phần 2 · Quy tắc cắm khe ưu tiên DIMMA2 & DIMMB2 (Trang 14)',
        body: 'Tài liệu MSI nhấn mạnh quy tắc bắt buộc khi lắp 1 thanh hoặc 2 thanh RAM để đảm bảo tín hiệu sạch nhất:',
        bullets: [
          'Nguyên tắc vàng (Important, tr.14): "Always insert memory modules in the DIMMA2 slot first" — luôn cắm thanh đầu tiên vào khe DIMMA2 (khe thứ 2 tính từ CPU).',
          'Khi lắp 2 thanh (Dual-Channel): cắm vào cặp khe DIMMA2 và DIMMB2 (cách nhau 1 khe).',
          'Khi lắp đủ 4 thanh (DIMMA1, A2, B1, B2): MSI khuyến cáo dùng các thanh giống nhau về chủng loại, số chip và dung lượng.',
        ],
        image: {
          key: 'msi_dimm',
          caption: 'Sơ đồ 3 bước cắm RAM và khuyến nghị cắm DIMMA2 / DIMMB2 (Trang 14 User Guide)',
        },
      },
    ],
    specsToCheck: [
      { label: 'Chuẩn RAM', value: 'DDR4 (không tương thích DDR5)' },
      { label: 'Cắm 1 thanh', value: 'Bắt buộc ưu tiên khe DIMMA2' },
      { label: 'Cắm 2 thanh (Dual)', value: 'Cặp khe DIMMA2 + DIMMB2' },
    ],
    commonMistake:
      'Cắm 1 thanh RAM vào DIMMA1 (sát CPU nhất) thay vì DIMMA2, hoặc ấn chưa sập hết ngàm hai đầu khe.',
    video: {
      id: 'KvdVJKG6oIE',
      title: 'Video chính thức MSI: Cách lắp và tháo thanh RAM (DIMM) đúng kỹ thuật',
    },
    quiz: [
      {
        id: 'L4-Q1',
        topic: 'Khe RAM · MSI tr.14',
        question: 'Theo khuyến nghị trang 14 trong hướng dẫn MSI PRO B660M-A DDR4, khi lắp 1 thanh RAM và khi lắp 2 thanh RAM nên cắm vào khe nào?',
        options: [
          '1 thanh cắm DIMMA1; 2 thanh cắm DIMMA1 + DIMMA2',
          '1 thanh cắm DIMMA2 trước; 2 thanh cắm DIMMA2 + DIMMB2',
          '1 thanh cắm DIMMB1; 2 thanh cắm DIMMA1 + DIMMB1',
          'Cắm khe nào cũng giống nhau hoàn toàn',
        ],
        correctIndex: 1,
        explanation: 'Trang 14 ghi rõ: luôn cắm vào khe DIMMA2 đầu tiên; với 2 thanh chạy Dual-Channel thì dùng cặp khe DIMMA2 và DIMMB2.',
      },
      {
        id: 'L4-Q2',
        topic: 'Tương thích RAM',
        question: 'Tại sao thanh RAM DDR5 không lắp được vào bo mạch MSI PRO B660M-A DDR4?',
        options: [
          'Vì khe PCI_E1 che mất khe RAM',
          'Vì khác vị trí rãnh khuyết định vị trên chân cắm và khác chuẩn DDR4/DDR5',
          'Vì bo mạch chỉ nhận tối đa 1 thanh RAM',
          'Vì DDR5 chỉ cắm vào khe M2_1',
        ],
        correctIndex: 1,
        explanation: 'DDR4 và DDR5 có vị trí rãnh khuyết vật lý khác nhau và yêu cầu thiết kế mạch/điện áp khác nhau.',
      },
    ],
  },
  {
    id: 'storage',
    order: 5,
    title: 'Lưu trữ M.2 (M2_1~2) & Cổng SATA (SATA5~8)',
    subtitle: 'Góc cắm 30°, tản Shield Frozr, EZ M.2 Clip và xung đột làn M2_2 với SATA8',
    manualRef: 'MSI PRO B660M-A DDR4 User Guide · Trang 5 & Trang 16–18',
    primaryPhoto: 'nvme',
    secondaryPhoto: 'sata',
    secondaryCaption: 'Ổ M.2 (trên) cắm trực tiếp khe M2_1/M2_2; ổ SATA 2,5" (dưới) cần 2 dây về cổng SATA5~8 & PSU',
    summary:
      'MSI PRO B660M-A DDR4 có tới 2 khe M.2 tốc độ cao PCIe 4.0 x4 và 4 cổng SATA 6Gb/s. Đặc biệt, khe M2_1 kết nối trực tiếp tới CPU kèm giáp tản nhiệt Shield Frozr, còn khe M2_2 kết nối qua chipset B660 có chia sẻ làn với cổng SATA8.',
    sections: [
      {
        id: 'storage-1',
        title: 'Phần 1 · Phân biệt khe M2_1 và M2_2 (Trang 5 & 16–17)',
        body: 'Dù cùng hỗ trợ kích thước 2242/2260/2280 và tốc độ PCIe 4.0 x4, hai khe M.2 có cách lắp và chuẩn hỗ trợ khác nhau:',
        bullets: [
          'Khe M2_1 (từ CPU): chỉ hỗ trợ PCIe (NVMe), có sẵn giáp tản nhiệt M.2 Shield Frozr và chốt khóa xoay nhanh EZ M.2 Clip. Lưu ý tháo vít giáp, bóc lớp film bảo vệ trên miếng thermal pad trước khi lắp lại.',
          'Khe M2_2 (từ chipset B660): hỗ trợ cả PCIe 4.0 x4 lẫn M.2 SATA 6Gb/s (cố định bằng trụ standoff + vít 8.5H).',
          'Quy tắc quan trọng (tr.5 & tr.18): Nếu gắn ổ M.2 SATA vào khe M2_2, cổng SATA8 trên bo mạch sẽ bị ngắt (unavailable).',
          'Góc cắm chuẩn theo sơ đồ MSI: đưa ổ M.2 nghiêng góc 30° vào khe rồi mới ấn nhẹ xuống cố định.',
        ],
        image: {
          key: 'msi_m2',
          caption: 'Quy trình tháo Shield Frozr, bóc film thermal pad và cắm M.2 góc 30° (Trang 16 User Guide)',
        },
      },
      {
        id: 'storage-2',
        title: 'Phần 2 · Kết nối cổng SATA5~8 (6Gb/s) cho ổ 2,5" / 3,5" (Trang 18)',
        body: 'Khi dùng ổ SSD SATA 2,5 inch hoặc HDD 3,5 inch, cần lưu ý cả cáp nguồn từ PSU lẫn bán kính uốn cong của dây tín hiệu SATA.',
        bullets: [
          'Ổ SATA 2,5" bắt buộc cắm đủ 2 dây: dây SATA Data nối từ cổng SATA5~8 lên ổ và dây SATA Power dẹt nối từ PSU.',
          'Khuyến cáo MSI (tr.18): Không được gập cáp dữ liệu SATA vuông góc 90° vì có thể gây suy hao/mất dữ liệu khi truyền.',
        ],
        image: {
          key: 'msi_sata',
          caption: 'Vị trí 4 cổng SATA5~8 và lưu ý không gập dây SATA góc 90° (Trang 18 User Guide)',
        },
      },
    ],
    specsToCheck: [
      { label: 'M2_1 (từ CPU)', value: 'PCIe 4.0 x4 (NVMe) · Có Shield Frozr' },
      { label: 'M2_2 (từ B660)', value: 'PCIe 4.0 x4 hoặc SATA · Chia sẻ với SATA8' },
      { label: 'SATA5~8', value: '4 cổng 6Gb/s · Tránh gập cáp 90°' },
    ],
    commonMistake:
      'Quên bóc lớp film nilon trên thermal pad dưới giáp M.2 Shield Frozr, hoặc cắm ổ SATA thường vào cổng SATA8 trong khi M2_2 đang dùng M.2 SATA.',
    video: {
      id: '2UeWMgjwogU',
      title: 'Video chính thức MSI: Cách lắp SSD M.2 và thao tác đúng kỹ thuật',
    },
    quiz: [
      {
        id: 'L5-Q1',
        topic: 'M2_2 & SATA8 · MSI tr.5 & 18',
        question: 'Theo thông số trong sách hướng dẫn MSI PRO B660M-A DDR4, điều gì xảy ra khi bạn lắp một ổ SSD M.2 chuẩn SATA vào khe M2_2?',
        options: [
          'Khe PCI_E1 giảm xuống còn x1',
          'Cổng SATA8 sẽ không hoạt động (unavailable)',
          'Khe DIMMA2 bị tắt nguồn',
          'Cổng M2_1 chuyển sang chạy SATA',
        ],
        correctIndex: 1,
        explanation: 'Trang 5 và trang 18 ghi rõ: "SATA8 will be unavailable when installing M.2 SATA SSD in the M2_2 slot."',
      },
      {
        id: 'L5-Q2',
        topic: 'Lắp đặt M2_1 · MSI tr.16',
        question: 'Khi lắp SSD M.2 NVMe vào khe M2_1 có sẵn giáp M.2 Shield Frozr, cần chú ý hai thao tác nào?',
        options: [
          'Cắm thẳng đứng 90° và bôi keo tản nhiệt CPU lên chip nhớ',
          'Bóc lớp film bảo vệ trên miếng thermal pad của giáp tản và đưa SSD vào khe theo góc nghiêng khoảng 30°',
          'Gập cáp SATA góc 90° để cố định đuôi SSD',
          'Tháo bỏ pin CMOS JBAT1 trước khi cắm SSD',
        ],
        correctIndex: 1,
        explanation: 'Trang 16 minh họa bước 2 (bóc film bảo vệ thermal pad) và bước 4 (cắm M.2 vào khe ở góc 30°).',
      },
    ],
  },
  {
    id: 'gpu',
    order: 6,
    title: 'Khe mở rộng PCIe (PCI_E1~3), GPU & Đầu nối JFP1',
    subtitle: 'Chọn khe PCI_E1 x16 cho card đồ họa, nối nút nguồn vỏ máy & đọc đèn EZ Debug LED',
    manualRef: 'MSI PRO B660M-A DDR4 User Guide · Trang 15 & Trang 25',
    primaryPhoto: 'board',
    summary:
      'Để card đồ họa đạt đủ băng thông PCIe 4.0 x16 và thùng máy khởi động được từ nút bấm mặt trước, cần nắm rõ phân cấp 3 khe PCIe, sơ đồ chân JFP1 và 4 đèn báo lỗi EZ Debug LED.',
    sections: [
      {
        id: 'gpu-1',
        title: 'Phần 1 · 3 khe PCIe trên MSI PRO B660M-A DDR4 (Trang 15)',
        body: 'Không phải khe dài nào trên bo mạch chủ cũng có băng thông như nhau:',
        bullets: [
          'PCI_E1 (khe dài trên cùng, nối trực tiếp từ CPU): chuẩn PCIe 4.0 x16 — MSI khuyến nghị luôn cắm card đồ họa rời đơn vào khe này.',
          'PCI_E2 (từ chipset B660): PCIe 3.0 x1 (dành cho card Wi-Fi/âm thanh ngắn).',
          'PCI_E3 (khe dài phía dưới, từ chipset B660): kích thước x16 nhưng chạy băng thông điện tối đa PCIe 3.0 x4.',
          'Với card đồ họa lớn nặng, nên dùng thanh đỡ (Graphics Card Bolster) và siết đủ vít ở ngàm sau vỏ.',
        ],
      },
      {
        id: 'gpu-2',
        title: 'Phần 2 · Đấu cụm JFP1 (nút nguồn/LED) & đọc EZ Debug LED (Trang 15 & 25)',
        body: 'Hai công cụ quan trọng nhất khi cắm dây vỏ máy và kiểm tra bật nguồn lần đầu (POST):',
        bullets: [
          'JFP1 (gồm 9 chân): cặp chân Power Switch & Reset Switch không phân biệt cực âm/dương; riêng Power LED (chân 2+, 4-) và HDD LED (chân 1+, 3-) phải cắm đúng cực (+/-) mới sáng đèn.',
          '4 đèn EZ Debug LED báo điểm dừng khi lỗi khởi động: CPU (lỗi/không nhận CPU), DRAM (lỗi/chưa chặt RAM), VGA (lỗi/chưa nhận GPU), BOOT (chưa có ổ chứa hệ điều hành).',
        ],
        image: {
          key: 'msi_pcie',
          caption: 'Thông số PCI_E1~3 và bảng chân JFP1/JFP2 (Trang 15 User Guide)',
        },
      },
    ],
    specsToCheck: [
      { label: 'Khe GPU tối ưu', value: 'PCI_E1 · PCIe 4.0 x16 (từ CPU)' },
      { label: 'Chân nút nguồn', value: 'JFP1 (Power LED/HDD LED có phân cực +/-)' },
      { label: 'Đèn chẩn đoán', value: 'EZ Debug LED: CPU → DRAM → VGA → BOOT' },
    ],
    commonMistake:
      'Cắm card GPU vào khe PCI_E3 bên dưới (chỉ có PCIe 3.0 x4) làm giảm băng thông, hoặc cắm dây màn hình lên mainboard thay vì cổng trên GPU.',
    video: {
      id: 'YuwgePhM1f4',
      title: 'Video hướng dẫn: Lắp card đồ họa vào khe PCIe và nối dây Front Panel',
    },
    quiz: [
      {
        id: 'L6-Q1',
        topic: 'Khe PCIe · MSI tr.15',
        question: 'Khi chỉ lắp một card đồ họa rời duy nhất trên MSI PRO B660M-A DDR4, nên cắm vào khe nào để đạt băng thông PCIe 4.0 x16 tối ưu?',
        options: ['PCI_E1 (nối từ CPU)', 'PCI_E2 (nối từ chipset)', 'PCI_E3 (nối từ chipset)', 'M2_2'],
        correctIndex: 0,
        explanation: 'Trang 15 nêu rõ: PCI_E1 chạy PCIe 4.0 x16 từ CPU và được khuyến nghị cho cấu hình 1 card đồ họa (PCI_E3 chỉ chạy PCIe 3.0 x4).',
      },
      {
        id: 'L6-Q2',
        topic: 'JFP1 & EZ Debug LED',
        question: 'Khi nhấn nút nguồn mà máy không lên hình và đèn EZ Debug LED dừng sáng ở chữ DRAM, nguyên nhân đầu tiên cần kiểm tra là gì?',
        options: [
          'Chưa cắm dây loa JFP2',
          'Thanh RAM chưa cắm hết hành trình hoặc lắp sai khe/chưa nhận bộ nhớ',
          'Quên gắn nắp che I/O phía sau',
          'Chuột cắm nhầm cổng PS/2',
        ],
        correctIndex: 1,
        explanation: 'Theo trang 25, đèn DRAM sáng báo hiệu hệ thống chưa nhận diện được bộ nhớ hoặc thanh RAM bị lỗi/lỏng chân.',
      },
    ],
  },
  {
    id: 'psu',
    order: 7,
    title: 'Cấp nguồn bo mạch (ATX_PWR1, CPU_PWR1~2) & PSU',
    subtitle: 'Sơ đồ chân nguồn ATX/EPS, phân biệt dây CPU 4+4 với GPU 6+2 và an toàn điện',
    manualRef: 'MSI PRO B660M-A DDR4 User Guide · Trang 19',
    primaryPhoto: 'psu',
    summary:
      'Nguồn điện ổn định là điều kiện tiên quyết để hệ thống chạy bền bỉ. Bo mạch MSI PRO B660M-A DDR4 yêu cầu cắm chắc chắn ít nhất đầu ATX_PWR1 (24-pin) và CPU_PWR1 (8-pin) từ bộ nguồn ATX.',
    sections: [
      {
        id: 'psu-1',
        title: 'Phần 1 · 3 đầu cắm nguồn trên MSI PRO B660M-A DDR4 (Trang 19)',
        body: 'Theo sơ đồ trang 19, bo mạch chia tách đường cấp điện cho bảng mạch chính và đường +12V công suất cao riêng cho CPU:',
        bullets: [
          'ATX_PWR1 (24-pin): cấp đầy đủ các đường +3.3V, +5V, +12V, 5VSB và tín hiệu kích nguồn PS-ON# (chân 16).',
          'CPU_PWR1 (8-pin) & CPU_PWR2 (4-pin): chuyên cấp đường +12V và Ground cho cụm VRM nuôi CPU; luôn cắm chặt CPU_PWR1 (8-pin), và cắm thêm CPU_PWR2 nếu nguồn có dây để tăng độ ổn định tải nặng.',
        ],
        image: {
          key: 'msi_power',
          caption: 'Sơ đồ chân ATX_PWR1 (24-pin), CPU_PWR1 (8-pin) và CPU_PWR2 (4-pin) (Trang 19 User Guide)',
        },
      },
      {
        id: 'psu-2',
        title: 'Phần 2 · Phân biệt đầu dây PSU & nguyên tắc an toàn tuyệt đối',
        body: 'Các đầu dây nguồn có ngàm nhựa hình dạng khác nhau để tránh cắm nhầm nhưng vẫn cần đối chiếu kỹ ký hiệu in trên đầu giắc:',
        bullets: [
          'Dây CPU là loại 4+4 pin (thường in chữ CPU/EPS); dây nguồn phụ GPU là loại 6+2 pin (thường in chữ PCIe/VGA) — không ép cắm lẫn hai loại này.',
          'Với PSU Modular (dây rời): chỉ dùng đúng bộ dây đi kèm theo hộp của chính bộ nguồn đó, không lấy dây của nguồn hãng khác.',
          'Đặt PSU vào khoang dưới vỏ với quạt hút hướng xuống lưới lọc bụi đáy và chỉ bật công tắc (I) sau khi đã rà soát xong tất cả đầu cắm.',
        ],
      },
    ],
    specsToCheck: [
      { label: 'Nguồn chính main', value: 'ATX_PWR1 (24-pin)' },
      { label: 'Nguồn CPU VRM', value: 'CPU_PWR1 (8-pin) + CPU_PWR2 (4-pin)' },
      { label: 'Dây GPU rời', value: 'PCIe 6+2 pin (tách biệt với CPU 4+4 pin)' },
    ],
    commonMistake:
      'Quên cắm đầu CPU_PWR1 (8-pin) ở góc trên trái bo mạch khiến máy bật lên quạt quay rồi tắt hoặc không xuất hình, hoặc dùng lẫn dây PSU modular khác hãng.',
    video: {
      id: 'YuwgePhM1f4',
      title: 'Video hướng dẫn: Lắp bộ nguồn PSU vào vỏ và cắm dây 24-pin, 8-pin chuẩn xác',
    },
    quiz: [
      {
        id: 'L7-Q1',
        topic: 'Đầu nguồn · MSI tr.19',
        question: 'Trên bo mạch MSI PRO B660M-A DDR4, hai đầu cắm CPU_PWR1 (8-pin) và CPU_PWR2 (4-pin) cung cấp điện áp nào để nuôi khu vực CPU?',
        options: [
          '+3.3V và -12V',
          '+12V và Ground',
          '+5VSB và PS-ON#',
          'Tín hiệu âm thanh JAUD1',
        ],
        correctIndex: 1,
        explanation: 'Bảng định nghĩa chân trang 19 cho thấy CPU_PWR1 (chân 1–4 Ground, 5–8 +12V) và CPU_PWR2 (chân 1–2 Ground, 3–4 +12V) chỉ cấp đường +12V công suất cao cho CPU.',
      },
      {
        id: 'L7-Q2',
        topic: 'An toàn PSU Modular',
        question: 'Vì sao không được lấy dây cáp nguồn modular của bộ nguồn hãng A để cắm vào bộ nguồn hãng B dù giắc cắm trông giống nhau?',
        options: [
          'Vì dây hãng khác có màu vỏ nhựa tối hơn',
          'Vì sơ đồ chân (pinout) ở đầu cắm phía PSU không chuẩn hóa giống nhau, dễ gây ngược cực và cháy linh kiện',
          'Vì dây hãng khác không dài tới cổng SATA5',
          'Vì sẽ làm tắt đèn Power LED trên JFP1',
        ],
        correctIndex: 1,
        explanation: 'Chỉ đầu cắm phía linh kiện (24-pin, 8-pin EPS, PCIe) là theo chuẩn chung; đầu cắm phía bộ nguồn modular khác nhau giữa các hãng/dòng sản phẩm.',
      },
    ],
  },
];

export const assemblyProcessSteps: readonly ProcessStepNode[] = [
  {
    id: 'P1',
    stepNumber: 1,
    phase: 'prepare',
    phaseLabel: 'Giai đoạn 1 · Chuẩn bị',
    short: 'An toàn & Bàn lắp',
    title: '1. Chuẩn bị không gian & khử tĩnh điện',
    summary: 'Tạo mặt bàn rộng, đủ ánh sáng, chuẩn bị tua-vít PH2/PH1 và xả tĩnh điện trước khi chạm linh kiện.',
    visuals: [
      { key: 'board', caption: 'Đặt bo mạch chủ lên bề mặt cách điện (như hộp bìa cứng của bo mạch) trước khi thao tác.' },
    ],
    checklist: [
      'Ngắt hoàn toàn nguồn điện, đặt hộp bo mạch chủ bằng bìa cứng lên mặt bàn làm đệm cách điện.',
      'Chạm tay vào vỏ kim loại hoặc đeo vòng xả tĩnh điện; không thao tác trên thảm len/nền dễ tích điện.',
      'Phân loại sẵn các túi ốc từ hộp vỏ máy (ốc chân đồng, ốc main, ốc nguồn, ốc ổ cứng).',
    ],
    caution: 'Luôn cầm linh kiện ở viền cạnh, tránh chạm trực tiếp vào chân đồng hay bề mặt tụ điện.',
  },
  {
    id: 'P2',
    stepNumber: 2,
    phase: 'prepare',
    phaseLabel: 'Giai đoạn 1 · Chuẩn bị',
    short: 'Kiểm tra tương thích',
    title: '2. Đối chiếu tương thích linh kiện & sơ đồ bo',
    summary: 'Kiểm tra chéo Socket CPU, thế hệ RAM, chuẩn ổ lưu trữ và bản đồ chân cắm trên MSI PRO B660M-A DDR4.',
    visuals: [
      { key: 'msi_overview', caption: 'Đối chiếu vị trí socket LGA1700, 4 khe DDR4, M2_1~2 và PCI_E1~3 trên sơ đồ trang 12.' },
      { key: 'pc_exploded', caption: 'Tổng quan 18 cụm chi tiết của một bộ máy tính để đối chiếu kích thước & vị trí lắp.' },
    ],
    checklist: [
      'Khớp Socket CPU với bo mạch chủ (ví dụ LGA1700 trên MSI PRO B660M-A DDR4).',
      'Khớp thế hệ RAM (DDR4) và chuẩn giao tiếp khe M.2 (M2_1 PCIe vs M2_2 PCIe/SATA).',
      'Kiểm tra chiều dài card GPU, chiều cao tản nhiệt khí và công suất bộ nguồn.',
    ],
    caution: 'Xác nhận tương thích trước khi lắp giúp tránh phải tháo đi tháo lại gây trầy xước hay cong chân.',
  },
  {
    id: 'P3',
    stepNumber: 3,
    phase: 'bench',
    phaseLabel: 'Giai đoạn 2 · Lắp ngoài vỏ',
    short: 'Đặt CPU vào socket',
    title: '3. Lắp CPU lên bo mạch chủ (ngoài vỏ)',
    summary: 'Đặt bo mạch lên hộp bìa cứng để thao tác thoáng tay, căn dấu tam giác và hạ CPU vào socket LGA1700.',
    visuals: [
      { key: 'msi_cpu', caption: '9 bước lắp CPU LGA1700 theo hướng dẫn trang 13 (giữ nắp bảo vệ để bảo hành RMA).' },
      { key: 'socket', caption: 'Cận cảnh khung ngàm giữ socket trên bo mạch chủ.' },
    ],
    checklist: [
      'Nhấn và gạt nhẹ cần khóa socket lên góc mở hoàn toàn.',
      'Tìm dấu tam giác ở góc CPU trùng với dấu tam giác trên góc khung socket.',
      'Đặt thẳng CPU vào khe, kiểm tra 4 cạnh cân bằng rồi đóng cần khóa xuống.',
    ],
    caution: 'Lắp CPU, RAM, M.2 và tản nhiệt khi bo mạch còn nằm ngoài vỏ sẽ dễ căn góc và quan sát chốt hơn rất nhiều.',
  },
  {
    id: 'P4',
    stepNumber: 4,
    phase: 'bench',
    phaseLabel: 'Giai đoạn 2 · Lắp ngoài vỏ',
    short: 'Gắn RAM & SSD M.2',
    title: '4. Lắp thanh RAM (DIMMA2/B2) và ổ SSD M.2',
    summary: 'Cài RAM vào khe ưu tiên DIMMA2/DIMMB2 và gắn ổ M.2 (30°) trước khi tản nhiệt CPU che không gian.',
    visuals: [
      { key: 'msi_dimm', caption: 'Khuyến nghị cắm RAM vào DIMMA2 trước (hoặc DIMMA2 + DIMMB2) theo trang 14 MSI.' },
      { key: 'msi_m2', caption: 'Tháo giáp Shield Frozr, bóc film thermal pad và đưa SSD vào khe M2_1 góc 30°.' },
    ],
    checklist: [
      'Bật ngàm khe DIMMA2 (và DIMMB2 nếu dùng 2 thanh), căn đúng rãnh khuyết rồi ấn đều hai đầu nghe tiếng tách.',
      'Bóc lớp film trên thermal pad, đưa ổ M.2 nghiêng 30° vào khe M2_1 rồi khóa chốt EZ M.2 Clip và lắp lại Shield Frozr.',
    ],
    caution: 'Không lắp tản nhiệt tháp lớn trước khi cắm RAM/M.2 vì khối lá nhôm dễ vướng tay thao tác.',
  },
  {
    id: 'P5',
    stepNumber: 5,
    phase: 'bench',
    phaseLabel: 'Giai đoạn 2 · Lắp ngoài vỏ',
    short: 'Gắn tản nhiệt CPU',
    title: '5. Lắp tản nhiệt CPU & cắm CPU_FAN1',
    summary: 'Bôi keo tản nhiệt vừa đủ, bóc tem bảo vệ đáy tản, bắt ốc gá chéo đều lực và cắm quạt vào CPU_FAN1.',
    visuals: [
      { key: 'cooler', caption: 'Cụm khối lá tản nhiệt và quạt gió; nhớ bóc lớp nilon bảo vệ mặt đế trước khi đặt lên CPU.' },
      { key: 'msi_fan', caption: 'Cắm quạt tản vào chân CPU_FAN1 (PWM 2A/24W) ở cạnh trên bo mạch.' },
    ],
    checklist: [
      'Kiểm tra và bóc bỏ lớp nilon bảo vệ mặt tiếp xúc dưới đáy tản nhiệt.',
      'Đặt tản nhiệt cân đối lên lưng CPU, siết đều lần lượt các ốc gá theo đường chéo.',
      'Cắm đầu dây 4-pin của quạt tản vào chân CPU_FAN1 ngay trên bo mạch chủ.',
    ],
    caution: 'Siết hết một bên ốc trước dễ làm lệch bề mặt tiếp xúc và giảm hiệu quả truyền nhiệt.',
  },
  {
    id: 'P6',
    stepNumber: 6,
    phase: 'chassis',
    phaseLabel: 'Giai đoạn 3 · Lắp vào vỏ',
    short: 'Chân đồng & Nguồn',
    title: '6. Chuẩn bị vỏ máy, chân đồng & lắp PSU',
    summary: 'Kiểm tra đủ trụ đồng đỡ mainboard, gắn I/O shield (nếu rời) và cố định bộ nguồn vào khoang dưới.',
    visuals: [
      { key: 'psu', caption: 'Bộ nguồn PSU lắp ở khoang đáy vỏ; hướng quạt hút xuống lưới lọc bụi và luồn dây ra sau khay.' },
    ],
    checklist: [
      'Đối chiếu số trụ đồng (standoff) trên khay vỏ khớp đúng với các lỗ vít của bo mạch.',
      'Đặt PSU vào khoang dưới, hướng quạt xuống lưới lọc bụi đáy và bắt 4 ốc cố định ở mặt sau.',
      'Luồn sẵn bó dây nguồn 24-pin, 8-pin CPU và PCIe ra phía sau khay bo mạch.',
    ],
    caution: 'Đừng quên gắn miếng chặn cổng I/O (I/O shield) vào mặt sau vỏ trước khi hạ bo mạch chủ vào.',
  },
  {
    id: 'P7',
    stepNumber: 7,
    phase: 'chassis',
    phaseLabel: 'Giai đoạn 3 · Lắp vào vỏ',
    short: 'Đặt main & GPU',
    title: '7. Cố định bo mạch chủ & lắp card GPU vào PCI_E1',
    summary: 'Đưa bo mạch vào khay vỏ khớp lỗ chân đồng, siết vít đối xứng rồi cắm card đồ họa rời vào PCI_E1.',
    visuals: [
      { key: 'pc_cad', caption: 'Vị trí bo mạch chủ, tản nhiệt và card đồ họa sau khi cố định hoàn chỉnh bên trong thùng máy.' },
      { key: 'msi_pcie', caption: 'Cắm GPU đơn vào khe PCI_E1 (PCIe 4.0 x16) để đạt hiệu năng tối đa.' },
    ],
    checklist: [
      'Đưa cạnh cổng I/O áp sát vào mặt sau trước, rồi đặt bo mạch nằm êm lên tất cả trụ đồng.',
      'Siết vít bo mạch vừa đủ chặt; tháo 2 ngàm PCIe mặt sau rồi cắm GPU vào khe PCI_E1.',
      'Bắt vít giữ đuôi card đồ họa vào khung sau vỏ máy.',
    ],
    caution: 'Kiểm tra không có dây quạt hoặc cáp nguồn nào bị kẹp bên dưới mặt lưng bo mạch.',
  },
  {
    id: 'P8',
    stepNumber: 8,
    phase: 'wiring',
    phaseLabel: 'Giai đoạn 4 · Đấu dây & Kiểm tra',
    short: 'Cắm dây & Bật test',
    title: '8. Đấu dây nguồn ATX/CPU, JFP1 & kiểm tra POST',
    summary: 'Cắm đủ ATX_PWR1, CPU_PWR1, nguồn GPU, SATA, nút JFP1 rồi bật kiểm tra đèn EZ Debug LED.',
    visuals: [
      { key: 'msi_power', caption: 'Cắm chắc ATX_PWR1 (24-pin), CPU_PWR1 (8-pin) và nguồn phụ GPU trước khi bật công tắc.' },
      { key: 'msi_sata', caption: 'Nếu dùng ổ SATA 2,5", cắm dây vào SATA5~8 (tránh gập 90°) và nhớ SATA8 tắt nếu M2_2 dùng SATA.' },
    ],
    checklist: [
      'Cắm chặt ATX_PWR1 (24-pin), CPU_PWR1 (8-pin), nguồn phụ PCIe GPU và dây SATA Data/Power nếu có ổ 2,5".',
      'Cắm cụm dây nút nguồn (POWER SW), nút Reset và LED đúng cực (+/-) vào chân JFP1.',
      'Cắm quạt vỏ vào SYS_FAN1~2, bật công tắc PSU (I), thử lên hình và theo dõi 4 đèn EZ Debug LED trước khi đóng kính.',
    ],
    caution: 'Đóng nắp kính sau cùng khi đã chắc chắn máy lên hình (POST) ổn định và tất cả quạt quay bình thường.',
  },
];

export const theoryQuiz: readonly QuizQuestion[] = [
  {
    id: 'Q01',
    topic: 'Bo mạch & RAM',
    question: 'Vì sao thanh RAM DDR5 không thể lắp vào khe RAM trên bo mạch chủ MSI PRO B660M-A DDR4?',
    options: [
      'Vì thanh RAM DDR5 dài hơn thanh DDR4 gần 2 cm',
      'Vì vị trí rãnh khuyết định vị trên chân RAM và chuẩn điện/giao thức khác nhau',
      'Vì RAM DDR5 chỉ cắm vào khe PCI_E1',
      'Vì bo mạch DDR4 không có ngàm khóa hai đầu',
    ],
    correctIndex: 1,
    explanation:
      'Dù cả DDR4 và DDR5 đều có 288 chân, vị trí rãnh khuyết chống cắm ngược (notch) và thông số điện áp/giao thức khác nhau hoàn toàn nên không thể lắp lẫn.',
  },
  {
    id: 'Q02',
    topic: 'Lắp đặt CPU',
    question: 'Khi đặt CPU vào socket LGA1700 trên bo mạch chủ, dấu hiệu nào giúp xác định đúng chiều duy nhất?',
    options: [
      'Chữ in tên hãng trên lưng CPU luôn hướng xuống đáy vỏ',
      'Dấu tam giác ở một góc của CPU trùng với dấu tam giác trên khung socket',
      'Cạnh nào cũng đặt được miễn là đóng được ngàm giữ',
      'Căn theo chiều quay của quạt vỏ máy',
    ],
    correctIndex: 1,
    explanation:
      'Mỗi CPU và khung socket đều có ký hiệu tam giác ở một góc (kèm rãnh định vị hai bên) để đảm bảo chỉ đặt được theo một chiều duy nhất.',
  },
  {
    id: 'Q03',
    topic: 'Tản nhiệt & Quạt (MSI tr.20)',
    question: 'Trên MSI PRO B660M-A DDR4, chân cắm quạt nào chịu dòng lớn nhất (3A / 36W) dành cho bơm tản nhiệt nước AIO?',
    options: ['CPU_FAN1', 'PUMP_FAN1', 'SYS_FAN1', 'SYS_FAN2'],
    correctIndex: 1,
    explanation:
      'Theo bảng thông số trang 20 User Guide: PUMP_FAN1 mặc định PWM hỗ trợ tối đa 3A / 36W (CPU_FAN1 là 2A/24W, SYS_FAN1~2 là 1A/12W).',
  },
  {
    id: 'Q04',
    topic: 'Lưu trữ M2_2 & SATA8',
    question: 'Khi lắp một ổ SSD M.2 chuẩn SATA vào khe M2_2 trên MSI PRO B660M-A DDR4, lưu ý nào cần nhớ?',
    options: [
      'Cổng SATA8 sẽ bị vô hiệu hóa (unavailable)',
      'Khe M2_1 sẽ tự động bị tắt',
      'Khe PCI_E1 không thể gắn card đồ họa',
      'Cổng mạng 2.5Gbps LAN bị khóa',
    ],
    correctIndex: 0,
    explanation:
      'Trang 5 và trang 18 tài liệu MSI ghi rõ: cổng SATA8 sẽ không khả dụng khi lắp ổ M.2 SATA vào khe M2_2.',
  },
  {
    id: 'Q05',
    topic: 'Quy trình lắp ráp',
    question: 'Vì sao trong quy trình chuẩn nên lắp CPU, RAM và SSD M.2 lên bo mạch chủ trước khi đưa bo mạch vào vỏ máy?',
    options: [
      'Vì khi cho vào vỏ rồi bo mạch sẽ tự khóa các khe RAM lại',
      'Vì đặt trên mặt bàn phẳng giúp thao tác thoáng tay, dễ căn góc chính xác và tránh vướng thành vỏ',
      'Vì cần bật nguồn thử trực tiếp khi chưa có tản nhiệt',
      'Vì vỏ máy không thể tháo rời nắp hông',
    ],
    correctIndex: 1,
    explanation:
      'Thao tác ngoài vỏ trên mặt bìa cứng cho tầm nhìn rõ ràng, lực nhấn lắp RAM/CPU cân đối và không bị vướng thành khung vỏ hay quạt.',
  },
  {
    id: 'Q06',
    topic: 'Chuẩn bị vỏ & An toàn',
    question: 'Vai trò của các trụ đồng (motherboard standoff) gắn giữa khay thép và bo mạch chủ là gì?',
    options: [
      'Tăng tốc độ truyền dữ liệu giữa CPU và RAM',
      'Làm mát trực tiếp cho card đồ họa rời',
      'Tạo khoảng hở cách điện để mặt lưng PCB bo mạch không chạm thẳng vào khung kim loại gây chập mạch',
      'Dùng để treo bộ nguồn PSU lên nóc vỏ máy',
    ],
    correctIndex: 2,
    explanation:
      'Trụ đồng nâng bo mạch chủ cách khỏi tấm thép của vỏ, vừa cố định bằng vít vừa tránh chạm chập các điểm hàn ở mặt lưng PCB.',
  },
  {
    id: 'Q07',
    topic: 'Khe DIMM (MSI tr.14)',
    question: 'Theo khuyến nghị chính thức của MSI PRO B660M-A DDR4, khi lắp 1 thanh RAM và 2 thanh RAM nên cắm vào khe nào?',
    options: [
      'Ưu tiên DIMMA2 cho 1 thanh; DIMMA2 và DIMMB2 cho 2 thanh Dual-Channel',
      'Luôn cắm vào 2 khe sát CPU nhất là DIMMA1 và DIMMB1',
      'Cắm 1 thanh vào khe M2_1 và 1 thanh vào khe DIMMA1',
      'Bắt buộc phải lắp đủ cả 4 khe máy mới khởi động được',
    ],
    correctIndex: 0,
    explanation:
      'Trang 14 User Guide quy định rõ: luôn cắm vào khe DIMMA2 đầu tiên; lắp 2 thanh dùng DIMMA2 và DIMMB2.',
  },
  {
    id: 'Q08',
    topic: 'Nguồn & Đấu dây (MSI tr.19)',
    question: 'Đầu cắm ATX_PWR1 và CPU_PWR1 trên bo mạch MSI PRO B660M-A DDR4 lần lượt dùng loại giắc nào?',
    options: [
      '24-pin ATX và 8-pin ATX 12V',
      '10-pin JFP1 và 4-pin SYS_FAN1',
      '6+2 pin PCIe và đầu SATA dẹt',
      'USB 3.2 Gen 1 và Thunderbolt JTBT1',
    ],
    correctIndex: 0,
    explanation:
      'Trang 19 tài liệu MSI định nghĩa: ATX_PWR1 là đầu nguồn chính 24-pin và CPU_PWR1 là đầu nguồn 8-pin +12V cho CPU (kèm CPU_PWR2 4-pin).',
  },
  {
    id: 'Q09',
    topic: 'Khe PCI_E1 & Hiển thị',
    question: 'Trên MSI PRO B660M-A DDR4, card đồ họa rời đơn nên cắm vào khe nào và dây màn hình cắm ở đâu?',
    options: [
      'Cắm GPU vào khe PCI_E1 (PCIe 4.0 x16) và cắm dây màn hình trực tiếp lên cổng xuất hình của GPU',
      'Cắm GPU vào PCI_E3 và cắm dây màn hình lên cổng HDMI của bo mạch chủ',
      'Cắm GPU vào PCI_E2 và cắm dây màn hình vào USB 3.2',
      'Cắm ở khe nào cũng cho băng thông PCIe 4.0 x16 như nhau',
    ],
    correctIndex: 0,
    explanation:
      'PCI_E1 nối trực tiếp CPU đạt chuẩn PCIe 4.0 x16 tối ưu cho GPU đơn; dây màn hình phải cắm vào cổng trên card đồ họa rời.',
  },
  {
    id: 'Q10',
    topic: 'Kiểm tra POST & EZ Debug LED',
    question: 'Khi thử bật máy lần đầu qua nút JFP1, nếu hệ thống không lên hình và đèn EZ Debug LED sáng ở mục VGA thì nên kiểm tra gì?',
    options: [
      'Kiểm tra lại việc cắm chặt card đồ họa vào PCI_E1 và dây nguồn phụ PCIe cho GPU',
      'Tháo bỏ ổ cứng SATA8',
      'Đổi ngược cực dây Power Switch trên JFP1',
      'Bóc thêm 2 chân đồng standoff bên dưới main',
    ],
    correctIndex: 0,
    explanation:
      'Theo trang 25 User Guide, đèn VGA trong cụm EZ Debug LED báo hiệu GPU không được phát hiện hoặc bị lỗi tiếp xúc/nguồn.',
  },
];

export type QuizGradeResult = {
  correct: number;
  total: number;
  percentage: number;
  passed: boolean;
};

export function gradeQuestions(
  questions: readonly QuizQuestion[],
  answers: Readonly<Record<string, number>>,
): QuizGradeResult {
  const total = questions.length;
  let correct = 0;
  for (const q of questions) {
    if (answers[q.id] === q.correctIndex) correct += 1;
  }
  const percentage = total > 0 ? Math.round((correct * 100) / total) : 0;
  return { correct, total, percentage, passed: percentage >= 70 };
}

export function gradeTheoryQuiz(answers: Readonly<Record<string, number>>): QuizGradeResult {
  return gradeQuestions(theoryQuiz, answers);
}
