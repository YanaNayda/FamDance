import { RoleTabs } from '@/components/RoleTabs';

export default function StudentLayout() {
  return (
    <RoleTabs
      roles={['student']}
      tabs={[
        { name: 'schedule', titleKey: 'tabs.schedule', icon: '◷' },
        { name: 'profile', titleKey: 'tabs.profile', icon: '◉' },
        { name: 'info', titleKey: 'tabs.info', icon: '⬡' },
      ]}
    />
  );
}
