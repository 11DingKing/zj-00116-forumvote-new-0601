import {
  forumApi,
  registrationApi,
  ratingApi,
  questionApi,
  statsApi,
} from "../services/api";

export const loadForumListData = async () => {
  const [forumRes, regRes] = await Promise.all([
    forumApi.getAll(),
    registrationApi.getMy(),
  ]);
  const forums = forumRes.data;
  const myRegistrations = regRes.data.filter(
    (r) => r.status === "registered" || r.status === "waiting",
  );
  return { forums, myRegistrations };
};

export const loadMyAgendaData = async () => {
  const [regRes, forumRes, ratingRes, questionRes] = await Promise.all([
    registrationApi.getMy(),
    forumApi.getAll(),
    ratingApi.getMy(),
    questionApi.getMy(),
  ]);
  return {
    registrations: Array.isArray(regRes.data) ? regRes.data : [],
    forums: Array.isArray(forumRes.data) ? forumRes.data : [],
    myRatings: Array.isArray(ratingRes.data) ? ratingRes.data : [],
    myQuestions: Array.isArray(questionRes.data) ? questionRes.data : [],
  };
};

export const loadStatsData = async () => {
  const [statsRes, hotRes] = await Promise.all([
    statsApi.get(),
    ratingApi.getHot(),
  ]);
  const stats = statsRes.data;
  const hotReports = hotRes.data;
  const hotByQuestions = [...(stats.forumStats || [])]
    .sort((a, b) => (b.question_count || 0) - (a.question_count || 0))
    .map((f) => ({
      ...f,
      avg_score: f.avg_score,
      rating_count: f.rating_count,
      question_count: f.question_count,
      attendance: f.registered_count,
    }));
  return { stats, hotReports, hotByQuestions };
};

export const getMyRatingForForum = (forumId, myRatings) => {
  if (!Array.isArray(myRatings)) return null;
  return myRatings.find((r) => r.forum_id === forumId);
};

export const getMyQuestionsForForum = (forumId, myQuestions) => {
  if (!Array.isArray(myQuestions)) return [];
  return myQuestions.filter((q) => q.forum_id === forumId);
};

export const getForumById = (forumId, forums) => {
  if (!Array.isArray(forums)) return null;
  return forums.find((f) => f.id === forumId);
};

export const getActiveRegistrations = (registrations) => {
  return Array.isArray(registrations)
    ? registrations.filter(
        (r) => r.status === "registered" || r.status === "waiting",
      )
    : [];
};

export const getWaitingPosition = (reg, registrations) => {
  if (reg.status !== "waiting") return null;
  const waitingList = registrations
    .filter((r) => r.forum_id === reg.forum_id && r.status === "waiting")
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  return waitingList.findIndex((r) => r.id === reg.id) + 1;
};

export const checkPromotedFromWaiting = (newRegs, oldRegs, forums) => {
  const oldWaiting = oldRegs
    .filter((r) => r.status === "waiting")
    .map((r) => r.forum_id);
  const newRegistered = newRegs.filter((r) => r.status === "registered");

  for (const reg of newRegistered) {
    if (oldWaiting.includes(reg.forum_id)) {
      const forum = forums.find((f) => f.id === reg.forum_id);
      return forum ? forum.title : "某场论坛";
    }
  }
  return null;
};
