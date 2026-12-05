import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import { ResourceView } from './ResourceView.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const resource = useApiResource('/api/activities', () => getJson<{ activities: Activity[] }>('/api/activities'));
  return (
    <ResourceView
      title="Activities"
      description="Track student activity minutes and points."
      resource={resource}
      isEmpty={(data) => data.activities.length === 0}
      emptyMessage="No activities logged yet."
      errorMessage="Unable to load activities. Please try again."
    >
      {(data) => (
        <ul className="list-unstyled mb-0">
          {data.activities.map((activity, index) => (
            <li key={index}>
              {activity.type}: {activity.minutes} min, {activity.points} pts
            </li>
          ))}
        </ul>
      )}
    </ResourceView>
  );
}
