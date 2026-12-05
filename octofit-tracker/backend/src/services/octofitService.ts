import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

type Body = Record<string, unknown>;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// Each activity type counts toward one workout focus. Unlisted types fall back to the user's goal.
const FOCUS_BY_ACTIVITY: Record<string, string> = {
  run: 'endurance',
  cycle: 'endurance',
  strength: 'strength',
};

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

function asBody(input: unknown): Body {
  return input && typeof input === 'object' && !Array.isArray(input) ? (input as Body) : {};
}

// Converts Mongoose validation and cast failures into deliberate 400 responses.
function rethrowAsClientError(error: unknown): never {
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    throw httpError(400, error.message);
  }
  throw error;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = asBody(input);
  const { userId, teamId, type, minutes } = body;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw httpError(400, 'userId and teamId must be valid IDs');
  }
  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  try {
    // One point per minute of activity.
    const activity = await Activity.create({
      user: userId,
      team: teamId,
      type,
      minutes,
      points: minutes,
      occurredAt: new Date(),
    });
    return activity.toObject();
  } catch (error) {
    rethrowAsClientError(error);
  }
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = asBody(input);
  const { name, mascot, members = [] } = body;
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    throw httpError(400, 'members must be an array of valid user IDs');
  }
  const memberIds = members as string[];
  if (memberIds.length > 0) {
    const found = await User.countDocuments({ _id: { $in: memberIds } });
    if (found !== new Set(memberIds).size) throw httpError(404, 'One or more members were not found');
  }

  try {
    const team = await Team.create({ name, mascot, members: memberIds });
    if (memberIds.length > 0) {
      // A user belongs to one team, so remove them from any earlier team before moving them.
      await Team.updateMany({ _id: { $ne: team._id } }, { $pull: { members: { $in: memberIds } } });
      await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
    }
    return team.toObject();
  } catch (error) {
    rethrowAsClientError(error);
  }
}

export async function getLeaderboard() {
  const rows = await Team.aggregate<{ teamName: string; totalPoints: number }>([
    {
      $lookup: {
        from: Activity.collection.name,
        localField: '_id',
        foreignField: 'team',
        as: 'activities',
      },
    },
    { $project: { _id: 0, teamName: '$name', totalPoints: { $sum: '$activities.points' } } },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);
  return rows.map((row, index) => ({ ...row, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim() })
    .collation({ locale: 'en', strength: 2 })
    .lean();
  if (!user) throw httpError(404, 'User not found');

  const recent = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityFocus = recent ? FOCUS_BY_ACTIVITY[recent.type] : undefined;
  const goal = user.fitnessGoal;

  const workouts = await Workout.find().lean();
  // Activity focus outranks the goal, so it contributes more to the score. Ties keep title order.
  const ranked = workouts
    .map((workout) => {
      const matchesActivity = activityFocus !== undefined && workout.focus === activityFocus;
      const matchesGoal = workout.focus === goal;
      let reason: string;
      if (matchesActivity) {
        reason = `Matches your recent ${recent?.type} activity (${workout.focus} focus)`;
      } else if (matchesGoal) {
        reason = `Matches your ${goal} fitness goal`;
      } else {
        reason = `Adds variety beyond your ${goal} goal`;
      }
      return { workout, score: (matchesActivity ? 2 : 0) + (matchesGoal ? 1 : 0), reason };
    })
    .sort((a, b) => b.score - a.score || (a.workout.title ?? '').localeCompare(b.workout.title ?? ''));

  return ranked.map(({ workout, reason }) => ({ ...workout, reason }));
}

export { User };
