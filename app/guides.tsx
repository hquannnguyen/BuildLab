import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { EmbeddedPdfViewer, EmbeddedVideo } from '../src/ui/GuideMedia';
import type { ManualPdfId } from '../src/ui/GuideMedia';
import { allPhotoCredits, getPhoto } from '../src/ui/partMedia';
import { ActionRow, Button, Card, Chip, Heading, Screen, Txt, styles, useColors } from '../src/ui/kit';

type ReferenceItem = {
  id: 'intel' | 'msi' | 'corsair' | 'amd';
  title: string;
  type: string;
  detail: string;
  pdf?: string;
  localPdf?: ManualPdfId;
  online?: string;
  extra?: string;
  videos: readonly { id: string; title: string }[];
};

const references: readonly ReferenceItem[] = [
  {
    id: 'intel',
    title: 'Intel LGA1700',
    type: 'CPU và tản nhiệt',
    localPdf: 'intel',
    pdf: 'https://cdrdv2-public.intel.com/841798/Instructions-LGA-1700_with-Integrated-Graphics_without-Fan-Heat-Sink.pdf',
    extra: 'https://www.intel.com/content/www/us/en/support/articles/000094030/processors.html',
    detail: 'Vị trí socket, rãnh và dấu căn hướng CPU LGA1700 kèm video hướng dẫn lắp đặt trực tiếp.',
    videos: [
      { id: 'OiCdrKT-1PE', title: 'Video: Cách lắp CPU vào socket Intel LGA1700' },
    ],
  },
  {
    id: 'msi',
    title: 'MSI PRO B660M-A DDR4',
    type: 'RAM và SSD M.2',
    localPdf: 'msi',
    pdf: 'https://download-2.msi.com/archive/mnu_exe/mb/PROB660M-AWIFIDDR4_PROB660M-ADDR4100x150.pdf#page=15',
    detail: 'Đối chiếu sơ đồ bo mạch, thứ tự khe DIMM A2/B2 và cách gắn ổ SSD M.2 NVMe.',
    videos: [
      { id: 'KvdVJKG6oIE', title: 'Video chính thức MSI: Lắp/tháo thanh RAM (DIMM)' },
      { id: '2UeWMgjwogU', title: 'Video chính thức MSI: Lắp SSD M.2 đúng kỹ thuật' },
    ],
  },
  {
    id: 'corsair',
    title: 'Corsair 4000D / 4000D Airflow',
    type: 'Vỏ máy, SSD SATA và PSU',
    localPdf: 'corsair',
    pdf: 'https://assets.corsair.com/image/upload/v1684779868/corsairmedia/sys_master/productcontent/WW_4000D_4000D_Airflow_QSG_AB.pdf#page=6',
    detail: 'Vị trí chân đỡ bo mạch, khay ổ 2,5 inch, khoang lắp bộ nguồn và đi dây trong vỏ Corsair 4000D.',
    videos: [
      { id: 'YuwgePhM1f4', title: 'Video: Hướng dẫn lắp ráp hoàn chỉnh trên vỏ Corsair 4000D' },
    ],
  },
  {
    id: 'amd',
    title: 'AMD Ryzen AM4',
    type: 'CPU và tản nhiệt AM4',
    online: 'https://www.amd.com/en/resources/support-articles/faqs/CPU-Install.html',
    extra: 'https://www.amd.com/en/resources/support-articles/faqs/CPU-7.html',
    detail: 'Video lắp CPU Ryzen AM4 (chân kim PGA) và gắn cụm tản nhiệt kèm hướng dẫn chính thức AMD.',
    videos: [
      { id: 'DgOXEE54l4Q', title: 'Video: Lắp CPU AMD Ryzen AM4 & tản nhiệt cho người mới' },
    ],
  },
];

const official = (url: string) => {
  void Linking.openURL(url).catch(() => {});
};

export default function Guides() {
  const { guide } = useLocalSearchParams<{ guide?: string }>();
  const router = useRouter();
  const c = useColors();
  const [openPdf, setOpenPdf] = useState<ManualPdfId | null>(null);
  const sorted = [...references].sort((a, b) => Number(b.id === guide) - Number(a.id === guide));

  return (
    <Screen back title="Tài liệu lắp ráp" detail="Video hướng dẫn trực quan và tài liệu PDF chính thức xem ngay trong ứng dụng.">
      <Card>
        <Heading title="Chuẩn bị lắp" />
        <Txt>Tắt nguồn và rút điện. Làm việc trên mặt phẳng ổn định, hạn chế tĩnh điện và cầm linh kiện ở cạnh.</Txt>
        <Txt kind="muted">
          Quan sát ngàm, rãnh và dấu định vị trước khi đặt. Khi thấy vướng, kiểm tra hướng và vị trí. Giữ nguyên vỏ bộ nguồn.
        </Txt>
        <ActionRow
          title="Xem sơ đồ quy trình lắp ráp 4 giai đoạn"
          icon="sitemap-outline"
          detail="Từng bước từ chuẩn bị, lắp ngoài vỏ đến đấu dây và kiểm tra POST."
          onPress={() => router.push({ pathname: '/theory', params: { tab: 'process' } })}
        />
      </Card>

      <View style={styles.stack}>
        <Heading title="Video & Hướng dẫn PDF từ hãng" />
        {sorted.map((item) => {
          const pdfOpen = item.localPdf && openPdf === item.localPdf;
          return (
            <Card key={item.id} style={[styles.group, item.id === guide && { borderColor: c.primary }]}>
              <View style={styles.spread}>
                <Chip tone="green">{item.type}</Chip>
                {item.localPdf && <Chip tone="neutral">Có PDF đọc tại chỗ</Chip>}
              </View>
              <Txt kind="heading">{item.title}</Txt>
              <Txt>{item.detail}</Txt>

              {item.id === 'intel' && (
                <Image
                  source={getPhoto('cooler').source}
                  accessibilityLabel={getPhoto('cooler').label}
                  resizeMode="contain"
                  style={{ width: '100%', height: 142, borderRadius: 12, backgroundColor: c.soft }}
                />
              )}

              <View style={styles.group}>
                {item.videos.map((video) => (
                  <EmbeddedVideo key={video.id} videoId={video.id} title={video.title} />
                ))}
              </View>

              {item.localPdf && item.pdf && (
                <View style={styles.stack}>
                  <Button
                    label={pdfOpen ? 'Ẩn trình xem PDF' : 'Xem PDF trực tiếp trong App'}
                    icon="file-pdf-box"
                    secondary={Boolean(pdfOpen)}
                    onPress={() => setOpenPdf(pdfOpen ? null : item.localPdf!)}
                  />
                  {pdfOpen && (
                    <EmbeddedPdfViewer
                      manualId={item.localPdf}
                      title={item.title}
                      fallbackUrl={item.pdf}
                      onClose={() => setOpenPdf(null)}
                    />
                  )}
                </View>
              )}

              {item.pdf && (
                <ActionRow
                  title="Mở bản PDF gốc từ hãng"
                  icon="open-in-new"
                  onPress={() => official(item.pdf!)}
                />
              )}
              {item.online && (
                <ActionRow
                  title="Tài liệu lắp CPU AMD chính thức"
                  icon="web"
                  onPress={() => official(item.online!)}
                />
              )}
              {item.extra && (
                <ActionRow
                  title={item.id === 'amd' ? 'Hướng dẫn lắp tản AMD' : 'Trang hỗ trợ & video Intel'}
                  icon="play-circle-outline"
                  onPress={() => official(item.extra!)}
                />
              )}
            </Card>
          );
        })}
      </View>

      <Card>
        <Heading title="Nguồn mô hình 3D" />
        <Txt>CPU, RAM, NVMe, SATA, PSU và tệp vỏ máy từ bộ PC Parts của vinish.dev. Giấy phép CC BY 4.0.</Txt>
        <Txt>
          Tản CPU lấy từ Innerscene theo CC0. Mesh linh kiện đã được giảm chi tiết và đổi trục để chạy trong mô phỏng. Khung vỏ và bo mạch mô phỏng được dựng riêng cho bài học.
        </Txt>
        <ActionRow title="PC Parts của vinish.dev" icon="cube-outline" onPress={() => official('https://vinish.dev/free-3d-models/pc-parts')} />
        <ActionRow title="Giấy phép CC BY 4.0" icon="license" onPress={() => official('https://creativecommons.org/licenses/by/4.0/')} />
        <ActionRow title="Innerscene CPU with cooler" icon="fan" onPress={() => official('https://www.innerscene.com/tools/library/3d-parts/cpu-with-cooler-6590ab40')} />
      </Card>

      <Card>
        <Heading title="Nguồn ảnh linh kiện thật" />
        <Txt kind="muted">Ảnh được thu nhỏ và nén để dùng trong app. Tác giả và giấy phép theo từng ảnh.</Txt>
        {allPhotoCredits.map((photo) => (
          <View key={photo.title} style={{ borderTopWidth: 1, borderColor: c.line }}>
            <Pressable
              accessibilityRole="link"
              onPress={() => official(photo.url)}
              style={{ minHeight: 48, justifyContent: 'center' }}
            >
              <Txt kind="button">{photo.label}</Txt>
              <Txt kind="small">
                {photo.author} · {photo.license}
              </Txt>
            </Pressable>
            {!!photo.licenseUrl && (
              <Pressable
                accessibilityRole="link"
                onPress={() => official(photo.licenseUrl)}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Txt kind="small" color={c.primary}>
                  Xem giấy phép ảnh
                </Txt>
              </Pressable>
            )}
          </View>
        ))}
      </Card>
    </Screen>
  );
}
