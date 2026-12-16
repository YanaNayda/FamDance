import { DEMO_STUDENT } from '@/features/classes/demo-data';
import { ProfileScreen } from '@/features/classes/profile-screen';
import { useI18n } from '@/i18n';

export default function StudentProfile() {
  const { pick } = useI18n();
  return <ProfileScreen name={pick(DEMO_STUDENT.name)} phone={DEMO_STUDENT.phone} role="student" />;
}
