// Assistant page for admins and drivers.
// An admin can ask about every shipment. A driver is only told about their own.
import { useAuth } from '../AuthContext.jsx';
import AssistantChat from '../components/AssistantChat.jsx';

const ADMIN_EXAMPLES = [
  'Give me a summary',
  'Which shipments are delayed?',
  'Which shipments have no driver?',
  'Which driver has the most active deliveries?',
  'What is out for delivery?',
  'Where is SHP-GNR7F3UB?',
];

const DRIVER_EXAMPLES = [
  'Give me a summary',
  'What is out for delivery?',
  'Which shipments are delayed?',
  'What was delivered this week?',
  'Which shipments are dispatched?',
];

export default function AssistantPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';

  return (
    <section className="card card-medium">
      <h1>Assistant</h1>
      <p className="muted">
        {isAdmin
          ? 'Ask about shipments, drivers and delays in plain English.'
          : 'Ask about the shipments assigned to you in plain English.'}
      </p>
      <AssistantChat askPath="/ai/ask" examples={isAdmin ? ADMIN_EXAMPLES : DRIVER_EXAMPLES} />
    </section>
  );
}
