import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

function loadWorkoutSuggestions() {
  return getJson<unknown>(`/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`);
}

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loadData={loadWorkoutSuggestions}
      dataKey="suggestions"
      emptyMessage="No workout suggestions available."
      renderItem={(workout) => (
        <>{String(workout.title)} · {String(workout.reason ?? workout.focus ?? '')}</>
      )}
    />
  );
}
