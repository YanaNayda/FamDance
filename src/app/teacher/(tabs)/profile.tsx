import { DEMO_TEACHER } from '@/features/classes/demo-data';
import { ProfileScreen } from '@/features/classes/profile-screen';

export default function TeacherProfile() {
  return <ProfileScreen name={DEMO_TEACHER.name} phone={DEMO_TEACHER.phone} role="teacher" />;
}
