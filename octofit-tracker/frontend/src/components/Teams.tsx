import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

function loadTeams() {
  return getJson<unknown>('/api/teams');
}

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      loadData={loadTeams}
      dataKey="teams"
      emptyMessage="No teams yet."
      renderItem={(team) => (
        <>{String(team.name)} · {String(team.mascot)} · {Array.isArray(team.members) ? team.members.length : 0} members</>
      )}
    />
  );
}
