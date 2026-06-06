import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export const authApi = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  getMe: () => api.get("/auth/me"),
};

export const forumApi = {
  getAll: (type) => api.get("/forums", { params: { type } }),
  get: (id) => api.get(`/forums/${id}`),
  create: (data) => api.post("/forums", data),
  update: (id, data) => api.put(`/forums/${id}`, data),
  delete: (id) => api.delete(`/forums/${id}`),
  addSpeaker: (forumId, data) => api.post(`/forums/${forumId}/speakers`, data),
  deleteSpeaker: (id) => api.delete(`/forums/speakers/${id}`),
};

export const registrationApi = {
  getMy: () => api.get("/registrations/my"),
  register: (forumIds) => api.post("/registrations", { forum_ids: forumIds }),
  cancel: (id) => api.delete(`/registrations/${id}`),
  cancelWaiting: (id) => api.delete(`/registrations/waiting/${id}`),
  getByForum: (forumId, params) =>
    api.get(`/registrations/forum/${forumId}`, { params }),
  checkin: (id) => api.post(`/registrations/checkin/${id}`),
};

export const ratingApi = {
  submit: (data) => api.post("/ratings", data),
  getMy: () => api.get("/ratings/mine"),
  getMyByForum: (forumId) => api.get(`/ratings/mine/forum/${forumId}`),
  getByForum: (forumId) => api.get(`/ratings/forum/${forumId}`),
  getForumSummary: (forumId) => api.get(`/ratings/forum/${forumId}/summary`),
  getHot: (limit) => api.get("/ratings/hot", { params: { limit } }),
};

export const questionApi = {
  submit: (data) => api.post("/questions", data),
  getMy: () => api.get("/questions/my"),
  getByForum: (forumId) => api.get(`/questions/forum/${forumId}`),
  getForumSummary: (forumId) => api.get(`/questions/forum/${forumId}/summary`),
  answer: (questionId, answer) =>
    api.put(`/questions/${questionId}/answer`, { answer }),
  markAnswered: (questionId) =>
    api.put(`/questions/${questionId}/mark-answered`),
};

export const statsApi = {
  get: () => api.get("/stats"),
};

export default api;
