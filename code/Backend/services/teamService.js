import Team from "../models/Team.js";
import User from "../models/User.js";

export const createTeamService = async (teamData) => {
  const team = await Team.create(teamData);
  return team;
};

export const getAllTeamsService = async (query = {}) => {
  const filter = {};
  if (query.workspaceId) filter.workspaceId = query.workspaceId;
  if (query.leadId) filter.leadId = query.leadId;
  if (query.userId) filter["members.userId"] = query.userId;

  const teams = await Team.find(filter)
    .populate("leadId", "name email avatar")
    .populate("members.userId", "name email avatar")
    .sort({ createdAt: -1 });
  return teams;
};

export const getTeamByIdService = async (id) => {
  const team = await Team.findById(id)
    .populate("leadId", "name email avatar")
    .populate("members.userId", "name email avatar")
    .populate("projects", "title status progress");
  if (!team) throw new Error("Team not found");
  return team;
};

export const updateTeamService = async (id, updateData) => {
  const team = await Team.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  if (!team) throw new Error("Team not found");
  return team;
};

export const deleteTeamService = async (id) => {
  const team = await Team.findByIdAndDelete(id);
  if (!team) throw new Error("Team not found");
  return team;
};

export const inviteMemberService = async (teamId, userId, role = "Member") => {
  const team = await Team.findById(teamId);
  if (!team) throw new Error("Team not found");

  const exists = team.members.some((m) => m.userId.toString() === userId.toString());
  if (exists) throw new Error("User is already a member of this team");

  team.members.push({ userId, role, joinedAt: new Date() });
  await team.save();
  return await getTeamByIdService(teamId);
};

export const removeMemberService = async (teamId, userId) => {
  const team = await Team.findById(teamId);
  if (!team) throw new Error("Team not found");

  team.members = team.members.filter((m) => m.userId.toString() !== userId.toString());
  await team.save();
  return await getTeamByIdService(teamId);
};

export const assignLeadService = async (teamId, leadId) => {
  const team = await Team.findByIdAndUpdate(teamId, { leadId }, { new: true });
  if (!team) throw new Error("Team not found");
  return await getTeamByIdService(teamId);
};
