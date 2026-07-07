import { Dropdown, Button } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import i18n from '@/i18n';

const LanguageSwitcher: React.FC = () => {
  const currentLang = i18n.language?.startsWith('zh') ? 'zh' : 'en';

  const items = [
    {
      key: 'zh',
      label: <span style={{ fontWeight: currentLang === 'zh' ? 600 : 400 }}>🇨🇳 中文</span>,
      onClick: () => i18n.changeLanguage('zh'),
    },
    {
      key: 'en',
      label: <span style={{ fontWeight: currentLang === 'en' ? 600 : 400 }}>🇺🇸 English</span>,
      onClick: () => i18n.changeLanguage('en'),
    },
  ];

  return (
    <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
      <Button type="text" icon={<GlobalOutlined />} style={{ fontSize: 14, color: '#666' }}>
        {currentLang === 'zh' ? '中文' : 'EN'}
      </Button>
    </Dropdown>
  );
};

export default LanguageSwitcher;
