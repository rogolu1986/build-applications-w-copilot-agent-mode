import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = _input as Record<string, unknown> | null;
  const userId = typeof input?.userId === 'string' ? input.userId : '';
  const teamId = typeof input?.teamId === 'string' ? input.teamId : '';
  const type = typeof input?.type === 'string' ? input.type.trim() : '';
  const minutes = typeof input?.minutes === 'number' ? input.minutes : Number.NaN;

  if (!userId || !teamId || !type || !Number.isFinite(minutes) || minutes <= 0) {
    throw Object.assign(new Error('Activity requires userId, teamId, type, and positive minutes'), { status: 400 });
  }
  if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(teamId)) {
    throw Object.assign(new Error('Activity references must be valid ObjectIds'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity references an unknown user or team'), { status: 404 });
  }

  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toJSON();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = _input as Record<string, unknown> | null;
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const mascot = typeof input?.mascot === 'string' ? input.mascot.trim() : '';

  if (!name) {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }
  if (!mascot) {
    throw Object.assign(new Error('Team mascot is required'), { status: 400 });
  }

  const members = Array.isArray(input?.members)
    ? input.members.filter((member): member is string =>
        typeof member === 'string' && mongoose.Types.ObjectId.isValid(member),
      )
    : [];

  const memberIds = members.map((member) => new mongoose.Types.ObjectId(member));
  if (memberIds.length > 0) {
    const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
    if (existingMembers.length !== memberIds.length) {
      throw Object.assign(new Error('Team references an unknown member'), { status: 400 });
    }
  }

  const team = await Team.create({ name, mascot, members: memberIds });
  return team.toJSON();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  if (totals.length === 0) return [];

  const teamIds = totals.map(({ _id }) => _id);
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map(({ _id, totalPoints }) => ({
      teamName: teamNames.get(_id.toString()) ?? '',
      totalPoints,
    }))
    .filter(({ teamName }) => teamName)
    .sort((left, right) =>
      right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName),
    )
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const activityFocus = recentActivity?.type === 'strength'
    ? 'strength'
    : recentActivity?.type === 'run' || recentActivity?.type === 'cycle'
      ? 'endurance'
      : '';
  const focus = activityFocus || user.fitnessGoal;

  const workouts = await Workout.find({ focus }).lean();
  if (workouts.length === 0) {
    return [];
  }

  return workouts.map((workout) => ({
    ...workout,
    reason: recentActivity
      ? `Matches your recent ${recentActivity.type} activity and ${focus} goal`
      : `Matches your ${focus} fitness goal`,
  }));
}

export { User };
