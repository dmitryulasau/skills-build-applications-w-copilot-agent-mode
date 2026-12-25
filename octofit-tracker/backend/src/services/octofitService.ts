import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

type ServiceError = Error & { status: number };
type InputRecord = Record<string, unknown>;

function serviceError(message: string, status: number): ServiceError {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is InputRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw serviceError(`${field} is required`, 400);
  }
  return value.trim();
}

function objectId(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^[\da-f]{24}$/i.test(value) || !Types.ObjectId.isValid(value)) {
    throw serviceError(`${field} must be a valid ID`, 400);
  }
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw serviceError('Activity details are required', 400);

  const userId = objectId(input.userId, 'userId');
  const teamId = objectId(input.teamId, 'teamId');
  const type = requiredText(input.type, 'type');
  const minutes = input.minutes;
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw serviceError('minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw serviceError('The specified user or team does not exist', 404);

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw serviceError('Team details are required', 400);

  const name = requiredText(input.name, 'name');
  const mascot = requiredText(input.mascot, 'mascot');
  const memberIds = input.members === undefined ? [] : input.members;
  if (!Array.isArray(memberIds)) throw serviceError('members must be an array of user IDs', 400);
  const members = memberIds.map((memberId) => objectId(memberId, 'member ID'));

  if (members.length > 0) {
    const distinctMembers = new Set(members);
    const existingMembers = await User.countDocuments({ _id: { $in: [...distinctMembers] } });
    if (existingMembers !== distinctMembers.size) {
      throw serviceError('Every team member must reference an existing user', 400);
    }
  }

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const teams = await Team.aggregate<{ teamName: string; totalPoints: number }>([
    {
      $lookup: {
        from: Activity.collection.name,
        localField: '_id',
        foreignField: 'team',
        as: 'activities',
      },
    },
    { $set: { totalPoints: { $sum: '$activities.points' } } },
    { $project: { _id: 0, teamName: '$name', totalPoints: { $ifNull: ['$totalPoints', 0] } } },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);
  return teams.map((team, index) => ({ ...team, rank: index + 1 }));
}

function activityFocus(type: string): string {
  switch (type.trim().toLowerCase()) {
    case 'run':
    case 'walk':
    case 'cycle':
      return 'endurance';
    default:
      return type.trim().toLowerCase();
  }
}

export async function suggestWorkouts(userEmail: string) {
  const email = userEmail.trim().toLowerCase();
  if (!email) throw serviceError('A user email is required', 400);

  const user = await User.findOne({ email }).select('_id fitnessGoal').lean();
  if (!user) throw serviceError('No user found for that email', 404);

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).select('type').lean(),
    Workout.find().lean(),
  ]);

  const goal = user.fitnessGoal.trim().toLowerCase();
  const recentFocus = recentActivity ? activityFocus(recentActivity.type) : undefined;
  const goalMatch = workouts.some((workout) => workout.focus.trim().toLowerCase() === goal);
  const recentMatch = recentFocus !== undefined
    && workouts.some((workout) => workout.focus.trim().toLowerCase() === recentFocus);
  const preferredFocus = goalMatch ? goal : recentMatch ? recentFocus : undefined;
  const relevantWorkouts = preferredFocus
    ? workouts.filter((workout) => workout.focus.trim().toLowerCase() === preferredFocus)
    : workouts;

  return relevantWorkouts.map((workout) => {
    const focus = workout.focus.trim().toLowerCase();
    const reason = focus === goal
      ? recentActivity && recentFocus === goal
        ? `Supports your ${goal} goal and recent ${recentActivity.type} activity.`
        : `Supports your ${goal} goal.`
      : recentActivity && focus === recentFocus
        ? `Recommended based on your recent ${recentActivity.type} activity.`
        : `Alternative workout for your ${goal} goal.`;
    return { ...workout, reason };
  });
}
