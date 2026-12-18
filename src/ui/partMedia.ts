import type { ImageSourcePropType } from 'react-native';
import type { AnyPart } from '../domain/catalog';
import type { PcPartId, ProPcPartId } from '../domain/desktopPcModel';

type PhotoKey =
  | 'intel'
  | 'amd'
  | 'board'
  | 'ddr4'
  | 'ddr5'
  | 'nvme'
  | 'sata'
  | 'psu'
  | 'socket'
  | 'cooler'
  | 'gpu'
  | 'pc_case'
  | 'aio'
  | 'case_fan'
  | 'atx_cable'
  | 'sata_cable'
  | 'psu_wiring'
  | 'case_glass'
  | 'm2_nvme_pro';
export type MsiDiagramKey =
  | 'msi_overview'
  | 'msi_cpu'
  | 'msi_dimm'
  | 'msi_pcie'
  | 'msi_m2'
  | 'msi_sata'
  | 'msi_power'
  | 'msi_fan';
export type HardwarePhotoKey =
  | 'hdd'
  | 'ide_port'
  | 'cmos_battery'
  | 'northbridge'
  | 'southbridge'
  | 'rear_io'
  | 'keyboard_mouse'
  | 'monitor'
  | 'custom_loop';
export type StageVisualKey = PhotoKey | 'pc_cad' | 'pc_exploded' | MsiDiagramKey;
export type LessonVisualKey = StageVisualKey | HardwarePhotoKey;
type PhotoCredit = { label: string; title: string; author: string; license: string; licenseUrl: string; url: string };
const credits: Record<PhotoKey, PhotoCredit> = require('../../assets/photos/credits.json');

const images: Record<PhotoKey, ImageSourcePropType> = {
  intel: require('../../assets/photos/intel.jpg'),
  amd: require('../../assets/photos/amd.jpg'),
  board: require('../../assets/photos/board.jpg'),
  ddr4: require('../../assets/photos/ddr4.jpg'),
  ddr5: require('../../assets/photos/ddr5.jpg'),
  nvme: require('../../assets/photos/nvme.jpg'),
  sata: require('../../assets/photos/sata.jpg'),
  psu: require('../../assets/photos/psu.jpg'),
  socket: require('../../assets/photos/socket.jpg'),
  cooler: require('../../assets/photos/cooler.jpg'),
  gpu: require('../../assets/photos/gpu.jpg'),
  pc_case: require('../../assets/photos/case.jpg'),
  aio: require('../../assets/photos/aio.jpg'),
  case_fan: require('../../assets/photos/fan.jpg'),
  atx_cable: require('../../assets/photos/atx_cable.jpg'),
  sata_cable: require('../../assets/photos/sata_cable.jpg'),
  psu_wiring: require('../../assets/photos/psu_wiring.webp'),
  case_glass: require('../../assets/photos/case_glass.jpg'),
  m2_nvme_pro: require('../../assets/photos/m2_hs.png'),
};

const cadVisuals: Record<'pc_cad' | 'pc_exploded', { source: ImageSourcePropType; label: string }> = {
  pc_cad: {
    source: require('../../assets/photos/pc_cad.jpg'),
    label: 'Bố trí hoàn chỉnh các linh kiện trong vỏ Desktop PC',
  },
  pc_exploded: {
    source: require('../../assets/photos/pc_exploded.jpg'),
    label: 'Sơ đồ phân rã 18 cụm linh kiện và khung vỏ Desktop PC',
  },
};

const msiDiagrams: Record<MsiDiagramKey, { source: ImageSourcePropType; label: string }> = {
  msi_overview: {
    source: require('../../assets/msi/overview.png'),
    label: 'Sơ đồ bố trí linh kiện MSI PRO B660M-A DDR4 (Trang 12 User Guide)',
  },
  msi_cpu: {
    source: require('../../assets/msi/cpu_lga1700.png'),
    label: 'Hướng dẫn lắp CPU vào socket LGA1700 (Trang 13 User Guide)',
  },
  msi_dimm: {
    source: require('../../assets/msi/dimm.png'),
    label: 'Thứ tự khe cắm RAM DIMMA2/DIMMB2 trên MSI PRO B660M-A DDR4 (Trang 14 User Guide)',
  },
  msi_pcie: {
    source: require('../../assets/msi/pcie_jfp1.png'),
    label: 'Khe mở rộng PCI_E1~3 và sơ đồ chân JFP1/JFP2 (Trang 15 User Guide)',
  },
  msi_m2: {
    source: require('../../assets/msi/m2_install.png'),
    label: 'Lắp SSD vào khe M2_1 có M.2 Shield Frozr & EZ M.2 Clip (Trang 16 User Guide)',
  },
  msi_sata: {
    source: require('../../assets/msi/sata_ports.png'),
    label: 'Cổng SATA5~8 6Gb/s và đầu âm thanh JAUD1 (Trang 18 User Guide)',
  },
  msi_power: {
    source: require('../../assets/msi/power_pins.png'),
    label: 'Sơ đồ chân nguồn ATX_PWR1 và CPU_PWR1~2 (Trang 19 User Guide)',
  },
  msi_fan: {
    source: require('../../assets/msi/fan_pwm_dc.png'),
    label: 'Thông số chân quạt CPU_FAN1, PUMP_FAN1 và SYS_FAN1~2 (Trang 20 User Guide)',
  },
};

const hardwareVisuals: Record<HardwarePhotoKey, { source: ImageSourcePropType; label: string }> = {
  hdd: {
    source: require('../../assets/photos/hdd.jpg'),
    label: 'Ổ cứng cơ 3.5" SATA (Hard Disk Drive)',
  },
  ide_port: {
    source: require('../../assets/photos/ide_port.jpg'),
    label: 'Cổng IDE (PATA 40-pin) hai hàng chân kim trên bo mạch chủ',
  },
  cmos_battery: {
    source: require('../../assets/photos/cmos_battery.jpg'),
    label: 'Pin CMOS CR2032 3V và khay pin trên bo mạch chủ',
  },
  northbridge: {
    source: require('../../assets/photos/northbridge.jpg'),
    label: 'Khối tản nhiệt Chip cầu bắc (Northbridge) cạnh socket CPU & khe RAM',
  },
  southbridge: {
    source: require('../../assets/photos/southbridge.jpg'),
    label: 'Khối tản nhiệt Chip cầu nam (Southbridge) cạnh cổng SATA & PCI',
  },
  rear_io: {
    source: require('../../assets/photos/rear_io.jpg'),
    label: 'Cụm cổng kết nối sau (Rear I/O): PS/2, USB, VGA, HDMI, LAN, Audio',
  },
  keyboard_mouse: {
    source: require('../../assets/photos/keyboard_mouse.jpg'),
    label: 'Thiết bị nhập: Bàn phím và Chuột máy tính',
  },
  monitor: {
    source: require('../../assets/photos/monitor.jpg'),
    label: 'Thiết bị xuất: Màn hình máy tính (Monitor)',
  },
  custom_loop: {
    source: require('../../assets/photos/custom_loop.jpg'),
    label: 'Hệ thống tản nhiệt nước Custom: Bình chứa bơm, Block CPU & ống cứng',
  },
};

export function getStageVisual(key: StageVisualKey): { source: ImageSourcePropType; label: string } {
  if (key === 'pc_cad' || key === 'pc_exploded') return cadVisuals[key];
  if (key in msiDiagrams) return msiDiagrams[key as MsiDiagramKey];
  return { source: images[key as PhotoKey], label: credits[key as PhotoKey].label };
}

export type LessonVisual = {
  source: ImageSourcePropType;
  label: string;
  author?: string;
  license?: string;
  url?: string;
};

export function getLessonVisual(key: LessonVisualKey): LessonVisual {
  if (key in hardwareVisuals) return hardwareVisuals[key as HardwarePhotoKey];
  if (key === 'pc_cad' || key === 'pc_exploded') return cadVisuals[key];
  if (key in msiDiagrams) return msiDiagrams[key as MsiDiagramKey];
  return getPhoto(key as PhotoKey);
}

function keyFor(part: AnyPart): PhotoKey | null {
  switch (part.category) {
    case 'cpu': return part.socket === 'AM4' || part.socket === 'AM5' ? 'amd' : 'intel';
    case 'board': return 'board';
    case 'memory': return part.memoryType === 'DDR5' ? 'ddr5' : 'ddr4';
    case 'storage': return part.storageInterface === 'SATA' ? 'sata' : 'nvme';
    case 'psu': return 'psu';
    case 'cooler': return part.variant === 'aio' ? 'aio' : 'cooler';
    case 'gpu': return 'gpu';
    case 'case': return part.variant === 'fan' ? 'case_fan' : 'pc_case';
    case 'cable':
      if (part.variant === 'atx24') return 'atx_cable';
      if (part.variant === 'sata') return 'sata_cable';
      return 'psu_wiring';
  }
}

export function getPhoto(key: PhotoKey) { return { source: images[key], ...credits[key] }; }

export function partPhoto(part: AnyPart): { source: ImageSourcePropType } & PhotoCredit {
  const key = keyFor(part);
  if (key) return getPhoto(key);
  return getPhoto('pc_case');
}

const bomPhotoKeyMap: Record<PcPartId | ProPcPartId, PhotoKey> = {
  bottom: 'pc_case',
  rear: 'pc_case',
  moboMount: 'pc_case',
  standoffs: 'psu_wiring',
  psu: 'psu',
  motherboard: 'board',
  cpu: 'intel',
  nvme: 'm2_nvme_pro',
  nvmeHeatsink: 'nvme',
  ram: 'ddr5',
  sataSsd: 'sata',
  cooler: 'cooler',
  aioBlock: 'aio',
  radiator: 'aio',
  gpu: 'gpu',
  screwSet: 'psu_wiring',
  cableAtx: 'atx_cable',
  cableEps: 'psu_wiring',
  cablePcie: 'psu_wiring',
  cableSataIo: 'sata_cable',
  fans: 'case_fan',
  front: 'pc_case',
  frontMesh: 'pc_case',
  top: 'pc_case',
  sidePanel: 'pc_case',
  glassPanel: 'case_glass',
};

export function bomPartPhoto(id: PcPartId | ProPcPartId): { source: ImageSourcePropType } & PhotoCredit {
  return getPhoto(bomPhotoKeyMap[id] ?? 'pc_case');
}
export const allPhotoCredits = Object.values(credits);
