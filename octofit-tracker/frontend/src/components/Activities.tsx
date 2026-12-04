import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

function loadActivities() {
  return getJson<unknown>('/api/activities');
}

export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      loadData={loadActivities}
      dataKey="activities"
      emptyMessage="No activities yet."
      renderItem={(activity) => (
        <>{String(activity.type)} · {String(activity.minutes)} minutes · {String(activity.points)} points</>
      )}
    />
  );
}
