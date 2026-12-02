import type { ThemeMode } from '../domain/learning';

export const light = {
  bg: '#F3F6F3', surface: '#FFFFFF', soft: '#E8F0EB', ink: '#172B24', muted: '#50665C',
  line: '#DBE5DD', primary: '#20684F', primaryText: '#FFFFFF',
  accent: '#BDECCB', hero: '#10382C', heroText: '#D8EBDD',
  warnBg: '#FFF0DB', warn: '#794618', errorBg: '#FCE8E3', error: '#8C2F22',
};
export const dark: typeof light = {
  bg: '#11231C', surface: '#192F26', soft: '#243D32', ink: '#EAF4ED', muted: '#A9C5B5',
  line: '#314B3E', primary: '#9ADBB1', primaryText: '#153526',
  accent: '#BDECCB', hero: '#0D3326', heroText: '#D8EBDD',
  warnBg: '#3E3022', warn: '#F3C190', errorBg: '#492B27', error: '#FFC6B9',
};

export const getTheme = (mode: ThemeMode) => mode === 'dark' ? dark : light;
