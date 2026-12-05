import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import { ResourceView } from './ResourceView.js';

type Row = { rank: number; teamName: string; totalPoints: number };

export default function Leaderboard() {
  const resource = useApiResource('/api/leaderboard', () => getJson<{ leaderboard: Row[] }>('/api/leaderboard'));
  return (
    <ResourceView
      title="Leaderboard"
      description="Compare team point totals."
      resource={resource}
      isEmpty={(data) => data.leaderboard.length === 0}
      emptyMessage="No leaderboard entries yet."
      errorMessage="Unable to load the leaderboard. Please try again."
    >
      {(data) => (
        <ol className="mb-0">
          {data.leaderboard.map((row) => (
            <li key={row.teamName}>
              {row.teamName}: {row.totalPoints} points
            </li>
          ))}
        </ol>
      )}
    </ResourceView>
  );
}
