import { TodoScreen } from '../../components/ui';

export default function AdminSchedule() {
  return (
    <TodoScreen
      title="Schedule management"
      figma="A02 Schedule management · A03 Class change"
      todo={['Class templates (style, hall, teacher, day, time, capacity)', 'Exceptions: substitute teacher, move class, cancel class', 'cancel_session → +1 lesson & +7 days for everyone booked, push notification']}
    />
  );
}
