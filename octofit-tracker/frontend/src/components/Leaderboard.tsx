import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    getJson<LeaderboardResponse>('/api/leaderboard').then(({ leaderboard: result }) => {
      if (active) setLeaderboard(result);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Please try again.');
    });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals."
      loading={leaderboard === null && error === undefined} error={error}
      empty={leaderboard?.length === 0} emptyMessage="No leaderboard rankings yet.">
      <ol>{leaderboard?.map((entry) => (
        <li key={entry.rank}>{entry.teamName}: {entry.totalPoints} points</li>
      ))}</ol>
    </CapabilityCard>
  );
}
