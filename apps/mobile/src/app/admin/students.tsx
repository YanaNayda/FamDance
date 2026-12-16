import { TodoScreen } from '../../components/ui';

export default function AdminStudents() {
  return (
    <TodoScreen
      title="Students"
      figma="A04 Students"
      todo={['Student card: memberships, balance, attendance', 'add_manual_subscription (cash)', 'adjust_credits & freeze_subscription with audit log', 'Veteran / new price list flag', 'Import from AppEvent (CSV / Excel)']}
    />
  );
}
