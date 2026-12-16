import { RoleTabs } from '@/components/RoleTabs';

export default function TeacherLayout() {
  return <RoleTabs roles={['teacher']} tabs={[{ name: 'classes', titleKey: 'tabs.classes', icon: '◷' }]} />;
}
