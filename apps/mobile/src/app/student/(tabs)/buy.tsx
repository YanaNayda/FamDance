import { TodoScreen } from '../../../components/ui';

export default function Buy() {
  return (
    <TodoScreen
      title="Buy membership"
      figma="S08 Buy membership → S09 Checkout → S10 Payment success"
      todo={[
        'Phase 2: price lists (veteran / new) from plan_types',
        'Second-style discount via quotePlan() in @fam/rules',
        'Trial lesson ₪70 (once per student)',
        'create_payment → Grow payment page for the hall’s business',
        'grow_webhook creates the subscription (idempotent)',
      ]}
    />
  );
}
