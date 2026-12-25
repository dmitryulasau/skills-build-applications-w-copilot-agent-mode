import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot: string; members: string[] };
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    getJson<TeamResponse>('/api/teams').then(({ teams: result }) => {
      if (active) setTeams(result);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Please try again.');
    });
    return () => { active = false; };
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members."
      loading={teams === null && error === undefined} error={error}
      empty={teams?.length === 0} emptyMessage="No teams yet.">
      <ul>{teams?.map((team) => (
        <li key={team.name}>{team.name} - {team.mascot} ({team.members.length} members)</li>
      ))}</ul>
    </CapabilityCard>
  );
}
