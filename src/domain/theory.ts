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
      {
        id: 'L1-Q3',
        topic: 'Chipset & Socket · MSI tr.4',
        question: 'Bo mạch chủ MSI PRO B660M-A DDR4 sử dụng chuẩn kích thước (form factor), chipset và socket nào?',
        options: [
          'Mini-ITX · Chipset Z690 · Socket AM5',
          'microATX · Chipset Intel B660 · Socket LGA1700',
          'ATX · Chipset AMD B550 · Socket AM4',
          'E-ATX · Chipset H610 · Socket LGA1200',
        ],
        correctIndex: 1,
        explanation: 'MSI PRO B660M-A DDR4 dùng chuẩn microATX (mATX), chipset Intel B660 và socket LGA1700 dành cho CPU Intel Core thế hệ 12/13/14.',
      },
      {
        id: 'L1-Q4',
        topic: 'Đầu cắm cạnh trên trái · MSI tr.12',
        question: 'Ở góc trên bên trái của bo mạch chủ MSI PRO B660M-A DDR4, hai đầu cắm CPU_PWR1 (8-pin) và CPU_PWR2 (4-pin) có chức năng gì?',
        options: [
          'Cắm dây quạt vỏ máy SYS_FAN',
          'Cấp nguồn +12V riêng cho cụm VRM nuôi bộ vi xử lý (CPU)',
          'Kết nối cổng USB 3.2 mặt trước vỏ máy',
          'Xuất âm thanh 7.1 ra loa ngoài',
        ],
        correctIndex: 1,
        explanation: 'Cụm CPU_PWR1 (8-pin) và CPU_PWR2 (4-pin) ở mép trên trái chuyên cấp dòng +12V công suất cao cho khu vực VRM của CPU.',
      },
      {
        id: 'L1-Q5',
        topic: 'Mạng & Âm thanh · MSI tr.4',
        question: 'Bo mạch chủ MSI PRO B660M-A DDR4 được tích hợp chip mạng LAN và bộ giải mã âm thanh nào?',
        options: [
          '100Mbps Fast Ethernet & Realtek ALC255',
          'Realtek RTL8125BG 2.5Gbps LAN & Realtek ALC897 7.1-Channel',
          'Chỉ có Wi-Fi và không có cổng LAN RJ45',
          'Dual 10Gbps LAN & Creative Sound Core3D',
        ],
        correctIndex: 1,
        explanation: 'Thông số kỹ thuật trang 4 của MSI PRO B660M-A DDR4 ghi rõ bo dùng chip mạng Realtek RTL8125BG 2.5Gbps LAN và audio Realtek ALC897 7.1.',
      },
      {
        id: 'L1-Q6',
        topic: 'Xóa CMOS · JBAT1',
        question: 'Chân nhảy JBAT1 ở cạnh dưới bo mạch chủ MSI dùng để làm gì khi máy gặp lỗi thiết lập BIOS/XMP không lên hình?',
        options: [
          'Kích nguồn tắt khẩn cấp bộ nguồn PSU',
          'Xóa cấu hình CMOS/BIOS (Clear CMOS) để khôi phục thông số mặc định nhà sản xuất',
          'Nâng xung nhịp RAM lên 4800 MHz',
          'Chuyển đổi giữa chế độ SATA và NVMe',
        ],
        correctIndex: 1,
        explanation: 'Chân nhảy JBAT1 (Clear CMOS jumper) nằm ở mép dưới bo mạch dùng để xả điện CMOS, đưa thiết lập BIOS về trạng thái mặc định ban đầu.',
      },
      {
        id: 'L1-Q7',
        topic: 'Đầu nối mặt trước · MSI tr.12',
        question: 'Để các cổng USB Type-A tốc độ cao và jack tai nghe/micro ở mặt trước thùng máy hoạt động, cần nối dây vào hai đầu cắm nào trên mainboard?',
        options: [
          'CPU_FAN1 và PUMP_FAN1',
          'JUSB3/JUSB4 (USB mặt trước) và JAUD1 (âm thanh trước)',
          'SATA5 và SATA6',
          'PCI_E2 và PCI_E3',
        ],
        correctIndex: 1,
        explanation: 'Theo bản đồ chân trang 12, cụm JUSB3/JUSB4 đảm nhận USB mặt trước còn JAUD1 ở góc dưới trái đảm nhận cổng Audio mặt trước vỏ máy.',
      },
      {
        id: 'L1-Q8',
        topic: 'Chẩn đoán lỗi · EZ Debug LED',
        question: 'Cụm 4 đèn chẩn đoán EZ Debug LED gần đầu nguồn 24-pin giúp người lắp máy nhận biết điều gì khi bật nguồn không lên hình?',
        options: [
          'Nhiệt độ phòng và độ ẩm trong thùng máy',
          'Thành phần phần cứng đang gặp lỗi dừng POST (CPU, DRAM, VGA hoặc BOOT)',
          'Tốc độ mạng Internet đang kết nối',
          'Dung lượng còn trống trên ổ cứng',
        ],
        correctIndex: 1,
        explanation: 'EZ Debug LED gồm 4 đèn CPU, DRAM, VGA, BOOT phát sáng tại bước phần cứng gặp sự cố để khoanh vùng lỗi nhanh khi khởi động.',
      },
      {
        id: 'L1-Q9',
        topic: 'Khả năng mở rộng lưu trữ',
        question: 'Bo mạch MSI PRO B660M-A DDR4 cung cấp tổng cộng bao nhiêu khe M.2 và bao nhiêu cổng SATA 6Gb/s?',
        options: [
          '1 khe M.2 và 2 cổng SATA',
          '2 khe M.2 (M2_1, M2_2) và 4 cổng SATA 6Gb/s (SATA5~8)',
          '4 khe M.2 và 8 cổng SATA',
          'Chỉ có 6 cổng SATA, không có khe M.2',
        ],
        correctIndex: 1,
        explanation: 'Theo tài liệu MSI PRO B660M-A DDR4, bo mạch trang bị 2 khe M.2 Key-M (M2_1 và M2_2) cùng 4 cổng SATA 6Gb/s được đánh số SATA5~8.',
      },
      {
        id: 'L1-Q10',
        topic: 'Xuất hình tích hợp · MSI tr.4',
        question: 'Cụm cổng I/O mặt sau của MSI PRO B660M-A DDR4 hỗ trợ xuất hình qua cổng nào (khi CPU có iGPU)?',
        options: [
          'Chỉ có 1 cổng VGA D-Sub cổ điển',
          '2 cổng HDMI 2.1 và 2 cổng DisplayPort 1.4',
          'Chỉ xuất hình được qua cổng USB 2.0',
          'Bo mạch hoàn toàn không có cổng xuất hình trên Rear I/O',
        ],
        correctIndex: 1,
        explanation: 'MSI PRO B660M-A DDR4 tích hợp sẵn 2 cổng HDMI 2.1 và 2 cổng DisplayPort 1.4 trên cụm Rear I/O (hoạt động khi CPU có đồ họa tích hợp).',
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
      {
        id: 'L2-Q3',
        topic: 'Kiến trúc LGA vs PGA',
        question: 'Điểm khác biệt vật lý lớn nhất giữa socket Intel LGA1700 và socket AMD AM4 (kiểu PGA) là gì?',
        options: [
          'LGA1700 đặt hàng nghìn chân lò xo trên socket mainboard; PGA đặt chân kim dưới bụng CPU',
          'LGA1700 có chân kim gắn dưới bụng CPU còn AM4 dùng tiếp điểm phẳng',
          'Cả hai đều hàn chết CPU lên bo mạch chủ',
          'AM4 dùng nguồn 24V còn LGA1700 dùng 5V',
        ],
        correctIndex: 0,
        explanation: 'LGA (Land Grid Array) bố trí 1700 chân tiếp xúc lò xo trên socket bo mạch, còn PGA (Pin Grid Array như AMD AM4) có hàng chân kim gắn ngay mặt dưới CPU.',
      },
      {
        id: 'L2-Q4',
        topic: 'An toàn điện · MSI tr.13',
        question: 'Thao tác an toàn bắt buộc đầu tiên trong tài liệu MSI (trang 13) trước khi mở socket để lắp hoặc tháo CPU là gì?',
        options: [
          'Bật sẵn công tắc PSU để kiểm tra đèn bo mạch',
          'Rút hoàn toàn dây nguồn AC khỏi ổ cắm điện và xả tĩnh điện',
          'Cắm sẵn thanh RAM vào khe DIMMB2',
          'Siết ốc bo mạch thật chặt trước khi cầm CPU',
        ],
        correctIndex: 1,
        explanation: 'Luôn phải ngắt hoàn toàn nguồn điện khỏi ổ cắm trước khi thao tác trên socket CPU để tránh chạm chập hoặc sốc tĩnh điện làm hỏng chân cấp nguồn.',
      },
      {
        id: 'L2-Q5',
        topic: 'Thao tác cầm nắm CPU',
        question: 'Khi nhấc CPU ra khỏi khay nhựa để đặt vào socket, bạn chỉ nên cầm ở vị trí nào?',
        options: [
          'Cầm vào mặt dưới chứa các tiếp điểm vàng hoặc chân kim',
          'Chỉ cầm nhẹ vào hai mép cạnh bên của bảng mạch CPU',
          'Dùng kìm kim loại kẹp vào nắp lưng IHS',
          'Ấn ngón tay trực tiếp vào chân đồng trong socket để căn vị trí',
        ],
        correctIndex: 1,
        explanation: 'Dầu mồ hôi tay và lực ép ở mặt dưới CPU hoặc trong lòng socket rất dễ làm bẩn tiếp điểm hoặc cong gãy chân đồng siêu mảnh.',
      },
      {
        id: 'L2-Q6',
        topic: 'Nắp nhựa bảo vệ socket',
        question: 'Trên socket LGA1700 mới, nắp nhựa đen PnP có thể giữ nguyên khi đặt CPU và điều gì xảy ra khi đóng khóa?',
        options: [
          'Nắp nhựa sẽ tự động bật bung ra khi gài cần khóa khung kim loại xuống',
          'Nắp nhựa phải được dán keo cố định nằm dưới bụng CPU',
          'Cần cắt bỏ thanh khóa kim loại để nắp nhựa không chạm CPU',
          'Nắp nhựa chuyển thành đế gắn tản nhiệt',
        ],
        correctIndex: 0,
        explanation: 'Theo quy trình chuẩn của Intel và MSI trang 13, giữ nắp nhựa khi mở ngàm đặt CPU; khi hạ khung kim loại và gài khóa, nắp nhựa đen sẽ tự bật tách ra ngoài.',
      },
      {
        id: 'L2-Q7',
        topic: 'Lực đặt CPU vào socket',
        question: 'Nếu đặt đúng chiều CPU vào socket LGA1700, thao tác hạ CPU chuẩn xác phải như thế nào?',
        options: [
          'Đặt thả nhẹ thẳng đứng từ trên xuống; CPU nằm gọn cân bằng mà không cần ấn mạnh',
          'Dùng tua-vít gõ nhẹ vào bốn góc cho tụt xuống',
          'Trượt ngang CPU qua lại để mài sạch chân socket',
          'Ép mạnh bằng ngón cái trước khi hạ khung kim loại',
        ],
        correctIndex: 0,
        explanation: 'Socket ZIF/LGA cho phép CPU tự yên vị hoàn toàn nhờ trọng lượng bản thân; tuyệt đối không trượt ngang hoặc đè mạnh làm cong chân lò xo.',
      },
      {
        id: 'L2-Q8',
        topic: 'Quy tắc tương thích C01',
        question: 'Trong BuildLab, điều gì xảy ra nếu ghép CPU AMD Ryzen 5 5600X (AM4) với bo mạch MSI PRO B660M-A DDR4 (LGA1700)?',
        options: [
          'Vẫn cắm vừa nhưng bị giảm một nửa dung lượng RAM',
          'Vi phạm quy tắc C01 — khác hoàn toàn chuẩn socket nên không thể lắp vật lý',
          'Hệ thống tự cập nhật BIOS để chuyển đổi chân cắm',
          'Chỉ cần đổi dây nguồn CPU sang loại 4-pin là chạy được',
        ],
        correctIndex: 1,
        explanation: 'Quy tắc C01 kiểm tra sự khớp nhau giữa socket CPU và mainboard: AM4 dùng PGA chân kim còn LGA1700 dùng LGA tiếp điểm trên bo, hoàn toàn không tương thích.',
      },
      {
        id: 'L2-Q9',
        topic: 'Thứ tự lắp trên mặt bàn',
        question: 'Vì sao nên lắp CPU vào socket khi bo mạch chủ đang đặt trên hộp bìa cứng ngoài vỏ máy?',
        options: [
          'Vì hộp bìa cứng đóng vai trò bộ tản nhiệt tạm thời',
          'Bề mặt phẳng, thoáng tầm nhìn, dễ căn dấu tam giác và tránh va tay vào thành vỏ kim loại',
          'Vì khi gắn bo mạch vào vỏ thì cần khóa socket không mở lên được',
          'Để giảm chiều cao của RAM DDR4',
        ],
        correctIndex: 1,
        explanation: 'Đặt mainboard trên mặt phẳng cách điện (như hộp bìa cứng) cho không gian thao tác rộng rãi, quan sát rõ dấu tam giác socket và an toàn cho chân đồng.',
      },
      {
        id: 'L2-Q10',
        topic: 'Cảnh báo sau khi lắp CPU · MSI tr.13',
        question: 'Ngay trang 13 tài liệu MSI nhấn mạnh điều kiện bắt buộc nào trước khi cấp điện bật máy lần đầu sau khi đã lắp CPU?',
        options: [
          'Phải tháo rời pin CMOS trước khi bấm nút nguồn',
          'Luôn phải lắp cụm tản nhiệt và bôi keo dẫn nhiệt tiếp xúc kín lên lưng CPU',
          'Phải cắm đủ 4 ổ cứng HDD 3.5 inch',
          'Phải tháo bỏ thanh RAM khỏi khe DIMMA2',
        ],
        correctIndex: 1,
        explanation: 'Trang 13 hướng dẫn MSI ghi rõ cảnh báo luôn phải lắp tản nhiệt và lớp keo dẫn nhiệt (thermal compound) cho CPU trước khi bật hệ thống để tránh quá nhiệt tức thì.',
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
      {
        id: 'L3-Q3',
        topic: 'Sai lầm đáy tản nhiệt',
        question: 'Lỗi sơ đẳng phổ biến nào khiến CPU lập tức vọt lên 95–100°C dù quạt tản nhiệt vẫn quay hết tốc lực?',
        options: [
          'Cắm dây màn hình qua cổng DisplayPort',
          'Quên bóc lớp tem nilon bảo vệ dán ở mặt đế tiếp xúc của tản nhiệt',
          'Cắm RAM vào khe DIMMA2 thay vì DIMMA1',
          'Gắn bộ nguồn PSU hướng quạt xuống đáy vỏ',
        ],
        correctIndex: 1,
        explanation: 'Lớp tem nilon trong suốt ở mặt đáy tản nhiệt có tính cách nhiệt rất cao; nếu quên bóc trước khi áp lên lưng CPU sẽ chặn quá trình truyền nhiệt.',
      },
      {
        id: 'L3-Q4',
        topic: 'Vai trò keo tản nhiệt',
        question: 'Vì sao cần có một lớp keo tản nhiệt mỏng giữa nắp lưng CPU (IHS) và mặt đế tản nhiệt?',
        options: [
          'Để dán chặt CPU vào socket thay thế ngàm kim loại',
          'Để lấp đầy các khe hở không khí siêu nhỏ giữa hai bề mặt kim loại, tăng hiệu quả dẫn nhiệt',
          'Để cách điện hoàn toàn giữa CPU và tản nhiệt',
          'Để cấp nguồn +12V phụ cho quạt PWM',
        ],
        correctIndex: 1,
        explanation: 'Không khí dẫn nhiệt rất kém; keo tản nhiệt lấp kín các rãnh vi mô trên bề mặt IHS và đế tản để nhiệt thoát nhanh ra khối lá nhôm/ống đồng.',
      },
      {
        id: 'L3-Q5',
        topic: 'Quạt CPU_FAN1 · MSI tr.20',
        question: 'Theo bảng trang 20 tài liệu MSI PRO B660M-A DDR4, chân cắm CPU_FAN1 có chế độ mặc định và dòng/công suất tối đa bao nhiêu?',
        options: [
          'DC Mode · Tối đa 0.5A (6W)',
          'PWM Mode · Tối đa 2A (24W)',
          'PWM Mode · Tối đa 5A (60W)',
          'Chế độ cố định không điều tốc · 1A (12W)',
        ],
        correctIndex: 1,
        explanation: 'Bảng thông số đầu quạt trang 20 quy định CPU_FAN1 chạy mặc định PWM Mode với dòng tối đa 2A và công suất tối đa 24W.',
      },
      {
        id: 'L3-Q6',
        topic: 'Quạt vỏ SYS_FAN1~2 · MSI tr.20',
        question: 'Hai chân cắm SYS_FAN1~2 trên bo mạch MSI dùng để cắm gì và chịu tải tối đa bao nhiêu?',
        options: [
          'Cấp nguồn cho bơm tản nhiệt nước công suất 36W',
          'Quạt thùng máy (chế độ mặc định DC Mode, tối đa 1A / 12W mỗi cổng)',
          'Cấp nguồn cho card đồ họa RTX 2080 Ti',
          'Kết nối nút bấm nguồn mặt trước vỏ máy',
        ],
        correctIndex: 1,
        explanation: 'SYS_FAN1 và SYS_FAN2 mặc định ở chế độ DC Mode với giới hạn tối đa 1A (12W) trên mỗi đầu cắm, phù hợp cho quạt lưu thông khí vỏ máy.',
      },
      {
        id: 'L3-Q7',
        topic: 'Sơ đồ 4 chân PWM · MSI tr.20',
        question: 'Trong sơ đồ 4 chân chuẩn của đầu cắm PWM Mode (CPU_FAN1 / PUMP_FAN1), chân số 3 có nhiệm vụ gì?',
        options: [
          'Ground (mass)',
          'Sense (gửi tín hiệu đo tốc độ vòng quay RPM về bo mạch)',
          '+12V nguồn chính',
          'Clear CMOS',
        ],
        correctIndex: 1,
        explanation: 'Theo sơ đồ chân trang 20: Chân 1 = Ground, Chân 2 = +12V, Chân 3 = Sense (cảm biến vòng quay), Chân 4 = Speed Control Signal (điều tốc PWM).',
      },
      {
        id: 'L3-Q8',
        topic: 'Kỹ thuật siết ốc tản nhiệt',
        question: 'Khi lắp tản nhiệt có 4 ốc gá quanh socket CPU, cách siết ốc đúng kỹ thuật là gì?',
        options: [
          'Siết cứng tối đa 1 ốc góc trên trái trước rồi mới vặn 3 ốc còn lại',
          'Vặn từng bước đều nhau theo cặp đường chéo (X) để lực ép phân bố phẳng lên IHS',
          'Chỉ cần vặn 2 ốc cùng một bên để dễ tháo',
          'Không cần dùng tấm đỡ lưng (backplate) phía sau bo mạch',
        ],
        correctIndex: 1,
        explanation: 'Siết từng chút theo đường chéo giúp đế tản áp phẳng đều lên mặt lưng CPU, tránh bị kênh lệch làm rỗng lớp keo tản nhiệt một bên.',
      },
      {
        id: 'L3-Q9',
        topic: 'Lắp tản tháp lớn & RAM',
        question: 'Tại sao nhiều hướng dẫn khuyên nên cắm thanh RAM và SSD M.2 trước khi lắp cụm tản nhiệt CPU kích thước lớn?',
        options: [
          'Vì tản nhiệt lớn thường chồm qua khu vực khe DIMM gây vướng tay và khó đóng ngàm RAM',
          'Vì bo mạch không cho cắm RAM nếu chưa tháo tản nhiệt',
          'Vì RAM phải chạy trước khi CPU nhận điện',
          'Vì quạt tản sẽ tự tắt nếu cắm RAM sau',
        ],
        correctIndex: 0,
        explanation: 'Khối lá nhôm và quạt của tản nhiệt tháp thường nằm sát hoặc che mép khe RAM/M2_1, nên gắn RAM và M.2 trước sẽ dễ quan sát và ấn chắc hơn.',
      },
      {
        id: 'L3-Q10',
        topic: 'Tản nước AIO vs Custom Loop',
        question: 'Sự khác biệt chính giữa tản nhiệt nước AIO (All-in-One) và Custom Loop (như Bài 4) là gì?',
        options: [
          'AIO khép kín nạp sẵn dung dịch lắp nhanh; Custom Loop lắp rời block, bơm/bình chứa, radiator và phải test rò rỉ nước',
          'AIO không dùng quạt trên radiator',
          'Custom Loop không cần dung dịch làm mát bên trong ống',
          'AIO bắt buộc chạy điện áp AC 220V trực tiếp',
        ],
        correctIndex: 0,
        explanation: 'Tản AIO được niêm phong sẵn từ hãng và chỉ cần gắn block + radiator; tản Custom Loop lắp rời từng cụm, uốn/nối ống và bắt buộc test rò rỉ bằng bơm mồi.',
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
      {
        id: 'L4-Q3',
        topic: 'Số khe & dung lượng · MSI tr.4',
        question: 'Bo mạch chủ MSI PRO B660M-A DDR4 hỗ trợ tối đa bao nhiêu thanh RAM và tổng dung lượng bao nhiêu GB?',
        options: [
          '2 khe DDR4 · Tối đa 32GB',
          '4 khe DDR4 · Tối đa 128GB',
          '4 khe DDR5 · Tối đa 256GB',
          '8 khe DDR4 · Tối đa 512GB',
        ],
        correctIndex: 1,
        explanation: 'Theo bảng thông số trang 4, bo mạch có 4 khe DDR4 hỗ trợ tối đa 128GB bộ nhớ non-ECC, un-buffered.',
      },
      {
        id: 'L4-Q4',
        topic: 'Vị trí khe DIMMA2',
        question: 'Tính từ mép socket CPU đi ra ngoài trên 4 khe RAM (DIMMA1, A2, B1, B2), khe ưu tiên DIMMA2 nằm ở vị trí thứ mấy?',
        options: [
          'Khe thứ 1 (sát CPU nhất)',
          'Khe thứ 2 tính từ phía CPU',
          'Khe thứ 3 tính từ phía CPU',
          'Khe thứ 4 (xa CPU nhất)',
        ],
        correctIndex: 1,
        explanation: 'Thứ tự từ CPU ra mép phải lần lượt là DIMMA1 → DIMMA2 → DIMMB1 → DIMMB2, vì vậy DIMMA2 là khe thứ 2 tính từ CPU.',
      },
      {
        id: 'L4-Q5',
        topic: 'Kênh đôi Dual-Channel',
        question: 'Vì sao nên lắp 2 thanh RAM vào cặp khe DIMMA2 và DIMMB2 thay vì cắm liền kề nhau ở DIMMA1 + DIMMA2?',
        options: [
          'Để kích hoạt chế độ kênh đôi (Dual-Channel) tăng gấp đôi băng thông bộ nhớ và tối ưu độ sạch tín hiệu',
          'Vì khe DIMMA1 chỉ dành cho ổ cứng NVMe',
          'Để giảm xung nhịp RAM xuống 1333 MHz',
          'Vì ngàm khóa ở DIMMA1 không mở được',
        ],
        correctIndex: 0,
        explanation: 'Cắm ở cặp khe A2 + B2 giúp 2 thanh nằm trên 2 kênh bộ nhớ riêng biệt (kênh A và kênh B) để chạy Dual-Channel và kết thúc đường mạch (daisy-chain) sạch nhiễu nhất.',
      },
      {
        id: 'L4-Q6',
        topic: 'Thao tác ấn thanh RAM · MSI tr.14',
        question: 'Dấu hiệu nhận biết thanh RAM đã cắm vào đúng ngàm và chặt hoàn toàn trong khe DIMM là gì?',
        options: [
          'Hai chốt gài nhựa ở hai đầu khe tự bật lại ôm khít vào rãnh hai bên thanh RAM kèm tiếng "tách"',
          'Chỉ cần ấn lún một bên đầu RAM và giữ bên còn lại nhô lên',
          'Rãnh khuyết ở chân đồng vẫn lộ ra ngoài khoảng 5mm',
          'Ngàm nhựa phải giữ ở trạng thái mở ngang ra ngoài',
        ],
        correctIndex: 0,
        explanation: 'Khi ấn thẳng đều lực hai đầu thanh RAM khớp đúng rãnh khuyết, các chốt khóa ở mép khe sẽ tự sập vào rãnh khuyết hai bên với tiếng tách rõ ràng.',
      },
      {
        id: 'L4-Q7',
        topic: 'Cấu hình 1DPC vs 2DPC · MSI tr.4',
        question: 'Trên MSI PRO B660M-A DDR4, khi lắp đủ 4 thanh RAM (2DPC 2R — 2 mặt chip) so với 1 thanh 1R (1DPC 1R), tần số tối đa hỗ trợ thay đổi thế nào?',
        options: [
          'Cắm càng nhiều thanh càng ép xung lên cao hơn',
          '1DPC 1R đạt tới 4800+ MHz (OC), còn 2DPC 2R giới hạn thấp hơn ở mức tối đa 3600+ MHz',
          '4 thanh tự chuyển sang chuẩn DDR5 6000 MHz',
          'Cắm 4 thanh thì cả 4 thanh chỉ chạy tối đa 1600 MHz',
        ],
        correctIndex: 1,
        explanation: 'Tài liệu MSI trang 4 ghi rõ giới hạn tải điều khiển bộ nhớ: 1DPC 1R đạt 4800+ MHz, trong khi 2DPC 2R (4 thanh 2 mặt) đạt tối đa 3600+ MHz.',
      },
      {
        id: 'L4-Q8',
        topic: 'Điện áp & PMIC DDR4 vs DDR5',
        question: 'Ngoài vị trí rãnh khuyết khác nhau, điểm khác biệt về cấp nguồn giữa RAM DDR4 và DDR5 là gì?',
        options: [
          'DDR4 chạy chuẩn 1.2V do main điều áp; DDR5 hạ xuống 1.1V và tích hợp mạch điều áp PMIC trên chính thanh RAM',
          'DDR4 tích hợp PMIC còn DDR5 dùng điện 3.3V',
          'Cả hai đều chạy chung điện áp 1.5V của DDR3',
          'DDR5 không cần nguồn điện từ khe DIMM',
        ],
        correctIndex: 0,
        explanation: 'DDR4 vận hành ở điện áp chuẩn 1.2V từ VRM mainboard, còn DDR5 chuyển bộ điều áp PMIC lên thẳng PCB thanh RAM với điện áp cơ sở 1.1V.',
      },
      {
        id: 'L4-Q9',
        topic: 'Lỗi lắp sai RAM & Debug LED',
        question: 'Khi bật nguồn mà hệ thống không xuất hình, đồng thời đèn EZ Debug LED dừng sáng ở mục DRAM, thao tác kiểm tra đầu tiên là gì?',
        options: [
          'Tháo card màn hình ra khỏi PCI_E1',
          'Ngắt điện nguồn, tháo thanh RAM lau nhẹ chân đồng và ấn lại chắc vào đúng khe DIMMA2 / DIMMB2',
          'Đổi dây cáp màn hình từ HDMI sang VGA',
          'Đảo cực dây RESET SW trên JFP1',
        ],
        correctIndex: 1,
        explanation: 'Đèn DRAM báo hiệu bo mạch không đọc được thanh RAM (thường do cắm lỏng một đầu chưa sập ngàm hoặc cắm sai vị trí khe ưu tiên).',
      },
      {
        id: 'L4-Q10',
        topic: 'Khuyến nghị 4 thanh RAM · MSI tr.14',
        question: 'Nếu lắp đủ 4 thanh RAM vào tất cả các khe của MSI PRO B660M-A DDR4, hãng MSI khuyến cáo gì để hệ thống ổn định?',
        options: [
          'Phải ghép 2 thanh DDR4 với 2 thanh DDR5',
          'Nên lắp 4 thanh có cùng chủng loại, dung lượng, số mặt chip và thông số giống nhau',
          'Phải tắt toàn bộ quạt tản nhiệt khi chạy 4 thanh',
          'Chỉ cắm ngàm khóa ở khe DIMMA1 và để lỏng 3 khe còn lại',
        ],
        correctIndex: 1,
        explanation: 'Trang 14 ghi chú: để đảm bảo độ ổn định khi cắm đa kênh, cần dùng các thanh nhớ giống nhau về dung lượng, mật độ chip và chủng loại.',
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
      {
        id: 'L5-Q3',
        topic: 'Phân cấp làn M2_1 vs M2_2 · MSI tr.5',
        question: 'Điểm khác nhau về nguồn kết nối và chuẩn giao tiếp giữa hai khe M2_1 và M2_2 trên MSI PRO B660M-A DDR4 là gì?',
        options: [
          'M2_1 kết nối từ CPU (chỉ nhận PCIe/NVMe); M2_2 kết nối qua chipset B660 (nhận cả PCIe 4.0 x4 và M.2 SATA)',
          'Cả hai khe chỉ nhận chuẩn SATA 2.5 inch',
          'M2_2 nhanh hơn M2_1 vì chạy PCIe 5.0 x16',
          'M2_1 chỉ nhận M.2 SATA còn M2_2 chỉ nhận NVMe',
        ],
        correctIndex: 0,
        explanation: 'Trang 5 tài liệu MSI chỉ rõ: M2_1 nối trực tiếp CPU hỗ trợ tối đa PCIe 4.0 x4 (NVMe), trong khi M2_2 nối qua chipset B660 hỗ trợ cả PCIe 4.0 x4 và SATA 6Gb/s.',
      },
      {
        id: 'L5-Q4',
        topic: 'Kích thước SSD M.2 · MSI tr.5',
        question: 'Các kích thước (form factor) chiều dài ổ SSD M.2 nào được hỗ trợ trên khe M2_1 và M2_2 của MSI PRO B660M-A DDR4?',
        options: [
          'Chỉ hỗ trợ loại dài nhất 22110',
          'Hỗ trợ các chuẩn 2242, 2260 và 2280 (chiều rộng 22mm, dài 42/60/80mm)',
          'Chỉ hỗ trợ loại 2.5 inch và 3.5 inch',
          'Chỉ nhận loại 2230',
        ],
        correctIndex: 1,
        explanation: 'Cả hai khe M2_1 và M2_2 đều có lỗ bắt trụ/chốt tương ứng cho 3 kích thước phổ biến là 2242, 2260 và 2280.',
      },
      {
        id: 'L5-Q5',
        topic: 'Khóa EZ M.2 Clip · MSI tr.16',
        question: 'Khe M2_1 trên MSI PRO B660M-A DDR4 dùng cơ chế gì ở đuôi khe để cố định nhanh SSD M.2 2280 mà không cần vặn ốc nhỏ?',
        options: [
          'Cần gạt khóa EZ M.2 Clip xoay một bước để giữ đuôi ổ SSD',
          'Bắt buộc dùng băng keo 2 mặt',
          'Dùng chốt khóa từ khe RAM DIMMB2',
          'Không cần cố định đuôi ổ M.2',
        ],
        correctIndex: 0,
        explanation: 'Khe M2_1 tích hợp chốt xoay nhanh EZ M.2 Clip (hoặc trụ + vít ở lỗ 2260/M2_2), giúp giữ gọn đuôi SSD khi xoay chốt 90°.',
      },
      {
        id: 'L5-Q6',
        topic: 'Giáp M.2 Shield Frozr',
        question: 'Vì sao phải bóc lớp màng film bảo vệ màu xanh/trong trên miếng thermal pad dưới giáp M.2 Shield Frozr trước khi vặn nắp giáp lại?',
        options: [
          'Vì lớp film đó cách nhiệt hoàn toàn, ngăn miếng pad truyền nhiệt từ chip SSD lên khối nhôm tản nhiệt',
          'Vì lớp film dẫn điện làm chập cổng SATA',
          'Để miếng thermal pad tự rụng ra khỏi nắp nhôm',
          'Để chuyển SSD từ chuẩn NVMe sang chuẩn SATA',
        ],
        correctIndex: 0,
        explanation: 'Lớp nilon chống bụi trên bề mặt thermal pad sẽ ngăn sự tiếp xúc truyền nhiệt; cần bóc sạch trước khi ép giáp nhôm Shield Frozr xuống SSD.',
      },
      {
        id: 'L5-Q7',
        topic: 'Kết nối dây ổ SATA · MSI tr.18',
        question: 'Khác với SSD M.2 cắm trực tiếp lên bo mạch, một ổ SSD SATA 2.5" hoặc HDD 3.5" cần cắm tổng cộng bao nhiêu sợi cáp để hoạt động?',
        options: [
          '1 sợi cáp USB cắm ra cổng mặt sau',
          '2 sợi cáp: cáp SATA Data nối vào cổng SATA5~8 trên main và cáp SATA Power nối từ PSU',
          '3 sợi cáp gồm PCIe 8-pin, ATX 24-pin và VGA',
          'Không cần dây cáp nào vì lấy điện trực tiếp qua khung vỏ',
        ],
        correctIndex: 1,
        explanation: 'Ổ lưu trữ chuẩn SATA rời luôn cần cả dây tín hiệu SATA Data 7-pin (lên cổng SATA5~8 mainboard) lẫn dây cấp nguồn SATA Power 15-pin từ bộ nguồn PSU.',
      },
      {
        id: 'L5-Q8',
        topic: 'Lưu ý gập dây SATA · MSI tr.18',
        question: 'Trang 18 tài liệu hướng dẫn MSI cảnh báo người dùng KHÔNG được làm gì với cáp dữ liệu SATA?',
        options: [
          'Không dùng cáp có đầu khóa kim loại',
          'Không được bẻ gập cáp SATA vuông góc 90° vì dễ đứt ngầm hoặc mất ổn định truyền dữ liệu',
          'Không cắm vào cổng SATA5',
          'Không dùng chung một nguồn PSU với bo mạch chủ',
        ],
        correctIndex: 1,
        explanation: 'Trang 18 ghi rõ cảnh báo minh họa "Do not fold the SATA cable at a 90-degree angle", tránh suy hao tín hiệu tốc độ cao 6Gb/s.',
      },
      {
        id: 'L5-Q9',
        topic: 'Quy tắc tương thích C03',
        question: 'Theo quy tắc C03 trong BuildLab, khi chọn ổ SSD NVMe M.2 lắp cho một bo mạch chủ chỉ có cổng SATA (như Board Cedar), kết quả kiểm tra sẽ báo thế nào?',
        options: [
          'Thông qua hoàn toàn vì ổ NVMe tự chạy qua dây SATA',
          'Báo xung đột C03 vì giao tiếp ổ (NVMe) không khớp với chuẩn bo mạch hỗ trợ (chỉ SATA)',
          'Cảnh báo công suất PSU thấp',
          'Chỉ báo lỗi nếu chọn bộ nguồn dưới 550W',
        ],
        correctIndex: 1,
        explanation: 'Ổ M.2 NVMe truyền qua giao thức PCIe; bo mạch chỉ hỗ trợ giao tiếp SATA sẽ báo xung đột C03 vì thiếu khe/giao thức NVMe tương thích.',
      },
      {
        id: 'L5-Q10',
        topic: 'Thứ tự lắp ổ lưu trữ & GPU',
        question: 'Vì sao nên lắp ổ SSD M.2 vào khe M2_1 (và M2_2) trước khi lắp card đồ họa GPU vào khe PCI_E1?',
        options: [
          'Vì thân card đồ họa lớn thường che khuất trực tiếp khe M.2 và giáp Shield Frozr bên dưới',
          'Vì phải tháo GPU thì Windows mới nhận dạng ổ M.2',
          'Vì khe PCI_E1 dùng chung chân vít với M2_1',
          'Để GPU cấp điện phụ cho ổ SSD NVMe',
        ],
        correctIndex: 0,
        explanation: 'Khe M2_1 nằm sát ngay phía trên hoặc ngay dưới khe PCI_E1, nên thân card đồ họa dài/dày thường che lấp hoàn toàn khu vực bắt vít M.2.',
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
      {
        id: 'L6-Q3',
        topic: 'So sánh PCI_E1 vs PCI_E3 · MSI tr.15',
        question: 'Khe dài PCI_E3 phía dưới trên bo mạch MSI PRO B660M-A DDR4 tuy có kích thước vật lý dài bằng x16 nhưng băng thông điện tối đa chạy ở mức nào?',
        options: [
          'PCIe 5.0 x16',
          'PCIe 4.0 x16 từ CPU',
          'PCIe 3.0 x4 nối qua chipset B660',
          'PCIe 1.0 x1',
        ],
        correctIndex: 2,
        explanation: 'Trang 15 chỉ rõ chỉ khe PCI_E1 nối trực tiếp CPU đạt PCIe 4.0 x16; khe PCI_E3 ở dưới nối qua chipset và chạy tối đa chuẩn PCIe 3.0 x4.',
      },
      {
        id: 'L6-Q4',
        topic: 'Khe ngắn PCI_E2 · MSI tr.15',
        question: 'Khe ngắn PCI_E2 (nằm giữa PCI_E1 và PCI_E3) chạy chuẩn nào và thường dùng cho loại linh kiện nào?',
        options: [
          'PCIe 3.0 x1 (dành cho card Wi-Fi/Bluetooth, card âm thanh hoặc card mở rộng ngắn)',
          'PCIe 4.0 x16 cho card đồ họa chính',
          'Khe cắm RAM DDR4 thứ năm',
          'Cổng cắm dây nguồn 24-pin ATX_PWR1',
        ],
        correctIndex: 0,
        explanation: 'Khe PCI_E2 có giao tiếp PCIe 3.0 x1 từ chipset B660, thích hợp lắp các card mở rộng nhỏ gọn như Wi-Fi/LAN hoặc Sound Card.',
      },
      {
        id: 'L6-Q5',
        topic: 'Phân cực JFP1 · MSI tr.15',
        question: 'Trong cụm đầu cắm JFP1 (9 chân), cặp dây nào BẮT BUỘC phải cắm đúng cực Dương (+)/Âm (-) mới hoạt động đúng?',
        options: [
          'Chỉ Power Switch và Reset Switch',
          'Power LED (chân 2+, 4-) và HDD LED (chân 1+, 3-)',
          'Không cặp dây nào trên JFP1 có phân cực',
          'Chỉ cặp dây nguồn 24-pin',
        ],
        correctIndex: 1,
        explanation: 'Công tắc nhấn (Power SW / Reset SW) chỉ là tiếp điểm chập mạch nên không phân cực, còn đèn LED (Power LED và HDD LED) chỉ phát sáng khi nối đúng cực +/-.',
      },
      {
        id: 'L6-Q6',
        topic: 'Nút bấm Power/Reset trên JFP1',
        question: 'Nút nguồn POWER SW và nút RESET SW trên mặt trước vỏ máy kết nối lần lượt vào hai cặp chân nào của cụm JFP1 (trang 15)?',
        options: [
          'Power Switch vào chân 6–8; Reset Switch vào chân 5–7',
          'Cả hai cùng cắm vào chân 10',
          'Power Switch cắm vào CPU_FAN1',
          'Reset Switch cắm vào JBAT1',
        ],
        correctIndex: 0,
        explanation: 'Theo sơ đồ bảng chân JFP1 trang 15: Power Switch nối chân 6 & 8; Reset Switch nối chân 5 & 7; Power LED nối 2(+) & 4(-); HDD LED nối 1(+) & 3(-).',
      },
      {
        id: 'L6-Q7',
        topic: 'Chống xệ card đồ họa nặng',
        question: 'Khi lắp các card đồ họa kích thước lớn và nặng vào khe PCI_E1, thao tác nào giúp tránh cong vênh khe PCIe theo thời gian?',
        options: [
          'Không cần bắt vít chặn sau thùng máy để card tự do',
          'Siết đủ vít ngàm PCI phía sau vỏ và dùng thêm thanh đỡ card đồ họa (Graphics Card Bolster/Holder)',
          'Cắm card nghiêng góc 30° như SSD M.2',
          'Rút bỏ ngàm khóa ở đuôi khe PCI_E1',
        ],
        correctIndex: 1,
        explanation: 'MSI khuyến nghị bắt đủ ốc ngàm sau và lắp giá đỡ Graphics Card Bolster cho card đồ họa nặng nhằm giảm lực uốn tác động lên khe PCI_E1.',
      },
      {
        id: 'L6-Q8',
        topic: 'Cắm dây xuất hình màn hình',
        question: 'Sau khi lắp card đồ họa rời vào khe PCI_E1, nếu lỡ cắm dây HDMI/DisplayPort lên bo mạch chủ thay vì cổng trên card GPU rời thì hậu quả thường gặp là gì?',
        options: [
          'Card GPU rời không xuất hình ra màn hình (hoặc hệ thống báo không có tín hiệu nếu CPU không có iGPU)',
          'Tốc độ GPU tăng gấp đôi',
          'Ổ cứng M.2 không nhận trong Windows',
          'Quạt PSU quay ngược chiều',
        ],
        correctIndex: 0,
        explanation: 'Tín hiệu xử lý từ card đồ họa rời đi ra qua các cổng HDMI/DisplayPort nằm trên chính tấm chắn sau của card GPU, không qua cụm I/O của bo mạch chủ.',
      },
      {
        id: 'L6-Q9',
        topic: 'Thứ tự 4 đèn EZ Debug LED · MSI tr.25',
        question: 'Khi quá trình tự kiểm tra POST diễn ra bình thường và kết thúc mà chưa cài hệ điều hành (hoặc chưa nhận ổ chứa OS), đèn EZ Debug LED nào sẽ sáng vàng/lục?',
        options: ['CPU', 'DRAM', 'VGA', 'BOOT'],
        correctIndex: 3,
        explanation: 'Chuỗi POST kiểm tra lần lượt CPU → DRAM → VGA → BOOT; nếu vượt qua 3 bước đầu mà chưa tìm thấy thiết bị khởi động hệ điều hành, đèn BOOT sẽ sáng.',
      },
      {
        id: 'L6-Q10',
        topic: 'Đầu cắm JFP2 · MSI tr.15',
        question: 'Cụm chân JFP2 nằm ngay cạnh JFP1 trên bo mạch MSI PRO B660M-A DDR4 dùng để kết nối linh kiện gì?',
        options: [
          'Loa báo mã bíp (Speaker/Buzzer) của thùng máy',
          'Đèn LED nút nguồn Power LED',
          'Quạt tản nhiệt nước AIO',
          'Cổng mạng Ethernet 2.5Gbps',
        ],
        correctIndex: 0,
        explanation: 'Theo bảng trang 15 User Guide, JFP2 (4 chân: Speaker -/+/Buzzer -/+) dành riêng để nối loa bíp nhỏ kiểm tra mã lỗi âm thanh.',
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
      {
        id: 'L7-Q3',
        topic: 'Đầu cắm chính ATX_PWR1 · MSI tr.19',
        question: 'Ngoài các đường +3.3V, +5V, +12V và Ground, đầu cắm ATX_PWR1 (24-pin) còn mang chân tín hiệu PS-ON# (chân 16) để làm gì?',
        options: [
          'Nhận lệnh từ nút bấm nguồn JFP1 để kích hoạt bộ nguồn PSU chuyển từ trạng thái chờ sang cấp điện toàn hệ thống',
          'Truyền tín hiệu hình ảnh 4K ra màn hình',
          'Điều tốc quạt quay CPU_FAN1',
          'Lưu trữ cấu hình BIOS khi mất điện',
        ],
        correctIndex: 0,
        explanation: 'Chân PS-ON# trên giắc ATX 24-pin nhận tín hiệu kích từ bo mạch chủ (khi bấm Power SW trên JFP1) để đánh thức bộ nguồn chạy các đường điện chính.',
      },
      {
        id: 'L7-Q4',
        topic: 'Phân biệt dây CPU vs GPU',
        question: 'Cách nhận biết chuẩn xác giữa dây cấp nguồn CPU (EPS) và dây nguồn phụ cho card đồ họa rời (PCIe) để tránh cắm nhầm?',
        options: [
          'Dây CPU tách kiểu 4+4 pin (thường in CPU/EPS); dây GPU tách kiểu 6+2 pin (thường in PCIe/VGA)',
          'Cả hai đều là một đầu 10-pin liền khối giống hệt nhau',
          'Dây GPU chỉ có 2 chân dương màu đỏ',
          'Dây CPU luôn dùng đầu SATA dẹt',
        ],
        correctIndex: 0,
        explanation: 'Đầu cấp nguồn CPU theo chuẩn ATX 12V tách đôi 4+4 pin với rãnh ngàm khác hoàn toàn đầu PCIe 6+2 pin cho card đồ họa rời.',
      },
      {
        id: 'L7-Q5',
        topic: 'Quên cắm CPU_PWR1 (8-pin)',
        question: 'Hiện tượng điển hình xảy ra nếu bạn đã cắm giắc ATX_PWR1 (24-pin) nhưng quên cắm giắc CPU_PWR1 (8-pin) góc trên trái bo mạch?',
        options: [
          'Quạt có thể quay nhích hoặc quay rồi ngắt, không xuất hình và đèn EZ Debug LED CPU báo lỗi',
          'Máy vẫn chạy game bình thường chỉ thiếu âm thanh',
          'Ổ SSD chuyển sang chế độ đọc-ghi nhanh gấp đôi',
          'Nút bấm nguồn JFP1 bị khóa vĩnh viễn',
        ],
        correctIndex: 0,
        explanation: 'Mạch VRM cấp điện trực tiếp cho CPU lấy nguồn từ CPU_PWR1 (8-pin); thiếu giắc này CPU không có điện hoạt động dù mainboard vẫn có 24-pin.',
      },
      {
        id: 'L7-Q6',
        topic: 'Công suất PSU & TDP CPU',
        question: 'Theo khuyến nghị công suất nguồn trong BuildLab, một cấu hình dùng CPU TDP từ 120W trở lên (ví dụ Core i7-13700K) nên trang bị bộ nguồn tối thiểu khoảng bao nhiêu?',
        options: [
          '300W–350W là dư tải',
          '650W–750W+ để đảm bảo dòng đỉnh Turbo ổn định và dư tải gắn GPU rời',
          'Chỉ cần nguồn 450W là tối đa không cần thêm',
          'Không cần tính công suất nguồn nếu dùng SSD NVMe',
        ],
        correctIndex: 1,
        explanation: 'CPU hiệu năng cao có công suất đỉnh Turbo lớn (>200W); ghép với nguồn 450W–550W dễ quá sát tải, nên BuildLab khuyến nghị mức 650W–750W+.',
      },
      {
        id: 'L7-Q7',
        topic: 'Hướng đặt quạt bộ nguồn PSU',
        question: 'Khi đặt PSU vào khoang dưới của vỏ máy tính có sẵn lưới lọc bụi ở đáy thùng (như Corsair 4000D Airflow), hướng quạt PSU đúng nhất là hướng nào?',
        options: [
          'Hướng mặt quạt hút gió xuống phía lưới lọc bụi dưới đáy vỏ để hút khí mát bên ngoài riêng biệt',
          'Úp mặt quạt dính sát vào đáy tôn kín không có lỗ thoát',
          'Lắp ngược quay đầu quạt ra mặt bên hông kính',
          'Tháo cánh quạt của PSU ra cho êm',
        ],
        correctIndex: 0,
        explanation: 'Khi thùng máy có khe thoáng và lưới lọc bụi ở khoang đáy, hướng quạt PSU xuống dưới tạo luồng gió làm mát độc lập không hút khí nóng từ GPU.',
      },
      {
        id: 'L7-Q8',
        topic: 'Thứ tự lắp nguồn trong 7 bước',
        question: 'Trong quy trình 7 bước S01–S07 của BuildLab, vì sao bước S06 (Đặt PSU) chỉ mở khóa sau khi đã hoàn thành S03 (RAM), S04 (Tản nhiệt) và S05 (Ổ lưu trữ)?',
        options: [
          'Để lắp gọn các linh kiện nhỏ trên bo mạch trước, tránh bó dây nguồn to từ PSU gây vướng víu hay quệt gãy chi tiết',
          'Vì PSU không bắt được ốc nếu chưa có thanh RAM',
          'Vì bo mạch chủ sẽ tự trượt ra ngoài nếu lắp PSU trước',
          'Để tiết kiệm điện khi chưa bật máy',
        ],
        correctIndex: 0,
        explanation: 'Các bó dây 24-pin/8-pin rất cứng và vướng tay; gắn xong CPU, tản nhiệt, RAM và ổ lưu trữ trước giúp thao tác lắp và đi dây PSU sạch sẽ, an toàn hơn.',
      },
      {
        id: 'L7-Q9',
        topic: 'Đầu cắm phụ CPU_PWR2 (4-pin)',
        question: 'Khi sử dụng CPU phổ thông với bộ nguồn chỉ có duy nhất một đầu 8-pin CPU (4+4 pin), đầu cắm nào trên MSI PRO B660M-A DDR4 bắt buộc phải cắm?',
        options: [
          'Cắm chắc vào CPU_PWR1 (8-pin); CPU_PWR2 (4-pin) chỉ cắm bổ sung khi nguồn hỗ trợ thêm dây cho tải rất nặng',
          'Chỉ cắm 4 chân vào CPU_PWR2 và bỏ trống CPU_PWR1',
          'Cắm 1 đầu SATA vào CPU_PWR1',
          'Cắt dây 24-pin chia đôi cắm vào hai cổng',
        ],
        correctIndex: 0,
        explanation: 'CPU_PWR1 (8-pin) là đầu cấp nguồn CPU chính bắt buộc; CPU_PWR2 (4-pin) bên cạnh đóng vai trò phụ trợ thêm công suất nếu CPU chạy tải cực nặng/OC.',
      },
      {
        id: 'L7-Q10',
        topic: 'Kiểm tra an toàn trước khi bật nguồn',
        question: 'Thao tác nào cần làm CUỐI CÙNG trước khi chuyển công tắc phía sau PSU sang vị trí bật (I) và nhấn nút nguồn vỏ máy?',
        options: [
          'Rà soát lại độ khít của 24-pin ATX_PWR1, 8-pin CPU_PWR1, nguồn phụ GPU, đầu cắm quạt CPU_FAN1 và đảm bảo không còn ốc vít rơi trên bo mạch',
          'Tháo hết thanh RAM khỏi máy rồi mới bật',
          'Đóng chặt toàn bộ kính cường lực trước khi kiểm tra POST',
          'Rút dây nút nguồn JFP1 ra khỏi bo mạch',
        ],
        correctIndex: 0,
        explanation: 'Luôn kiểm tra lại mọi giắc nguồn lớn, dây quạt CPU_FAN1 và vệ sinh sạch vật kim loại thừa trước khi gạt công tắc (I) để tránh sự cố ngắn mạch.',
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

export function theoryModuleById(id?: string): TheoryModule | undefined {
  return theoryModules.find((mod) => mod.id === id);
}

export function gradeTheoryQuiz(answers: Readonly<Record<string, number>>): QuizGradeResult {
  return gradeQuestions(theoryQuiz, answers);
}
