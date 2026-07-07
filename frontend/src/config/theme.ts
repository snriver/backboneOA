import type { ThemeConfig } from 'antd';

/**
 * SmartHub OAHR — Ant Design 5 Theme
 * Modern enterprise blue palette with warm accents.
 */
export const themeConfig: ThemeConfig = {
  token: {
    colorPrimary: '#1677ff',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    colorError: '#ff4d4f',
    colorInfo: '#1677ff',
    borderRadius: 6,
    fontFamily: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue',
      Arial, 'Noto Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif`,
  },
  components: {
    Layout: {
      siderBg: '#001529',
      headerBg: '#ffffff',
      headerHeight: 56,
    },
    Menu: {
      darkItemBg: '#001529',
      darkItemSelectedBg: '#1677ff',
      darkItemColor: 'rgba(255,255,255,0.65)',
    },
    Table: {
      headerBg: '#fafafa',
    },
  },
};
