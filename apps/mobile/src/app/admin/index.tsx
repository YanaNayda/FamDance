import { TodoScreen } from '../../components/ui';

export default function AdminOverview() {
  return <TodoScreen title="Overview" figma="A01 Overview" todo={['Today’s classes per hall', 'Revenue per hall this month (reports_*)', 'Exceptions needing attention']} />;
}
