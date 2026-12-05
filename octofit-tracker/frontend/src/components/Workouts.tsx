import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';
import { ResourceView } from './ResourceView.js';

// The workouts page shows suggestions for one demo learner until authentication exists (out of scope).
const demoUserEmail = 'mona@example.com';
const suggestionsPath = `/api/workouts/suggestions/${encodeURIComponent(demoUserEmail)}`;

type Suggestion = { title: string; reason: string };

export default function Workouts() {
  const resource = useApiResource(suggestionsPath, () => getJson<{ suggestions: Suggestion[] }>(suggestionsPath));
  return (
    <ResourceView
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      resource={resource}
      isEmpty={(data) => data.suggestions.length === 0}
      emptyMessage="No workout suggestions yet."
      errorMessage="Unable to load workout suggestions. Please try again."
    >
      {(data) => (
        <ul className="list-unstyled mb-0">
          {data.suggestions.map((suggestion) => (
            <li key={suggestion.title}>
              <strong>{suggestion.title}</strong>: {suggestion.reason}
            </li>
          ))}
        </ul>
      )}
    </ResourceView>
  );
}
