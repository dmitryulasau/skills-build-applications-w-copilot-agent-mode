import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type: string; minutes: number; points: number };
type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    getJson<ActivityResponse>('/api/activities').then(({ activities: result }) => {
      if (active) setActivities(result);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Please try again.');
    });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points."
      loading={activities === null && error === undefined} error={error}
      empty={activities?.length === 0} emptyMessage="No activities yet.">
      <ul>{activities?.map((activity, index) => (
        <li key={`${activity.type}-${index}`}>{activity.type}: {activity.minutes} minutes, {activity.points} points</li>
      ))}</ul>
    </CapabilityCard>
  );
}
