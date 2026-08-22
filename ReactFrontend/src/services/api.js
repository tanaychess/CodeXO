import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED") {
      console.error("Request timed out. The server took too long to respond.");
    }
    
    if (error.response && error.response.status === 401) {
      console.error("🚨 401 Unauthorized triggered by:", error.config?.url);
      
      localStorage.removeItem("user");
      
      if (window.location.pathname !== "/login") {
        setTimeout(() => {
          window.location.href = "/login";
        }, 1500); 
      }
    }
    return Promise.reject(error);
  }
);

// Auth Endpoints
export const loginUser = (credentials) => API.post("/auth/login", credentials);
export const registerUser = (userData) => API.post("/auth/register", userData);
export const googleLoginUser = (idToken) => API.post("/auth/google", { idToken });
export const forgotPassword = (email) => API.post("/auth/forgot-password", { email });
export const resetPassword = (payload) => API.post("/auth/reset-password", payload);
export const logoutUser = () => API.post("/auth/logout");

// Profile & Verification Endpoints
export const uploadProfilePic = (formData) =>
  API.post("/users/profile-pic", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateProfile = (userId, userData) =>
  API.put(`/users/${userId}`, userData);

// Public Endpoints
export const fetchLandingStats = async () => {
  const response = await API.get("/public/stats");
  return response.data;
};
export const fetchPublicProblems = async () => {
  const response = await API.get("/public/problems");
  return response.data;
};
export const fetchPublicLeaderboard = async () => {
  const response = await API.get("/public/leaderboard");
  return response.data;
};

// Admin Endpoints
export const changeUserRole = (id, role) =>
  API.put(`/admin/users/${id}/role?role=${role}`);
export const fetchPendingHostRequests = () =>
  API.get("/admin/host-requests");
export const verifyHostAccount = (id, approve) =>
  API.post(`/admin/users/${id}/verify-host?approve=${approve}`);

// Certificate Endpoints
export const fetchMyCertificates = () => API.get("/certificates/my");
export const claimCertificate = (milestone) =>
  API.post(`/certificates/claim/${milestone}`);
export const fetchAllCertificatesAdmin = () =>
  API.get("/certificates/admin/all");
export const verifyCertificate = (hash) =>
  API.get(`/certificates/public/verify/${hash}`);

// Chatbot Endpoints
export const askChatBot = (question) =>
  API.post("/chat/ask", { question }, { timeout: 35000 });
export const fetchChatHealth = () =>
  API.get("/chat/health");

// Course & MCQ Endpoints
export const fetchActiveCourses = () => API.get("/courses");
export const fetchCourseById = (id) => API.get(`/courses/${id}`);
export const fetchAdminCourseAttempts = () => API.get("/courses/admin/attempts");
export const submitCourseQuiz = (courseId, userAnswersMap) => 
  API.post(`/courses/${courseId}/submit`, userAnswersMap);

export const resolveAssetUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path; 

  const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";
  const serverOrigin = apiBase.replace(/\/api\/?$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  
  return `${serverOrigin}${normalizedPath}`;
};

export default API;
