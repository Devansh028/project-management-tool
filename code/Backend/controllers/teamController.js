import {
  createTeamService,
  getAllTeamsService,
  getTeamByIdService,
  updateTeamService,
  deleteTeamService,
  inviteMemberService,
  removeMemberService,
  assignLeadService,
} from "../services/teamService.js";

export const createTeam = async (req, res, next) => {
  try {
    const team = await createTeamService(req.body);
    res.status(201).json(team);
  } catch (err) {
    next(err);
  }
};

export const getAllTeams = async (req, res, next) => {
  try {
    const teams = await getAllTeamsService(req.query);
    res.status(200).json(teams);
  } catch (err) {
    next(err);
  }
};

export const getTeamById = async (req, res, next) => {
  try {
    const team = await getTeamByIdService(req.params.id);
    res.status(200).json(team);
  } catch (err) {
    next(err);
  }
};

export const updateTeam = async (req, res, next) => {
  try {
    const team = await updateTeamService(req.params.id, req.body);
    res.status(200).json(team);
  } catch (err) {
    next(err);
  }
};

export const deleteTeam = async (req, res, next) => {
  try {
    await deleteTeamService(req.params.id);
    res.status(200).json({ message: "Team deleted successfully", id: req.params.id });
  } catch (err) {
    next(err);
  }
};

export const inviteMember = async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    const team = await inviteMemberService(req.params.id, userId, role);
    res.status(200).json({ message: "Member invited successfully", team });
  } catch (err) {
    next(err);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const team = await removeMemberService(req.params.id, userId);
    res.status(200).json({ message: "Member removed successfully", team });
  } catch (err) {
    next(err);
  }
};

export const assignLead = async (req, res, next) => {
  try {
    const { leadId } = req.body;
    const team = await assignLeadService(req.params.id, leadId);
    res.status(200).json({ message: "Lead assigned successfully", team });
  } catch (err) {
    next(err);
  }
};
