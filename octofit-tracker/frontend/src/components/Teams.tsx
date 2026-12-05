import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import { ResourceView } from './ResourceView.js';

type Team = { name: string; members?: unknown[] };

export default function Teams() {
  const resource = useApiResource('/api/teams', () => getJson<{ teams: Team[] }>('/api/teams'));
  return (
    <ResourceView
      title="Teams"
      description="Manage teams and members."
      resource={resource}
      isEmpty={(data) => data.teams.length === 0}
      emptyMessage="No teams yet."
      errorMessage="Unable to load teams. Please try again."
    >
      {(data) => (
        <ul className="list-unstyled mb-0">
          {data.teams.map((team) => (
            <li key={team.name}>
              <strong>{team.name}</strong> ({team.members?.length ?? 0} members)
            </li>
          ))}
        </ul>
      )}
    </ResourceView>
  );
}
