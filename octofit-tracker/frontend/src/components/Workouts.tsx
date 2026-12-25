import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; focus: string; minutes: number; difficulty: string; reason?: string };
type WorkoutResponse = { suggestions: Workout[] };
const userEmail = 'mona@example.com';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    getJson<WorkoutResponse>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`).then(({ suggestions: result }) => {
      if (active) setSuggestions(result);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Please try again.');
    });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns."
      loading={suggestions === null && error === undefined} error={error}
      empty={suggestions?.length === 0} emptyMessage="No workout suggestions yet.">
      <ul>{suggestions?.map((workout) => (
        <li key={workout.title}>
          <strong>{workout.title}</strong>: {workout.focus}, {workout.minutes} minutes, {workout.difficulty}
          {workout.reason && <p>{workout.reason}</p>}
        </li>
      ))}</ul>
    </CapabilityCard>
  );
}
