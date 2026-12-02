import {
  allCatalogParts,
  catalogCategoryInfo,
  catalogSpecs,
  getPart,
} from './catalog.ts';
import type { AnyPart } from './catalog.ts';
import {
  accuracy,
  canAssemble,
  evaluate,
  evaluatePowerAdvisory,
  resumeStep,
  ruleLabels,
  stepById,
  steps,
  summarizeBuildAi,
} from './learning.ts';
import type { Attempt, Build, Conflict } from './learning.ts';
import { lesson3Annotations, lesson3AssemblySteps } from './pcLesson3Model.ts';
import { lesson4Parts } from './pcLesson4Model.ts';
import { assemblyProcessSteps, theoryModules, theoryQuiz } from './theory.ts';

export type ChatAction = {
  label: string;
  pathname:
    | '/pc3d'
    | '/theory'
    | '/board'
    | '/catalog'
    | '/practice'
    | '/part/[id]'
    | '/build/[id]'
    | '/assembly/[id]';
  params?: Record<string, string>;
};

export type ChatContext = {
  activeBuild?: Build;
  attempts?: readonly Attempt[];
};

export type ChatReply = {
  text: string;
  source: 'local' | 'ai';
  topic: string;
  suggestions: string[];
  actions: ChatAction[];
};

export const defaultQuickPrompts: readonly string[] = [
  'Cấu hình hiện tại của tôi ổn chưa?',
  'Northbridge và Southbridge khác nhau thế nào?',
  'Pin CMOS hết hoặc tháo ra thì sao?',
  'Phân biệt SSD NVMe M.2, SSD 2.5" và HDD?',
  'Tại sao phải lắp Mainboard trước nguồn PSU?',
  'Tản nước Custom Bài 4 gồm những cụm nào?',
];

export function normalizeChatText(value: string): string {
  return value
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s./-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(text: string, terms: readonly string[]): boolean {
  return terms.some((term) => text.includes(term));
}

function activeBuildAction(build: Build): ChatAction {
  if (canAssemble(build.selection)) {
    const next = resumeStep(build.completed);
    return {
      label: next ? `Lắp tiếp ${next.id}` : 'Mở bàn lắp ráp 3D',
      pathname: '/assembly/[id]',
      params: { id: build.id, step: next?.id ?? '' },
    };
  }
  return {
    label: `Sửa "${build.name}"`,
    pathname: '/build/[id]',
    params: { id: build.id },
  };
}

function replyComparison(q: string): ChatReply | null {
  if (
    (q.includes('northbridge') || q.includes('cau bac')) &&
    (q.includes('southbridge') || q.includes('cau nam'))
  ) {
    const nb = lesson3Annotations.find((a) => a.id === 'northbridge')!;
    const sb = lesson3Annotations.find((a) => a.id === 'southbridge')!;
    return {
      source: 'local',
      topic: 'Chip cầu bắc & Chip cầu nam',
      text: [
        'Sự khác nhau giữa hai chipset truyền thống trên bo mạch chủ (Bài 3 — #8 và #9):',
        `• Chip cầu bắc (#9 · Northbridge): ${nb.summary}`,
        `• Chip cầu nam (#8 · Southbridge): ${sb.summary}`,
        '• Cách nhận biết nhanh: Northbridge nằm ngay dưới CPU với khối tản nhiệt lớn (thường màu vàng/đồng trên mẫu Bài 3), còn Southbridge nằm gần góc dưới-phải cạnh cụm cổng SATA/PCI.',
      ].join('\n'),
      suggestions: [
        'Pin CMOS dùng để làm gì?',
        'Cổng IDE 40 chân là gì?',
        'Mở Bài 3 xem vị trí trên 3D',
      ],
      actions: [{ label: 'Xem trên Bài 3 (3D)', pathname: '/pc3d', params: { profile: 'lesson3' } }],
    };
  }

  if (
    hasAny(q, ['nvme', 'm.2', 'm2']) &&
    hasAny(q, ['hdd', 'sata', '2.5', 'o co', 'the ran'])
  ) {
    const hdd = lesson3Annotations.find((a) => a.id === 'hdd')!;
    const ssd = lesson3Annotations.find((a) => a.id === 'ssd')!;
    return {
      source: 'local',
      topic: 'Phân biệt NVMe M.2, SSD 2.5" SATA & HDD 3.5"',
      text: [
        'Ba loại ổ lưu trữ phổ biến trong BuildLab khác nhau cả về chuẩn vật lý lẫn giao thức:',
        '• SSD M.2 NVMe: Thanh mạch nhỏ cắm trực tiếp vào khe M.2 trên mainboard qua làn PCIe (tốc độ vài nghìn MB/s). Lưu ý quy tắc C03: bo mạch chỉ có SATA (như Board Cedar) sẽ không nhận giao tiếp NVMe.',
        `• SSD 2.5" SATA (#14 trong Bài 3): ${ssd.summary}`,
        `• HDD 3.5" SATA (#13 trong Bài 3): ${hdd.summary}`,
      ].join('\n'),
      suggestions: [
        'Quy tắc C03 kiểm tra ổ cứng thế nào?',
        'Cổng SATA trên mainboard nằm ở đâu?',
      ],
      actions: [
        { label: 'Mở Bài 3 (17 chú thích)', pathname: '/pc3d', params: { profile: 'lesson3' } },
        { label: 'Xem lý thuyết Lưu trữ', pathname: '/theory' },
      ],
    };
  }

  if (q.includes('ddr4') && q.includes('ddr5')) {
    return {
      source: 'local',
      topic: 'So sánh RAM DDR4 và DDR5',
      text: [
        'DDR4 và DDR5 không lắp chung được với nhau (Quy tắc tương thích C02):',
        '• Khác biệt vật lý: Vị trí rãnh khuyết (notch) ở hàng chân đồng khác nhau nên thanh DDR5 không thể cắm vừa khe DDR4 và ngược lại.',
        '• Khác biệt điện áp: DDR4 cấp áp 1.2V do mainboard điều khiển, còn DDR5 chạy 1.1V và tích hợp mạch điều áp PMIC ngay trên thanh RAM.',
        '• Trong app: Board Atlas 4 hỗ trợ DDR4; Board Atlas 5 và Board Summit X hỗ trợ DDR5. Bạn cũng có thể học cách cắm kênh đôi DIMMA2/DIMMB2 trong mục Lý thuyết.',
      ].join('\n'),
      suggestions: ['Cấu hình hiện tại của tôi ổn chưa?', 'Cắm RAM kênh đôi vào khe nào?'],
      actions: [
        { label: 'Thử bài tập Sai RAM', pathname: '/practice' },
        { label: 'Xem Lý thuyết RAM', pathname: '/theory' },
      ],
    };
  }

  if (
    hasAny(q, ['aio', 'tan nuoc']) &&
    hasAny(q, ['custom', 'ong cung', 'khac nhau', 'so sanh'])
  ) {
    return {
      source: 'local',
      topic: 'Tản nhiệt nước AIO vs Custom Loop',
      text: [
        'So sánh hai loại tản nhiệt nước trong BuildLab:',
        '• Tản nước AIO 240/360 (Bài 2 · 22 cụm): Hệ thống khép kín nạp sẵn dung dịch từ nhà sản xuất (bơm gắn trên block CPU nối tới két nước Radiator), lắp nhanh, gần như không cần bảo dưỡng.',
        '• Tản nước Custom (Bài 4 · dream-computer-setup.glb): Tự lắp rời từng phần gồm CPU Waterblock, bình chứa kiêm bơm áp lực cao, két Radiator 360mm, 3 quạt RGB và ống cứng uốn góc nối qua khớp compression fitting — bắt buộc kiểm tra kín nước bằng bơm mồi PSU trước khi cấp điện.',
      ].join('\n'),
      suggestions: ['Tản nước Custom Bài 4 gồm những cụm nào?', 'Chân PUMP_FAN1 cắm ở đâu?'],
      actions: [{ label: 'Mở Bài 4 (Tản nước Custom)', pathname: '/pc3d', params: { profile: 'lesson4' } }],
    };
  }

  if (
    (q.includes('lga') || q.includes('intel')) &&
    (q.includes('am4') || q.includes('am5') || q.includes('amd'))
  ) {
    return {
      source: 'local',
      topic: 'So sánh Socket Intel LGA1700 và AMD AM4/AM5',
      text: [
        'Ba nền tảng socket trong BuildLab áp dụng quy tắc C01 (Socket CPU phải khớp hoàn toàn với Mainboard):',
        '• LGA1700 (Intel Gen 12/13/14 như Core i5-13400, i7-13700K): Chân tiếp xúc nằm trên socket mainboard, mặt dưới CPU là các điểm tiếp xúc phẳng.',
        '• AM4 (AMD Ryzen 5 5600X): Dùng kiểu PGA có hàng chân kim gắn dưới bụng CPU — tuyệt đối không nhầm lẫn với LGA.',
        '• AM5 (AMD Ryzen 5 7600, Ryzen 7 7700X): Đã chuyển sang chuẩn chân LGA trên mainboard và dùng RAM DDR5.',
      ].join('\n'),
      suggestions: ['Cấu hình hiện tại của tôi ổn chưa?', 'Mở Bo mạch 3D tìm Socket'],
      actions: [{ label: 'Mở Bo mạch 3D', pathname: '/board' }],
    };
  }

  return null;
}

function replyActiveBuildOrRules(q: string, context?: ChatContext): ChatReply | null {
  const build = context?.activeBuild;
  const asksBuild = hasAny(q, [
    'cau hinh hien tai',
    'cau hinh cua toi',
    'may cua toi',
    'on chua',
    'bi loi gi',
    'kiem tra cau hinh',
    'build hien tai',
    'can sua gi',
    'tu van cau hinh',
  ]);

  if (asksBuild) {
    if (!build) {
      return {
        source: 'local',
        topic: 'Kiểm tra cấu hình đang chọn',
        text: [
          'Bạn chưa có cấu hình nào được chọn làm cấu hình hiện tại.',
          'Hãy vào "Tạo cấu hình" để chọn đủ 5 nhóm (CPU, Bo mạch chủ, RAM, Ổ lưu trữ, Nguồn PSU) hoặc nạp 1 trong 5 cấu hình mẫu, sau đó quay lại hỏi tôi sẽ phân tích chi tiết cho bạn.',
        ].join('\n'),
        suggestions: ['Quy tắc C01, C02, C03 là gì?', 'CPU 120W trở lên dùng nguồn bao nhiêu W?'],
        actions: [{ label: 'Tạo cấu hình mới', pathname: '/build/[id]', params: { id: 'new' } }],
      };
    }

    const summary = summarizeBuildAi(build.selection);
    const next = resumeStep(build.completed);
    const checks = evaluate(build.selection);
    const conflicts = checks.filter((c): c is Conflict => c.status === 'conflict');
    const stepText = canAssemble(build.selection)
      ? next
        ? `\n• Tiến độ lắp ráp: ${build.completed.length}/${steps.length} bước. Bước khả dụng tiếp theo là ${next.id}: ${next.title}.`
        : `\n• Tiến độ lắp ráp: Đã hoàn thành toàn bộ ${steps.length}/${steps.length} bước hướng dẫn!`
      : '';

    return {
      source: 'local',
      topic: `Phân tích cấu hình "${build.name}"`,
      text: `${summary}${stepText}`,
      suggestions: conflicts.length
        ? ['Cố lắp linh kiện xung đột sẽ bị gì?', 'Quy tắc C01, C02, C03 là gì?']
        : ['Tại sao phải lắp Mainboard trước nguồn PSU?', 'Thứ tự 7 bước lắp ráp chuẩn là gì?'],
      actions: [activeBuildAction(build)],
    };
  }

  if (hasAny(q, ['c01', 'c02', 'c03', 'quy tac tuong thich', 'xung dot', 'tuong thich'])) {
    return {
      source: 'local',
      topic: '3 Quy tắc kiểm tra tương thích & PSU',
      text: [
        'BuildLab kiểm tra cấu hình theo 3 quy tắc cốt lõi và 1 khuyến nghị công suất:',
        `• C01 (${ruleLabels.C01}): Socket CPU phải khớp đúng Socket của Bo mạch chủ (LGA1700, AM4 hoặc AM5).`,
        `• C02 (${ruleLabels.C02}): Thế hệ RAM (DDR4 hoặc DDR5) phải nằm trong danh sách RAM bo mạch hỗ trợ.`,
        `• C03 (${ruleLabels.C03}): Giao tiếp ổ lưu trữ (NVMe hoặc SATA) phải tương thích cổng/khe trên bo mạch.`,
        '• Khuyến nghị PSU: CPU có TDP >= 120W (như Core i7-13700K) kết hợp nguồn dưới 650W sẽ được cảnh báo để nâng lên 650W–750W.',
      ].join('\n'),
      suggestions: ['Cấu hình hiện tại của tôi ổn chưa?', 'DDR4 và DDR5 khác nhau gì?'],
      actions: [
        build
          ? activeBuildAction(build)
          : { label: 'Thử sửa cấu hình lỗi', pathname: '/build/[id]', params: { id: 'new', example: 'memory' } },
      ],
    };
  }

  if (hasAny(q, ['tdp', 'cong suat', 'bao nhieu w', 'watt', '650w', '550w', '450w', '750w'])) {
    return {
      source: 'local',
      topic: 'Tính công suất nguồn PSU',
      text: [
        'Trong quy tắc kiểm tra công suất nguồn của BuildLab:',
        '• CPU phổ thông (~65W TDP như Core i5-13400, Ryzen 5 7600) dùng nguồn 550W đáp ứng tốt cho cấu hình học tập.',
        '• CPU hiệu năng cao (TDP từ 120W trở lên như Core i7-13700K — đỉnh Turbo có thể vượt 200W) nếu ghép nguồn 450W–550W sẽ quá sát tải; ứng dụng khuyến nghị dùng nguồn 650W–750W+.',
        '• Dàn PC Gaming có RTX 2080 Ti và tản nước custom ở Bài 4 cần bộ nguồn công suất cao 750W–1000W+ với đủ 2 đầu cấp nguồn 8-pin PCIe rời.',
      ].join('\n'),
      suggestions: ['Cấu hình hiện tại của tôi ổn chưa?', 'Tản nước Custom Bài 4 gồm những cụm nào?'],
      actions: build ? [activeBuildAction(build)] : [{ label: 'Xem danh mục PSU', pathname: '/catalog', params: { category: 'psu' } }],
    };
  }

  return null;
}

function replyAssemblyOrder(q: string, context?: ChatContext): ChatReply | null {
  const stepMatch = q.match(/\bs0([1-7])\b/);
  if (stepMatch) {
    const step = stepById(`S0${stepMatch[1]}`);
    if (step) {
      const reqNames = step.requires.length
        ? step.requires.map((r) => `${r} (${stepById(r)?.title ?? r})`).join(', ')
        : 'Không có (bước khởi đầu)';
      return {
        source: 'local',
        topic: `Chi tiết bước ${step.id}: ${step.title}`,
        text: [
          `${step.id} — ${step.title}:`,
          `• Điều kiện tiên quyết để mở khóa: ${reqNames}.`,
          `• Thao tác cần làm: ${step.action}`,
          `• Lưu ý kỹ thuật: ${step.note}`,
        ].join('\n'),
        suggestions: ['Thứ tự 7 bước lắp ráp chuẩn là gì?', 'Tại sao phải lắp Mainboard trước nguồn PSU?'],
        actions: context?.activeBuild ? [activeBuildAction(context.activeBuild)] : [{ label: 'Xem Sơ đồ quy trình', pathname: '/theory' }],
      };
    }
  }

  if (hasAny(q, ['bai 3', '8 buoc']) && hasAny(q, ['lap', 'thu tu', 'buoc'])) {
    const lines = lesson3AssemblySteps.map((s) => `${s.order}. ${s.title} — ${s.action}`);
    return {
      source: 'local',
      topic: 'Quy trình 8 bước lắp ráp Bài 3',
      text: ['Thứ tự 8 bước kéo-thả trên mô hình PC đầy đủ (Bài 3):', ...lines].join('\n'),
      suggestions: ['Cổng IDE 40 chân dùng để làm gì?', 'Pin CMOS hết hoặc tháo ra thì sao?'],
      actions: [{ label: 'Thực hành Bài 3 (3D)', pathname: '/pc3d', params: { profile: 'lesson3' } }],
    };
  }

  if (
    hasAny(q, [
      'tien quyet',
      'bi khoa',
      'tai sao khoa',
      'mainboard truoc',
      'thu tu lap',
      '7 buoc',
      'cac buoc lap',
      'quy trinh lap',
    ])
  ) {
    const list = steps.map((s) => {
      const req = s.requires.length ? `yêu cầu ${s.requires.join(', ')}` : 'mở sẵn từ đầu';
      return `• ${s.id}: ${s.title} (${req})`;
    });
    return {
      source: 'local',
      topic: 'Đồ thị điều kiện tiên quyết 7 bước (S01–S07)',
      text: [
        'Trong BuildLab, thứ tự lắp được kiểm soát bằng đồ thị tiên quyết để tránh cấn linh kiện và hư hỏng chân cắm:',
        ...list,
        'Ví dụ: S04 (Lắp tản nhiệt CPU) bị khóa cho tới khi xong S02 (Lắp CPU); S06 (Đặt PSU) chỉ mở khi đã hoàn tất S03, S04 và S05 để tránh bó dây PSU vướng tay.',
      ].join('\n'),
      suggestions: ['Chi tiết bước S07 đi dây nguồn', 'Cấu hình hiện tại của tôi ổn chưa?'],
      actions: [
        context?.activeBuild ? activeBuildAction(context.activeBuild) : { label: 'Xem Sơ đồ 4 giai đoạn', pathname: '/theory' },
      ],
    };
  }

  return null;
}

const lesson4Synonyms: Record<string, readonly string[]> = {
  watercooling: ['tan nuoc custom', 'custom loop', 'watercooling', 'ong cung', 'binh chua', 'bom nuoc', 'block nuoc'],
  radiator: ['radiator', 'ket nuoc', '360mm', 'ket tan nhiet'],
  gpu: ['rtx 2080', '2080 ti', 'card do hoa', 'vga', 'gpu'],
  glass: ['tam kinh', 'kinh cuong luc', 'glassfront', 'glasstop', 'glassside'],
  m2: ['m.2', 'nvme'],
  ram: ['4 thanh ram', 'quad dimm', 'ram rgb'],
  fans: ['3 quat', 'quat rgb', 'corsair fan'],
};

const lesson3Synonyms: Record<string, readonly string[]> = {
  northbridge: ['northbridge', 'cau bac', 'chip cau bac'],
  southbridge: ['southbridge', 'cau nam', 'chip cau nam'],
  cmos_battery: ['cmos', 'cr2032', 'pin main', 'dong ho thoi gian thuc', 'bios reset', 'clear cmos'],
  ide_port: ['ide', 'pata', '40 chan', '40 pin', 'cap be'],
  sata_ports: ['cong sata', 'sata port', 'sata 7 pin'],
  rear_io: ['rear i/o', 'rear io', 'cum cong sau', 'cong ket noi sau', 'i/o shield', 'ps/2', 'rj45'],
  expansion_slots: ['khe mo rong', 'expansion slot', 'pci', 'pcie'],
  ram_slots: ['khe cam ram', 'khe ram', 'dimm', 'dimma2', 'dimmb2'],
  input_devices: ['thiet bi nhap', 'ban phim', 'chuot', 'keyboard', 'mouse'],
  monitor: ['thiet bi xuat', 'man hinh', 'monitor', 'hdmi', 'vga', 'displayport'],
  hdd: ['hdd', 'o cung co', 'hard disk', '3.5 inch'],
  ssd: ['o cung the ran', 'ssd', '2.5 inch'],
  case_chassis: ['vo may', 'chassis', 'case may tinh', 'standoff', 'chan do'],
  motherboard: ['bo mach chu', 'mainboard', 'motherboard'],
  cpu: ['vi xu ly', 'microprocessor', 'cpu', 'keo tan nhiet', 'socket cpu'],
  ram_memory: ['bo nho ram', 'thanh ram', 'ram memory'],
  psu: ['bo nguon', 'psu', 'power supply'],
};

function findBestAnnotatedPart(q: string): ChatReply | null {
  // Check Lesson 4 first if explicitly custom water-cooling / RTX 2080 Ti / glass panels / Bai 4
  if (hasAny(q, ['bai 4', 'tan nuoc custom', 'custom loop', 'rtx 2080', '2080 ti', 'tam kinh', 'radiator', 'ket nuoc', 'ong cung', 'dream'])) {
    let bestL4 = lesson4Parts[0];
    let bestScore = 0;
    for (const part of lesson4Parts) {
      let score = 0;
      const hay = normalizeChatText(`${part.english} ${part.vietnamese} ${part.short}`);
      for (const token of q.split(' ')) {
        if (token.length >= 3 && hay.includes(token)) score += 2;
      }
      for (const kw of lesson4Synonyms[part.id] ?? []) {
        if (q.includes(kw)) score += 6;
      }
      if (score > bestScore) {
        bestScore = score;
        bestL4 = part;
      }
    }

    if (bestScore >= 4 || q.includes('bai 4')) {
      if (q.includes('bai 4') && bestScore < 6) {
        const list = lesson4Parts.map((p) => `${p.stt}. ${p.vietnamese}`).join(' · ');
        return {
          source: 'local',
          topic: 'Bài 4: PC Gaming Tản nước Custom (12 cụm)',
          text: [
            'Bài 4 sử dụng mô hình 3D dream-computer-setup.glb với 12 cụm linh kiện lắp theo thứ tự chuẩn:',
            list,
            'Khi vào "Thực hành lắp (12 bước)", cả 12 cụm được bày xung quanh khung vỏ để bạn kéo thả vào chốt (+), quạt RTX 2080 Ti quay liên tục và có thể chạm số #1–#12 để xem ảnh thực tế.',
          ].join('\n'),
          suggestions: ['Tản nước Custom hoạt động thế nào?', 'Lưu ý khi lắp bộ 3 tấm kính cường lực?'],
          actions: [{ label: 'Mở Bài 4 (3D)', pathname: '/pc3d', params: { profile: 'lesson4' } }],
        };
      }
      return {
        source: 'local',
        topic: `Bài 4 · #${bestL4.stt}: ${bestL4.vietnamese}`,
        text: [
          `${bestL4.vietnamese} (${bestL4.english}):`,
          `• Chức năng: ${bestL4.summary}`,
          `• Cách lắp đặt: ${bestL4.howTo}`,
          `• Lưu ý kỹ thuật: ${bestL4.caution}`,
        ].join('\n'),
        suggestions: ['Bài 4 có bao nhiêu bước lắp?', 'So sánh AIO và tản nước Custom?'],
        actions: [{ label: 'Xem trên Bài 4 (3D)', pathname: '/pc3d', params: { profile: 'lesson4' } }],
      };
    }
  }

  // Score against Lesson 3 17 annotated components
  let bestL3 = lesson3Annotations[0];
  let bestL3Score = 0;
  for (const item of lesson3Annotations) {
    let score = 0;
    const hay = normalizeChatText(`${item.english} ${item.vietnamese}`);
    for (const token of q.split(' ')) {
      if (token.length >= 3 && hay.includes(token)) score += 2;
    }
    for (const kw of lesson3Synonyms[item.id] ?? []) {
      if (q.includes(kw)) score += 6;
    }
    if (score > bestL3Score) {
      bestL3Score = score;
      bestL3 = item;
    }
  }

  if (bestL3Score >= 5) {
    return {
      source: 'local',
      topic: `Bài 3 · #${bestL3.stt}: ${bestL3.vietnamese}`,
      text: [
        `${bestL3.vietnamese} (${bestL3.english} — STT #${bestL3.stt}/17 trong Bài 3):`,
        `• Mô tả: ${bestL3.summary}`,
        `• Cách nhận biết & lắp: ${bestL3.howTo}`,
        `• Lưu ý kỹ thuật: ${bestL3.caution}`,
      ].join('\n'),
      suggestions: ['Quy trình 8 bước lắp ráp Bài 3', 'Phân biệt Northbridge và Southbridge?'],
      actions: [{ label: 'Mở Bài 3 (17 chú thích)', pathname: '/pc3d', params: { profile: 'lesson3' } }],
    };
  }

  return null;
}

function replyCatalogPart(q: string): ChatReply | null {
  let bestPart: AnyPart | null = null;
  let bestScore = 0;
  for (const part of allCatalogParts) {
    const nameNorm = normalizeChatText(part.name);
    let score = 0;
    if (q.includes(nameNorm)) score += 10;
    for (const token of nameNorm.split(' ')) {
      if (token.length >= 3 && q.includes(token)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      bestPart = part;
    }
  }

  if (!bestPart || bestScore < 4) return null;

  const specLines = catalogSpecs(bestPart).map((s) => `${s.label}: ${s.value}`).join(' · ');
  return {
    source: 'local',
    topic: `Thông số ${bestPart.name}`,
    text: [
      `${bestPart.name} (${catalogCategoryInfo[bestPart.category].label}):`,
      `• Thông số chính: ${specLines}`,
      `• Mô tả: ${bestPart.summary}`,
    ].join('\n'),
    suggestions: ['Cấu hình hiện tại của tôi ổn chưa?', 'Quy tắc C01, C02, C03 là gì?'],
    actions: [{ label: `Xem chi tiết 3D ${bestPart.name}`, pathname: '/part/[id]', params: { id: bestPart.id } }],
  };
}

function replyTheoryTopic(q: string): ChatReply | null {
  // Specific MSI User Guide pins & headers
  if (hasAny(q, ['jfp1', 'jfp2', 'nut nguon', 'atx_pwr1', 'cpu_pwr1', 'pump_fan1', 'sys_fan', 'pwm', 'dual channel', 'kenh doi', 'shield frozr', 'ez m.2', 'jaud1'])) {
    let bestMod = theoryModules[0];
    let bestSec = theoryModules[0].sections[0];
    let bestScore = 0;
    for (const mod of theoryModules) {
      for (const sec of mod.sections) {
        const hay = normalizeChatText(`${mod.title} ${sec.title} ${sec.body} ${sec.bullets.join(' ')}`);
        let score = 0;
        for (const token of q.split(' ')) {
          if (token.length >= 3 && hay.includes(token)) score += 2;
        }
        if (score > bestScore) {
          bestScore = score;
          bestMod = mod;
          bestSec = sec;
        }
      }
    }
    if (bestScore >= 2) {
      return {
        source: 'local',
        topic: `Lý thuyết MSI · ${bestSec.title}`,
        text: [
          `${bestSec.title} (${bestMod.manualRef}):`,
          bestSec.body,
          ...bestSec.bullets.slice(0, 3).map((b) => `• ${b}`),
          `• Lưu ý lỗi thường gặp: ${bestMod.commonMistake}`,
        ].join('\n'),
        suggestions: ['Thứ tự 7 bước lắp ráp chuẩn là gì?', 'Làm Quizz 10 câu ở đâu?'],
        actions: [{ label: 'Mở Lý thuyết & Sơ đồ MSI', pathname: '/theory' }],
      };
    }
  }

  if (hasAny(q, ['quizz', 'quiz', 'trac nghiem', '70%', 'luyen tap', 'do chinh xac', 'lan dau'])) {
    return {
      source: 'local',
      topic: 'Luyện tập tìm lỗi & Quizz lý thuyết',
      text: [
        'BuildLab có hai hình thức ôn luyện & chấm điểm:',
        `• Luyện tập tìm lỗi (/practice): 3 tình huống sửa lỗi (Sai RAM C02, CPU sai socket C01, Sai giao tiếp ổ C03). Chỉ lần nộp ĐẦU TIÊN được lưu vào SQLite (first_attempts) để tính % chính xác trung thực.`,
        `• Quizz lý thuyết (/theory): Bộ ${theoryQuiz.length} câu hỏi trắc nghiệm bao phủ phần cứng & quy trình an toàn, đạt từ 70% (7/10 câu) trở lên.`,
        `• Quy trình chuẩn cũng có sơ đồ ${assemblyProcessSteps.length} bước trải trên 4 giai đoạn.`,
      ].join('\n'),
      suggestions: ['Cấu hình hiện tại của tôi ổn chưa?', 'Quy tắc C01, C02, C03 là gì?'],
      actions: [
        { label: 'Mở Luyện tập tìm lỗi', pathname: '/practice' },
        { label: 'Làm Quizz 10 câu', pathname: '/theory' },
      ],
    };
  }

  return null;
}

export function answerChatOffline(question: string, context?: ChatContext): ChatReply {
  const q = normalizeChatText(question);
  if (!q) {
    return {
      source: 'local',
      topic: 'Trợ giảng BuildLab',
      text: 'Bạn hãy nhập câu hỏi về linh kiện PC, lỗi tương thích C01–C03, thứ tự lắp ráp hoặc chọn một gợi ý bên dưới nhé.',
      suggestions: [...defaultQuickPrompts.slice(0, 4)],
      actions: [],
    };
  }

  if (hasAny(q, ['xin chao', 'chao ban', 'hello', 'hey', 'cam on', 'thank'])) {
    const score = context?.attempts ? accuracy(context.attempts) : null;
    const scoreLine = score && score.total > 0
      ? `\n• Tiến độ luyện tập của bạn: Đúng lần đầu ${score.correct}/${score.total} bài (${score.percentage}%).`
      : '';
    return {
      source: 'local',
      topic: 'Xin chào từ Trợ giảng BuildLab',
      text: [
        'Chào bạn! Tôi là Trợ giảng BuildLab — có thể giải đáp 100% ngoại tuyến ngay trên thiết bị về:',
        '• Phân tích cấu hình PC đang chọn (Socket C01, RAM C02, Ổ lưu trữ C03 & công suất nguồn PSU).',
        '• Kiến thức 17 bộ phận PC Bài 3 (Northbridge, Southbridge, Pin CMOS, cổng IDE/SATA, Rear I/O...) và 12 cụm tản nước Custom Bài 4.',
        '• Điều kiện tiên quyết 7 bước lắp ráp (S01–S07) và sơ đồ chân bo mạch MSI.' + scoreLine,
      ].join('\n'),
      suggestions: [...defaultQuickPrompts.slice(0, 4)],
      actions: context?.activeBuild ? [activeBuildAction(context.activeBuild)] : [],
    };
  }

  return (
    replyComparison(q) ??
    replyActiveBuildOrRules(q, context) ??
    replyAssemblyOrder(q, context) ??
    replyLesson3Or4Part(q) ??
    replyCatalogPart(q) ??
    replyTheoryTopic(q) ?? {
      source: 'local',
      topic: 'Gợi ý chủ đề giải đáp',
      text: [
        `Tôi chưa tìm thấy thông tin khớp rõ ràng cho "${question.trim()}" trong dữ liệu phần cứng hiện tại.`,
        'Bạn thử hỏi cụ thể hơn theo một trong các chủ đề sau:',
        '• Kiểm tra cấu hình hiện tại, xung đột C01/C02/C03 hoặc chọn công suất PSU.',
        '• Giải thích linh kiện Bài 3 (VD: Pin CMOS, Cổng IDE, Northbridge, Southbridge, Rear I/O, HDD/SSD) hoặc Tản nước Custom Bài 4.',
        '• Thứ tự lắp ráp S01–S07, chân cắm JFP1, DIMMA2 hoặc quy tắc Quizz/Luyện tập.',
      ].join('\n'),
      suggestions: [...defaultQuickPrompts.slice(0, 4)],
      actions: [
        { label: 'Tra danh mục linh kiện', pathname: '/catalog' },
        { label: 'Mở Bài 3 (17 chú thích)', pathname: '/pc3d', params: { profile: 'lesson3' } },
      ],
    }
  );
}

function replyLesson3Or4Part(q: string): ChatReply | null {
  return findBestAnnotatedPart(q);
}
