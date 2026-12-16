import { RoleTabs } from '@/components/RoleTabs';

export default function AdminLayout() {
  return (
    <RoleTabs
      roles={['admin']}
      tabs={[
        { name: 'schedule', titleKey: 'tabs.schedule', icon: '◷' },
        { name: 'students', titleKey: 'tabs.students', icon: '◉' },
        { name: 'settings', titleKey: 'tabs.settings', icon: '⚙' },
      ]}
    />
  );
}
