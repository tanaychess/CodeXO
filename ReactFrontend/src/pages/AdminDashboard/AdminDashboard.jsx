import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../services/api";
import "./AdminDashboard.css";
import "../Dashboard/Dashboard.css";
import Toast from "../../components/Toast/Toast";
import { useAuth } from "../../context/AuthContext";
import {
    Edit3, Trash2, UserX, BarChart3, PlusCircle, FolderCode, Users, LogOut,
    Award, Clock, CheckCircle2, ShieldAlert, Medal, X, Search, Cpu, Inbox,
    User, Database, Trophy, Download, Filter, ArrowUp, ArrowDown, ArrowUpDown,
    Copy, Check, Code2, FileCode2, Coffee, Braces, Calendar, ExternalLink,
    RefreshCw, HardDrive, BookOpen, Globe, Plus, Lock, Building2,
    Flame, ChevronLeft, ChevronRight, CheckSquare, Square, FolderPlus, Eye, Play,
    FileText, Printer, GraduationCap, Github, Linkedin, Mail, Send, ClipboardList,
    IdCard, LifeBuoy, MessageSquare, AlertCircle, HelpCircle, Tag, Sliders, Gauge, ShieldCheck, ShieldBan, Book, ChevronDown, MapPin, XCircle, Briefcase
} from "lucide-react";

import ChatBot from "../../components/ChatBot/ChatBot";
import { useCountUp } from "../../hooks/useCountUp";
import { CODE_TABS, DEFAULT_CUSTOM_PROBLEM } from "../../utils/constants";
import { downloadCSV } from "../../utils/csvExporter";
import { extractArray, parseOrganizationDetails, getProfileImageSrc } from "../../utils/formatters";

const PieChartIcon = ({ size, className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path><path d="M22 12A10 10 0 0 0 12 2v10z"></path></svg>
);


function AdminDashboard() {
    const { logout, user } = useAuth();
    const navigate = useNavigate();

    const [problems, setProblems] = useState([]);
    const [users, setUsers] = useState([]);
    const [hostRequests, setHostRequests] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [leaderboardSort, setLeaderboardSort] = useState("SOLVED");
    const [leaderboardLangFilter, setLeaderboardLangFilter] = useState("ALL");
    
    const [activeTab, setActiveTab] = useState("metrics");
    const [userRoleFilter, setUserRoleFilter] = useState("ALL"); 
    const [certSubTab, setCertSubTab] = useState("COURSES"); 
    const [courseAttempts, setCourseAttempts] = useState([]);
    const [attemptSearch, setAttemptSearch] = useState("");
    const [attemptCourseFilter, setAttemptCourseFilter] = useState("ALL");
    const [attemptStatusFilter, setAttemptStatusFilter] = useState("ALL");
    const [attemptSortKey, setAttemptSortKey] = useState("attemptedAt");
    const [attemptSortDir, setAttemptSortDir] = useState("desc");

    const [selectedHostInspectModal, setSelectedHostInspectModal] = useState(null);
    const [hostReqSearch, setHostReqSearch] = useState("");
    const [hostReqFilter, setHostReqFilter] = useState("ALL"); 

    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);

    const [certificates, setCertificates] = useState([]);
    const [courses, setCourses] = useState([]);
    const [certSearch, setCertSearch] = useState("");
    const [certSortKey, setCertSortKey] = useState("issuedAt");
    const [certSortDir, setCertSortDir] = useState("desc");
    const [selectedCertModal, setSelectedCertModal] = useState(null);
    const [showIssueCertModal, setShowIssueCertModal] = useState(false);
    const [issueCertForm, setIssueCertForm] = useState({ username: "", title: "", description: "", milestoneType: "MANUAL_AWARD" });
    const [issuingCert, setIssuingCert] = useState(false);
    
    const [courseForm, setCourseForm] = useState({
        title: "", description: "", skill: "JAVA", isActive: true,
        questions: [{ questionText: "", options: ["", "", "", ""], correctOptionIndex: 0 }]
    });
    const [creatingCourse, setCreatingCourse] = useState(false);
    const [editingCourseId, setEditingCourseId] = useState(null);
    const [isDeleteCourseModalOpen, setIsDeleteCourseModalOpen] = useState(false);
    const [courseToDelete, setCourseToDelete] = useState(null);

    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState({
        id: "", name: "", username: "", email: "", phone: "", gender: "", birthDate: "",
        bio: "", githubUrl: "", linkedinUrl: "", portfolioUrl: "", preferredLanguage: "JAVA",
        location: "", institution: "", degree: "", graduationYear: "", skills: "",
        role: "USER", organizationDetails: "", isHostVerified: false, profilePic: null
    });

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [isDeleteProblemModalOpen, setIsDeleteProblemModalOpen] = useState(false);
    const [problemToDelete, setProblemToDelete] = useState(null);
    const [isBulkDeleteProblemModalOpen, setIsBulkDeleteProblemModalOpen] = useState(false);
    const [isBulkDeleteUserModalOpen, setIsBulkDeleteUserModalOpen] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);

    const [selectedProblemIds, setSelectedProblemIds] = useState(new Set());
    const [selectedUserIds, setSelectedUserIds] = useState(new Set());

    const [problemSearch, setProblemSearch] = useState("");
    const [userSearch, setUserSearch] = useState("");
    const [difficultyFilter, setDifficultyFilter] = useState("ALL");

    const [problemSortKey, setProblemSortKey] = useState(null);
    const [problemSortDir, setProblemSortDir] = useState("asc");
    const [userSortKey, setUserSortKey] = useState(null);
    const [userSortDir, setUserSortDir] = useState("asc");
    const [copiedId, setCopiedId] = useState(null);

    const [activeCodeTab, setActiveCodeTab] = useState("starterCodeJava");

    const [formData, setFormData] = useState({
        title: "", description: "", difficulty: "EASY", topic: "Algorithms", acceptanceRate: 0.0,
        starterCodeJava: `public class Solution {\n    public static void main(String[] args) {\n        \n    }\n}`,
        starterCodeCpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}`,
        starterCodePython: `def main():\n    pass\n\nif __name__ == "__main__":\n    main()`,
        starterCodeJavaScript: `function main() {\n    \n}\n\nmain();`,
        constraints: "", inputFormat: "", outputFormat: "", sampleInput: "", sampleOutput: "",
        timeLimit: 2.0, memoryLimit: 256.0, editorial: "", hint: ""
    });

    const [targetProblemId, setTargetProblemId] = useState("");
    const [testCaseData, setTestCaseData] = useState({
        input: "", expectedOutput: "", hidden: false, timeLimit: 2000
    });
    const [sessionTestCases, setSessionTestCases] = useState([]);

    const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

    const [contests, setContests] = useState([]);
    const [contestSearch, setContestSearch] = useState("");
    const [contestFilter, setContestFilter] = useState("ALL");
    const [showCreateContestModal, setShowCreateContestModal] = useState(false);
    const [editingContestId, setEditingContestId] = useState(null);
    const [wizardStep, setWizardStep] = useState(1);
    const [isDeleteContestModalOpen, setIsDeleteContestModalOpen] = useState(false);
    const [contestToDelete, setContestToDelete] = useState(null);
    const [problemMode, setProblemMode] = useState("LIBRARY");

    const [inspectedContest, setInspectedContest] = useState(null);
    const [contestLeaderboard, setContestLeaderboard] = useState([]);
    const [contestLbSearch, setContestLbSearch] = useState("");
    const [contestLbSort, setContestLbSort] = useState("SCORE");
    const [contestLbStatusFilter, setContestLbStatusFilter] = useState("ALL");
    const [sendingInvites, setSendingInvites] = useState(false);

    const [emailDraft, setEmailDraft] = useState("");
    const [emailDraftError, setEmailDraftError] = useState("");

    const [contestForm, setContestForm] = useState({
        title: "", description: "", startTime: "", endTime: "", durationMinutes: 60, isPrivate: false,
        allowedLanguages: ["JAVA", "PYTHON", "CPP", "JAVASCRIPT"],
        selectedProblemIds: [], customProblems: [], invitedEmailsList: []
    });

    const [newCustomProblem, setNewCustomProblem] = useState(DEFAULT_CUSTOM_PROBLEM);
    const [activeCustomCodeTab, setActiveCustomCodeTab] = useState("starterCodeJava");

    const [tickets, setTickets] = useState([]);
    const [ticketSearch, setTicketSearch] = useState("");
    const [ticketFilter, setTicketFilter] = useState("ALL");
    
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [adminReplyText, setAdminReplyText] = useState("");
    const [editTicketStatus, setEditTicketStatus] = useState("OPEN");
    const [updatingTicket, setUpdatingTicket] = useState(false);

    const [isDeleteTicketModalOpen, setIsDeleteTicketModalOpen] = useState(false);
    const [ticketToDelete, setTicketToDelete] = useState(null);
    const [selectedTicketIds, setSelectedTicketIds] = useState(new Set());
    const [isBulkDeleteTicketModalOpen, setIsBulkDeleteTicketModalOpen] = useState(false);

    const getActiveUserId = () => {
        let id = user?.id || user?.userId || user?.nodeId;
        if (!id) {
            try {
                const localUser = JSON.parse(localStorage.getItem("user") || "{}");
                id = localUser?.id || localUser?.userId;
            } catch (e) {
            }
        }
        return id || null;
    };

    const getProfileImageSrc = (pic) => {
        if (!pic) return null;
        if (pic.startsWith("http")) return pic;
        return `http://localhost:8080${pic}`;
    };

    useEffect(() => {
        fetchTabSpecificData();
    }, [activeTab, leaderboardSort, userRoleFilter, certSubTab]);

    useEffect(() => {
        setSelectedProblemIds(new Set());
        setSelectedUserIds(new Set());
        setSelectedTicketIds(new Set());
        setProblemSearch("");
        setUserSearch("");
        setCertSearch("");
        setContestSearch("");
        setTicketSearch("");
        setDifficultyFilter("ALL");
        setTicketFilter("ALL");
    }, [activeTab]);

    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key !== "Escape") return;
            setIsUserModalOpen(false);
            setIsDeleteModalOpen(false);
            setIsDeleteProblemModalOpen(false);
            setIsBulkDeleteProblemModalOpen(false);
            setIsBulkDeleteUserModalOpen(false);
            setIsBulkDeleteTicketModalOpen(false);
            setSelectedCertModal(null);
            setShowCreateContestModal(false);
            setIsDeleteContestModalOpen(false);
            setInspectedContest(null);
            setSelectedTicket(null);
            setIsDeleteTicketModalOpen(false);
        };
        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, []);

   const fetchTabSpecificData = async () => {
    setLoading(true);

    try {
        if (activeTab === "metrics" || activeTab === "reports") {
            const leadRes = await API.get(
                `/leaderboard?sortBy=${leaderboardSort}`
            );

            setLeaderboard(extractArray(leadRes.data));

            // Fetch each dataset independently.
            // If one request fails, keep the existing state for that dataset.
            try {
                const usersRes = await API.get("/admin/users");
                setUsers(extractArray(usersRes.data));
            } catch (err) {
                console.error("Failed to fetch users:", err);
            }

            try {
                const problemsRes = await API.get("/admin/problems");
                setProblems(extractArray(problemsRes.data));
            } catch (err) {
                console.error("Failed to fetch problems:", err);
            }

            try {
                const contestsRes = await API.get("/contests");
                setContests(extractArray(contestsRes.data));
            } catch (err) {
                console.error("Failed to fetch contests:", err);
            }

            try {
                const certsRes = await API.get("/certificates/admin/all");
                setCertificates(extractArray(certsRes.data));
            } catch (err) {
                console.error("Failed to fetch certificates:", err);
            }

            try {
                const supportRes = await API.get("/support/admin/all");
                setTickets(extractArray(supportRes.data));
            } catch (err) {
                console.error("Failed to fetch support tickets:", err);
            }

            try {
                const hostReqRes = await API.get("/admin/host-requests");
                setHostRequests(extractArray(hostReqRes.data));
            } catch (err) {
                console.error("Failed to fetch host requests:", err);
            }

        } else if (
            activeTab === "manage" ||
            activeTab === "testcases" ||
            activeTab === "contests" ||
            activeTab === "create"
        ) {
            try {
                // Primary endpoint
                const adminProbRes = await API.get("/admin/problems");

                const fetchedProblems = extractArray(adminProbRes.data);

                setProblems(fetchedProblems);

            } catch (e) {
                console.error("Admin problems endpoint failed:", e);

                // Fallback endpoint
                try {
                    const uid = getActiveUserId();

                    if (uid) {
                        const probRes = await API.get(
                            `/problems/dashboard?userId=${uid}`
                        );

                        const fallbackProblems = extractArray(probRes.data);

                        setProblems(fallbackProblems);
                    }
                } catch (err) {
                    console.error(
                        "All problem endpoints failed:",
                        err
                    );

                    // IMPORTANT:
                    // Do NOT call setProblems([]) here.
                    // Keep the existing problems state.
                }
            }

            if (activeTab === "contests") {
                fetchAdminContests();
            }

        } else if (activeTab === "users") {
            try {
                const userRes = await API.get("/admin/users");
                setUsers(extractArray(userRes.data));
            } catch (err) {
                console.error("Failed to fetch users:", err);
            }

        } else if (activeTab === "host-requests") {
            try {
                const reqRes = await API.get("/admin/host-requests");
                setHostRequests(extractArray(reqRes.data));
            } catch (err) {
                console.warn(
                    "Could not fetch host requests:",
                    err
                );
            }

        } else if (activeTab === "certificates") {
            try {
                const certRes = await API.get(
                    "/certificates/admin/all"
                );
                setCertificates(extractArray(certRes.data));
            } catch (err) {
                console.error("Failed to fetch certificates:", err);
            }

            try {
                const courseRes = await API.get("/courses");
                setCourses(extractArray(courseRes.data));
            } catch (err) {
                console.error("Failed to fetch courses:", err);
            }

            try {
                const attemptsRes = await API.get(
                    "/courses/admin/attempts"
                );
                setCourseAttempts(
                    extractArray(attemptsRes.data)
                );
            } catch (err) {
                console.error(
                    "Failed to fetch course attempts:",
                    err
                );
            }

        } else if (activeTab === "support") {
            try {
                const tktRes = await API.get(
                    "/support/admin/all"
                );

                setTickets(extractArray(tktRes.data));

            } catch (err) {
                console.error(
                    "Failed to fetch support tickets:",
                    err
                );

                setStatusMsg({
                    type: "error",
                    text: "Failed to fetch support tickets. Ensure backend routes are accessible."
                });
            }
        }

    } catch (error) {
        console.error(
            "Error syncing administrative dataset:",
            error
        );
    } finally {
        setLoading(false);
    }
};

    const fetchAdminContests = async () => {
        try {
            const res = await API.get("/contests");
            setContests(extractArray(res.data));
        } catch (err) {
            setContests([]);
        }
    };

    const aggregatedMetrics = useMemo(() => {
        const totalProblems = problems.length;
        const totalUsers = users.length;
        const totalAssessments = contests.length;
        const totalTickets = tickets.length;

        const easyCount = problems.filter(p => (p.difficulty || "EASY").toUpperCase() === "EASY").length;
        const mediumCount = problems.filter(p => (p.difficulty || "").toUpperCase() === "MEDIUM").length;
        const hardCount = problems.filter(p => (p.difficulty || "").toUpperCase() === "HARD").length;

        const openTickets = tickets.filter(t => t.status === "OPEN" || t.status === "IN_PROGRESS").length;
        const resolvedTickets = tickets.filter(t => t.status === "RESOLVED" || t.status === "CLOSED").length;

        const liveContests = contests.filter(c => {
            const now = new Date();
            return new Date(c.startTime) <= now && new Date(c.endTime) >= now;
        }).length;
        const upcomingContests = contests.filter(c => new Date(c.startTime) > new Date()).length;
        const endedContests = contests.filter(c => new Date(c.endTime) < new Date()).length;

        const langCounts = leaderboard.reduce((acc, row) => {
            const lang = (row.mostUsedLanguage || "OTHER").toUpperCase();
            acc[lang] = (acc[lang] || 0) + 1;
            return acc;
        }, {});

        return {
            totalProblems, totalUsers, totalAssessments, totalTickets,
            easyCount, mediumCount, hardCount,
            openTickets, resolvedTickets,
            liveContests, upcomingContests, endedContests,
            langCounts
        };
    }, [problems, users, contests, tickets, leaderboard]);

    const totalDifficultyCount = aggregatedMetrics.easyCount + aggregatedMetrics.mediumCount + aggregatedMetrics.hardCount;
    const easyPct = totalDifficultyCount ? (aggregatedMetrics.easyCount / totalDifficultyCount) * 100 : 0;
    const mediumPct = totalDifficultyCount ? (aggregatedMetrics.mediumCount / totalDifficultyCount) * 100 : 0;
    const hardPct = totalDifficultyCount ? (aggregatedMetrics.hardCount / totalDifficultyCount) * 100 : 0;

    const languageChartData = useMemo(() => {
        const totalRows = Object.values(aggregatedMetrics.langCounts).reduce((a, b) => a + b, 0) || 1;
        return Object.entries(aggregatedMetrics.langCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([lang, count]) => ({
                lang, count, pct: Math.round((count / totalRows) * 100)
            }));
    }, [aggregatedMetrics.langCounts]);

    const reportCalculations = useMemo(() => {
        const totalUsers = users.length || 1;
        const totalProblems = problems.length || 1;
        const totalTickets = tickets.length || 1;
        const totalContests = contests.length || 1;
        const totalCerts = certificates.length || 1;

        const verifiedHostsCount = users.filter(u => u.isHostVerified || u.hostVerified).length;
        const adminsCount = users.filter(u => u.role === "ADMIN").length;
        const stdDevsCount = users.filter(u => u.role !== "ADMIN" && !(u.isHostVerified || u.hostVerified)).length;
        const pendingHostReqs = hostRequests.filter(r => !(r.isHostVerified || r.hostVerified)).length;

        const easy = aggregatedMetrics.easyCount;
        const med = aggregatedMetrics.mediumCount;
        const hard = aggregatedMetrics.hardCount;
        const easyPct = Math.round((easy / totalProblems) * 100);
        const medPct = Math.round((med / totalProblems) * 100);
        const hardPct = Math.round((hard / totalProblems) * 100);

        const resolved = aggregatedMetrics.resolvedTickets;
        const open = aggregatedMetrics.openTickets;
        const slaPct = totalTickets > 0 ? Math.round((resolved / totalTickets) * 100) : 100;

        const privateContests = contests.filter(c => c.isPrivate).length;
        const publicContests = contests.filter(c => !c.isPrivate).length;
        const totalCandidatesEnrolled = contests.reduce((sum, c) => sum + (c.totalParticipants || 0), 0);

        const langTotals = { JAVA: 0, CPP: 0, PYTHON: 0, JAVASCRIPT: 0 };
        problems.forEach(p => {
            if (p.allowedLanguages && Array.isArray(p.allowedLanguages)) {
                p.allowedLanguages.forEach(l => {
                    const u = (l || "").toUpperCase();
                    if (langTotals[u] !== undefined) langTotals[u] += 1;
                });
            } else {
                langTotals.JAVA += 1;
                langTotals.CPP += 1;
                langTotals.PYTHON += 1;
                langTotals.JAVASCRIPT += 1;
            }
        });
        const sumLang = (langTotals.JAVA + langTotals.CPP + langTotals.PYTHON + langTotals.JAVASCRIPT) || 1;
        const javaPct = Math.round((langTotals.JAVA / sumLang) * 100);
        const cppPct = Math.round((langTotals.CPP / sumLang) * 100);
        const pythonPct = Math.round((langTotals.PYTHON / sumLang) * 100);
        const jsPct = Math.round((langTotals.JAVASCRIPT / sumLang) * 100);

        const top5Performers = [...leaderboard]
            .sort((a, b) => (b.score || b.problemsSolved || 0) - (a.score || a.problemsSolved || 0))
            .slice(0, 5);

        return {
            totalUsers, totalProblems, totalTickets, totalContests, totalCerts,
            verifiedHostsCount, adminsCount, stdDevsCount, pendingHostReqs,
            easy, med, hard, easyPct, medPct, hardPct,
            resolved, open, slaPct,
            privateContests, publicContests, totalCandidatesEnrolled,
            langTotals, javaPct, cppPct, pythonPct, jsPct,
            top5Performers
        };
    }, [users, problems, tickets, contests, certificates, hostRequests, leaderboard, aggregatedMetrics]);

    const handleInspectContest = async (contest) => {
        setInspectedContest(contest);
        setContestLbSearch("");
        try {
            const detailRes = await API.get(`/contests/${contest.id}`);
            setInspectedContest(detailRes.data);

            try {
                const lbRes = await API.get(`/contests/${contest.id}/leaderboard`);
                setContestLeaderboard(extractArray(lbRes.data));
            } catch {
                setContestLeaderboard([]);
            }
        } catch (err) {
            console.error("Failed to fetch assessment detail:", err);
        }
    };

    const handleSendInvites = async (contestId) => {
        if (!contestId) return;
        setSendingInvites(true);
        try {
            const res = await API.post(`/contests/${contestId}/resend-invites`);
            const count = res?.data?.resent ?? 0;
            setStatusMsg({ type: "success", text: `Invitation email${count === 1 ? "" : "s"} sent to ${count} candidate${count === 1 ? "" : "s"}.` });
            
            if (inspectedContest && inspectedContest.id === contestId) {
                handleInspectContest({ id: contestId });
            }
        } catch (err) {
            setStatusMsg({ type: "error", text: err.response?.data?.message || "Failed to send invitation emails." });
        } finally {
            setSendingInvites(false);
        }
    };

    const handleAddCustomProblemToContest = () => {
        if (!newCustomProblem.title.trim() || !newCustomProblem.description.trim()) {
            setStatusMsg({ type: "error", text: "Please provide a title and description." });
            return;
        }
        const createdObj = { ...newCustomProblem, id: `CUSTOM-${Date.now()}` };
        setContestForm(prev => ({ ...prev, customProblems: [...prev.customProblems, createdObj] }));
        setNewCustomProblem(DEFAULT_CUSTOM_PROBLEM);
        setActiveCustomCodeTab("starterCodeJava");
    };

    const handleRemoveCustomProblem = (index) => {
        setContestForm(prev => ({ ...prev, customProblems: prev.customProblems.filter((_, i) => i !== index) }));
    };

    const handleAddTestCaseToCustomProb = () => {
        setNewCustomProblem(prev => ({
            ...prev, testCases: [...prev.testCases, { input: "", expectedOutput: "", hidden: false }]
        }));
    };

    const handleRemoveTestCaseFromCustomProb = (index) => {
        setNewCustomProblem(prev => ({
            ...prev, testCases: prev.testCases.filter((_, i) => i !== index)
        }));
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleUserInputChange = (e) => {
        const { name, value } = e.target;
        setSelectedUser(prev => ({ ...prev, [name]: value }));
    };

    const handleTestCaseChange = (e) => {
        const { name, value, type, checked } = e.target;
        setTestCaseData(prev => ({
            ...prev, [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setStatusMsg({ type: "", text: "" });

        const payload = {
            ...formData,
            acceptanceRate: parseFloat(formData.acceptanceRate) || 0.0,
            timeLimit: parseFloat(formData.timeLimit) || 2.0,
            memoryLimit: parseFloat(formData.memoryLimit) || 256.0
        };

        try {
            if (editingId) {
                await API.put(`/admin/problems/${editingId}`, payload);
                setStatusMsg({ type: "success", text: "Problem updated successfully." });
                setEditingId(null);
            } else {
                await API.post("/admin/problems", payload);
                setStatusMsg({ type: "success", text: "New problem created successfully." });
            }
            handleResetForm();
            setActiveTab("manage");
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || "Failed to save problem details.";
            setStatusMsg({ type: "error", text: typeof msg === 'string' ? msg : "Failed to save problem details." });
        }
    };

    const handleResetForm = () => {
        setFormData({
            title: "", description: "", difficulty: "EASY", topic: "Algorithms", acceptanceRate: 0.0,
            starterCodeJava: `public class Solution {\n    public static void main(String[] args) {\n        \n    }\n}`,
            starterCodeCpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}`,
            starterCodePython: `def main():\n    pass\n\nif __name__ == "__main__":\n    main()`,
            starterCodeJavaScript: `function main() {\n    \n}\n\nmain();`,
            constraints: "", inputFormat: "", outputFormat: "", sampleInput: "", sampleOutput: "",
            timeLimit: 2.0, memoryLimit: 256.0, editorial: "", hint: ""
        });
        setEditingId(null);
        setActiveCodeTab("starterCodeJava");
    };

    const handleUserEditSubmit = async (e) => {
        e.preventDefault();
        setStatusMsg({ type: "", text: "" });
        try {
            const isHostVerified = Boolean(selectedUser.isHostVerified || selectedUser.hostVerified);
            const userPayload = {
                name: selectedUser.name || selectedUser.fullName,
                fullName: selectedUser.name || selectedUser.fullName,
                username: selectedUser.username,
                email: selectedUser.email,
                phone: selectedUser.phone,
                gender: selectedUser.gender,
                birthDate: selectedUser.birthDate || null,
                bio: selectedUser.bio,
                githubUrl: selectedUser.githubUrl,
                linkedinUrl: selectedUser.linkedinUrl,
                portfolioUrl: selectedUser.portfolioUrl,
                preferredLanguage: selectedUser.preferredLanguage,
                location: selectedUser.location,
                institution: selectedUser.institution,
                degree: selectedUser.degree,
                graduationYear: selectedUser.graduationYear ? parseInt(selectedUser.graduationYear, 10) : null,
                skills: selectedUser.skills,
                role: selectedUser.role,
                isHostVerified: isHostVerified,
                hostVerified: isHostVerified,
                organizationDetails: selectedUser.organizationDetails
            };

            await API.put(`/admin/users/${selectedUser.id}`, userPayload);
            await API.post(`/admin/users/${selectedUser.id}/verify-host?approve=${isHostVerified}`);
            
            setStatusMsg({ type: "success", text: `User @${selectedUser.username} details updated and saved successfully.` });
            setIsUserModalOpen(false);
            fetchTabSpecificData();
        } catch (err) {
            const serverMessage = err.response?.data?.message || err.response?.data || "Failed to update user account details.";
            setStatusMsg({ type: "error", text: typeof serverMessage === 'string' ? serverMessage : "Failed to update user." });
        }
    };

    const handleRoleChange = async (userId, newRole) => {
        try {
            await API.put(`/admin/users/${userId}/role?role=${newRole}`);
            setStatusMsg({ type: "success", text: `User role successfully updated to ${newRole}.` });
            setSelectedUser(prev => ({ ...prev, role: newRole }));
            fetchTabSpecificData();
        } catch (err) {
            setStatusMsg({ type: "error", text: "Failed to update user role." });
        }
    };

    const handleVerifyHost = async (userId, approve) => {
        try {
            await API.post(`/admin/users/${userId}/verify-host?approve=${approve}`);
            setStatusMsg({ type: "success", text: approve ? "Host privileges granted." : "Host access removed." });
            
            if (selectedUser?.id === userId) {
                setSelectedUser(prev => ({ ...prev, isHostVerified: approve, hostVerified: approve }));
            }
            if (selectedHostInspectModal?.id === userId) {
                setSelectedHostInspectModal(prev => prev ? ({ ...prev, isHostVerified: approve, hostVerified: approve }) : null);
            }
            
            fetchTabSpecificData();
        } catch (err) {
            setStatusMsg({ type: "error", text: "Failed to process host verification request." });
        }
    };

    const handleOpenHostInspect = (req) => {
        if (!req) return;
        const fullUser = users.find(u => String(u.id) === String(req.id) || u.username === req.username) || {};
        setSelectedHostInspectModal({
            ...fullUser,
            ...req,
            institution: req.institution || fullUser.institution || req.organization || fullUser.organization || "",
            organizationDetails: req.organizationDetails || fullUser.organizationDetails || "",
        });
    };

    const handleRemoveCourseQuestion = (qIndex) => {
        if (courseForm.questions.length <= 1) return;
        setCourseForm(prev => ({
            ...prev, questions: prev.questions.filter((_, i) => i !== qIndex)
        }));
    };

    const handleQuestionTextChange = (qIndex, text) => {
        const updated = [...courseForm.questions];
        updated[qIndex].questionText = text;
        setCourseForm(prev => ({ ...prev, questions: updated }));
    };

    const handleOptionTextChange = (qIndex, optIndex, text) => {
        const updated = [...courseForm.questions];
        updated[qIndex].options[optIndex] = text;
        setCourseForm(prev => ({ ...prev, questions: updated }));
    };

    const handleCorrectOptionChange = (qIndex, correctIndex) => {
        const updated = [...courseForm.questions];
        updated[qIndex].correctOptionIndex = Number(correctIndex);
        setCourseForm(prev => ({ ...prev, questions: updated }));
    };

    // UI/UX FIX: Removed native alert() calls
    const handleAddCourseQuestion = () => {
        setCourseForm(prev => ({
            ...prev,
            questions: [...prev.questions, { questionText: "", options: ["", "", "", ""], correctOptionIndex: 0 }]
        }));
    };

    // UI/UX FIX: Replaced native alert() fallback strings with clean Toast notifications
    const handleCreateCourseSubmit = async (e) => {
        e.preventDefault();
        setCreatingCourse(true);
        setStatusMsg({ type: "", text: "" });

        for (let i = 0; i < courseForm.questions.length; i++) {
            const q = courseForm.questions[i];
            if (!q.questionText.trim()) {
                setStatusMsg({ type: "error", text: `Question #${i + 1} text is required.` });
                setCreatingCourse(false); return;
            }
            if (q.options.some(opt => !opt.trim())) {
                setStatusMsg({ type: "error", text: `All 4 options for Question #${i + 1} must be filled out.` });
                setCreatingCourse(false); return;
            }
        }

        try {
            if (editingCourseId) {
                await API.put(`/courses/${editingCourseId}`, courseForm);
                setStatusMsg({ type: "success", text: "Certification Course updated successfully!" });
            } else {
                await API.post("/courses", courseForm);
                setStatusMsg({ type: "success", text: "Certification Course successfully created and published!" });
            }

            setEditingCourseId(null);
            setCourseForm({
                title: "", description: "", skill: "JAVA", isActive: true,
                questions: [{ questionText: "", options: ["", "", "", ""], correctOptionIndex: 0 }]
            });
            setCertSubTab("COURSES");
            fetchTabSpecificData();
        } catch (err) {
            setStatusMsg({ type: "error", text: err.response?.data?.message || "Failed to save course." });
        } finally {
            setCreatingCourse(false);
        }
    };
    
    const handleEditCourse = (course) => {
        setEditingCourseId(course.id);
        setCourseForm({
            title: course.title || "",
            description: course.description || "",
            skill: course.skill || "JAVA",
            isActive: course.isActive ?? true,
            questions: course.questions?.length > 0 
                ? course.questions.map(q => ({
                    questionText: q.questionText,
                    options: [...q.options],
                    correctOptionIndex: q.correctOptionIndex
                }))
                : [{ questionText: "", options: ["", "", "", ""], correctOptionIndex: 0 }]
        });
        setCertSubTab("CREATE_COURSE");
    };

    const confirmDeleteCourse = async () => {
        if (!courseToDelete) return;
        try {
            await API.delete(`/courses/${courseToDelete}`);
            setStatusMsg({ type: "success", text: "Course deleted successfully." });
            fetchTabSpecificData();
        } catch (err) {
            setStatusMsg({ type: "error", text: "Failed to delete course." });
        } finally {
            setIsDeleteCourseModalOpen(false);
            setCourseToDelete(null);
        }
    };

    const handleIssueCertSubmit = async (e) => {
        e.preventDefault();
        if (!issueCertForm.username.trim()) {
            setStatusMsg({ type: "error", text: "Target Username or Email is required." });
            return;
        }
        setIssuingCert(true);
        try {
            await API.post("/certificates/admin/issue", issueCertForm);
            setStatusMsg({ type: "success", text: `Custom Certificate successfully issued to @${issueCertForm.username}!` });
            setShowIssueCertModal(false);
            setIssueCertForm({ username: "", title: "", description: "", milestoneType: "MANUAL_AWARD" });
            fetchTabSpecificData();
        } catch (err) {
            setStatusMsg({ type: "error", text: err.response?.data?.message || err.response?.data || "Failed to issue certificate." });
        } finally {
            setIssuingCert(false);
        }
    };

    const handleTestCaseSubmit = async (e) => {
        e.preventDefault();
        setStatusMsg({ type: "", text: "" });
        if (!targetProblemId) {
            setStatusMsg({ type: "error", text: "Please select a problem first." });
            return;
        }

        const parsedProblemId = parseInt(targetProblemId, 10);
        const payload = {
            input: testCaseData.input, expectedOutput: testCaseData.expectedOutput, hidden: testCaseData.hidden,
            timeLimit: parseInt(testCaseData.timeLimit, 10) || 2000, problemId: parsedProblemId
        };

        try {
            await API.post(`/testcases/problem/${parsedProblemId}`, payload);
            setStatusMsg({ type: "success", text: `Test case added to Problem #${parsedProblemId}` });
            setSessionTestCases(prev => [
                { id: `${Date.now()}`, problemId: parsedProblemId, hidden: testCaseData.hidden, input: testCaseData.input },
                ...prev
            ].slice(0, 8));
            setTestCaseData({ input: "", expectedOutput: "", hidden: false, timeLimit: 2000 });
        } catch (err) {
            const serverMessage = err.response?.data?.message || "Failed to add test case.";
            setStatusMsg({ type: "error", text: serverMessage });
        }
    };

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const handleAddInviteEmail = () => {
        const candidate = emailDraft.trim().toLowerCase();
        if (!candidate) return;
        if (!EMAIL_REGEX.test(candidate)) {
            setEmailDraftError("Please enter a valid email address."); return;
        }
        if (contestForm.invitedEmailsList.includes(candidate)) {
            setEmailDraftError("This email has already been added."); return;
        }
        setContestForm(prev => ({ ...prev, invitedEmailsList: [...prev.invitedEmailsList, candidate] }));
        setEmailDraft(""); setEmailDraftError("");
    };

    const handleRemoveInviteEmail = (email) => {
        setContestForm(prev => ({ ...prev, invitedEmailsList: prev.invitedEmailsList.filter((e) => e !== email) }));
    };

    const handleWizardNextStep = () => {
        if (wizardStep === 1) {
            if (!contestForm.title.trim() || !contestForm.description.trim()) {
                setStatusMsg({ type: "error", text: "Please provide a valid title and description." }); return;
            }
        } else if (wizardStep === 2) {
            if (!contestForm.startTime || !contestForm.endTime) {
                setStatusMsg({ type: "error", text: "Please select start and end times." }); return;
            }
            if (new Date(contestForm.endTime) <= new Date(contestForm.startTime)) {
                setStatusMsg({ type: "error", text: "End time must be set after start time." }); return;
            }
            if (!contestForm.durationMinutes || contestForm.durationMinutes < 5) {
                setStatusMsg({ type: "error", text: "Please set a valid test duration (minimum 5 minutes)." }); return;
            }
        } else if (wizardStep === 3) {
            if (contestForm.selectedProblemIds.length === 0 && contestForm.customProblems.length === 0) {
                setStatusMsg({ type: "error", text: "Please select at least one problem." }); return;
            }
        }
        setStatusMsg({ type: "", text: "" });
        setWizardStep((prev) => prev + 1);
    };

    const handleCreateContestSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setStatusMsg({ type: "", text: "" });

        const uid = getActiveUserId();
        const payload = {
            ...contestForm, hostUserId: uid, durationMinutes: Number(contestForm.durationMinutes) || 60,
            invitedEmailsList: contestForm.invitedEmailsList
        };

        try {
            if (editingContestId) {
                await API.put(`/contests/${editingContestId}`, payload);
                setStatusMsg({ type: "success", text: "Assessment updated successfully." });
            } else {
                await API.post("/contests", payload);
                setStatusMsg({ type: "success", text: "New assessment created and published." });
            }
            setShowCreateContestModal(false);
            setEditingContestId(null); setWizardStep(1);
            fetchAdminContests();
        } catch (err) {
            setStatusMsg({ type: "error", text: err.response?.data?.message || "Failed to save assessment." });
        } finally {
            setLoading(false);
        }
    };

    const handleOpenManageContest = async (contest) => {
        setEditingContestId(contest.id);
        let fullContestData = contest;
        try {
            const res = await API.get(`/contests/${contest.id}`);
            if (res.data) fullContestData = res.data;
        } catch (err) {
            console.warn("Could not fetch extended assessment details", err);
        }

        setContestForm({
            title: fullContestData.title || "", description: fullContestData.description || "",
            startTime: fullContestData.startTime ? fullContestData.startTime.substring(0, 16) : "",
            endTime: fullContestData.endTime ? fullContestData.endTime.substring(0, 16) : "",
            durationMinutes: fullContestData.durationMinutes || 60, isPrivate: !!fullContestData.isPrivate,
            allowedLanguages: fullContestData.allowedLanguages?.length ? fullContestData.allowedLanguages : ["JAVA", "PYTHON", "CPP", "JAVASCRIPT"],
            selectedProblemIds: fullContestData.problemIds || fullContestData.selectedProblemIds || [],
            customProblems: fullContestData.customProblems || [], invitedEmailsList: fullContestData.invitedEmails || []
        });
        setEmailDraft(""); setEmailDraftError(""); setWizardStep(1); setProblemMode("LIBRARY");
        setStatusMsg({ type: "", text: "" }); setShowCreateContestModal(true);
    };

    const confirmDeleteContest = async () => {
        if (!contestToDelete) return;
        try {
            await API.delete(`/contests/${contestToDelete}`);
            setStatusMsg({ type: "success", text: `Assessment #${contestToDelete} deleted.` });
            if (inspectedContest?.id === contestToDelete) setInspectedContest(null);
            fetchAdminContests();
        } catch (err) {
            setStatusMsg({ type: "error", text: "Failed to delete assessment." });
        } finally {
            setIsDeleteContestModalOpen(false); setContestToDelete(null);
        }
    };

    const handleEditClick = (problem) => {
        const probId = problem.id || problem.problemId || problem.problem_id;
        setEditingId(probId);
        setFormData({
            title: problem.title || "", description: problem.description || "", difficulty: problem.difficulty || "EASY", topic: problem.topic || "Algorithms",
            acceptanceRate: problem.acceptanceRate || 0.0,
            starterCodeJava: problem.starterCodeJava || problem.starterCodeJAVA || "",
            starterCodeCpp: problem.starterCodeCpp || problem.starterCodeCPP || "",
            starterCodePython: problem.starterCodePython || problem.starterCodePYTHON || "",
            starterCodeJavaScript: problem.starterCodeJavaScript || problem.starterCodeJAVASCRIPT || "",
            constraints: problem.constraints || "", inputFormat: problem.inputFormat || "", outputFormat: problem.outputFormat || "",
            sampleInput: problem.sampleInput || "", sampleOutput: problem.sampleOutput || "",
            timeLimit: problem.timeLimit || 2.0, memoryLimit: problem.memoryLimit || 256.0,
            editorial: problem.editorial || "", hint: problem.hint || ""
        });
        setActiveCodeTab("starterCodeJava"); setActiveTab("create");
    };

    const handleUserEditClick = (u) => {
        setSelectedUser({
            id: u.id, name: u.name || u.fullName || "", username: u.username || "", email: u.email || "", phone: u.phone || "",
            gender: u.gender || "", birthDate: u.birthDate || "", bio: u.bio || "", githubUrl: u.githubUrl || "",
            linkedinUrl: u.linkedinUrl || "", portfolioUrl: u.portfolioUrl || "", preferredLanguage: u.preferredLanguage || "JAVA",
            location: u.location || "", institution: u.institution || "", degree: u.degree || "",
            graduationYear: u.graduationYear || "", skills: u.skills || "", role: u.role || "USER",
            organizationDetails: u.organizationDetails || "", isHostVerified: !!u.isHostVerified, profilePic: u.profilePic || null
        });
        setIsUserModalOpen(true);
    };

    const handleDeleteProblem = (id) => {
        setProblemToDelete(id); setIsDeleteProblemModalOpen(true);
    };

    const confirmDeleteProblem = async () => {
        if (!problemToDelete) return;
        setStatusMsg({ type: "", text: "" });
        try {
            await API.delete(`/admin/problems/${problemToDelete}`);
            setStatusMsg({ type: "success", text: `Problem #${problemToDelete} deleted successfully.` });
            fetchTabSpecificData();
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || "Failed to delete problem.";
            setStatusMsg({ type: "error", text: typeof msg === 'string' ? msg : "Failed to delete problem." });
        } finally {
            setIsDeleteProblemModalOpen(false); setProblemToDelete(null);
        }
    };

    const handleDeleteUser = (id) => {
        setUserToDelete(id); setIsDeleteModalOpen(true);
    };

    const confirmDeleteUser = async () => {
        if (!userToDelete) return;
        setStatusMsg({ type: "", text: "" });
        try {
            await API.delete(`/admin/users/${userToDelete}`);
            setStatusMsg({ type: "success", text: `User account deleted successfully.` });
            fetchTabSpecificData();
        } catch (err) {
            const msg = err.response?.data?.message || err.response?.data || "Failed to delete user account.";
            setStatusMsg({ type: "error", text: typeof msg === 'string' ? msg : "Failed to delete user account." });
        } finally {
            setIsDeleteModalOpen(false); setUserToDelete(null);
        }
    };

    const confirmBulkDeleteTickets = async () => {
        setBulkDeleting(true); setStatusMsg({ type: "", text: "" });
        const ids = Array.from(selectedTicketIds);
        const results = await Promise.allSettled(ids.map((id) => API.delete(`/support/admin/${id}`)));
        const successCount = results.filter(r => r.status === "fulfilled").length;

        if (successCount > 0) setStatusMsg({ type: "success", text: `${successCount} ticket(s) deleted successfully.` });
        else setStatusMsg({ type: "error", text: "Failed to delete selected tickets." });

        setSelectedTicketIds(new Set()); setBulkDeleting(false); setIsBulkDeleteTicketModalOpen(false);
        fetchTabSpecificData();
    };

    const toggleTicketSelect = (id) => {
        setSelectedTicketIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const confirmDeleteTicket = async () => {
        if (!ticketToDelete) return;
        try {
            await API.delete(`/support/admin/${ticketToDelete}`);
            setStatusMsg({ type: "success", text: "Support ticket permanently deleted." });
            setTickets(tickets.filter(t => t.id !== ticketToDelete));
        } catch (err) {
            setStatusMsg({ type: "error", text: "Failed to delete ticket." });
        } finally {
            setIsDeleteTicketModalOpen(false); setTicketToDelete(null); setSelectedTicket(null);
        }
    };

    const submitTicketUpdate = async () => {
        if (!selectedTicket) return;
        setUpdatingTicket(true);
        try {
            await API.put(`/support/admin/${selectedTicket.id}/resolve`, null, {
                params: { status: editTicketStatus, response: adminReplyText }
            });
            setStatusMsg({ type: "success", text: "Ticket response and status updated successfully." });
            setSelectedTicket(null); fetchTabSpecificData();
        } catch (err) {
            setStatusMsg({ type: "error", text: "Failed to update the ticket." });
        } finally {
            setUpdatingTicket(false);
        }
    };

    const handleInspectTicketModal = (tkt) => {
        setSelectedTicket(tkt); setAdminReplyText(tkt.adminResponse || ""); setEditTicketStatus(tkt.status || "OPEN");
    };

    const confirmBulkDeleteProblems = async () => {
        setBulkDeleting(true); setStatusMsg({ type: "", text: "" });
        const ids = Array.from(selectedProblemIds);
        const results = await Promise.allSettled(ids.map((id) => API.delete(`/admin/problems/${id}`)));
        const successCount = results.filter(r => r.status === "fulfilled").length;

        if (successCount > 0) setStatusMsg({ type: "success", text: `${successCount} problem(s) deleted successfully.` });
        else setStatusMsg({ type: "error", text: "Failed to delete selected problems." });

        setSelectedProblemIds(new Set()); setBulkDeleting(false); setIsBulkDeleteProblemModalOpen(false);
        fetchTabSpecificData();
    };

    const confirmBulkDeleteUsers = async () => {
        setBulkDeleting(true); setStatusMsg({ type: "", text: "" });
        const ids = Array.from(selectedUserIds);
        const results = await Promise.allSettled(ids.map((id) => API.delete(`/admin/users/${id}`)));
        const successCount = results.filter(r => r.status === "fulfilled").length;

        if (successCount > 0) setStatusMsg({ type: "success", text: `${successCount} user account(s) deleted successfully.` });
        else setStatusMsg({ type: "error", text: "Failed to delete selected users." });

        setSelectedUserIds(new Set()); setBulkDeleting(false); setIsBulkDeleteUserModalOpen(false);
        fetchTabSpecificData();
    };

    const toggleProblemSelect = (id) => {
        setSelectedProblemIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const toggleUserSelect = (id) => {
        setSelectedUserIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const handleCopyId = (id) => {
        const text = `#${id}`;
        if (navigator?.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => { });
        setCopiedId(id); setTimeout(() => setCopiedId(null), 1200);
    };

    const handleProblemSort = (key) => {
        if (problemSortKey === key) setProblemSortDir(prev => (prev === "asc" ? "desc" : "asc"));
        else { setProblemSortKey(key); setProblemSortDir("asc"); }
    };

    const handleUserSort = (key) => {
        if (userSortKey === key) setUserSortDir(prev => (prev === "asc" ? "desc" : "asc"));
        else { setUserSortKey(key); setUserSortDir("asc"); }
    };

    const handleCertSort = (key) => {
        if (certSortKey === key) setCertSortDir(prev => (prev === "asc" ? "desc" : "asc"));
        else { setCertSortKey(key); setCertSortDir("asc"); }
    };

    const SortIcon = ({ active, dir }) => {
        if (!active) return <ArrowUpDown size={12} className="sort-icon-idle" />;
        return dir === "asc" ? <ArrowUp size={12} className="sort-icon-active" /> : <ArrowDown size={12} className="sort-icon-active" />;
    };

    const animatedTotalProblems = useCountUp(aggregatedMetrics.totalProblems);
    const animatedActiveUsers = useCountUp(aggregatedMetrics.totalUsers);
    const animatedTotalCerts = useCountUp(certificates.length);

    const filteredProblems = useMemo(() => problems.filter((p) => {
        const query = problemSearch.trim().toLowerCase();
        const pId = (p.id || p.problemId || p.problem_id || "").toString();
        const matchesQuery = p.title?.toLowerCase().includes(query) || pId.includes(query) || p.topic?.toLowerCase().includes(query);
        const matchesDifficulty = difficultyFilter === "ALL" || (p.difficulty || "").toUpperCase() === difficultyFilter;
        return matchesQuery && matchesDifficulty;
    }), [problems, problemSearch, difficultyFilter]);

    const sortedProblems = useMemo(() => [...filteredProblems].sort((a, b) => {
        if (!problemSortKey) return 0;
        let av, bv;
        if (problemSortKey === "id") {
            av = Number(a.id || a.problemId || a.problem_id || 0);
            bv = Number(b.id || b.problemId || b.problem_id || 0);
        } else {
            av = (a[problemSortKey] || "").toString().toLowerCase();
            bv = (b[problemSortKey] || "").toString().toLowerCase();
        }
        if (av < bv) return problemSortDir === "asc" ? -1 : 1;
        if (av > bv) return problemSortDir === "asc" ? 1 : -1;
        return 0;
    }), [filteredProblems, problemSortKey, problemSortDir]);

    const filteredUsers = useMemo(() => users.filter((u) => {
        const query = userSearch.trim().toLowerCase();
        const matchesQuery = (
            u.username?.toLowerCase().includes(query) || u.email?.toLowerCase().includes(query) ||
            (u.name || u.fullName || "").toLowerCase().includes(query) || u.id?.toString().includes(query) ||
            u.institution?.toLowerCase().includes(query)
        );
        const isVerified = Boolean(u.isHostVerified || u.hostVerified);
        const matchesRole = (
            userRoleFilter === "ALL" ? true :
            userRoleFilter === "ADMIN" ? u.role === "ADMIN" :
            userRoleFilter === "VERIFIED_HOST" ? isVerified : true
        );
        return matchesQuery && matchesRole;
    }), [users, userSearch, userRoleFilter]);

    const filteredHostRequests = useMemo(() => hostRequests.filter((req) => {
        const query = hostReqSearch.trim().toLowerCase();
        const matchesQuery = (
            req.username?.toLowerCase().includes(query) ||
            req.email?.toLowerCase().includes(query) ||
            (req.fullName || req.name || "").toLowerCase().includes(query) ||
            req.organizationDetails?.toLowerCase().includes(query)
        );
        const isVerified = Boolean(req.isHostVerified || req.hostVerified);
        const matchesFilter = (
            hostReqFilter === "ALL" ? true :
            hostReqFilter === "PENDING" ? !isVerified :
            hostReqFilter === "VERIFIED" ? isVerified : true
        );
        return matchesQuery && matchesFilter;
    }), [hostRequests, hostReqSearch, hostReqFilter]);

    const sortedUsers = useMemo(() => [...filteredUsers].sort((a, b) => {
        if (!userSortKey) return 0;
        let av, bv;
        if (userSortKey === "id") { av = Number(a.id || 0); bv = Number(b.id || 0); }
        else if (userSortKey === "name") {
            av = (a.name || a.fullName || "").toLowerCase(); bv = (b.name || b.fullName || "").toLowerCase();
        } else {
            av = (a[userSortKey] || "").toString().toLowerCase(); bv = (b[userSortKey] || "").toString().toLowerCase();
        }
        if (av < bv) return userSortDir === "asc" ? -1 : 1;
        if (av > bv) return userSortDir === "asc" ? 1 : -1;
        return 0;
    }), [filteredUsers, userSortKey, userSortDir]);

    const filteredCertificates = useMemo(() => certificates.filter((cert) => {
        const query = certSearch.trim().toLowerCase();
        return (
            cert.username?.toLowerCase().includes(query) || cert.userEmail?.toLowerCase().includes(query) ||
            cert.title?.toLowerCase().includes(query) || cert.certificateHash?.toLowerCase().includes(query) ||
            cert.milestoneType?.toLowerCase().includes(query)
        );
    }), [certificates, certSearch]);

    const sortedCertificates = useMemo(() => [...filteredCertificates].sort((a, b) => {
        if (!certSortKey) return 0;
        let av, bv;
        if (certSortKey === "issuedAt") {
            av = new Date(a.issuedAt || 0).getTime(); bv = new Date(b.issuedAt || 0).getTime();
        } else if (certSortKey === "username") {
            av = (a.username || "").toLowerCase(); bv = (b.username || "").toLowerCase();
        } else if (certSortKey === "title") {
            av = (a.title || "").toLowerCase(); bv = (b.title || "").toLowerCase();
        } else {
            av = (a[certSortKey] || "").toString().toLowerCase(); bv = (b[certSortKey] || "").toString().toLowerCase();
        }
        if (av < bv) return certSortDir === "asc" ? -1 : 1;
        if (av > bv) return certSortDir === "asc" ? 1 : -1;
        return 0;
    }), [filteredCertificates, certSortKey, certSortDir]);

    const filteredAttempts = useMemo(() => courseAttempts.filter((a) => {
        const query = attemptSearch.trim().toLowerCase();
        const matchesQuery = !query || 
            a.username?.toLowerCase().includes(query) ||
            a.userEmail?.toLowerCase().includes(query) ||
            a.courseTitle?.toLowerCase().includes(query) ||
            a.courseSkill?.toLowerCase().includes(query);

        const matchesCourse = attemptCourseFilter === "ALL" || 
            a.courseTitle === attemptCourseFilter || 
            String(a.courseId) === String(attemptCourseFilter);

        const matchesStatus = attemptStatusFilter === "ALL" || 
            (attemptStatusFilter === "PASSED" && a.passed) || 
            (attemptStatusFilter === "FAILED" && !a.passed);

        return matchesQuery && matchesCourse && matchesStatus;
    }), [courseAttempts, attemptSearch, attemptCourseFilter, attemptStatusFilter]);

    const sortedAttempts = useMemo(() => [...filteredAttempts].sort((a, b) => {
        if (!attemptSortKey) return 0;
        let av, bv;
        if (attemptSortKey === "attemptedAt") {
            av = new Date(a.attemptedAt || 0).getTime();
            bv = new Date(b.attemptedAt || 0).getTime();
        } else if (attemptSortKey === "scorePercent") {
            av = a.scorePercent || 0;
            bv = b.scorePercent || 0;
        } else if (attemptSortKey === "username") {
            av = (a.username || "").toLowerCase();
            bv = (b.username || "").toLowerCase();
        } else if (attemptSortKey === "courseTitle") {
            av = (a.courseTitle || "").toLowerCase();
            bv = (b.courseTitle || "").toLowerCase();
        } else {
            av = (a[attemptSortKey] || "").toString().toLowerCase();
            bv = (b[attemptSortKey] || "").toString().toLowerCase();
        }
        if (av < bv) return attemptSortDir === "asc" ? -1 : 1;
        if (av > bv) return attemptSortDir === "asc" ? 1 : -1;
        return 0;
    }), [filteredAttempts, attemptSortKey, attemptSortDir]);

    const handleAttemptSort = (key) => {
        if (attemptSortKey === key) {
            setAttemptSortDir(prev => prev === "asc" ? "desc" : "asc");
        } else {
            setAttemptSortKey(key);
            setAttemptSortDir("desc");
        }
    };

    const exportAttemptsCSV = () => {
        const headers = [
            { label: "Attempt ID", key: "id" },
            { label: "Candidate Handle", key: "username" },
            { label: "Candidate Email", key: "userEmail" },
            { label: "Course Title", key: "courseTitle" },
            { label: "Course Skill", key: "courseSkill" },
            { label: "Score %", key: "scorePercent" },
            { label: "Correct Count", key: "correctCount" },
            { label: "Total Questions", key: "totalQuestions" },
            { label: "Pass Status", key: "passedText" },
            { label: "Attempt Date", key: "attemptedAtFormatted" }
        ];
        const rows = sortedAttempts.map(a => ({
            ...a,
            passedText: a.passed ? "PASSED" : "FAILED",
            attemptedAtFormatted: new Date(a.attemptedAt).toLocaleString()
        }));
        downloadCSV("candidate_course_attempts.csv", headers, rows);
    };

    const filteredLeaderboardByLang = leaderboard.filter(r => {
        if (leaderboardLangFilter === "ALL") return true;
        return r.mostUsedLanguage?.toUpperCase() === leaderboardLangFilter;
    });

    const sortedLeaderboard = [...filteredLeaderboardByLang].sort((a, b) => {
        if (leaderboardSort === "SOLVED") return (b.problemsSolved || 0) - (a.problemsSolved || 0);
        if (leaderboardSort === "ACCURACY") return (b.acceptanceRate || 0) - (a.acceptanceRate || 0);
        if (leaderboardSort === "SPEED") return (a.avgExecutionTime || 0) - (b.avgExecutionTime || 0);
        if (leaderboardSort === "MEMORY") return (a.avgMemoryUsed || 0) - (b.avgMemoryUsed || 0);
        return 0;
    });

    const filteredAdminContests = contests.filter((c) => {
        const q = contestSearch.trim().toLowerCase();
        const matchesQuery = c.title?.toLowerCase().includes(q) || c.id?.toString().includes(q);
        if (contestFilter === "PUBLIC") return matchesQuery && !c.isPrivate;
        if (contestFilter === "PRIVATE") return matchesQuery && c.isPrivate;
        if (contestFilter === "LIVE") {
            const now = new Date();
            return matchesQuery && new Date(c.startTime) <= now && new Date(c.endTime) >= now;
        }
        return matchesQuery;
    });

    const filteredContestLb = useMemo(() => {
        let rows = contestLeaderboard.filter(lb => lb.username?.toLowerCase().includes(contestLbSearch.toLowerCase()));
        if (contestLbStatusFilter === "COMPLETED") rows = rows.filter(lb => !lb.autoSubmitted);
        else if (contestLbStatusFilter === "DISQUALIFIED") rows = rows.filter(lb => lb.autoSubmitted);

        return [...rows].sort((a, b) => {
            if (contestLbSort === "SOLVED") return (b.problemsSolved ?? b.solvedCount ?? 0) - (a.problemsSolved ?? a.solvedCount ?? 0);
            if (contestLbSort === "STRIKES") return (a.warningStrikes || 0) - (b.warningStrikes || 0);
            return (b.score || 0) - (a.score || 0);
        });
    }, [contestLeaderboard, contestLbSearch, contestLbSort, contestLbStatusFilter]);

    const filteredTickets = useMemo(() => tickets.filter(t => {
        const q = ticketSearch.toLowerCase();
        const matchesQuery = t.ticketId?.toLowerCase().includes(q) || t.subject?.toLowerCase().includes(q) || t.username?.toLowerCase().includes(q);
        const matchesStatus = ticketFilter === "ALL" || t.status === ticketFilter;
        return matchesQuery && matchesStatus;
    }), [tickets, ticketSearch, ticketFilter]);

    const ticketCategoryCounts = useMemo(() => {
        return tickets.reduce((acc, t) => {
            const cat = t.category || "General";
            acc[cat] = (acc[cat] || 0) + 1;
            return acc;
        }, {});
    }, [tickets]);

    const pro250Count = certificates.filter(c => c.milestoneType === "PRO_250").length;
    const master500Count = certificates.filter(c => c.milestoneType === "MASTER_500").length;
    const expert1000Count = certificates.filter(c => c.milestoneType === "EXPERT_1000").length;

    const exportProblemsCSV = () => {
        const rows = sortedProblems.map(p => ({ id: p.id || p.problemId || p.problem_id, title: p.title, topic: p.topic, difficulty: p.difficulty }));
        downloadCSV("problems_export.csv", [
            { key: "id", label: "ID" }, { key: "title", label: "Title" },
            { key: "topic", label: "Topic" }, { key: "difficulty", label: "Difficulty" }
        ], rows);
    };

    const exportUsersCSV = () => {
        const rows = sortedUsers.map(u => ({ id: u.id, name: u.name || u.fullName || "", username: u.username, email: u.email, institution: u.institution || "" }));
        downloadCSV("users_export.csv", [
            { key: "id", label: "ID" }, { key: "name", label: "Full Name" },
            { key: "username", label: "Username" }, { key: "email", label: "Email" }, { key: "institution", label: "Institution" }
        ], rows);
    };

    const exportCertificatesCSV = () => {
        const rows = sortedCertificates.map(c => ({
            hash: c.certificateHash, username: c.username, email: c.userEmail, title: c.title,
            milestone: c.milestoneType, issuedAt: new Date(c.issuedAt).toLocaleString()
        }));
        downloadCSV("certifications_export.csv", [
            { key: "hash", label: "Certificate Hash" }, { key: "username", label: "Candidate" },
            { key: "email", label: "Email" }, { key: "title", label: "Milestone Title" },
            { key: "milestone", label: "Milestone Type" }, { key: "issuedAt", label: "Claimed Date" }
        ], rows);
    };

    return (
        <div className="hq-dashboard-root animate-fade-in">
            <aside className="hq-sidebar">
                <div className="hq-sidebar-top-group custom-scroll">
                    <div className="hq-brand-title">
                        Code<span>XO</span> <span className="hq-staff-pill">ADMIN</span>
                    </div>

                    <nav className="hq-menu-stack">
                        {[
                            { id: "metrics", icon: BarChart3, label: "Overview" },
                            { id: "reports", icon: FileText, label: "Report" },
                            { id: "contests", icon: ClipboardList, label: "Contests" },
                            { id: "create", icon: PlusCircle, label: "Add Problem" },
                            { id: "testcases", icon: FolderCode, label: "Test Cases" },
                            { id: "manage", icon: Database, label: "Library" },
                            { id: "users", icon: Users, label: "Users" },
                            { id: "host-requests", icon: ShieldCheck, label: "Host Requests", badge: hostRequests.length },
                            { id: "certificates", icon: Award, label: "Certifications" },
                            { id: "support", icon: LifeBuoy, label: "Support" }
                        ].map(item => (
                            <button 
                                key={item.id} 
                                title={item.label}
                                aria-label={item.label}
                                className={`hq-nav-btn ${activeTab === item.id ? "active" : ""}`} 
                                onClick={() => { setActiveTab(item.id); setEditingId(null); setInspectedContest(null); }}
                            >
                                <item.icon size={16} /> <span>{item.label}</span>
                                {item.badge > 0 && <span className="hq-menu-badge">{item.badge}</span>}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="hq-sidebar-user-tag">
                    <div className="avatar-placeholder admin-avatar" style={{backgroundColor: '#ef4444', color: 'white'}}>
                        {getProfileImageSrc(user?.profilePic) ? (
                            <img src={getProfileImageSrc(user.profilePic)} alt="Admin" style={{width: '100%', height: '100%', borderRadius: '6px', objectFit: 'cover'}} />
                        ) : (
                            (user?.fullName || user?.name || "A")[0].toUpperCase()
                        )}
                    </div>
                    <div className="user-meta">
                        <h4>{user?.fullName || user?.name || "Administrator"}</h4>
                        <span>@{user?.username || "admin"}</span>
                    </div>
                    <ChevronRight size={14} className="profile-arrow" />
                </div>

                <button aria-label="Log Out" type="button" className="hq-logout-btn flex-cell-center" onClick={logout}>
                    <LogOut size={14} className="inline-spacer" /> <span>Log Out</span>
                </button>
            </aside>

            <main className="hq-stage custom-scroll">
                <Toast 
                    message={statusMsg.text} 
                    type={statusMsg.type} 
                    show={!!statusMsg.text} 
                    onClose={() => setStatusMsg({ type: "", text: "" })} 
                />

                {/* TAB: METRICS / ADVANCED OVERVIEW */}
                {activeTab === "metrics" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean">
                            <h2>Admin Control Panel & Deep Analytics</h2>
                            <p>Real-time data intelligence aggregating system health, problem library metrics, user activity, and assessment queues.</p>
                        </div>

                        <div className="hq-quick-actions">
                            <button className="hq-quick-action-card" onClick={() => { setEditingContestId(null); setWizardStep(1); setShowCreateContestModal(true); }}>
                                <div className="hq-quick-action-icon qa-tint-red"><ClipboardList size={17} /></div>
                                <div className="hq-quick-action-text">
                                    <h4>Create Assessment</h4>
                                    <span>Host a candidate assessment</span>
                                </div>
                            </button>
                            <button className="hq-quick-action-card" onClick={() => { handleResetForm(); setActiveTab("create"); }}>
                                <div className="hq-quick-action-icon qa-tint-blue"><PlusCircle size={17} /></div>
                                <div className="hq-quick-action-text">
                                    <h4>Add Problem</h4>
                                    <span>Publish a new challenge</span>
                                </div>
                            </button>
                            <button className="hq-quick-action-card" onClick={() => setActiveTab("users")}>
                                <div className="hq-quick-action-icon qa-tint-green"><Users size={17} /></div>
                                <div className="hq-quick-action-text">
                                    <h4>Manage Users</h4>
                                    <span>Review student accounts</span>
                                </div>
                            </button>
                            <button className="hq-quick-action-card" onClick={() => setActiveTab("host-requests")}>
                                <div className="hq-quick-action-icon qa-tint-amber"><ShieldCheck size={17} /></div>
                                <div className="hq-quick-action-text">
                                    <h4>Host Requests</h4>
                                    <span>Verify org assessment hosts</span>
                                </div>
                            </button>
                        </div>

                        {/* Top Summary KPI Cards */}
                        <div className="analytics-summary-grid grid-4-cols">
                            <div className="metric-card-box total-solved-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Total Problems</span>
                                        <h3 className="card-val">{animatedTotalProblems}</h3>
                                    </div>
                                    <div className="card-icon-wrap"><Database size={18} /></div>
                                </div>
                                <span className="card-subtext">Active Database Challenges</span>
                                <div className="card-breakdown">
                                    <span><span className="dot bg-easy"></span> Easy: {aggregatedMetrics.easyCount}</span>
                                    <span><span className="dot bg-medium"></span> Med: {aggregatedMetrics.mediumCount}</span>
                                    <span><span className="dot bg-hard"></span> Hard: {aggregatedMetrics.hardCount}</span>
                                </div>
                            </div>

                            <div className="metric-card-box rank-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Active Users</span>
                                        <h3 className="card-val">{animatedActiveUsers}</h3>
                                    </div>
                                    <div className="card-icon-wrap"><Users size={18} /></div>
                                </div>
                                <span className="card-subtext">Registered Students</span>
                                <div className="card-breakdown">
                                    <span><span className="dot bg-admin"></span> Admins: {users.filter(u => u.role === "ADMIN").length}</span>
                                    <span><span className="dot bg-user"></span> Users: {users.filter(u => u.role !== "ADMIN").length}</span>
                                </div>
                            </div>

                            <div className="metric-card-box accuracy-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Assessments Hosted</span>
                                        <h3 className="card-val">{aggregatedMetrics.totalAssessments}</h3>
                                    </div>
                                    <div className="card-icon-wrap"><ClipboardList size={18} /></div>
                                </div>
                                <span className="card-subtext">Live & Concluded Arenas</span>
                                <div className="card-breakdown">
                                    <span><span className="dot bg-live"></span> Live: {aggregatedMetrics.liveContests}</span>
                                    <span><span className="dot bg-concluded"></span> Ended: {aggregatedMetrics.endedContests}</span>
                                </div>
                            </div>

                            <div className="metric-card-box streak-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Helpdesk Load</span>
                                        <h3 className="card-val text-yellow-600">{aggregatedMetrics.openTickets} Open</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.08)' }}><AlertCircle size={18} /></div>
                                </div>
                                <span className="card-subtext">{aggregatedMetrics.resolvedTickets} Resolved Tickets</span>
                                <div className="card-breakdown">
                                    <span><span className="dot bg-open"></span> Open: {aggregatedMetrics.openTickets}</span>
                                    <span><span className="dot bg-resolved"></span> Closed: {aggregatedMetrics.resolvedTickets}</span>
                                </div>
                            </div>
                        </div>

                        {/* Dedicated Data Visualization Charts Grid */}
                        <div className="overview-analytics-grid">
                            {/* 1. Difficulty Mastered Bar Chart */}
                            <div className="detailed-section-card">
                                <div className="card-header-styled justify-between">
                                    <div className="flex-cell-center gap-2">
                                        <BarChart3 size={14} />
                                        <h4>Problem Library Difficulty Distribution</h4>
                                    </div>
                                    <span className="activity-total-tag">{aggregatedMetrics.totalProblems} Total</span>
                                </div>
                                <div className="donut-and-bars-wrapper flex-row gap-4">
                                    <div className="donut-chart-container">
                                        <div className="css-donut-chart" style={{ background: `conic-gradient(#10b981 0% ${easyPct}%, #f59e0b ${easyPct}% ${easyPct + mediumPct}%, #ef4444 ${easyPct + mediumPct}% 100%)` }}>
                                            <div className="donut-hole">
                                                <PieChartIcon size={24} className="text-dim" />
                                                <span>Total</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="difficulty-bar-list flex-1">
                                        <div className="difficulty-bar-row css-bar-chart">
                                            <div className="difficulty-bar-top">
                                                <span className="row-title color-easy font-bold">Easy Challenges</span>
                                                <span className="row-value font-mono font-bold text-dark">{aggregatedMetrics.easyCount} ({easyPct.toFixed(0)}%)</span>
                                            </div>
                                            <div className="difficulty-bar-track">
                                                <div className="difficulty-bar-fill fill-easy" style={{ width: `${easyPct}%` }} />
                                            </div>
                                        </div>
                                        <div className="difficulty-bar-row css-bar-chart">
                                            <div className="difficulty-bar-top">
                                                <span className="row-title color-medium font-bold">Medium Challenges</span>
                                                <span className="row-value font-mono font-bold text-dark">{aggregatedMetrics.mediumCount} ({mediumPct.toFixed(0)}%)</span>
                                            </div>
                                            <div className="difficulty-bar-track">
                                                <div className="difficulty-bar-fill fill-medium" style={{ width: `${mediumPct}%` }} />
                                            </div>
                                        </div>
                                        <div className="difficulty-bar-row css-bar-chart">
                                            <div className="difficulty-bar-top">
                                                <span className="row-title color-hard font-bold">Hard Challenges</span>
                                                <span className="row-value font-mono font-bold text-dark">{aggregatedMetrics.hardCount} ({hardPct.toFixed(0)}%)</span>
                                            </div>
                                            <div className="difficulty-bar-track">
                                                <div className="difficulty-bar-fill fill-hard" style={{ width: `${hardPct}%` }} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 2. Platform Language Usage Breakdown */}
                            <div className="detailed-section-card">
                                <div className="card-header-styled justify-between">
                                    <div className="flex-cell-center gap-2">
                                        <Code2 size={14} />
                                        <h4>Top Programming Language Preferences</h4>
                                    </div>
                                    <span className="activity-total-tag">{leaderboard.length} Developers</span>
                                </div>
                                <div className="language-analytics-body">
                                    {languageChartData.length === 0 ? (
                                        <p className="no-data-hint">No language usage statistics available yet.</p>
                                    ) : (
                                        <>
                                            <div className="lang-stacked-bar stacked-progress-bar">
                                                {languageChartData.map((item, index) => (
                                                    <div 
                                                        key={item.lang} 
                                                        className={`lang-segment lang-color-${index % 5}`} 
                                                        style={{ width: `${item.pct}%` }}
                                                        title={`${item.lang}: ${item.pct}%`}
                                                    />
                                                ))}
                                            </div>
                                            <div className="lang-legend-grid">
                                                {languageChartData.map((item, index) => (
                                                    <div key={item.lang} className="lang-legend-item">
                                                        <span className={`lang-dot lang-color-${index % 5}`} />
                                                        <span className="lang-name">{item.lang}</span>
                                                        <span className="lang-pct">{item.pct}% ({item.count})</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* 3. Support Ticket Category Breakdown */}
                            <div className="detailed-section-card">
                                <div className="card-header-styled justify-between">
                                    <div className="flex-cell-center gap-2">
                                        <LifeBuoy size={14} />
                                        <h4>Support Query Taxonomy</h4>
                                    </div>
                                    <span className="activity-total-tag">{aggregatedMetrics.totalTickets} Tickets</span>
                                </div>
                                <div className="language-analytics-body">
                                    {Object.entries(ticketCategoryCounts).length === 0 ? (
                                        <p className="no-data-hint">No support tickets submitted yet.</p>
                                    ) : (
                                        <div className="difficulty-bar-list">
                                            {Object.entries(ticketCategoryCounts).map(([cat, count], idx) => {
                                                const pct = Math.round((count / (aggregatedMetrics.totalTickets || 1)) * 100);
                                                return (
                                                    <div key={cat} className="difficulty-bar-row">
                                                        <div className="difficulty-bar-top">
                                                            <span className="row-title font-bold">{cat}</span>
                                                            <span className="row-value font-mono font-bold text-dark">{count} ({pct}%)</span>
                                                        </div>
                                                        <div className="difficulty-bar-track">
                                                            <div className={`difficulty-bar-fill lang-color-${idx % 5}`} style={{ width: `${pct}%` }} />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 4. Assessment Arena Status Distribution */}
                            <div className="detailed-section-card">
                                <div className="card-header-styled justify-between">
                                    <div className="flex-cell-center gap-2">
                                        <ClipboardList size={14} />
                                        <h4>Assessment Arena Status Distribution</h4>
                                    </div>
                                    <span className="activity-total-tag">{aggregatedMetrics.totalAssessments} Arenas</span>
                                </div>
                                <div className="language-analytics-body">
                                    <div className="difficulty-bar-list">
                                        <div className="difficulty-bar-row">
                                            <div className="difficulty-bar-top">
                                                <span className="row-title text-red font-bold">Active / Live Now</span>
                                                <span className="row-value font-mono font-bold text-dark">{aggregatedMetrics.liveContests}</span>
                                            </div>
                                            <div className="difficulty-bar-track">
                                                <div className="difficulty-bar-fill fill-hard" style={{ width: `${aggregatedMetrics.totalAssessments ? (aggregatedMetrics.liveContests / aggregatedMetrics.totalAssessments) * 100 : 0}%` }} />
                                            </div>
                                        </div>
                                        <div className="difficulty-bar-row">
                                            <div className="difficulty-bar-top">
                                                <span className="row-title text-yellow-600 font-bold">Upcoming / Scheduled</span>
                                                <span className="row-value font-mono font-bold text-dark">{aggregatedMetrics.upcomingContests}</span>
                                            </div>
                                            <div className="difficulty-bar-track">
                                                <div className="difficulty-bar-fill fill-medium" style={{ width: `${aggregatedMetrics.totalAssessments ? (aggregatedMetrics.upcomingContests / aggregatedMetrics.totalAssessments) * 100 : 0}%` }} />
                                            </div>
                                        </div>
                                        <div className="difficulty-bar-row">
                                            <div className="difficulty-bar-top">
                                                <span className="row-title color-easy font-bold">Concluded / Finished</span>
                                                <span className="row-value font-mono font-bold text-dark">{aggregatedMetrics.endedContests}</span>
                                            </div>
                                            <div className="difficulty-bar-track">
                                                <div className="difficulty-bar-fill fill-easy" style={{ width: `${aggregatedMetrics.totalAssessments ? (aggregatedMetrics.endedContests / aggregatedMetrics.totalAssessments) * 100 : 0}%` }} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="hq-view-header-clean flex-row-header" style={{ marginTop: "32px" }}>
                            <div>
                                <h2>Student Rankings & Analytics</h2>
                                <p>Live global leaderboard matching student metrics, language usage, and speed.</p>
                            </div>
                        </div>

                        <div className="hq-pill-scroll custom-scroll-h mb-3">
                            <span className="pill-group-title"><Trophy size={13} /> Metric:</span>
                            {[{ key: "SOLVED", label: "Most Solved" }, { key: "ACCURACY", label: "Accuracy" }, { key: "SPEED", label: "Fastest Speed" }, { key: "MEMORY", label: "Lowest Memory" }].map(item => (
                                <button
                                    key={item.key}
                                    className={`hq-topic-pill ${leaderboardSort === item.key ? "active" : ""}`}
                                    onClick={() => setLeaderboardSort(item.key)}
                                >
                                    <span>{item.label}</span>
                                </button>
                            ))}

                            <div className="pill-divider-v" />

                            <span className="pill-group-title"><Code2 size={13} /> Language:</span>
                            {["ALL", "JAVA", "PYTHON", "CPP", "JAVASCRIPT"].map(lang => (
                                <button
                                    key={lang}
                                    className={`hq-topic-pill ${leaderboardLangFilter === lang ? "active" : ""}`}
                                    onClick={() => setLeaderboardLangFilter(lang)}
                                >
                                    <span>{lang}</span>
                                </button>
                            ))}
                        </div>

                        <div className="hq-table-card">
                            <div className="hq-table-header layout-grid-admin-leaderboard-enhanced">
                                <div className="cell-aligned">Rank</div>
                                <div className="cell-aligned">Username</div>
                                <div className="cell-aligned">Top Lang</div>
                                <div className="cell-aligned">Accuracy</div>
                                <div className="cell-aligned">Avg Runtime</div>
                                <div className="cell-aligned">Avg Memory</div>
                                <div className="cell-aligned">E / M / H Breakdown</div>
                                <div className="cell-aligned text-right justify-end">Total Solved</div>
                            </div>

                            <div className="table-body-scroll custom-scroll">
                                {loading ? (
                                    <SkeletonRows columns={8} template="layout-grid-admin-leaderboard-enhanced" />
                                ) : sortedLeaderboard.length === 0 ? (
                                    <div className="hq-empty-state">
                                        <Trophy size={26} />
                                        <p>No student rankings found matching your filters.</p>
                                    </div>
                                ) : (
                                    sortedLeaderboard.map((r, idx) => {
                                        let rankClass = "rank-std";
                                        if (r.currentRank === 1) rankClass = "rank-gold";
                                        else if (r.currentRank === 2) rankClass = "rank-silver";
                                        else if (r.currentRank === 3) rankClass = "rank-bronze";

                                        return (
                                            <div key={r.userId || idx} className="hq-table-row layout-grid-admin-leaderboard-enhanced row-animate-in" style={{ "--row-index": idx }}>
                                                <div className="cell-aligned">
                                                    <span className={`hq-rank-disc ${rankClass}`}>
                                                        {r.currentRank <= 3 ? <Medal size={12} /> : `#${r.currentRank}`}
                                                    </span>
                                                </div>

                                                <div className="font-bold cell-aligned text-dark text-ellipsis leaderboard-user-cell">
                                                    <span className="hq-mini-avatar">{r.username?.charAt(0).toUpperCase() || "U"}</span>
                                                    <span>{r.username}</span>
                                                </div>

                                                <div className="cell-aligned">
                                                    <code className="hq-code-tag flex-cell-center gap-1">
                                                        <Code2 size={11} /> {r.mostUsedLanguage || "N/A"}
                                                    </code>
                                                </div>

                                                <div className="hq-mono-metric font-bold text-dark cell-aligned">
                                                    {r.acceptanceRate ? r.acceptanceRate.toFixed(1) : "0.0"}%
                                                </div>

                                                <div className="hq-mono-metric text-dark cell-aligned">
                                                    <Clock size={11} className="inline-spacer text-dim" />
                                                    {r.avgExecutionTime != null ? `${(r.avgExecutionTime * 1000).toFixed(0)} ms` : "—"}
                                                </div>

                                                <div className="hq-mono-metric text-dark cell-aligned">
                                                    <HardDrive size={11} className="inline-spacer text-dim" />
                                                    {r.avgMemoryUsed != null ? `${Number(r.avgMemoryUsed).toFixed(1)} MB` : "—"}
                                                </div>

                                                <div className="cell-aligned gap-1">
                                                    <span className="diff-pill easy-pill">E: {r.easySolved || 0}</span>
                                                    <span className="diff-pill med-pill">M: {r.mediumSolved || 0}</span>
                                                    <span className="diff-pill hard-pill">H: {r.hardSolved || 0}</span>
                                                </div>

                                                <div className="hq-solved-summary cell-aligned text-right justify-end font-bold">
                                                    {r.problemsSolved || 0} Solved
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB: REPORTS & SYSTEM INTELLIGENCE */}
                {activeTab === "reports" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean flex-row-header pdf-hide">
                            <div>
                                <h2>Platform Analytics & Executive Intelligence Report</h2>
                                <p>Multi-page administrative audit report aggregating real-time platform metrics, repository health, host audits, and security telemetry.</p>
                            </div>
                            <button
                                type="button"
                                className="hero-action-btn font-bold"
                                onClick={() => window.print()}
                                title="Export complete 2-page report to PDF format"
                            >
                                <Printer size={15} />
                                <span>Export PDF Report (2 Pages)</span>
                            </button>
                        </div>

                        {/* PRINTABLE REPORT CONTAINER */}
                        <div id="printable-report" className="printable-report-container">
                            {/* ========================================================================= */}
                            {/* PAGE 1: EXECUTIVE TELEMETRY & SYSTEM HEALTH REPORT                        */}
                            {/* ========================================================================= */}
                            <div className="report-pdf-page">
                                {/* PAGE 1 HEADER BANNER */}
                                <div className="report-header-banner">
                                    <div className="report-banner-left">
                                        <div className="report-logo-badge">
                                            <span className="logo-icon-box"><Code2 size={20} /></span>
                                            <div>
                                                <h1 className="report-main-title">CodeXO System Intelligence Report</h1>
                                                <span className="report-subtitle">Enterprise Telemetry, Security Audit & Infrastructure Performance</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="report-banner-right">
                                        <div className="report-meta-pill"><span className="dot bg-live"></span> System Status: HEALTHY</div>
                                        <div className="report-meta-sub">Report ID: #CXO-RPT-{Date.now().toString().slice(-6)}</div>
                                        <div className="report-meta-sub">Generated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                                    </div>
                                </div>

                                {/* KPI TELEMETRY GRID (6 CARDS) */}
                                <div className="report-kpi-grid mb-4">
                                    <div className="report-kpi-card">
                                        <div className="kpi-card-header">
                                            <span className="kpi-title">Total Developers</span>
                                            <div className="kpi-icon-badge qa-tint-blue"><Users size={15} /></div>
                                        </div>
                                        <div className="kpi-value">{reportCalculations.totalUsers}</div>
                                        <div className="kpi-breakdown">
                                            <span className="kpi-dot-item"><span className="dot bg-user"></span> Devs: <strong>{reportCalculations.stdDevsCount}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-hosts"></span> Hosts: <strong>{reportCalculations.verifiedHostsCount}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-admin"></span> Admins: <strong>{reportCalculations.adminsCount}</strong></span>
                                        </div>
                                    </div>

                                    <div className="report-kpi-card">
                                        <div className="kpi-card-header">
                                            <span className="kpi-title">Problem Repository</span>
                                            <div className="kpi-icon-badge qa-tint-green"><Database size={15} /></div>
                                        </div>
                                        <div className="kpi-value">{reportCalculations.totalProblems}</div>
                                        <div className="kpi-breakdown">
                                            <span className="kpi-dot-item"><span className="dot bg-easy"></span> Easy: <strong>{reportCalculations.easy}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-medium"></span> Med: <strong>{reportCalculations.med}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-hard"></span> Hard: <strong>{reportCalculations.hard}</strong></span>
                                        </div>
                                    </div>

                                    <div className="report-kpi-card">
                                        <div className="kpi-card-header">
                                            <span className="kpi-title">Assessment Arenas</span>
                                            <div className="kpi-icon-badge qa-tint-purple"><ClipboardList size={15} /></div>
                                        </div>
                                        <div className="kpi-value">{reportCalculations.totalContests}</div>
                                        <div className="kpi-breakdown">
                                            <span className="kpi-dot-item"><span className="dot bg-live"></span> Live: <strong>{aggregatedMetrics.liveContests}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-concluded"></span> Ended: <strong>{aggregatedMetrics.endedContests}</strong></span>
                                        </div>
                                    </div>

                                    <div className="report-kpi-card">
                                        <div className="kpi-card-header">
                                            <span className="kpi-title">Issued Credentials</span>
                                            <div className="kpi-icon-badge qa-tint-amber"><Award size={15} /></div>
                                        </div>
                                        <div className="kpi-value">{certificates.length}</div>
                                        <div className="kpi-breakdown">
                                            <span className="kpi-dot-item"><span className="dot bg-vanguard"></span> Vanguard: <strong>{pro250Count}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-senior"></span> Senior: <strong>{master500Count}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-grandmaster"></span> GM: <strong>{expert1000Count}</strong></span>
                                        </div>
                                    </div>

                                    <div className="report-kpi-card">
                                        <div className="kpi-card-header">
                                            <span className="kpi-title">Support Resolution</span>
                                            <div className="kpi-icon-badge qa-tint-cyan"><LifeBuoy size={15} /></div>
                                        </div>
                                        <div className="kpi-value">{reportCalculations.slaPct}%</div>
                                        <div className="kpi-breakdown">
                                            <span className="kpi-dot-item"><span className="dot bg-resolved"></span> Closed: <strong>{reportCalculations.resolved}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-open"></span> Open: <strong>{reportCalculations.open}</strong></span>
                                        </div>
                                    </div>

                                    <div className="report-kpi-card">
                                        <div className="kpi-card-header">
                                            <span className="kpi-title">Host Verification</span>
                                            <div className="kpi-icon-badge qa-tint-green"><ShieldCheck size={15} /></div>
                                        </div>
                                        <div className="kpi-value">{hostRequests.length}</div>
                                        <div className="kpi-breakdown">
                                            <span className="kpi-dot-item"><span className="dot bg-verified"></span> Verified: <strong>{reportCalculations.verifiedHostsCount}</strong></span>
                                            <span className="kpi-dot-item"><span className="dot bg-pending"></span> Pending: <strong>{reportCalculations.pendingHostReqs}</strong></span>
                                        </div>
                                    </div>
                                </div>

                                {/* GRAPH SECTION 1: SVG DONUT + BAR CHART + SLA GAUGE */}
                                <div className="report-charts-grid-3 mb-4">
                                    {/* CHART 1: SVG DONUT CHART FOR PROBLEM REPOSITORY */}
                                    <div className="detailed-section-card report-chart-box">
                                        <div className="card-header-styled justify-between">
                                            <div className="flex-cell-center gap-2">
                                                <BarChart3 size={14} className="text-emerald" />
                                                <h4>Problem Difficulty Concentration</h4>
                                            </div>
                                            <span className="activity-total-tag">{reportCalculations.totalProblems} Total</span>
                                        </div>
                                        <div className="chart-card-body flex-cell-center flex-column justify-between p-3">
                                            <div className="svg-donut-wrapper mb-3">
                                                <svg viewBox="0 0 160 160" className="svg-donut-chart">
                                                    <circle cx="80" cy="80" r="55" fill="none" stroke="#f4f4f5" strokeWidth="20" />
                                                    {reportCalculations.totalProblems > 0 && (
                                                        <>
                                                            <circle
                                                                cx="80" cy="80" r="55" fill="none"
                                                                stroke="#10b981" strokeWidth="20"
                                                                strokeDasharray={`${(reportCalculations.easyPct / 100) * 345.57} 345.57`}
                                                                strokeDashoffset="0"
                                                            />
                                                            <circle
                                                                cx="80" cy="80" r="55" fill="none"
                                                                stroke="#f59e0b" strokeWidth="20"
                                                                strokeDasharray={`${(reportCalculations.medPct / 100) * 345.57} 345.57`}
                                                                strokeDashoffset={`-${(reportCalculations.easyPct / 100) * 345.57}`}
                                                            />
                                                            <circle
                                                                cx="80" cy="80" r="55" fill="none"
                                                                stroke="#ef4444" strokeWidth="20"
                                                                strokeDasharray={`${(reportCalculations.hardPct / 100) * 345.57} 345.57`}
                                                                strokeDashoffset={`-${((reportCalculations.easyPct + reportCalculations.medPct) / 100) * 345.57}`}
                                                            />
                                                        </>
                                                    )}
                                                    <text x="80" y="74" textAnchor="middle" className="donut-center-val">{reportCalculations.totalProblems}</text>
                                                    <text x="80" y="92" textAnchor="middle" className="donut-center-lbl">Problems</text>
                                                </svg>
                                            </div>

                                            <div className="donut-legend-grid width-100">
                                                <div className="donut-legend-item">
                                                    <span className="legend-dot bg-easy"></span>
                                                    <span className="legend-label">Easy</span>
                                                    <span className="legend-val font-mono">{reportCalculations.easy} ({reportCalculations.easyPct}%)</span>
                                                </div>
                                                <div className="donut-legend-item">
                                                    <span className="legend-dot bg-medium"></span>
                                                    <span className="legend-label">Medium</span>
                                                    <span className="legend-val font-mono">{reportCalculations.med} ({reportCalculations.medPct}%)</span>
                                                </div>
                                                <div className="donut-legend-item">
                                                    <span className="legend-dot bg-hard"></span>
                                                    <span className="legend-label">Hard</span>
                                                    <span className="legend-val font-mono">{reportCalculations.hard} ({reportCalculations.hardPct}%)</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* CHART 2: SVG COLUMN BAR CHART FOR USER DEMOGRAPHICS */}
                                    <div className="detailed-section-card report-chart-box">
                                        <div className="card-header-styled justify-between">
                                            <div className="flex-cell-center gap-2">
                                                <Users size={14} className="text-blue" />
                                                <h4>User Demographics & Privilege Ratios</h4>
                                            </div>
                                            <span className="activity-total-tag">{reportCalculations.totalUsers} Accounts</span>
                                        </div>
                                        <div className="chart-card-body flex-cell-center flex-column justify-between p-3">
                                            <div className="svg-barchart-container mb-3" style={{ height: '140px', width: '100%' }}>
                                                <svg viewBox="0 0 300 130" className="svg-barchart">
                                                    <line x1="20" y1="20" x2="280" y2="20" stroke="#f4f4f5" strokeDasharray="3 3" />
                                                    <line x1="20" y1="50" x2="280" y2="50" stroke="#f4f4f5" strokeDasharray="3 3" />
                                                    <line x1="20" y1="80" x2="280" y2="80" stroke="#f4f4f5" strokeDasharray="3 3" />
                                                    <line x1="20" y1="105" x2="280" y2="105" stroke="#e4e4e7" strokeWidth="1.5" />

                                                    {(() => {
                                                        const maxVal = Math.max(reportCalculations.stdDevsCount, reportCalculations.verifiedHostsCount, reportCalculations.adminsCount, reportCalculations.pendingHostReqs, 1);
                                                        const hMax = 75;
                                                        const h1 = Math.max(10, Math.round((reportCalculations.stdDevsCount / maxVal) * hMax));
                                                        const h2 = Math.max(10, Math.round((reportCalculations.verifiedHostsCount / maxVal) * hMax));
                                                        const h3 = Math.max(10, Math.round((reportCalculations.adminsCount / maxVal) * hMax));
                                                        const h4 = Math.max(10, Math.round((reportCalculations.pendingHostReqs / maxVal) * hMax));
                                                        return (
                                                            <>
                                                                <rect x="30" y={105 - h1} width="36" height={h1} rx="4" fill="#3b82f6" />
                                                                <text x="48" y={Math.max(14, 105 - h1 - 5)} textAnchor="middle" className="bar-tag font-mono">{reportCalculations.stdDevsCount}</text>
                                                                <text x="48" y="122" textAnchor="middle" className="bar-axis-lbl">Devs</text>

                                                                <rect x="95" y={105 - h2} width="36" height={h2} rx="4" fill="#10b981" />
                                                                <text x="113" y={Math.max(14, 105 - h2 - 5)} textAnchor="middle" className="bar-tag font-mono">{reportCalculations.verifiedHostsCount}</text>
                                                                <text x="113" y="122" textAnchor="middle" className="bar-axis-lbl">Hosts</text>

                                                                <rect x="160" y={105 - h3} width="36" height={h3} rx="4" fill="#ef4444" />
                                                                <text x="178" y={Math.max(14, 105 - h3 - 5)} textAnchor="middle" className="bar-tag font-mono">{reportCalculations.adminsCount}</text>
                                                                <text x="178" y="122" textAnchor="middle" className="bar-axis-lbl">Admins</text>

                                                                <rect x="225" y={105 - h4} width="36" height={h4} rx="4" fill="#f59e0b" />
                                                                <text x="243" y={Math.max(14, 105 - h4 - 5)} textAnchor="middle" className="bar-tag font-mono">{reportCalculations.pendingHostReqs}</text>
                                                                <text x="243" y="122" textAnchor="middle" className="bar-axis-lbl">Pending</text>
                                                            </>
                                                        );
                                                    })()}
                                                </svg>
                                            </div>
                                            <div className="report-bar-footer-text text-dim text-xs text-center">
                                                <span className="dot bg-hosts inline-spacer"></span>
                                                Verified Hosts represent <strong>{users.length ? Math.round((reportCalculations.verifiedHostsCount / users.length) * 100) : 0}%</strong> of total user base.
                                            </div>
                                        </div>
                                    </div>

                                    {/* CHART 3: HALF-DONUT GAUGE CHART FOR SUPPORT DESK SLA */}
                                    <div className="detailed-section-card report-chart-box">
                                        <div className="card-header-styled justify-between">
                                            <div className="flex-cell-center gap-2">
                                                <Gauge size={14} className="text-cyan" />
                                                <h4>Support Ticket SLA Health</h4>
                                            </div>
                                            <span className="activity-total-tag">{reportCalculations.totalTickets} Tickets</span>
                                        </div>
                                        <div className="chart-card-body flex-cell-center flex-column justify-between p-3">
                                            <div className="svg-gauge-wrapper mb-2" style={{ width: '160px', height: '90px' }}>
                                                <svg viewBox="0 0 160 85" className="svg-gauge-chart">
                                                    <path d="M 15 75 A 65 65 0 0 1 145 75" fill="none" stroke="#f4f4f5" strokeWidth="14" strokeLinecap="round" />
                                                    <path
                                                        d="M 15 75 A 65 65 0 0 1 145 75"
                                                        fill="none"
                                                        stroke="#06b6d4"
                                                        strokeWidth="14"
                                                        strokeLinecap="round"
                                                        strokeDasharray="204.2"
                                                        strokeDashoffset={204.2 - (reportCalculations.slaPct / 100) * 204.2}
                                                    />
                                                    <text x="80" y="52" textAnchor="middle" className="gauge-val font-mono">{reportCalculations.slaPct}%</text>
                                                    <text x="80" y="68" textAnchor="middle" className="gauge-lbl">SLA Resolution Rate</text>
                                                </svg>
                                            </div>

                                            <div className="sla-status-pill-badge mb-1">
                                                <CheckCircle2 size={12} className="text-emerald" />
                                                <span>SLA Target Met ({reportCalculations.resolved} Closed / {reportCalculations.open} Open)</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="page-footer-watermark">
                                    <span>CodeXO System Telemetry • Page 1 of 2</span>
                                    <span>Confidential • Administrative Audit Ledger</span>
                                </div>
                            </div>

                            {/* ========================================================================= */}
                            {/* PAGE BREAK (ENFORCED FOR PDF GENERATION & PRINTING)                        */}
                            {/* ========================================================================= */}
                            <div className="pdf-page-break" />

                            {/* ========================================================================= */}
                            {/* PAGE 2: PERFORMANCE METRICS, TOP LEADERBOARD & INFRASTRUCTURE MATRIX      */}
                            {/* ========================================================================= */}
                            <div className="report-pdf-page">
                                {/* PAGE 2 HEADER BANNER */}
                                <div className="report-header-banner page-2-banner mb-4">
                                    <div className="report-banner-left">
                                        <div className="report-logo-badge">
                                            <span className="logo-icon-box bg-dark-pill"><Trophy size={18} /></span>
                                            <div>
                                                <h2 className="report-main-title text-md">Performance Audit & Infrastructure Matrix</h2>
                                                <span className="report-subtitle">Language Distribution, Certification Honors & Candidate Rankings</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="report-banner-right">
                                        <div className="report-meta-pill">Page 2 of 2</div>
                                    </div>
                                </div>

                                {/* DEEP METRICS ROW: STACK DIST & CERT TIERS */}
                                <div className="overview-analytics-grid mb-4">
                                    {/* MULTI-SEGMENTED PROGRAMMING LANGUAGE STACK METER */}
                                    <div className="detailed-section-card">
                                        <div className="card-header-styled justify-between">
                                            <div className="flex-cell-center gap-2">
                                                <Code2 size={14} className="text-blue" />
                                                <h4>Technology Stack & Language Distribution</h4>
                                            </div>
                                            <span className="activity-total-tag">4 Primary Runtimes</span>
                                        </div>
                                        <div className="chart-card-body">
                                            <div className="stacked-lang-bar-wrapper mb-3">
                                                <div className="stacked-lang-bar">
                                                    <div className="lang-seg java-seg" style={{ width: `${reportCalculations.javaPct}%` }} title={`Java ${reportCalculations.javaPct}%`} />
                                                    <div className="lang-seg cpp-seg" style={{ width: `${reportCalculations.cppPct}%` }} title={`C++ ${reportCalculations.cppPct}%`} />
                                                    <div className="lang-seg py-seg" style={{ width: `${reportCalculations.pythonPct}%` }} title={`Python ${reportCalculations.pythonPct}%`} />
                                                    <div className="lang-seg js-seg" style={{ width: `${reportCalculations.jsPct}%` }} title={`JavaScript ${reportCalculations.jsPct}%`} />
                                                </div>
                                            </div>

                                            <div className="lang-legend-grid">
                                                <div className="lang-chip-card">
                                                    <span className="chip-color bg-java"></span>
                                                    <div className="chip-meta">
                                                        <span className="chip-name font-bold">Java</span>
                                                        <span className="chip-val font-mono">{reportCalculations.javaPct}% share</span>
                                                    </div>
                                                </div>
                                                <div className="lang-chip-card">
                                                    <span className="chip-color bg-cpp"></span>
                                                    <div className="chip-meta">
                                                        <span className="chip-name font-bold">C++</span>
                                                        <span className="chip-val font-mono">{reportCalculations.cppPct}% share</span>
                                                    </div>
                                                </div>
                                                <div className="lang-chip-card">
                                                    <span className="chip-color bg-py"></span>
                                                    <div className="chip-meta">
                                                        <span className="chip-name font-bold">Python</span>
                                                        <span className="chip-val font-mono">{reportCalculations.pythonPct}% share</span>
                                                    </div>
                                                </div>
                                                <div className="lang-chip-card">
                                                    <span className="chip-color bg-js"></span>
                                                    <div className="chip-meta">
                                                        <span className="chip-name font-bold">JavaScript</span>
                                                        <span className="chip-val font-mono">{reportCalculations.jsPct}% share</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* CERTIFICATION RADIAL HONORS DISTRIBUTION */}
                                    <div className="detailed-section-card">
                                        <div className="card-header-styled justify-between">
                                            <div className="flex-cell-center gap-2">
                                                <Award size={14} className="text-amber" />
                                                <h4>Certification Honors & Badging Vault</h4>
                                            </div>
                                            <span className="activity-total-tag">{certificates.length} Total Issued</span>
                                        </div>
                                        <div className="chart-card-body">
                                            <div className="cert-honor-grid">
                                                <div className="honor-tier-box tier-vanguard">
                                                    <div className="tier-header">
                                                        <Trophy size={14} className="text-purple" />
                                                        <span className="tier-title">Vanguard</span>
                                                    </div>
                                                    <div className="tier-val font-mono">{pro250Count}</div>
                                                    <div className="tier-sub">250+ Solved Milestones</div>
                                                </div>

                                                <div className="honor-tier-box tier-senior">
                                                    <div className="tier-header">
                                                        <Award size={14} className="text-pink" />
                                                        <span className="tier-title">Senior</span>
                                                    </div>
                                                    <div className="tier-val font-mono">{master500Count}</div>
                                                    <div className="tier-sub">500+ Solved Milestones</div>
                                                </div>

                                                <div className="honor-tier-box tier-grandmaster">
                                                    <div className="tier-header">
                                                        <Medal size={14} className="text-red" />
                                                        <span className="tier-title">Grandmaster</span>
                                                    </div>
                                                    <div className="tier-val font-mono">{expert1000Count}</div>
                                                    <div className="tier-sub">1000+ Solved Milestones</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* TOP LEADERBOARD PERFORMERS TABLE */}
                                <div className="detailed-section-card mb-4">
                                    <div className="card-header-styled justify-between">
                                        <div className="flex-cell-center gap-2">
                                            <Trophy size={14} className="text-amber" />
                                            <h4>Top Developer Rankings & Performance Ledger</h4>
                                        </div>
                                        <span className="activity-total-tag">Top 5 Candidates</span>
                                    </div>
                                    <div className="chart-card-body">
                                        <div className="hq-table-card">
                                            <div className="hq-table-header layout-grid-report-leaderboard">
                                                <div>Rank</div>
                                                <div>Developer</div>
                                                <div>Solved</div>
                                                <div>Avg Speed</div>
                                                <div>Avg Memory</div>
                                                <div className="text-right justify-end">Total Score</div>
                                            </div>
                                            <div className="table-body-scroll">
                                                {reportCalculations.top5Performers.length === 0 ? (
                                                    <div className="hq-empty-state hq-empty-state-compact">
                                                        <Trophy size={20} />
                                                        <p>No leaderboard standings recorded yet.</p>
                                                    </div>
                                                ) : (
                                                    reportCalculations.top5Performers.map((lb, idx) => (
                                                        <div key={lb.userId || idx} className="hq-table-row layout-grid-report-leaderboard">
                                                            <div className="font-bold">
                                                                <span className={`hq-rank-disc rank-${idx === 0 ? "gold" : idx === 1 ? "silver" : "bronze"}`}>
                                                                    #{idx + 1}
                                                                </span>
                                                            </div>
                                                            <div className="font-bold text-dark flex-cell-center gap-2">
                                                                <span className="avatar-placeholder micro-avatar">{(lb.username || "U")[0].toUpperCase()}</span>
                                                                <span>{lb.username}</span>
                                                            </div>
                                                            <div>
                                                                <span className="diff-pill easy-pill font-bold">{lb.problemsSolved ?? lb.solvedCount ?? 0} solved</span>
                                                            </div>
                                                            <div className="font-mono text-dark text-xs">
                                                                <Clock size={11} className="inline-spacer text-dim" />
                                                                {lb.avgExecutionTime != null ? `${(lb.avgExecutionTime * 1000).toFixed(0)} ms` : "—"}
                                                            </div>
                                                            <div className="font-mono text-dark text-xs">
                                                                <HardDrive size={11} className="inline-spacer text-dim" />
                                                                {lb.avgMemoryUsed != null ? `${Number(lb.avgMemoryUsed).toFixed(1)} MB` : "—"}
                                                            </div>
                                                            <div className="font-mono font-bold text-red text-right justify-end">
                                                                {lb.score || 0} pts
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* COMPREHENSIVE INFRASTRUCTURE AUDIT LEDGER */}
                                <div className="detailed-section-card mb-4">
                                    <div className="card-header-styled justify-between">
                                        <div className="flex-cell-center gap-2">
                                            <FileText size={14} className="text-dark" />
                                            <h4>Platform Infrastructure Audit & Security Ledger</h4>
                                        </div>
                                        <span className="activity-total-tag">6 Modules Checked</span>
                                    </div>
                                    <div className="chart-card-body">
                                        <div className="hq-table-card">
                                            <div className="hq-table-header layout-grid-system-audit">
                                                <div>Module Component</div>
                                                <div>Total Records</div>
                                                <div>Health Rating</div>
                                                <div>Status Remarks</div>
                                            </div>
                                            <div className="table-body-scroll">
                                                <div className="hq-table-row layout-grid-system-audit">
                                                    <div className="font-bold text-dark">User Account Database</div>
                                                    <div className="font-mono">{users.length} Registered</div>
                                                    <div><span className="hq-badge state-solved"><ShieldCheck size={11} className="inline-spacer"/>100% Operational</span></div>
                                                    <div className="text-dim">{reportCalculations.verifiedHostsCount} Verified Hosts active</div>
                                                </div>
                                                <div className="hq-table-row layout-grid-system-audit">
                                                    <div className="font-bold text-dark">Algorithmic Problem Repository</div>
                                                    <div className="font-mono">{problems.length} Problems</div>
                                                    <div><span className="hq-badge state-solved"><CheckCircle2 size={11} className="inline-spacer"/>Active</span></div>
                                                    <div className="text-dim">{reportCalculations.easy} Easy, {reportCalculations.med} Med, {reportCalculations.hard} Hard</div>
                                                </div>
                                                <div className="hq-table-row layout-grid-system-audit">
                                                    <div className="font-bold text-dark">Contest & Assessment Engine</div>
                                                    <div className="font-mono">{contests.length} Arenas</div>
                                                    <div><span className="hq-badge state-solved"><CheckCircle2 size={11} className="inline-spacer"/>Ready</span></div>
                                                    <div className="text-dim">{aggregatedMetrics.liveContests} Live Contests, {reportCalculations.totalCandidatesEnrolled} Candidates</div>
                                                </div>
                                                <div className="hq-table-row layout-grid-system-audit">
                                                    <div className="font-bold text-dark">Support Ticket Management</div>
                                                    <div className="font-mono">{tickets.length} Tickets</div>
                                                    <div><span className="hq-badge state-solved">{reportCalculations.resolved}/{tickets.length} Resolved</span></div>
                                                    <div className="text-dim">Resolution SLA at {reportCalculations.slaPct}%</div>
                                                </div>
                                                <div className="hq-table-row layout-grid-system-audit">
                                                    <div className="font-bold text-dark">Host Verification Ledger</div>
                                                    <div className="font-mono">{hostRequests.length} Applications</div>
                                                    <div><span className="hq-badge state-solved"><ShieldCheck size={11} className="inline-spacer"/>Audited</span></div>
                                                    <div className="text-dim">{reportCalculations.pendingHostReqs} Pending Admin Approvals</div>
                                                </div>
                                                <div className="hq-table-row layout-grid-system-audit">
                                                    <div className="font-bold text-dark">Code Execution Judge Engine</div>
                                                    <div className="font-mono">4 Runtimes</div>
                                                    <div><span className="hq-badge state-solved"><Cpu size={11} className="inline-spacer"/>Sub-ms Latency</span></div>
                                                    <div className="text-dim">Java, C++, Python, JS active</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* EXECUTIVE SIGNATURE & CERTIFICATION SEAL */}
                                    <div className="report-signature-block">
                                        <div className="seal-left">
                                            <div className="cxo-seal-disc">
                                                <Code2 size={24} />
                                                <span>OFFICIAL SEAL</span>
                                            </div>
                                            <div className="seal-meta">
                                                <span className="seal-title">CodeXO System Intelligence Seal</span>
                                                <span className="seal-desc">Authentic Telemetry Document • Generated automatically via CodeXO Admin Control Plane</span>
                                            </div>
                                        </div>
                                        <div className="seal-right">
                                            <div className="signature-line" />
                                            <span className="signatory-name">{user?.fullName || user?.name || user?.username || "Authorized Administrator"}</span>
                                            <span className="signatory-title">Executive System Administrator</span>
                                        </div>
                                    </div>

                                <div className="page-footer-watermark">
                                    <span>CodeXO System Telemetry • Page 2 of 2</span>
                                    <span>End of Report • Confidential</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB: CREATE/EDIT PROBLEM */}
                {activeTab === "create" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean flex-row-header">
                            <div>
                                <h2>{editingId ? "Edit Problem Details" : "Add New Problem"}</h2>
                                <p>Publish a new algorithmic challenge to the platform database.</p>
                            </div>
                        </div>
                        <div className="hq-settings-card-frame">
                            <form onSubmit={handleFormSubmit} className="settings-frame-body hq-form-layout">
                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Problem Title</label>
                                        <input name="title" type="text" required value={formData.title} onChange={handleInputChange} placeholder="e.g. Merge Two Sorted Lists" />
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Topic</label>
                                        <input name="topic" type="text" required value={formData.topic} onChange={handleInputChange} placeholder="e.g. Arrays, Linked List" />
                                    </div>
                                </div>
                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Difficulty</label>
                                        <select name="difficulty" value={formData.difficulty} onChange={handleInputChange} className="hq-select-input">
                                            <option value="EASY">Easy</option>
                                            <option value="MEDIUM">Medium</option>
                                            <option value="HARD">Hard</option>
                                        </select>
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Acceptance Rate (%)</label>
                                        <input name="acceptanceRate" type="number" step="0.1" value={formData.acceptanceRate} onChange={handleInputChange} placeholder="e.g. 45.5" />
                                    </div>
                                </div>
                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Time Limit (Seconds)</label>
                                        <input name="timeLimit" type="number" step="0.1" required value={formData.timeLimit} onChange={handleInputChange} placeholder="2.0" />
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Memory Limit (MB)</label>
                                        <input name="memoryLimit" type="number" step="0.1" required value={formData.memoryLimit} onChange={handleInputChange} placeholder="256.0" />
                                    </div>
                                </div>

                                <div className="hq-input-group">
                                    <label>Problem Description (Supports Markdown)</label>
                                    <textarea name="description" required rows="5" className="hq-textarea-input" value={formData.description} onChange={handleInputChange} placeholder="Explain the problem statement..."></textarea>
                                </div>
                                <div className="hq-input-group">
                                    <label>Constraints</label>
                                    <textarea name="constraints" required rows="2" className="hq-textarea-input" value={formData.constraints} onChange={handleInputChange} placeholder="e.g. 1 <= nums.length <= 10^4"></textarea>
                                </div>
                                
                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Input Format</label>
                                        <textarea name="inputFormat" rows="2" className="hq-textarea-input" value={formData.inputFormat} onChange={handleInputChange} placeholder="Format of STD IN..."></textarea>
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Output Format</label>
                                        <textarea name="outputFormat" rows="2" className="hq-textarea-input" value={formData.outputFormat} onChange={handleInputChange} placeholder="Format of STD OUT..."></textarea>
                                    </div>
                                </div>

                                <div className="hq-input-group">
                                    <label className="flex-cell-center gap-2"><Code2 size={13} /> Starter Code Templates</label>
                                    <div className="hq-code-tabs">
                                        {CODE_TABS.map(tab => {
                                            const TabIcon = tab.icon;
                                            return (
                                                <button key={tab.key} type="button" className={`hq-code-tab-btn ${activeCodeTab === tab.key ? "active" : ""}`} onClick={() => setActiveCodeTab(tab.key)}>
                                                    <TabIcon size={13} /> {tab.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <textarea name={activeCodeTab} rows="6" className="code-textarea hq-code-tab-panel hq-textarea-input" value={formData[activeCodeTab]} onChange={handleInputChange} />
                                </div>
                                <div className="hq-form-footer-action">
                                    <button type="button" className="hq-discard-btn" onClick={handleResetForm}>Clear Form</button>
                                    <button type="submit" className="hq-submit-btn">{editingId ? "Update Problem" : "Publish Problem"}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* TAB: TEST CASES */}
                {activeTab === "testcases" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean flex-row-header">
                            <div>
                                <h2>Manage Test Cases</h2>
                                <p>Bind input and expected output test cases to existing problems in the database.</p>
                            </div>
                        </div>
                        <div className="hq-testcase-layout">
                            <div className="hq-settings-card-frame">
                                <form onSubmit={handleTestCaseSubmit} className="settings-frame-body hq-form-layout">
                                    <div className="hq-input-group">
                                        <label>Target Problem</label>
                                        <select
                                            className="hq-select-input"
                                            required
                                            value={targetProblemId}
                                            onChange={(e) => setTargetProblemId(e.target.value)}
                                        >
                                            <option value="">-- Select a Problem --</option>
                                            {problems.map(p => (
                                                <option key={p.id || p.problemId || p.problem_id} value={p.id || p.problemId || p.problem_id}>
                                                    #{p.id || p.problemId || p.problem_id} - {p.title}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Input (STDIN)</label>
                                        <textarea name="input" required rows="4" className="hq-textarea-input code-font" value={testCaseData.input} onChange={handleTestCaseChange} placeholder="Input values..."></textarea>
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Expected Output (STDOUT)</label>
                                        <textarea name="expectedOutput" required rows="4" className="hq-textarea-input code-font" value={testCaseData.expectedOutput} onChange={handleTestCaseChange} placeholder="Exact expected string output..."></textarea>
                                    </div>
                                    <div className="hq-form-row-twin">
                                        <div className="hq-input-group">
                                            <label>Time Limit override (ms)</label>
                                            <input type="number" name="timeLimit" value={testCaseData.timeLimit} onChange={handleTestCaseChange} placeholder="2000" />
                                        </div>
                                        <div className="hq-input-group" style={{ flexDirection: 'row', alignItems: 'center', marginTop: '28px' }}>
                                            <input type="checkbox" name="hidden" checked={testCaseData.hidden} onChange={handleTestCaseChange} style={{width: '18px', height: '18px'}} />
                                            <label style={{margin: 0, cursor: 'pointer'}} onClick={() => setTestCaseData(prev => ({...prev, hidden: !prev.hidden}))}>Is Hidden Test Case?</label>
                                        </div>
                                    </div>
                                    <div className="hq-form-footer-action">
                                        <button type="button" className="hq-discard-btn" onClick={() => setTestCaseData({ input: "", expectedOutput: "", hidden: false, timeLimit: 2000 })}>Clear Fields</button>
                                        <button type="submit" className="hq-submit-btn">Add Test Case</button>
                                    </div>
                                </form>
                            </div>
                            
                            <div className="hq-settings-card-frame hq-session-panel">
                                <div className="settings-frame-header">
                                    <h3>Recent Test Cases</h3>
                                </div>
                                <div className="settings-frame-body">
                                    {sessionTestCases.length === 0 ? (
                                        <div className="hq-empty-state hq-empty-state-compact">
                                            <FolderCode size={24} />
                                            <p>No test cases added this session.</p>
                                        </div>
                                    ) : (
                                        <ul className="hq-session-list custom-scroll">
                                            {sessionTestCases.map((tc) => (
                                                <li key={tc.id} className="hq-session-item">
                                                    <span className="hq-mono-metric">#{tc.problemId}</span>
                                                    <span className="hq-session-input-preview">{tc.input}</span>
                                                    {tc.hidden && <span className="hq-hidden-pill">Hidden</span>}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB: ASSESSMENTS */}
                {activeTab === "contests" && (
                    <div className="hq-view-content animate-view-entry">
                        {inspectedContest ? (
                            <div className="asm-inspector animate-view-entry">
                                <button type="button" className="asm-back-btn" onClick={() => setInspectedContest(null)}>
                                    <ChevronLeft size={14} /> Back to All Assessments
                                </button>

                                <div className="asm-inspector-hero">
                                    <div className="asm-inspector-hero-top">
                                        <div>
                                            <div className="asm-inspector-badges">
                                                {(() => {
                                                    const now = new Date();
                                                    const start = new Date(inspectedContest.startTime);
                                                    const end = new Date(inspectedContest.endTime);
                                                    if (now >= start && now <= end) return <span className="asm-badge live"><Flame size={12} /> Live Now</span>;
                                                    if (now > end) return <span className="asm-badge ended">Concluded</span>;
                                                    return <span className="asm-badge upcoming"><Clock size={12} /> Upcoming</span>;
                                                })()}
                                                <span className={`asm-badge ${inspectedContest.isPrivate ? "private" : "public"}`}>
                                                    {inspectedContest.isPrivate ? <Lock size={11} /> : <Globe size={11} />}
                                                    {inspectedContest.isPrivate ? "Private" : "Public"}
                                                </span>
                                            </div>
                                            <h2 className="asm-inspector-title">{inspectedContest.title}</h2>
                                            <p className="asm-inspector-desc">{inspectedContest.description || "No specific rules provided."}</p>
                                        </div>

                                        <div className="flex-cell-center gap-2">
                                            <button type="button" className="asm-invite-btn asm-manage-btn" onClick={() => handleOpenManageContest(inspectedContest)}>
                                                <Sliders size={14} /> <span>Manage</span>
                                            </button>
                                            {inspectedContest.isPrivate && (
                                                <button type="button" className="asm-invite-btn" disabled={sendingInvites} onClick={() => handleSendInvites(inspectedContest.id)}>
                                                    {sendingInvites ? <RefreshCw size={14} className="spinning" /> : <Send size={14} />}
                                                    <span>{sendingInvites ? "Sending..." : "Send Invitations"}</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="asm-inspector-stats-row">
                                        <div className="asm-stat-chip">
                                            <Calendar size={14} />
                                            <div><span className="asm-stat-lbl">Starts</span><strong>{new Date(inspectedContest.startTime).toLocaleString()}</strong></div>
                                        </div>
                                        <div className="asm-stat-chip">
                                            <Clock size={14} />
                                            <div><span className="asm-stat-lbl">Ends</span><strong>{new Date(inspectedContest.endTime).toLocaleString()}</strong></div>
                                        </div>
                                        <div className="asm-stat-chip">
                                            <Users size={14} />
                                            <div><span className="asm-stat-lbl">Candidates</span><strong>{inspectedContest.totalParticipants || 0} Enrolled</strong></div>
                                        </div>
                                    </div>
                                </div>
                                
                                {inspectedContest.isPrivate && inspectedContest.invitedCandidatesDetails && inspectedContest.invitedCandidatesDetails.length > 0 && (
                                    <div className="invite-status-section" style={{ marginTop: '24px', backgroundColor: '#fafafa', padding: '16px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                        <h4 className="font-bold mb-3 flex-cell-center gap-2"><Mail size={15}/> Email Delivery Status</h4>
                                        <div className="invited-email-table">
                                            <div className="invited-email-table-head" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', paddingBottom: '8px', borderBottom: '1px solid #e4e4e7', marginBottom: '8px', fontSize: '12px', color: '#71717a', fontWeight: 'bold' }}>
                                                <span>Candidate Email</span>
                                                <span>Status</span>
                                                <span>Last Attempt</span>
                                            </div>
                                            {inspectedContest.invitedCandidatesDetails.map(inv => (
                                                <div key={inv.email} className="invited-email-table-row" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr', padding: '8px 0', alignItems: 'center', fontSize: '13px' }}>
                                                    <span className="font-bold text-dark">{inv.email}</span>
                                                    <span style={{display: 'flex', alignItems: 'center'}}>
                                                        <span className={`hq-badge state-${inv.status?.toLowerCase() || 'pending'}`}>
                                                            {inv.status === "SENT" && <CheckCircle2 size={11} className="inline-spacer" />}
                                                            {inv.status === "FAILED" && <ShieldAlert size={11} className="inline-spacer" />}
                                                            {inv.status === "PENDING" && <Clock size={11} className="inline-spacer" />}
                                                            {inv.status || 'PENDING'}
                                                        </span>
                                                    </span>
                                                    <span className="text-dim">
                                                        {inv.lastAttemptAt ? new Date(inv.lastAttemptAt).toLocaleString() : "—"}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="hq-view-header-clean flex-row-header" style={{ marginTop: "24px", paddingBottom: "12px", borderBottom: 'none' }}>
                                    <h3>Live Assessment Standings</h3>
                                    <div className="flex-cell-center gap-2">
                                        <div className="hq-search-wrapper" style={{ minWidth: '180px', flex: 'none' }}>
                                            <Search size={13} className="search-tint" style={{ top: '8px', left: '10px' }} />
                                            <input type="text" placeholder="Search participant..." value={contestLbSearch} onChange={(e) => setContestLbSearch(e.target.value)} style={{ padding: '6px 28px 6px 30px', fontSize: '12px' }} />
                                            {contestLbSearch && <button type="button" aria-label="Clear Search" className="hq-search-clear-btn" style={{ top: '4px' }} onClick={() => setContestLbSearch("")}><X size={12} /></button>}
                                        </div>
                                        <button className="hq-discard-btn micro-btn" onClick={() => {}}><FileText size={13} className="inline-spacer" /> CSV</button>
                                    </div>
                                </div>

                                <div className="hq-pill-scroll custom-scroll-h mb-3">
                                    <span className="pill-group-title"><ArrowUpDown size={13} /> Sort:</span>
                                    {[{ key: "SCORE", label: "Top Score" }, { key: "SOLVED", label: "Most Solved" }, { key: "SPEED", label: "Fastest Avg Time" }, { key: "MEMORY", label: "Lowest Avg Memory" }, { key: "STRIKES", label: "Fewest Strikes" }].map(item => (
                                        <button type="button" key={item.key} className={`hq-topic-pill font-bold ${contestLbSort === item.key ? "active" : ""}`} onClick={() => setContestLbSort(item.key)}><span>{item.label}</span></button>
                                    ))}
                                </div>

                                {filteredContestLb.length >= 3 && contestLbSort === "SCORE" && contestLbStatusFilter === "ALL" && !contestLbSearch && (
                                    <div className="asm-podium">
                                        {[filteredContestLb[1], filteredContestLb[0], filteredContestLb[2]].map((lb, i) => {
                                            const place = i === 0 ? 2 : i === 1 ? 1 : 3;
                                            return (
                                                <div key={lb.userId || place} className={`asm-podium-slot place-${place}`}>
                                                    <div className="asm-podium-avatar">{lb.username?.charAt(0).toUpperCase() || "U"}</div>
                                                    <span className="asm-podium-name">{lb.username}</span>
                                                    <span className="asm-podium-score">{lb.score || 0} pts</span>
                                                    <div className="asm-podium-block"><Medal size={16} /><span>#{place}</span></div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                <div className="hq-table-card">
                                    <div className="hq-table-header layout-grid-admin-contest-lb">
                                        <div className="cell-aligned">Rank</div>
                                        <div className="cell-aligned">Candidate</div>
                                        <div className="cell-aligned">Solved</div>
                                        <div className="cell-aligned">Avg Time</div>
                                        <div className="cell-aligned">Avg Memory</div>
                                        <div className="cell-aligned">Proctoring</div>
                                        <div className="cell-aligned text-right justify-end">Score</div>
                                    </div>
                                    <div className="table-body-scroll custom-scroll">
                                        {filteredContestLb.map((lb, idx) => {
                                            const isTopThree = idx < 3 && contestLbSort === "SCORE" && contestLbStatusFilter === "ALL" && !contestLbSearch;
                                            return (
                                                <div key={lb.userId || idx} className="hq-table-row layout-grid-admin-contest-lb row-animate-in" style={{ "--row-index": idx }}>
                                                    <div className="cell-aligned font-bold">
                                                        {isTopThree ? <span className={`hq-rank-disc rank-${idx === 0 ? "gold" : idx === 1 ? "silver" : "bronze"}`}><Medal size={12} /></span> : <span className="rank-std">#{lb.rank || idx + 1}</span>}
                                                    </div>
                                                    <div className="cell-aligned font-bold text-dark leaderboard-user-cell">
                                                        <span className="avatar-placeholder micro-avatar">{lb.username?.charAt(0).toUpperCase() || "U"}</span>
                                                        <span>{lb.username}</span>
                                                    </div>
                                                    <div className="cell-aligned">
                                                        {(lb.problemsSolved != null || lb.solvedCount != null) ? <span className="diff-pill easy-pill font-bold">{lb.problemsSolved ?? lb.solvedCount} solved</span> : <span className="text-dim font-bold">—</span>}
                                                    </div>
                                                    <div className="hq-mono-metric cell-aligned font-bold text-dark">
                                                        <Clock size={11} className="inline-spacer text-dim" />{lb.avgExecutionTime != null ? `${(lb.avgExecutionTime * 1000).toFixed(0)} ms` : "—"}
                                                    </div>
                                                    <div className="hq-mono-metric cell-aligned font-bold text-dark">
                                                        <HardDrive size={11} className="inline-spacer text-dim" />{lb.avgMemoryUsed != null ? `${Number(lb.avgMemoryUsed).toFixed(1)} MB` : "—"}
                                                    </div>
                                                    <div className="cell-aligned">
                                                        {lb.autoSubmitted ? <span className="hq-badge state-attempted"><ShieldAlert size={11} className="inline-spacer" />Disqualified</span> : lb.warningStrikes > 0 ? <span className="diff-pill med-pill font-bold">{lb.warningStrikes}/5 strikes</span> : <span className="hq-badge state-solved">Clean run</span>}
                                                    </div>
                                                    <div className="hq-mono-metric cell-aligned text-right justify-end font-bold text-red">
                                                        {lb.score || 0} pts
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="hq-view-header-clean flex-row-header">
                                    <div>
                                        <h2>Assessment Arenas</h2>
                                        <p>Manage, audit, create, or inspect any public or private candidate assessment.</p>
                                    </div>
                                    <button
                                        type="button"
                                        className="hero-action-btn font-bold"
                                        onClick={() => {
                                            setEditingContestId(null);
                                            setWizardStep(1);
                                            setContestForm({
                                                title: "", description: "", startTime: "", endTime: "", durationMinutes: 60,
                                                isPrivate: false, allowedLanguages: ["JAVA", "PYTHON", "CPP", "JAVASCRIPT"],
                                                selectedProblemIds: [], customProblems: [], invitedEmailsList: []
                                            });
                                            setEmailDraft("");
                                            setEmailDraftError("");
                                            setShowCreateContestModal(true);
                                        }}
                                    >
                                        <Plus size={15} /> <span>Host New Contest</span>
                                    </button>
                                </div>

                                <div className="hq-action-bar">
                                    <div className="hq-search-wrapper">
                                        <Search size={15} className="search-tint" />
                                        <input type="text" placeholder="Search assessments by title or ID..." value={contestSearch} onChange={(e) => setContestSearch(e.target.value)} />
                                        {contestSearch && <button aria-label="Clear Search" className="hq-search-clear-btn" onClick={() => setContestSearch("")} type="button"><X size={13} /></button>}
                                    </div>

                                    <div className="hq-pill-scroll custom-scroll-h mb-0">
                                        {[{ key: "ALL", label: "All Assessments" }, { key: "LIVE", label: "Live Now" }, { key: "PUBLIC", label: "Public" }, { key: "PRIVATE", label: "Private" }].map((item) => (
                                            <button type="button" key={item.key} className={`hq-topic-pill font-bold ${contestFilter === item.key ? "active" : ""}`} onClick={() => setContestFilter(item.key)}>
                                                <span>{item.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="contests-cards-grid">
                                    {filteredAdminContests.length === 0 ? (
                                        <div className="hq-empty-state card-wide-empty">
                                            <ClipboardList size={32} />
                                            <p>No candidate assessments found matching this category.</p>
                                        </div>
                                    ) : (
                                        filteredAdminContests.map((c) => {
                                            const now = new Date();
                                            const start = new Date(c.startTime);
                                            const end = new Date(c.endTime);
                                            const isLive = now >= start && now <= end;
                                            const isEnded = now > end;

                                            return (
                                                <div key={c.id} className={`asm-card ${isLive ? "is-live" : ""}`}>
                                                    <div className="asm-card-top-accent" />
                                                    <div className="contest-card-header">
                                                        <div className="contest-status-pills">
                                                            {isLive ? <span className="contest-badge live"><Flame size={12} /> LIVE</span> : isEnded ? <span className="contest-badge ended">CONCLUDED</span> : <span className="contest-badge upcoming"><Clock size={12} /> UPCOMING</span>}
                                                            <span className={`contest-type-badge ${c.isPrivate ? "private" : "public"}`}>{c.isPrivate ? <Lock size={10} /> : <Globe size={10} />} {c.isPrivate ? "Private" : "Public"}</span>
                                                        </div>
                                                        <h3 className="contest-title">{c.title}</h3>
                                                    </div>

                                                    <p className="contest-description">{c.description || "No description provided."}</p>

                                                    <div className="contest-meta-info">
                                                        <div className="meta-info-row font-bold"><Calendar size={13} /> <span>Start: {new Date(c.startTime).toLocaleString()}</span></div>
                                                        <div className="meta-info-row font-bold"><Clock size={13} /> <span>End: {new Date(c.endTime).toLocaleString()}</span></div>
                                                        <div className="meta-info-row font-bold"><Users size={13} /> <span>{c.totalParticipants || 0} Candidates enrolled</span></div>
                                                    </div>

                                                    <div className="contest-card-footer">
                                                        <div className="flex-cell-center gap-1">
                                                            <button type="button" className="playground-icon-btn font-bold" onClick={() => handleInspectContest(c)} title="Inspect Assessment & Standings"><Eye size={13} /> <span>Standings</span></button>
                                                            <button type="button" className="playground-icon-btn font-bold edit-tint" onClick={() => handleOpenManageContest(c)} title="Manage Assessment"><Sliders size={13} /> <span>Manage</span></button>
                                                            {c.isPrivate && (
                                                                <button type="button" className="playground-icon-btn font-bold asm-mail-btn" onClick={() => handleSendInvites(c.id)} disabled={sendingInvites} title="Email all invited candidates">
                                                                    {sendingInvites ? <RefreshCw size={13} className="spinning" /> : <Mail size={13} />} <span>Invite</span>
                                                                </button>
                                                            )}
                                                            <button type="button" className="playground-icon-btn font-bold delete-tint" onClick={() => { setContestToDelete(c.id); setIsDeleteContestModalOpen(true); }} title="Delete Assessment"><Trash2 size={13} /> <span>Delete</span></button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* TAB: PROBLEM LIBRARY (MANAGE) */}
                {activeTab === "manage" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean">
                            <h2>Problem Library</h2>
                            <p>Manage, search, edit, or remove problems in the database.</p>
                        </div>

                        <div className="hq-action-bar">
                            <div className="hq-search-wrapper">
                                <Search size={15} className="search-tint" />
                                <input
                                    type="text"
                                    placeholder="Search by ID, title, or topic..."
                                    value={problemSearch}
                                    onChange={(e) => setProblemSearch(e.target.value)}
                                />
                                {problemSearch && (
                                    <button aria-label="Clear Search" className="hq-search-clear-btn" onClick={() => setProblemSearch("")} type="button">
                                        <X size={13} />
                                    </button>
                                )}
                            </div>

                            <div className="hq-filter-wrapper">
                                <Filter size={13} className="search-tint" />
                                <select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)}>
                                    <option value="ALL">All Difficulties</option>
                                    <option value="EASY">Easy</option>
                                    <option value="MEDIUM">Medium</option>
                                    <option value="HARD">Hard</option>
                                </select>
                            </div>

                            <button className="hq-export-btn" type="button" onClick={exportProblemsCSV} title="Export visible problems to CSV">
                                <Download size={13} className="inline-spacer" /> Export CSV
                            </button>

                            <span className="hq-result-count">
                                {sortedProblems.length} of {problems.length} problems
                            </span>
                        </div>

                        {selectedProblemIds.size > 0 && (
                            <div className="hq-bulk-bar">
                                <span><strong>{selectedProblemIds.size}</strong> selected</span>
                                <div className="hq-bulk-actions">
                                    <button className="hq-bulk-clear-btn" onClick={() => setSelectedProblemIds(new Set())}>Clear</button>
                                    <button className="hq-bulk-delete-btn" onClick={() => setIsBulkDeleteProblemModalOpen(true)}>
                                        <Trash2 size={13} className="inline-spacer" /> Delete Selected
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="hq-table-card">
                            <div className="hq-table-header layout-grid-admin-manage">
                                <div className="cell-aligned hq-checkbox-cell">
                                    <input
                                        type="checkbox"
                                        aria-label="Select All Problems"
                                        checked={sortedProblems.length > 0 && selectedProblemIds.size === sortedProblems.length}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedProblemIds(new Set(sortedProblems.map(p => p.id || p.problemId || p.problem_id)));
                                            } else {
                                                setSelectedProblemIds(new Set());
                                            }
                                        }}
                                    />
                                </div>
                                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleProblemSort("id")}>
                                    ID <SortIcon active={problemSortKey === "id"} dir={problemSortDir} />
                                </button>
                                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleProblemSort("title")}>
                                    Problem Title <SortIcon active={problemSortKey === "title"} dir={problemSortDir} />
                                </button>
                                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleProblemSort("topic")}>
                                    Topic <SortIcon active={problemSortKey === "topic"} dir={problemSortDir} />
                                </button>
                                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleProblemSort("difficulty")}>
                                    Difficulty <SortIcon active={problemSortKey === "difficulty"} dir={problemSortDir} />
                                </button>
                                <div className="cell-aligned text-right justify-end">Actions</div>
                            </div>

                            <div className="table-body-scroll custom-scroll">
                                {loading ? (
                                    <SkeletonRows columns={6} template="layout-grid-admin-manage" />
                                ) : sortedProblems.length === 0 ? (
                                    <div className="hq-empty-state">
                                        <Inbox size={26} />
                                        <p>No problems found.</p>
                                    </div>
                                ) : (
                                    sortedProblems.map((problem, idx) => {
                                        const pId = problem.id || problem.problemId || problem.problem_id;
                                        const diffLower = (problem.difficulty || "").toLowerCase();
                                        return (
                                            <div key={pId} className="hq-table-row layout-grid-admin-manage row-animate-in" style={{ "--row-index": idx }}>
                                                <div className="cell-aligned hq-checkbox-cell">
                                                    <input type="checkbox" aria-label={`Select Problem ${pId}`} checked={selectedProblemIds.has(pId)} onChange={() => toggleProblemSelect(pId)} />
                                                </div>
                                                <div className="hq-mono-metric text-dim cell-aligned hq-id-cell">
                                                    #{pId}
                                                    <button type="button" aria-label="Copy Problem ID" className="hq-copy-btn" title="Copy ID" onClick={() => handleCopyId(pId)}>
                                                        {copiedId === pId ? <Check size={11} /> : <Copy size={11} />}
                                                    </button>
                                                </div>
                                                <div className="font-semibold text-dark cell-aligned text-ellipsis">{problem.title}</div>
                                                <div className="cell-aligned">
                                                    <span className="hq-topic-tag">{problem.topic}</span>
                                                </div>
                                                <div className="cell-aligned">
                                                    <span className={`hq-difficulty-badge diff-${diffLower || "easy"}`}>{problem.difficulty || "EASY"}</span>
                                                </div>
                                                <div className="cell-aligned text-right justify-end adm-col-action">
                                                    <button aria-label="Edit Problem" onClick={() => handleEditClick(problem)} className="hq-action-icon-btn edit-tint" title="Edit Problem">
                                                        <Edit3 size={14} />
                                                    </button>
                                                    <button aria-label="Delete Problem" onClick={() => handleDeleteProblem(pId)} className="hq-action-icon-btn delete-tint" title="Delete Problem">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB: USERS & ROLE MANAGEMENT */}
                {activeTab === "users" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean">
                            <h2>User Directory & Role Management</h2>
                            <p>Inspect student profiles, update permissions, assign system roles, or remove accounts.</p>
                        </div>
                        
                        <div className="hq-pill-scroll custom-scroll-h mb-3">
                            <span className="pill-group-title"><Filter size={13} /> Role Filter:</span>
                            <button
                                type="button"
                                className={`hq-topic-pill font-bold ${userRoleFilter === "ALL" ? "active" : ""}`}
                                onClick={() => setUserRoleFilter("ALL")}
                            >
                                <span>All Users ({users.length})</span>
                            </button>
                            <button
                                type="button"
                                className={`hq-topic-pill font-bold ${userRoleFilter === "ADMIN" ? "active" : ""}`}
                                onClick={() => setUserRoleFilter("ADMIN")}
                            >
                                <span>Administrators ({users.filter(u => u.role === "ADMIN").length})</span>
                            </button>
                            <button
                                type="button"
                                className={`hq-topic-pill font-bold ${userRoleFilter === "VERIFIED_HOST" ? "active" : ""}`}
                                onClick={() => setUserRoleFilter("VERIFIED_HOST")}
                            >
                                <span>Verified Hosts ({users.filter(u => u.isHostVerified || u.hostVerified).length})</span>
                            </button>
                        </div>

                        <div className="hq-action-bar">
                            <div className="hq-search-wrapper">
                                <Search size={15} className="search-tint" />
                                <input
                                    type="text"
                                    placeholder="Search by ID, username, name, email, or institution..."
                                    value={userSearch}
                                    onChange={(e) => setUserSearch(e.target.value)}
                                />
                                {userSearch && (
                                    <button aria-label="Clear Search" className="hq-search-clear-btn" onClick={() => setUserSearch("")} type="button">
                                        <X size={13} />
                                    </button>
                                )}
                            </div>

                            <button className="hq-export-btn" type="button" onClick={exportUsersCSV} title="Export visible users to CSV">
                                <Download size={13} className="inline-spacer" /> Export CSV
                            </button>

                            <span className="hq-result-count">
                                Showing {sortedUsers.length} of {users.length} users
                            </span>
                        </div>

                        {selectedUserIds.size > 0 && (
                            <div className="hq-bulk-bar">
                                <span><strong>{selectedUserIds.size}</strong> selected</span>
                                <div className="hq-bulk-actions">
                                    <button className="hq-bulk-clear-btn" onClick={() => setSelectedUserIds(new Set())}>Clear</button>
                                    <button className="hq-bulk-delete-btn" onClick={() => setIsBulkDeleteUserModalOpen(true)}>
                                        <UserX size={13} className="inline-spacer" /> Delete Selected
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="hq-table-card">
                            <div className="hq-table-header layout-grid-admin-users">
                                <div className="cell-aligned hq-checkbox-cell">
                                    <input
                                        type="checkbox"
                                        aria-label="Select All Users"
                                        checked={sortedUsers.length > 0 && selectedUserIds.size === sortedUsers.length}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedUserIds(new Set(sortedUsers.map(u => u.id)));
                                            } else {
                                                setSelectedUserIds(new Set());
                                            }
                                        }}
                                    />
                                </div>
                                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleUserSort("id")}>
                                    User ID <SortIcon active={userSortKey === "id"} dir={userSortDir} />
                                </button>
                                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleUserSort("name")}>
                                    Full Name <SortIcon active={userSortKey === "name"} dir={userSortDir} />
                                </button>
                                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleUserSort("username")}>
                                    Username <SortIcon active={userSortKey === "username"} dir={userSortDir} />
                                </button>
                                <div className="cell-aligned">Host Privileges</div>
                                <div className="cell-aligned">Contact & Academic</div>
                                <div className="cell-aligned text-right justify-end">Actions</div>
                            </div>

                            <div className="table-body-scroll custom-scroll">
                                {loading ? (
                                    <SkeletonRows columns={7} template="layout-grid-admin-users" />
                                ) : sortedUsers.length === 0 ? (
                                    <div className="hq-empty-state">
                                        <Users size={26} />
                                        <p>No user accounts found matching your filter.</p>
                                    </div>
                                ) : (
                                    sortedUsers.map((u, idx) => {
                                        const isHostVerified = Boolean(u.isHostVerified || u.hostVerified);
                                        return (
                                            <div key={u.id} className="hq-table-row layout-grid-admin-users row-animate-in" style={{ "--row-index": idx }}>
                                                <div className="cell-aligned hq-checkbox-cell">
                                                    <input type="checkbox" aria-label={`Select User ${u.username}`} checked={selectedUserIds.has(u.id)} onChange={() => toggleUserSelect(u.id)} />
                                                </div>
                                                <div className="hq-mono-metric text-dim cell-aligned">USR-{u.id}</div>
                                                <div className="font-semibold text-dark cell-aligned text-ellipsis flex-cell-center gap-2">
                                                    {getProfileImageSrc(u.profilePic) ? (
                                                        <img src={getProfileImageSrc(u.profilePic)} alt="avatar" style={{width:'24px', height:'24px', borderRadius:'50%', objectFit:'cover'}} />
                                                    ) : (
                                                        <span className="hq-mini-avatar" style={{width:'24px', height:'24px', fontSize:'11px'}}>{(u.name || u.fullName || u.username || "U")[0].toUpperCase()}</span>
                                                    )}
                                                    {u.name || u.fullName || "N/A"}
                                                </div>
                                                <div className="font-bold cell-aligned text-dark flex-cell-center gap-1">
                                                    @{u.username}
                                                </div>
                                                <div className="cell-aligned">
                                                    {isHostVerified ? (
                                                        <span className="hq-badge state-solved flex-cell-center gap-1" style={{ fontSize: '11px', padding: '2px 8px' }}>
                                                            <ShieldCheck size={12} className="text-green-600" /> Host Granted
                                                        </span>
                                                    ) : (
                                                        <span className="hq-badge state-attempted flex-cell-center gap-1" style={{ fontSize: '11px', padding: '2px 8px' }}>
                                                            <ShieldBan size={12} className="text-dim" /> Standard
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="cell-aligned user-meta-cell">
                                                    <span className="text-dark text-ellipsis">{u.email}</span>
                                                    {u.institution ? (
                                                        <span className="text-dim text-xs flex-cell-center gap-1">
                                                            <GraduationCap size={11} /> {u.institution}
                                                        </span>
                                                    ) : (
                                                        <span className="text-dim text-xs">No institution</span>
                                                    )}
                                                </div>
                                                <div className="cell-aligned text-right justify-end adm-col-action">
                                                    <button
                                                        aria-label="Toggle Host Privileges"
                                                        onClick={() => handleVerifyHost(u.id, !isHostVerified)}
                                                        className={`hq-action-icon-btn ${isHostVerified ? "delete-tint" : "edit-tint"}`}
                                                        title={isHostVerified ? "Revoke Host Access" : "Grant Host Access"}
                                                    >
                                                        {isHostVerified ? <ShieldBan size={14} /> : <ShieldCheck size={14} />}
                                                    </button>
                                                    <button aria-label="Edit Profile" onClick={() => handleUserEditClick(u)} className="hq-action-icon-btn edit-tint" title="Edit Profile & Assign Role">
                                                        <Edit3 size={14} />
                                                    </button>
                                                    <button aria-label="Delete Profile" onClick={() => handleDeleteUser(u.id)} className="hq-action-icon-btn delete-tint" title="Delete User Account">
                                                        <UserX size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === "host-requests" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean flex-row-header">
                            <div>
                                <h2>Organization Host Verification Requests</h2>
                                <p>Inspect institutional verification applications submitted by developers requesting host permissions.</p>
                            </div>
                            <button
                                aria-label="Refresh Data"
                                className={`hq-icon-refresh-btn ${loading ? "spinning" : ""}`}
                                onClick={fetchTabSpecificData}
                                title="Refresh requests"
                                type="button"
                            >
                                <RefreshCw size={13} />
                            </button>
                        </div>

                        {/* TOP SUMMARY METRIC CARDS MATCHING SUPPORT PAGE */}
                        <div className="analytics-summary-grid grid-4-cols mb-4">
                            <div className="metric-card-box total-solved-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Total Applications</span>
                                        <h3 className="card-val">{hostRequests.length}</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.08)' }}><ShieldCheck size={18} /></div>
                                </div>
                                <span className="card-subtext">Submitted host applications</span>
                            </div>

                            <div className="metric-card-box streak-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Pending Review</span>
                                        <h3 className="card-val text-yellow-600">{hostRequests.filter(r => !(r.isHostVerified || r.hostVerified)).length}</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.08)' }}><Clock size={18} /></div>
                                </div>
                                <span className="card-subtext">Requires admin action</span>
                            </div>

                            <div className="metric-card-box accuracy-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Approved Hosts</span>
                                        <h3 className="card-val text-green-600">{hostRequests.filter(r => (r.isHostVerified || r.hostVerified)).length}</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#16a34a', backgroundColor: 'rgba(22, 163, 74, 0.08)' }}><ShieldCheck size={18} /></div>
                                </div>
                                <span className="card-subtext">Verification granted</span>
                            </div>

                            <div className="metric-card-box total-score-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Active System Hosts</span>
                                        <h3 className="card-val">{users.filter(u => u.isHostVerified || u.hostVerified).length}</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#8b5cf6', backgroundColor: 'rgba(139, 92, 246, 0.08)' }}><Users size={18} /></div>
                                </div>
                                <span className="card-subtext">Total active verified host accounts</span>
                            </div>
                        </div>

                        {/* SEARCH & FILTERS */}
                        <div className="hq-action-bar">
                            <div className="hq-search-wrapper">
                                <Search size={15} className="search-tint" />
                                <input
                                    type="text"
                                    placeholder="Search applications by name, username, email, or institution..."
                                    value={hostReqSearch}
                                    onChange={(e) => setHostReqSearch(e.target.value)}
                                />
                                {hostReqSearch && (
                                    <button aria-label="Clear Search" className="hq-search-clear-btn" onClick={() => setHostReqSearch("")} type="button">
                                        <X size={13} />
                                    </button>
                                )}
                            </div>

                            <div className="hq-pill-scroll custom-scroll-h mb-0">
                                <span className="pill-group-title"><Filter size={13} /> Status:</span>
                                <button
                                    type="button"
                                    className={`hq-topic-pill font-bold ${hostReqFilter === "ALL" ? "active" : ""}`}
                                    onClick={() => setHostReqFilter("ALL")}
                                >
                                    <span>All ({hostRequests.length})</span>
                                </button>
                                <button
                                    type="button"
                                    className={`hq-topic-pill font-bold ${hostReqFilter === "PENDING" ? "active" : ""}`}
                                    onClick={() => setHostReqFilter("PENDING")}
                                >
                                    <span>Pending ({hostRequests.filter(r => !(r.isHostVerified || r.hostVerified)).length})</span>
                                </button>
                                <button
                                    type="button"
                                    className={`hq-topic-pill font-bold ${hostReqFilter === "VERIFIED" ? "active" : ""}`}
                                    onClick={() => setHostReqFilter("VERIFIED")}
                                >
                                    <span>Approved ({hostRequests.filter(r => (r.isHostVerified || r.hostVerified)).length})</span>
                                </button>
                            </div>

                            <span className="hq-result-count">
                                Showing {filteredHostRequests.length} of {hostRequests.length} applications
                            </span>
                        </div>

                        {/* STRUCTURED TABLE FOR HOST REQUESTS */}
                        <div className="hq-table-card fit-screen">
                            <div className="hq-table-header layout-grid-host-requests">
                                <div className="cell-aligned">Candidate</div>
                                <div className="cell-aligned">Username & Contact</div>
                                <div className="cell-aligned">Current Host Access</div>
                                <div className="cell-aligned text-right justify-end">Actions</div>
                            </div>

                            <div className="table-body-scroll custom-scroll">
                                {loading ? (
                                    <SkeletonRows columns={4} template="layout-grid-host-requests" />
                                ) : filteredHostRequests.length === 0 ? (
                                    <div className="hq-empty-state">
                                        <ShieldCheck size={26} />
                                        <p>No organization verification requests found matching your filter.</p>
                                    </div>
                                ) : (
                                    filteredHostRequests.map((req, idx) => {
                                        const isApproved = Boolean(req.isHostVerified || req.hostVerified);
                                        return (
                                            <div key={req.id || idx} className="hq-table-row layout-grid-host-requests row-animate-in" style={{ "--row-index": idx }}>
                                                <div className="font-bold text-dark cell-aligned text-ellipsis flex-cell-center gap-2">
                                                    {getProfileImageSrc(req.profilePic) ? (
                                                        <img src={getProfileImageSrc(req.profilePic)} alt="avatar" style={{width:'32px', height:'32px', borderRadius:'50%', objectFit:'cover', flexShrink:0}} />
                                                    ) : (
                                                        <span className="hq-mini-avatar" style={{width:'32px', height:'32px', fontSize:'13px', flexShrink:0}}>{(req.fullName || req.name || req.username || "U")[0].toUpperCase()}</span>
                                                    )}
                                                    <span className="text-ellipsis font-bold" style={{fontSize: '13.5px'}}>{req.fullName || req.name || req.username}</span>
                                                </div>
                                                <div className="cell-aligned user-meta-cell">
                                                    <span className="font-bold text-dark" style={{fontSize: '13px'}}>@{req.username}</span>
                                                    <span className="text-dim text-xs text-ellipsis">{req.email}</span>
                                                </div>
                                                <div className="cell-aligned">
                                                    {isApproved ? (
                                                        <span className="hq-badge state-solved flex-cell-center gap-1" style={{ fontSize: '11px', padding: '4px 10px' }}>
                                                            <ShieldCheck size={13} className="text-emerald" /> Host Granted
                                                        </span>
                                                    ) : (
                                                        <span className="hq-badge state-attempted flex-cell-center gap-1" style={{ fontSize: '11px', padding: '4px 10px' }}>
                                                            <Clock size={13} className="text-amber" /> Pending
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="cell-aligned text-right justify-end adm-col-action gap-2">
                                                    <button
                                                        type="button"
                                                        className="hq-action-icon-btn eye-btn-tint"
                                                        title="View Submitted Application Details"
                                                        onClick={() => handleOpenHostInspect(req)}
                                                    >
                                                        <Eye size={14} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="hq-action-icon-btn accept-btn-tint"
                                                        title={isApproved ? "Host Access Active (Re-Confirm)" : "Accept & Grant Host Access"}
                                                        onClick={() => handleVerifyHost(req.id, true)}
                                                    >
                                                        <ShieldCheck size={14} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="hq-action-icon-btn reject-btn-tint"
                                                        title={!isApproved ? "Host Access Pending / Revoked" : "Reject & Revoke Host Access"}
                                                        onClick={() => handleVerifyHost(req.id, false)}
                                                    >
                                                        <ShieldBan size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB: CERTIFICATES & COURSES */}
                {activeTab === "certificates" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean flex-row-header">
                            <div>
                                <h2>Certifications & Courses Hub</h2>
                                <p>Manage certification courses, inspect candidate attempt performance ledgers, and issue verifiable credentials.</p>
                            </div>
                            <button
                                aria-label="Refresh Data"
                                className={`hq-icon-refresh-btn ${loading ? "spinning" : ""}`}
                                onClick={fetchTabSpecificData}
                                title="Refresh dataset"
                                type="button"
                            >
                                <RefreshCw size={13} />
                            </button>
                        </div>

                        <div className="hq-pill-scroll custom-scroll-h mb-3">
                            <span className="pill-group-title"><Award size={13} /> Section:</span>
                            <button
                                type="button"
                                className={`hq-topic-pill font-bold ${certSubTab === "COURSES" ? "active" : ""}`}
                                onClick={() => setCertSubTab("COURSES")}
                            >
                                <span>Certification Courses ({courses.length})</span>
                            </button>
                            <button
                                type="button"
                                className={`hq-topic-pill font-bold ${certSubTab === "ATTEMPTS" ? "active" : ""}`}
                                onClick={() => setCertSubTab("ATTEMPTS")}
                            >
                                <span>Candidate Attempts ({courseAttempts.length})</span>
                            </button>
                            <button
                                type="button"
                                className={`hq-topic-pill font-bold ${certSubTab === "ALL" ? "active" : ""}`}
                                onClick={() => setCertSubTab("ALL")}
                            >
                                <span>Issued Credentials ({certificates.length})</span>
                            </button>
                            <button
                                type="button"
                                className={`hq-topic-pill font-bold ${certSubTab === "CREATE_COURSE" ? "active" : ""}`}
                                onClick={() => {
                                    setEditingCourseId(null);
                                    setCourseForm({
                                        title: "", description: "", skill: "JAVA", isActive: true,
                                        questions: [{ questionText: "", options: ["", "", "", ""], correctOptionIndex: 0 }]
                                    });
                                    setCertSubTab("CREATE_COURSE");
                                }}
                            >
                                <span>+ Create Course</span>
                            </button>
                            <button
                                type="button"
                                className="hq-topic-pill font-bold"
                                onClick={() => setShowIssueCertModal(true)}
                            >
                                <span>+ Issue Certificate</span>
                            </button>
                        </div>

                        {/* SUB-TAB: CERTIFICATION COURSES GRID */}
                        {certSubTab === "COURSES" && (
                            <div className="animate-view-entry">
                                <div className="analytics-summary-grid mb-4">
                                    <div className="metric-card-box total-solved-box">
                                        <div className="card-inner">
                                            <div className="card-info">
                                                <span className="card-lbl">Active Courses</span>
                                                <h3 className="card-val">{courses.length}</h3>
                                            </div>
                                            <div className="card-icon-wrap"><BookOpen size={18} /></div>
                                        </div>
                                        <span className="card-subtext">Published Certifications</span>
                                    </div>

                                    <div className="metric-card-box rank-box">
                                        <div className="card-inner">
                                            <div className="card-info">
                                                <span className="card-lbl">Total Questions</span>
                                                <h3 className="card-val">
                                                    {courses.reduce((acc, c) => acc + (c.questions?.length || 0), 0)}
                                                </h3>
                                            </div>
                                            <div className="card-icon-wrap"><FileText size={18} /></div>
                                        </div>
                                        <span className="card-subtext">MCQs Across All Courses</span>
                                    </div>

                                    <div className="metric-card-box accuracy-box">
                                        <div className="card-inner">
                                            <div className="card-info">
                                                <span className="card-lbl">Candidate Attempts</span>
                                                <h3 className="card-val">{courseAttempts.length}</h3>
                                            </div>
                                            <div className="card-icon-wrap"><Users size={18} /></div>
                                        </div>
                                        <span className="card-subtext">Total Quiz Submissions</span>
                                    </div>
                                </div>

                                {courses.length === 0 ? (
                                    <div className="hq-empty-state">
                                        <BookOpen size={32} />
                                        <p>No active certification courses available right now. Build one under "+ Create Course"!</p>
                                    </div>
                                ) : (
                                    <div className="contests-cards-grid">
                                        {courses.map(course => {
                                            const courseAttemptsList = courseAttempts.filter(a => a.courseId === course.id || a.courseTitle === course.title);
                                            const coursePassedCount = courseAttemptsList.filter(a => a.passed).length;
                                            const coursePassRate = courseAttemptsList.length > 0 
                                                ? Math.round((coursePassedCount / courseAttemptsList.length) * 100) 
                                                : 0;

                                            return (
                                                <div key={course.id} className="asm-card">
                                                    <div className="asm-card-top-accent" style={{ background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }} />
                                                    <div className="contest-card-header">
                                                        <div className="contest-status-pills">
                                                            <span className="hq-badge state-solved"><CheckCircle2 size={12} className="inline-spacer"/> Auto-Certificate</span>
                                                            <span className="diff-pill med-pill">{course.skill}</span>
                                                        </div>
                                                        <h3 className="contest-title">{course.title}</h3>
                                                    </div>
                                                    <p className="contest-description">{course.description || "Test your knowledge with multiple-choice questions."}</p>
                                                    
                                                    <div className="contest-meta-info" style={{ marginTop: '10px' }}>
                                                        <div className="meta-info-row font-bold"><BookOpen size={13} /> <span>{course.questions?.length || 0} Questions</span></div>
                                                        <div className="meta-info-row font-bold"><Award size={13} /> <span>70% Passing Threshold</span></div>
                                                    </div>

                                                    {/* PERFORMANCE METRICS BOX */}
                                                    <div style={{
                                                        marginTop: '10px',
                                                        padding: '10px',
                                                        backgroundColor: '#f8fafc',
                                                        borderRadius: '8px',
                                                        border: '1px solid #e2e8f0',
                                                        display: 'grid',
                                                        gridTemplateColumns: 'repeat(3, 1fr)',
                                                        textAlign: 'center',
                                                        fontSize: '11px'
                                                    }}>
                                                        <div>
                                                            <span style={{ color: '#64748b', display: 'block', fontWeight: 600 }}>Attempts</span>
                                                            <strong style={{ color: '#0f172a', fontSize: '13px' }}>{courseAttemptsList.length}</strong>
                                                        </div>
                                                        <div>
                                                            <span style={{ color: '#64748b', display: 'block', fontWeight: 600 }}>Passed</span>
                                                            <strong style={{ color: '#16a34a', fontSize: '13px' }}>{coursePassedCount}</strong>
                                                        </div>
                                                        <div>
                                                            <span style={{ color: '#64748b', display: 'block', fontWeight: 600 }}>Pass Rate</span>
                                                            <strong style={{ color: '#2563eb', fontSize: '13px' }}>
                                                                {courseAttemptsList.length > 0 ? `${coursePassRate}%` : 'N/A'}
                                                            </strong>
                                                        </div>
                                                    </div>

                                                    {/* ADMIN ACTIONS */}
                                                    <div className="contest-card-footer" style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #e4e4e7' }}>
                                                        <div className="flex-cell-center gap-2 w-full justify-between">
                                                            <button 
                                                                type="button" 
                                                                className="playground-icon-btn font-bold edit-tint" 
                                                                onClick={() => handleEditCourse(course)}
                                                            >
                                                                <Edit3 size={13} /> Edit
                                                            </button>
                                                            <button 
                                                                type="button" 
                                                                className="playground-icon-btn font-bold text-blue" 
                                                                style={{ color: '#2563eb' }}
                                                                onClick={() => {
                                                                    setAttemptCourseFilter(course.title);
                                                                    setCertSubTab("ATTEMPTS");
                                                                }}
                                                            >
                                                                <Eye size={13} /> Performance
                                                            </button>
                                                            <button 
                                                                type="button" 
                                                                className="playground-icon-btn font-bold delete-tint" 
                                                                onClick={() => { setCourseToDelete(course.id); setIsDeleteCourseModalOpen(true); }}
                                                            >
                                                                <Trash2 size={13} /> Delete
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* SUB-TAB: CANDIDATE PERFORMANCE & ATTEMPTS TABLE */}
{certSubTab === "ATTEMPTS" && (
    <div className="animate-view-entry">
        {/* KPI Cards */}
        <div className="analytics-summary-grid mb-4">
            <div className="metric-card-box total-solved-box">
                <div className="card-inner">
                    <div className="card-info">
                        <span className="card-lbl">Total Attempts</span>
                        <h3 className="card-val">{courseAttempts.length}</h3>
                    </div>
                    <div className="card-icon-wrap"><Users size={18} /></div>
                </div>
                <span className="card-subtext">All Candidate Submissions</span>
            </div>

            <div className="metric-card-box accuracy-box">
                <div className="card-inner">
                    <div className="card-info">
                        <span className="card-lbl">Passed Attempts</span>
                        <h3 className="card-val" style={{ color: '#16a34a' }}>
                            {courseAttempts.filter(a => a.passed).length}
                        </h3>
                    </div>
                    <div className="card-icon-wrap"><CheckCircle2 size={18} /></div>
                </div>
                <span className="card-subtext">Score Threshold Achieved</span>
            </div>

            <div className="metric-card-box rank-box">
                <div className="card-inner">
                    <div className="card-info">
                        <span className="card-lbl">Failed Attempts</span>
                        <h3 className="card-val" style={{ color: '#ef4444' }}>
                            {courseAttempts.filter(a => !a.passed).length}
                        </h3>
                    </div>
                    <div className="card-icon-wrap"><XCircle size={18} /></div>
                </div>
                <span className="card-subtext">Below Passing Threshold</span>
            </div>
        </div>

        {/* Action Controls */}
        <div className="hq-action-bar">
            <div className="hq-search-wrapper">
                <Search size={15} className="search-tint" />
                <input
                    type="text"
                    placeholder="Search candidate, email, or course..."
                    value={attemptSearch}
                    onChange={(e) => setAttemptSearch(e.target.value)}
                />
                {attemptSearch && (
                    <button aria-label="Clear Search" className="hq-search-clear-btn" onClick={() => setAttemptSearch("")} type="button">
                        <X size={13} />
                    </button>
                )}
            </div>

            <div className="hq-input-group mb-0" style={{ width: '200px' }}>
                <select
                    className="hq-select-input font-bold"
                    value={attemptCourseFilter}
                    onChange={(e) => setAttemptCourseFilter(e.target.value)}
                >
                    <option value="ALL">All Courses</option>
                    {courses.map(c => (
                        <option key={c.id} value={c.title}>{c.title}</option>
                    ))}
                </select>
            </div>

            <div className="hq-pill-scroll custom-scroll-h mb-0">
                {[
                    { key: "ALL", label: "All Statuses" },
                    { key: "PASSED", label: "Passed Only" },
                    { key: "FAILED", label: "Failed Only" }
                ].map(item => (
                    <button
                        type="button"
                        key={item.key}
                        className={`hq-topic-pill font-bold ${attemptStatusFilter === item.key ? "active" : ""}`}
                        onClick={() => setAttemptStatusFilter(item.key)}
                    >
                        <span>{item.label}</span>
                    </button>
                ))}
            </div>

            <button className="hq-export-btn" type="button" onClick={exportAttemptsCSV} title="Export candidate attempts to CSV">
                <Download size={13} className="inline-spacer" /> Export CSV
            </button>

            <span className="hq-result-count">
                Showing {sortedAttempts.length} of {courseAttempts.length} attempts
            </span>
        </div>

        {/* Table Card */}
        <div className="hq-table-card">
            <div className="hq-table-header layout-grid-admin-course-attempts">
                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleAttemptSort("username")}>
                    Candidate Handle <SortIcon active={attemptSortKey === "username"} dir={attemptSortDir} />
                </button>
                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleAttemptSort("courseTitle")}>
                    Course Title <SortIcon active={attemptSortKey === "courseTitle"} dir={attemptSortDir} />
                </button>
                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleAttemptSort("scorePercent")}>
                    Score Achieved <SortIcon active={attemptSortKey === "scorePercent"} dir={attemptSortDir} />
                </button>
                <div className="cell-aligned">Assessment Status</div>
                <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleAttemptSort("attemptedAt")}>
                    Attempt Date <SortIcon active={attemptSortKey === "attemptedAt"} dir={attemptSortDir} />
                </button>
            </div>

            <div className="table-body-scroll custom-scroll">
                {loading ? (
                    <SkeletonRows columns={5} template="layout-grid-admin-course-attempts" />
                ) : sortedAttempts.length === 0 ? (
                    <div className="hq-empty-state">
                        <Users size={26} />
                        <p>No candidate attempt history matching your filters.</p>
                    </div>
                ) : (
                    sortedAttempts.map((attempt, idx) => (
                        <div key={attempt.id || idx} className="hq-table-row layout-grid-admin-course-attempts row-animate-in" style={{ "--row-index": idx }}>
                            {/* Column 1: Candidate */}
                            <div className="cell-aligned text-ellipsis flex-cell-center gap-2">
                                <span className="avatar-placeholder micro-avatar">
                                    {(attempt.username || "U")[0].toUpperCase()}
                                </span>
                                <div style={{ overflow: 'hidden' }}>
                                    <strong className="text-dark font-bold text-ellipsis block">{attempt.username}</strong>
                                    <span className="text-dim text-xs text-ellipsis block">{attempt.userEmail}</span>
                                </div>
                            </div>

                            {/* Column 2: Course Title */}
                            <div className="cell-aligned text-ellipsis flex-cell-center gap-2">
                                <span className="diff-pill med-pill micro-badge" style={{ fontSize: '10px' }}>
                                    {attempt.courseSkill || 'COURSE'}
                                </span>
                                <span className="font-bold text-dark text-ellipsis">{attempt.courseTitle}</span>
                            </div>

                            {/* Column 3: Score */}
                            <div className="cell-aligned font-bold hq-mono-metric">
                                <span style={{ color: attempt.passed ? '#16a34a' : '#ef4444', fontSize: '13.5px' }}>
                                    {attempt.scorePercent}%
                                </span>
                                <span className="text-dim text-xs ml-1">
                                    ({attempt.correctCount}/{attempt.totalQuestions})
                                </span>
                            </div>

                            {/* Column 4: Status */}
                            <div className="cell-aligned">
                                <span className={`hq-badge ${attempt.passed ? 'state-solved' : 'state-attempted'}`}>
                                    {attempt.passed ? (
                                        <><CheckCircle2 size={11} className="inline-spacer" /> PASSED</>
                                    ) : (
                                        <><XCircle size={11} className="inline-spacer" /> FAILED</>
                                    )}
                                </span>
                            </div>

                            {/* Column 5: Date */}
                            <div className="cell-aligned hq-mono-metric text-dim cert-date-cell">
                                <Calendar size={13} className="cert-date-icon" />
                                <div className="cert-date-stacked">
                                    <span className="cert-date-part">
                                        {new Date(attempt.attemptedAt).toLocaleDateString()}
                                    </span>
                                    <span className="cert-time-part">
                                        {new Date(attempt.attemptedAt).toLocaleTimeString([], {
                                            hour: '2-digit', minute: '2-digit'
                                        })}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    </div>
)}
                        {/* SUB-TAB: PLATFORM ISSUED CREDENTIALS */}
                        {certSubTab === "ALL" && (
                            <div className="animate-view-entry">
                                <div className="analytics-summary-grid">
                                    <div className="metric-card-box total-solved-box">
                                        <div className="card-inner">
                                            <div className="card-info">
                                                <span className="card-lbl">Total Issued</span>
                                                <h3 className="card-val">{animatedTotalCerts}</h3>
                                            </div>
                                            <div className="card-icon-wrap"><Award size={18} /></div>
                                        </div>
                                        <span className="card-subtext">Verified Platform Badges</span>
                                    </div>

                                    <div className="metric-card-box rank-box">
                                        <div className="card-inner">
                                            <div className="card-info">
                                                <span className="card-lbl">Vanguard (250+)</span>
                                                <h3 className="card-val">{pro250Count}</h3>
                                            </div>
                                            <div className="card-icon-wrap"><Trophy size={18} /></div>
                                        </div>
                                        <span className="card-subtext">Pro Milestones Earned</span>
                                    </div>

                                    <div className="metric-card-box accuracy-box">
                                        <div className="card-inner">
                                            <div className="card-info">
                                                <span className="card-lbl">Senior & Grandmaster</span>
                                                <h3 className="card-val">{master500Count + expert1000Count}</h3>
                                            </div>
                                            <div className="card-icon-wrap"><CheckCircle2 size={18} /></div>
                                        </div>
                                        <span className="card-subtext">500+ & 1000+ Solved Milestones</span>
                                    </div>
                                </div>

                                <div className="hq-action-bar">
                                    <div className="hq-search-wrapper">
                                        <Search size={15} className="search-tint" />
                                        <input
                                            type="text"
                                            placeholder="Filter by Candidate, Email, Title, or Hash..."
                                            value={certSearch}
                                            onChange={(e) => setCertSearch(e.target.value)}
                                        />
                                        {certSearch && (
                                            <button aria-label="Clear Search" className="hq-search-clear-btn" onClick={() => setCertSearch("")} type="button">
                                                <X size={13} />
                                            </button>
                                        )}
                                    </div>

                                    <button className="hq-export-btn" type="button" onClick={exportCertificatesCSV} title="Export visible certifications to CSV">
                                        <Download size={13} className="inline-spacer" /> Export CSV
                                    </button>

                                    <span className="hq-result-count">
                                        Showing {sortedCertificates.length} of {certificates.length} credentials
                                    </span>
                                </div>

                                <div className="hq-table-card">
                                    <div className="hq-table-header layout-grid-admin-certs">
                                        <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleCertSort("title")}>
                                            Milestone Title <SortIcon active={certSortKey === "title"} dir={certSortDir} />
                                        </button>
                                        <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleCertSort("username")}>
                                            Candidate Handle <SortIcon active={certSortKey === "username"} dir={certSortDir} />
                                        </button>
                                        <div className="cell-aligned">Verification Hash</div>
                                        <button type="button" className="cell-aligned hq-sortable-header" onClick={() => handleCertSort("issuedAt")}>
                                            Claimed Date <SortIcon active={certSortKey === "issuedAt"} dir={certSortDir} />
                                        </button>
                                        <div className="cell-aligned text-right justify-end">Actions</div>
                                    </div>

                                    <div className="table-body-scroll custom-scroll">
                                        {loading ? (
                                            <SkeletonRows columns={5} template="layout-grid-admin-certs" />
                                        ) : sortedCertificates.length === 0 ? (
                                            <div className="hq-empty-state">
                                                <Award size={26} />
                                                <p>No certification history matching your criteria.</p>
                                            </div>
                                        ) : (
                                            sortedCertificates.map((cert, idx) => (
                                                <div key={cert.id || cert.certificateHash} className="hq-table-row layout-grid-admin-certs row-animate-in" style={{ "--row-index": idx }}>
                                                    <div className="font-bold text-dark cell-aligned flex-cell-center gap-2">
                                                        <Award size={15} style={{ color: '#ef4444', flexShrink: 0 }} />
                                                        <span className="cert-title-text">{cert.title}</span>
                                                    </div>
                                                    <div className="cell-aligned user-meta-cell">
                                                        <strong className="text-dark font-semibold">{cert.username}</strong>
                                                        <span className="text-dim text-xs">{cert.userEmail}</span>
                                                    </div>
                                                    <div className="cell-aligned">
                                                        <code className="hq-code-tag hq-hash-code">
                                                            {cert.certificateHash}
                                                        </code>
                                                    </div>
                                                    <div className="cell-aligned hq-mono-metric text-dim cert-date-cell">
                                                        <Calendar size={13} className="cert-date-icon" />
                                                        <div className="cert-date-stacked">
                                                            <span className="cert-date-part">
                                                                {new Date(cert.issuedAt).toLocaleDateString()}
                                                            </span>
                                                            <span className="cert-time-part">
                                                                {new Date(cert.issuedAt).toLocaleTimeString([], {
                                                                    hour: '2-digit', minute: '2-digit', second: '2-digit'
                                                                })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="cell-aligned text-right justify-end adm-col-action">
                                                        <button
                                                            onClick={() => setSelectedCertModal(cert)}
                                                            className="cert-inspect-btn"
                                                            title="Inspect Certificate Details"
                                                            aria-label="Inspect Certificate"
                                                        >
                                                            Inspect <ExternalLink size={11} className="inline-spacer" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* SUB-TAB: CREATE / EDIT COURSE BUILDER */}
                        {certSubTab === "CREATE_COURSE" && (
                            <div className="hq-settings-card-frame animate-view-entry">
                                <form onSubmit={handleCreateCourseSubmit} className="settings-frame-body hq-form-layout">
                                    <div className="hq-form-row-twin">
                                        <div className="hq-input-group">
                                            <label>Course Title</label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="e.g. Java Fundamentals Certification"
                                                value={courseForm.title}
                                                onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                                            />
                                        </div>
                                        <div className="hq-input-group">
                                            <label>Primary Skill Tag</label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="JAVA, REACT, PYTHON..."
                                                value={courseForm.skill}
                                                onChange={(e) => setCourseForm({ ...courseForm, skill: e.target.value.toUpperCase() })}
                                            />
                                        </div>
                                    </div>

                                    <div className="hq-input-group">
                                        <label>Course Description & Objectives</label>
                                        <textarea
                                            rows="3"
                                            required
                                            className="hq-textarea-input"
                                            placeholder="Explain what topics are covered in this certification quiz..."
                                            value={courseForm.description}
                                            onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                                        />
                                    </div>

                                    <div className="flex-row-header" style={{ marginTop: "16px", marginBottom: "12px" }}>
                                        <h4 className="settings-sub-heading" style={{ margin: 0, border: "none" }}>Quiz Questions ({courseForm.questions.length})</h4>
                                        <button type="button" className="playground-icon-btn font-bold" onClick={handleAddCourseQuestion}>
                                            <Plus size={13} /> Add Question
                                        </button>
                                    </div>

                                    <div className="course-questions-list custom-scroll" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                        {courseForm.questions.map((q, qIndex) => (
                                            <div key={qIndex} className="course-q-card" style={{ padding: "16px", border: "1px solid #e4e4e7", borderRadius: "8px", backgroundColor: "#fafafa" }}>
                                                <div className="flex-row-header mb-2">
                                                    <span className="font-bold text-dark">Question #{qIndex + 1}</span>
                                                    {courseForm.questions.length > 1 && (
                                                        <button aria-label="Delete Question" type="button" className="hq-search-clear-btn text-red" onClick={() => handleRemoveCourseQuestion(qIndex)}>
                                                            <Trash2 size={13} />
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="hq-input-group mb-3">
                                                    <input
                                                        type="text"
                                                        required
                                                        placeholder="Enter multiple-choice question text..."
                                                        value={q.questionText}
                                                        onChange={(e) => handleQuestionTextChange(qIndex, e.target.value)}
                                                    />
                                                </div>

                                                <div className="hq-form-row-twin" style={{ gap: "12px" }}>
                                                    {q.options.map((opt, optIdx) => (
                                                        <div key={optIdx} className="hq-input-group mb-1">
                                                            <label style={{ fontSize: "11px" }}>Option #{optIdx + 1}</label>
                                                            <input
                                                                type="text"
                                                                required
                                                                placeholder={`Option ${optIdx + 1} text`}
                                                                value={opt}
                                                                onChange={(e) => handleOptionTextChange(qIndex, optIdx, e.target.value)}
                                                            />
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="hq-input-group mt-3 mb-0" style={{ width: "200px" }}>
                                                    <label style={{ fontSize: "11px" }}>Correct Answer Option</label>
                                                    <select
                                                        className="hq-select-input font-bold"
                                                        value={q.correctOptionIndex}
                                                        onChange={(e) => handleCorrectOptionChange(qIndex, e.target.value)}
                                                    >
                                                        <option value={0}>Option #1</option>
                                                        <option value={1}>Option #2</option>
                                                        <option value={2}>Option #3</option>
                                                        <option value={3}>Option #4</option>
                                                    </select>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="hq-form-footer-action">
                                        <button type="button" className="hq-discard-btn" onClick={() => setCertSubTab("COURSES")}>Cancel</button>
                                        <button type="submit" className="hq-submit-btn" disabled={creatingCourse}>
                                            {creatingCourse ? "Publishing..." : "Publish Certification Course"}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB: SUPPORT DESK */}
                {activeTab === "support" && (
                    <div className="hq-view-content animate-view-entry">
                        <div className="hq-view-header-clean flex-row-header">
                            <div>
                                <h2>Support Helpdesk</h2>
                                <p>Manage candidate queries, technical bugs, account issues, and respond directly.</p>
                            </div>
                            <button
                                aria-label="Refresh Data"
                                className={`hq-icon-refresh-btn ${loading ? "spinning" : ""}`}
                                onClick={fetchTabSpecificData}
                                title="Refresh tickets"
                                type="button"
                            >
                                <RefreshCw size={13} />
                            </button>
                        </div>

                        <div className="analytics-summary-grid grid-4-cols">
                            <div className="metric-card-box total-solved-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Total Tickets</span>
                                        <h3 className="card-val">{tickets.length}</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.08)' }}><MessageSquare size={18} /></div>
                                </div>
                                <span className="card-subtext">All time queries</span>
                            </div>

                            <div className="metric-card-box streak-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Open / Progress</span>
                                        <h3 className="card-val text-yellow-600">{tickets.filter(t => t.status === "OPEN" || t.status === "IN_PROGRESS").length}</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.08)' }}><AlertCircle size={18} /></div>
                                </div>
                                <span className="card-subtext">Requires attention</span>
                            </div>

                            <div className="metric-card-box accuracy-box">
                                <div className="card-inner">
                                    <div className="card-info">
                                        <span className="card-lbl">Resolved</span>
                                        <h3 className="card-val text-green-600">{tickets.filter(t => t.status === "RESOLVED" || t.status === "CLOSED").length}</h3>
                                    </div>
                                    <div className="card-icon-wrap" style={{ color: '#16a34a', backgroundColor: 'rgba(22, 163, 74, 0.08)' }}><CheckCircle2 size={18} /></div>
                                </div>
                                <span className="card-subtext">Successfully closed</span>
                            </div>

                            <div className="metric-card-box">
                                <div className="card-inner">
                                    <div className="card-info" style={{ width: '100%' }}>
                                        <span className="card-lbl mb-2">Category Breakdown</span>
                                        <div className="support-category-breakdown custom-scroll">
                                            {Object.entries(ticketCategoryCounts).length > 0 ? (
                                                Object.entries(ticketCategoryCounts)
                                                    .sort((a, b) => b[1] - a[1])
                                                    .slice(0, 3)
                                                    .map(([cat, count], idx) => (
                                                        <div key={idx} className="support-cat-row">
                                                            <span className="support-cat-name text-ellipsis" title={cat}>{cat}</span>
                                                            <span className="support-cat-count font-mono font-bold bg-gray-100 rounded px-2">{count}</span>
                                                        </div>
                                                    ))
                                            ) : (
                                                <span className="text-dim text-xs">No data yet</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="hq-action-bar">
                            <div className="hq-search-wrapper">
                                <Search size={15} className="search-tint" />
                                <input
                                    type="text"
                                    placeholder="Search tickets by ID, username, or subject..."
                                    value={ticketSearch}
                                    onChange={(e) => setTicketSearch(e.target.value)}
                                />
                                {ticketSearch && (
                                    <button aria-label="Clear Search" className="hq-search-clear-btn" onClick={() => setTicketSearch("")} type="button">
                                        <X size={13} />
                                    </button>
                                )}
                            </div>
                            <span className="hq-result-count">
                                {filteredTickets.length} of {tickets.length} tickets
                            </span>
                        </div>

                        <div className="hq-pill-scroll custom-scroll-h mb-3">
                            <span className="pill-group-title"><Filter size={13} /> Status:</span>
                            {[
                                { key: "ALL", label: "All Tickets" },
                                { key: "OPEN", label: "Open" },
                                { key: "IN_PROGRESS", label: "In Progress" },
                                { key: "RESOLVED", label: "Resolved" },
                                { key: "CLOSED", label: "Closed" }
                            ].map(item => (
                                <button
                                    type="button"
                                    key={item.key}
                                    className={`hq-topic-pill font-bold ${ticketFilter === item.key ? "active" : ""}`}
                                    onClick={() => setTicketFilter(item.key)}
                                >
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>

                        {selectedTicketIds.size > 0 && (
                            <div className="hq-bulk-bar">
                                <span><strong>{selectedTicketIds.size}</strong> selected</span>
                                <div className="hq-bulk-actions">
                                    <button className="hq-bulk-clear-btn" onClick={() => setSelectedTicketIds(new Set())}>Clear</button>
                                    <button className="hq-bulk-delete-btn" onClick={() => setIsBulkDeleteTicketModalOpen(true)}>
                                        <Trash2 size={13} className="inline-spacer" /> Delete Selected
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="hq-table-card">
                            <div className="hq-table-header layout-grid-admin-support">
                                <div className="cell-aligned hq-checkbox-cell">
                                    <input
                                        type="checkbox"
                                        aria-label="Select All Tickets"
                                        checked={filteredTickets.length > 0 && selectedTicketIds.size === filteredTickets.length}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedTicketIds(new Set(filteredTickets.map(t => t.id)));
                                            } else {
                                                setSelectedTicketIds(new Set());
                                            }
                                        }}
                                    />
                                </div>
                                <div className="cell-aligned">Ticket ID</div>
                                <div className="cell-aligned">Candidate</div>
                                <div className="cell-aligned">Subject / Category</div>
                                <div className="cell-aligned">Status</div>
                                <div className="cell-aligned">Date</div>
                                <div className="cell-aligned text-right justify-end">Actions</div>
                            </div>

                            <div className="table-body-scroll custom-scroll">
                                {loading ? (
                                    <SkeletonRows columns={7} template="layout-grid-admin-support" />
                                ) : filteredTickets.length === 0 ? (
                                    <div className="hq-empty-state">
                                        <LifeBuoy size={26} />
                                        <p>No tickets found matching your search or filters.</p>
                                    </div>
                                ) : (
                                    filteredTickets.map((tkt, idx) => (
                                        <div key={tkt.id} className="hq-table-row layout-grid-admin-support row-animate-in" style={{ "--row-index": idx }}>
                                            <div className="cell-aligned hq-checkbox-cell">
                                                <input type="checkbox" aria-label={`Select Ticket ${tkt.id}`} checked={selectedTicketIds.has(tkt.id)} onChange={() => toggleTicketSelect(tkt.id)} />
                                            </div>
                                            <div className="hq-mono-metric font-bold text-dark cell-aligned">
                                                {tkt.ticketId || tkt.id}
                                                <button type="button" aria-label="Copy Ticket ID" className="hq-copy-btn" style={{ marginLeft: '6px' }} title="Copy Ticket ID" onClick={() => handleCopyId(tkt.ticketId || tkt.id)}>
                                                    {copiedId === (tkt.ticketId || tkt.id) ? <Check size={11} /> : <Copy size={11} />}
                                                </button>
                                            </div>
                                            <div className="font-bold cell-aligned text-dark text-ellipsis leaderboard-user-cell">
                                                <span className="hq-mini-avatar">{tkt.username?.charAt(0).toUpperCase() || "U"}</span>
                                                <span>{tkt.username}</span>
                                            </div>
                                            <div className="cell-aligned user-meta-cell">
                                                <strong className="text-dark font-semibold text-ellipsis">{tkt.subject}</strong>
                                                <span className="text-dim text-xs flex-cell-center gap-1"><Tag size={10} /> {tkt.category}</span>
                                            </div>
                                            <div className="cell-aligned">
                                                <span className={`ticket-status-badge status-${tkt.status?.toLowerCase()}`}>
                                                    {tkt.status}
                                                </span>
                                            </div>
                                            <div className="hq-mono-metric font-bold text-dim cell-aligned">
                                                {new Date(tkt.createdAt).toLocaleDateString()}
                                            </div>
                                            <div className="cell-aligned text-right justify-end adm-col-action">
                                                <button aria-label="Reply to Ticket" onClick={() => handleInspectTicketModal(tkt)} className="hq-action-icon-btn edit-tint" title="Inspect & Respond to Ticket">
                                                    <Edit3 size={14} />
                                                </button>
                                                <button aria-label="Delete Ticket" onClick={() => { setTicketToDelete(tkt.id); setIsDeleteTicketModalOpen(true); }} className="hq-action-icon-btn delete-tint" title="Delete Ticket">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

            </main>

            {/* MODALS */}
            {/* Create/Edit Assessment Modal */}
            {showCreateContestModal && (
                <div className="admin-modal-backdrop" onClick={() => { setShowCreateContestModal(false); setEditingContestId(null); }}>
                    <div className="admin-modal-card hq-settings-card-frame contest-wizard-width" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <ClipboardList size={16} />
                                <h3>{editingContestId ? "Manage Assessment" : "Host New Assessment"} — Step {wizardStep} of 4</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => { setShowCreateContestModal(false); setEditingContestId(null); }}>
                                <X size={14} />
                            </button>
                        </div>

                        <div className="wizard-progress-bar">
                            <div className="wizard-progress-fill" style={{ width: `${(wizardStep / 4) * 100}%` }} />
                        </div>

                        <div className="settings-frame-body">
                            <form onSubmit={handleCreateContestSubmit} onKeyDown={(e) => {
                                if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
                                    e.preventDefault();
                                }
                            }}>
                                {wizardStep === 1 && (
                                    <div className="wizard-step-content animate-view-entry">
                                        <h4 className="settings-sub-heading">Step 1: General Assessment Info</h4>
                                        <div className="hq-input-group">
                                            <label className="font-bold">Assessment Title</label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="e.g. CodeXO Technical Arena 2026"
                                                value={contestForm.title}
                                                onChange={(e) => setContestForm({ ...contestForm, title: e.target.value })}
                                            />
                                        </div>
                                        <div className="hq-input-group">
                                            <label className="font-bold">Assessment Description & Rules</label>
                                            <textarea
                                                rows="4"
                                                className="hq-textarea-input"
                                                placeholder="Provide detailed instructions, rules, and scoring system details..."
                                                value={contestForm.description}
                                                onChange={(e) => setContestForm({ ...contestForm, description: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                )}

                                {wizardStep === 2 && (
                                    <div className="wizard-step-content animate-view-entry">
                                        <h4 className="settings-sub-heading">Step 2: Schedule & Access Controls</h4>
                                        <div className="hq-form-row-twin">
                                            <div className="hq-input-group">
                                                <label className="font-bold">Start Date & Time</label>
                                                <input
                                                    type="datetime-local"
                                                    required
                                                    value={contestForm.startTime}
                                                    onChange={(e) => setContestForm({ ...contestForm, startTime: e.target.value })}
                                                />
                                            </div>
                                            <div className="hq-input-group">
                                                <label className="font-bold">End Date & Time</label>
                                                <input
                                                    type="datetime-local"
                                                    required
                                                    value={contestForm.endTime}
                                                    onChange={(e) => setContestForm({ ...contestForm, endTime: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        <div className="hq-input-group">
                                            <label className="font-bold"><Gauge size={12} className="inline-spacer" />Test Duration Per Candidate (minutes)</label>
                                            <input
                                                type="number"
                                                min="5"
                                                step="5"
                                                required
                                                placeholder="e.g. 60"
                                                value={contestForm.durationMinutes}
                                                onChange={(e) => setContestForm({ ...contestForm, durationMinutes: e.target.value })}
                                            />
                                            <span className="asm-field-hint"><Clock size={12} /> Once a candidate enters the workspace, their personal countdown runs for this many minutes (or until the assessment window closes, whichever comes first).</span>
                                        </div>

                                        <div className="hq-input-group">
                                            <label className="font-bold">Visibility Type</label>
                                            <div className="asm-visibility-toggle">
                                                <button
                                                    type="button"
                                                    className={`asm-visibility-opt ${!contestForm.isPrivate ? "active" : ""}`}
                                                    onClick={() => setContestForm({ ...contestForm, isPrivate: false })}
                                                >
                                                    <Globe size={16} />
                                                    <div>
                                                        <strong>Public</strong>
                                                        <span>Open for anyone to join</span>
                                                    </div>
                                                </button>
                                                <button
                                                    type="button"
                                                    className={`asm-visibility-opt ${contestForm.isPrivate ? "active" : ""}`}
                                                    onClick={() => setContestForm({ ...contestForm, isPrivate: true })}
                                                >
                                                    <Lock size={16} />
                                                    <div>
                                                        <strong>Private</strong>
                                                        <span>Invite only via email</span>
                                                    </div>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {wizardStep === 3 && (
                                    <div className="wizard-step-content animate-view-entry">
                                        <h4 className="settings-sub-heading">Step 3: Problems & Test Cases</h4>

                                        <div className="hq-code-tabs mb-3">
                                            <button
                                                type="button"
                                                className={`hq-code-tab-btn font-bold ${problemMode === "LIBRARY" ? "active" : ""}`}
                                                onClick={() => setProblemMode("LIBRARY")}
                                            >
                                                <BookOpen size={13} /> Select from Library ({contestForm.selectedProblemIds.length})
                                            </button>
                                            <button
                                                type="button"
                                                className={`hq-code-tab-btn font-bold ${problemMode === "CUSTOM" ? "active" : ""}`}
                                                onClick={() => setProblemMode("CUSTOM")}
                                            >
                                                <FolderPlus size={13} /> Create Custom Problem ({contestForm.customProblems.length})
                                            </button>
                                        </div>

                                        {problemMode === "LIBRARY" ? (
                                            <div className="hq-input-group">
                                                <label className="font-bold">Select Problems From Database</label>
                                                <div className="wizard-problem-selector custom-scroll">
                                                    {problems.map((prob) => {
                                                        const pId = prob.id || prob.problemId;
                                                        const isSelected = contestForm.selectedProblemIds.includes(pId);
                                                        return (
                                                            <div
                                                                key={pId}
                                                                className={`problem-select-row ${isSelected ? "selected" : ""}`}
                                                                onClick={() => {
                                                                    const updated = isSelected
                                                                        ? contestForm.selectedProblemIds.filter((id) => id !== pId)
                                                                        : [...contestForm.selectedProblemIds, pId];
                                                                    setContestForm({ ...contestForm, selectedProblemIds: updated });
                                                                }}
                                                                role="button"
                                                                tabIndex={0}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                                        e.preventDefault();
                                                                        const updated = isSelected
                                                                            ? contestForm.selectedProblemIds.filter((id) => id !== pId)
                                                                            : [...contestForm.selectedProblemIds, pId];
                                                                        setContestForm({ ...contestForm, selectedProblemIds: updated });
                                                                    }
                                                                }}
                                                            >
                                                                {isSelected ? <CheckSquare size={14} className="text-red" /> : <Square size={14} />}
                                                                <span className="idx-tag font-bold">#{pId}</span>
                                                                <strong className="text-dark font-bold">{prob.title}</strong>
                                                                <span className={`hq-diff-indicator label-${prob.difficulty?.toLowerCase()} ml-auto font-bold`}>
                                                                    {prob.difficulty}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="custom-problem-creator-box">
                                                <div className="hq-form-row-twin">
                                                    <div className="hq-input-group">
                                                        <label className="font-bold">Problem Title</label>
                                                        <input
                                                            type="text"
                                                            placeholder="e.g. Reverse Binary Tree"
                                                            value={newCustomProblem.title}
                                                            onChange={(e) => setNewCustomProblem({ ...newCustomProblem, title: e.target.value })}
                                                        />
                                                    </div>
                                                    <div className="hq-form-row-twin" style={{ gap: '10px' }}>
                                                        <div className="hq-input-group">
                                                            <label className="font-bold">Difficulty</label>
                                                            <select
                                                                className="hq-select-input font-bold"
                                                                value={newCustomProblem.difficulty}
                                                                onChange={(e) => setNewCustomProblem({ ...newCustomProblem, difficulty: e.target.value })}
                                                            >
                                                                <option value="EASY">Easy</option>
                                                                <option value="MEDIUM">Medium</option>
                                                                <option value="HARD">Hard</option>
                                                            </select>
                                                        </div>
                                                        <div className="hq-input-group">
                                                            <label className="font-bold">Marks / Points</label>
                                                            <input
                                                                type="number"
                                                                min="1"
                                                                className="hq-select-input font-bold"
                                                                placeholder="e.g. 15"
                                                                value={newCustomProblem.totalPoints}
                                                                onChange={(e) => setNewCustomProblem({ ...newCustomProblem, totalPoints: parseInt(e.target.value) || 0 })}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="hq-input-group">
                                                    <label className="font-bold">Problem Description</label>
                                                    <textarea
                                                        rows="3"
                                                        className="hq-textarea-input"
                                                        placeholder="Describe challenge logic..."
                                                        value={newCustomProblem.description}
                                                        onChange={(e) => setNewCustomProblem({ ...newCustomProblem, description: e.target.value })}
                                                    />
                                                </div>

                                                <div className="hq-input-group">
                                                    <label className="font-bold">Constraints</label>
                                                    <textarea
                                                        rows="2"
                                                        className="hq-textarea-input"
                                                        placeholder="e.g., 1 <= nums.length <= 10^4"
                                                        value={newCustomProblem.constraints}
                                                        onChange={(e) => setNewCustomProblem({ ...newCustomProblem, constraints: e.target.value })}
                                                    />
                                                </div>

                                                <div className="hq-input-group">
                                                    <label className="flex-cell-center gap-2 font-bold"><Code2 size={13} /> Starter Code Templates</label>
                                                    <div className="hq-code-tabs">
                                                        {CODE_TABS.map(tab => {
                                                            const TabIcon = tab.icon;
                                                            return (
                                                                <button
                                                                    key={tab.key}
                                                                    type="button"
                                                                    className={`hq-code-tab-btn font-bold ${activeCustomCodeTab === tab.key ? "active" : ""}`}
                                                                    onClick={() => setActiveCustomCodeTab(tab.key)}
                                                                >
                                                                    <TabIcon size={13} /> {tab.label}
                                                                    {newCustomProblem[tab.key]?.trim() && <span className="hq-code-tab-dot" />}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                    <textarea
                                                        name={activeCustomCodeTab}
                                                        rows="6"
                                                        className="code-textarea hq-code-tab-panel hq-textarea-input"
                                                        value={newCustomProblem[activeCustomCodeTab]}
                                                        onChange={(e) => setNewCustomProblem({ ...newCustomProblem, [activeCustomCodeTab]: e.target.value })}
                                                    />
                                                </div>

                                                <div className="hq-input-group">
                                                    <label className="font-bold">Allowed Languages for this Problem</label>
                                                    <div className="lang-checkbox-grid">
                                                        {["JAVA", "PYTHON", "CPP", "JAVASCRIPT"].map((lang) => {
                                                            const isChecked = newCustomProblem.allowedLanguages.includes(lang);
                                                            return (
                                                                <div
                                                                    key={lang}
                                                                    className={`lang-check-card ${isChecked ? "checked" : ""}`}
                                                                    role="button"
                                                                    tabIndex={0}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                                            e.preventDefault();
                                                                            const updated = isChecked
                                                                                ? newCustomProblem.allowedLanguages.filter((l) => l !== lang)
                                                                                : [...newCustomProblem.allowedLanguages, lang];
                                                                            setNewCustomProblem({ ...newCustomProblem, allowedLanguages: updated });
                                                                        }
                                                                    }}
                                                                    onClick={() => {
                                                                        const updated = isChecked
                                                                            ? newCustomProblem.allowedLanguages.filter((l) => l !== lang)
                                                                            : [...newCustomProblem.allowedLanguages, lang];
                                                                        setNewCustomProblem({ ...newCustomProblem, allowedLanguages: updated });
                                                                    }}
                                                                >
                                                                    {isChecked ? <CheckSquare size={13} className="text-red" /> : <Square size={13} />}
                                                                    <span className="font-bold">{lang}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                <div className="hq-input-group">
                                                    <div className="flex-row-header mb-1">
                                                        <label className="font-bold">Test Cases ({newCustomProblem.testCases.length})</label>
                                                        <button
                                                            type="button"
                                                            className="playground-icon-btn font-bold"
                                                            onClick={handleAddTestCaseToCustomProb}
                                                        >
                                                            <Plus size={12} /> Add Test Case
                                                        </button>
                                                    </div>

                                                    <div className="custom-testcases-scroll custom-scroll">
                                                        {newCustomProblem.testCases.map((tc, tcIdx) => (
                                                            <div key={tcIdx} className="custom-tc-card">
                                                                <div className="flex-row-header mb-1">
                                                                    <span className="pill-group-title font-bold">Test Case #{tcIdx + 1}</span>
                                                                    {newCustomProblem.testCases.length > 1 && (
                                                                        <button
                                                                            aria-label="Remove Test Case"
                                                                            type="button"
                                                                            className="hq-search-clear-btn text-red"
                                                                            onClick={() => handleRemoveTestCaseFromCustomProb(tcIdx)}
                                                                        >
                                                                            <Trash2 size={12} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                                <div className="hq-form-row-twin">
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Input (STDIN)"
                                                                        value={tc.input}
                                                                        onChange={(e) => {
                                                                            const updated = [...newCustomProblem.testCases];
                                                                            updated[tcIdx].input = e.target.value;
                                                                            setNewCustomProblem({ ...newCustomProblem, testCases: updated });
                                                                        }}
                                                                    />
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Expected Output (STDOUT)"
                                                                        value={tc.expectedOutput}
                                                                        onChange={(e) => {
                                                                            const updated = [...newCustomProblem.testCases];
                                                                            updated[tcIdx].expectedOutput = e.target.value;
                                                                            setNewCustomProblem({ ...newCustomProblem, testCases: updated });
                                                                        }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="hq-submit-btn micro-btn mb-3 font-bold"
                                                    onClick={handleAddCustomProblemToContest}
                                                >
                                                    <Plus size={13} /> Attach Custom Problem
                                                </button>

                                                {contestForm.customProblems.length > 0 && (
                                                    <div className="added-custom-probs-list">
                                                        <span className="pill-group-title font-bold">Added Custom Problems:</span>
                                                        {contestForm.customProblems.map((cp, idx) => (
                                                            <div key={cp.id} className="added-prob-chip">
                                                                <span><strong>{cp.title}</strong> ({cp.difficulty}) — {cp.testCases.length} Test cases</span>
                                                                <button aria-label="Remove Attached Problem" className="hq-search-clear-btn" style={{position:'relative'}} onClick={() => handleRemoveCustomProblem(idx)}><X size={13} className="chip-remove" /></button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {wizardStep === 4 && (
                                    <div className="wizard-step-content animate-view-entry">
                                        <h4 className="settings-sub-heading">Step 4: Confirmation & Invites</h4>

                                        {contestForm.isPrivate && (
                                            <div className="hq-input-group">
                                                <label className="font-bold">Invited Candidate Emails</label>
                                                <div className="email-add-row">
                                                    <input
                                                        type="email"
                                                        placeholder="candidate@example.com"
                                                        value={emailDraft}
                                                        onChange={(e) => { setEmailDraft(e.target.value); setEmailDraftError(""); }}
                                                        onKeyDown={(e) => {
                                                            if (e.key === "Enter") { e.preventDefault(); handleAddInviteEmail(); }
                                                        }}
                                                    />
                                                    <button type="button" className="hq-submit-btn micro-btn font-bold" onClick={handleAddInviteEmail}>
                                                        <Plus size={13} /> Add
                                                    </button>
                                                </div>
                                                {emailDraftError && <span className="asm-field-hint email-error-hint"><X size={12} /> {emailDraftError}</span>}
                                                <span className="asm-field-hint"><Mail size={12} /> Each candidate added below will receive their own unique access code by email once you publish or click "Send Email" on the assessment card.</span>

                                                {contestForm.invitedEmailsList.length > 0 && (
                                                    <div className="invited-email-table">
                                                        <div className="invited-email-table-head">
                                                            <span>#</span>
                                                            <span>Email Address</span>
                                                            <span></span>
                                                        </div>
                                                        {contestForm.invitedEmailsList.map((em, i) => (
                                                            <div key={em} className="invited-email-table-row">
                                                                <span className="font-mono text-dim">{i + 1}</span>
                                                                <span className="font-bold text-dark">{em}</span>
                                                                <button aria-label="Remove Candidate" type="button" className="hq-search-clear-btn" onClick={() => handleRemoveInviteEmail(em)} title="Remove">
                                                                    <Trash2 size={12} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        <div className="contest-summary-preview">
                                            <h5 className="font-bold">Summary Review</h5>
                                            <ul>
                                                <li><strong>Title:</strong> {contestForm.title || "—"}</li>
                                                <li><strong>Schedule:</strong> {contestForm.startTime} to {contestForm.endTime}</li>
                                                <li><strong>Duration Per Candidate:</strong> {contestForm.durationMinutes || "—"} minutes</li>
                                                <li><strong>Access:</strong> {contestForm.isPrivate ? "Private (Invite Only)" : "Public"}</li>
                                                {contestForm.isPrivate && <li><strong>Invited Candidates:</strong> {contestForm.invitedEmailsList.length}</li>}
                                                <li><strong>Selected Library Problems:</strong> {contestForm.selectedProblemIds.length}</li>
                                                <li><strong>Created Custom Problems:</strong> {contestForm.customProblems.length}</li>
                                                <li><strong>Allowed Languages:</strong> {contestForm.allowedLanguages.join(", ")}</li>
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                <div className="hq-form-footer-action justify-between">
                                    {wizardStep > 1 ? (
                                        <button type="button" className="hq-discard-btn font-bold" onClick={() => setWizardStep((prev) => prev - 1)}>
                                            <ChevronLeft size={14} /> Back
                                        </button>
                                    ) : <div />}

                                    {wizardStep < 4 && (
                                        <button key="next-btn" type="button" className="hq-submit-btn font-bold" onClick={handleWizardNextStep}>
                                            Next Step <ChevronRight size={14} />
                                        </button>
                                    )}
                                    
                                    {wizardStep === 4 && (
                                        <button key="submit-btn" type="submit" className="hq-submit-btn font-bold" disabled={loading}>
                                            {loading ? (editingContestId ? "Saving Changes..." : "Publishing Arena...") : (editingContestId ? "Save Changes" : "Publish Assessment")}
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Assessment Modal */}
            {isDeleteContestModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsDeleteContestModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Trash2 size={15} />
                                <h3>Delete Assessment</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsDeleteContestModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                Are you sure you want to delete Assessment #{contestToDelete}? This will erase all participant data and submissions.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsDeleteContestModalOpen(false)} className="hq-discard-btn font-bold">
                                    Cancel
                                </button>
                                <button type="button" className="hq-submit-btn font-bold" onClick={confirmDeleteContest}>
                                    Delete Assessment
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* User Edit & Role Management Modal */}
            {isUserModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsUserModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame cert-inspect-modal-width" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <User size={15} />
                                <h3>Edit Profile & Roles</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsUserModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>

                        <div className="settings-frame-body custom-scroll">
                            <div className="admin-user-edit-header mb-3 flex-cell-center gap-2" style={{paddingBottom: '16px', borderBottom: '1px solid #e4e4e7', flexWrap: 'wrap'}}>
                                {getProfileImageSrc(selectedUser.profilePic) ? (
                                    <img src={getProfileImageSrc(selectedUser.profilePic)} alt="avatar" style={{width:'48px', height:'48px', borderRadius:'12px', objectFit:'cover'}} />
                                ) : (
                                    <div className="avatar-placeholder" style={{width:'48px', height:'48px', fontSize:'18px'}}>{(selectedUser.name || selectedUser.username || "U")[0].toUpperCase()}</div>
                                )}
                                <div style={{flex: 1, minWidth: '150px'}}>
                                    <h4 style={{margin: 0, fontSize: '16px'}}>{selectedUser.name}</h4>
                                    <span className="text-dim text-xs">@{selectedUser.username}</span>
                                </div>

                                <div className="flex-cell-center gap-2" style={{flexWrap: 'wrap'}}>
                                    {/* Host Access Permission Dropdown */}
                                    <div className="modern-role-selector">
                                        <Building2 size={14} className="m-role-icon" style={{color: selectedUser.isHostVerified ? '#16a34a' : '#71717a'}} />
                                        <select 
                                            className="m-role-select" 
                                            value={selectedUser.isHostVerified ? "true" : "false"} 
                                            onChange={(e) => handleVerifyHost(selectedUser.id, e.target.value === "true")}
                                            style={{ 
                                                backgroundColor: selectedUser.isHostVerified ? 'rgba(22, 163, 74, 0.05)' : '#fff', 
                                                color: selectedUser.isHostVerified ? '#16a34a' : '#18181b', 
                                                borderColor: selectedUser.isHostVerified ? 'rgba(22, 163, 74, 0.2)' : '#e4e4e7'
                                            }}
                                        >
                                            <option value="false">No Hosting Access</option>
                                            <option value="true">Assessment Host</option>
                                        </select>
                                        <ChevronDown size={14} className="m-role-chevron" />
                                    </div>

                                    {/* Existing Role Dropdown */}
                                    <div className="modern-role-selector">
                                        <ShieldCheck size={14} className="m-role-icon" style={{color: selectedUser.role === 'ADMIN' ? '#ef4444' : '#71717a'}} />
                                        <select 
                                            className="m-role-select" 
                                            value={selectedUser.role} 
                                            onChange={(e) => handleRoleChange(selectedUser.id, e.target.value)}
                                            style={{ 
                                                backgroundColor: selectedUser.role === 'ADMIN' ? 'rgba(239,68,68,0.05)' : '#fff', 
                                                color: selectedUser.role === 'ADMIN' ? '#ef4444' : '#18181b', 
                                                borderColor: selectedUser.role === 'ADMIN' ? 'rgba(239,68,68,0.2)' : '#e4e4e7'
                                            }}
                                        >
                                            <option value="USER">Standard User</option>
                                            <option value="ADMIN">System Admin</option>
                                        </select>
                                        <ChevronDown size={14} className="m-role-chevron" />
                                    </div>
                                </div>
                            </div>

                            <form onSubmit={handleUserEditSubmit} className="hq-form-layout">
                                <h4 className="settings-sub-heading">Primary Identity</h4>
                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Full Name</label>
                                        <input type="text" name="name" required value={selectedUser.name} onChange={handleUserInputChange} />
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Username</label>
                                        <input type="text" name="username" required value={selectedUser.username} onChange={handleUserInputChange} />
                                    </div>
                                </div>

                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Email Address</label>
                                        <input type="email" name="email" required value={selectedUser.email} onChange={handleUserInputChange} />
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Phone Number</label>
                                        <input type="tel" name="phone" value={selectedUser.phone} onChange={handleUserInputChange} placeholder="+91 98765 43210" />
                                    </div>
                                </div>

                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Gender</label>
                                        <select name="gender" value={selectedUser.gender} onChange={handleUserInputChange} className="hq-select-input">
                                            <option value="">Select Gender</option>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Non-Binary">Non-Binary</option>
                                            <option value="Prefer not to say">Prefer not to say</option>
                                        </select>
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Date of Birth</label>
                                        <input type="date" name="birthDate" value={selectedUser.birthDate || ""} onChange={handleUserInputChange} />
                                    </div>
                                </div>

                                <div className="hq-input-group">
                                    <label>Location</label>
                                    <input type="text" name="location" value={selectedUser.location} onChange={handleUserInputChange} placeholder="e.g. Nashik, Maharashtra" />
                                </div>

                                {selectedUser.organizationDetails && (
                                    <div className="org-details-box custom-scroll" style={{marginBottom: '16px'}}>
                                        <span className="font-bold flex-cell-center gap-1 mb-1" style={{color:'#18181b'}}><Building2 size={13}/> Registered Organization Details:</span>
                                        {selectedUser.organizationDetails}
                                        <div style={{marginTop: '10px'}}>
                                            {selectedUser.isHostVerified ? (
                                                <span className="hq-badge status-resolved flex-cell-center gap-1"><ShieldCheck size={12}/> Verified Host</span>
                                            ) : (
                                                <span className="hq-badge status-pending flex-cell-center gap-1"><Clock size={12}/> Pending Approval</span>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <h4 className="settings-sub-heading" style={{ marginTop: '16px' }}>Academic Background</h4>
                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Institution / College</label>
                                        <input type="text" name="institution" value={selectedUser.institution} onChange={handleUserInputChange} placeholder="e.g. K.K. Wagh Institute" />
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Degree / Course</label>
                                        <input type="text" name="degree" value={selectedUser.degree} onChange={handleUserInputChange} placeholder="e.g. B.Tech Computer Engineering" />
                                    </div>
                                </div>

                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label>Graduation Year</label>
                                        <input type="number" name="graduationYear" value={selectedUser.graduationYear} onChange={handleUserInputChange} placeholder="2027" />
                                    </div>
                                    <div className="hq-input-group">
                                        <label>Preferred Primary Language</label>
                                        <select name="preferredLanguage" value={selectedUser.preferredLanguage} onChange={handleUserInputChange} className="hq-select-input">
                                            <option value="JAVA">Java</option>
                                            <option value="PYTHON">Python</option>
                                            <option value="CPP">C++</option>
                                            <option value="JAVASCRIPT">JavaScript</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="hq-input-group">
                                    <label>Skills & Tech Stack (comma separated)</label>
                                    <input type="text" name="skills" value={selectedUser.skills} onChange={handleUserInputChange} placeholder="Java, DSA, React, SQL" />
                                </div>

                                <div className="hq-input-group">
                                    <label>Bio / About Me</label>
                                    <textarea name="bio" rows="2" className="hq-textarea-input" value={selectedUser.bio} onChange={handleUserInputChange} placeholder="Brief user intro..." />
                                </div>

                                <h4 className="settings-sub-heading" style={{ marginTop: '12px' }}>Social Links</h4>
                                <div className="hq-form-row-twin">
                                    <div className="hq-input-group">
                                        <label><Github size={12} className="inline-spacer"/>GitHub Profile URL</label>
                                        <input type="url" name="githubUrl" value={selectedUser.githubUrl} onChange={handleUserInputChange} placeholder="https://github.com/username" />
                                    </div>
                                    <div className="hq-input-group">
                                        <label><Linkedin size={12} className="inline-spacer"/>LinkedIn Profile URL</label>
                                        <input type="url" name="linkedinUrl" value={selectedUser.linkedinUrl} onChange={handleUserInputChange} placeholder="https://linkedin.com/in/username" />
                                    </div>
                                </div>

                                <div className="hq-input-group">
                                    <label><Globe size={12} className="inline-spacer"/>Portfolio / Website URL</label>
                                    <input type="url" name="portfolioUrl" value={selectedUser.portfolioUrl} onChange={handleUserInputChange} placeholder="https://yourportfolio.dev" />
                                </div>

                                <div className="hq-form-footer-action">
                                    <button type="button" onClick={() => setIsUserModalOpen(false)} className="hq-discard-btn font-bold">Cancel</button>
                                    <button type="submit" className="hq-submit-btn font-bold">Save Changes</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* TICKET INSPECTION & RESPONSE MODAL */}
            {selectedTicket && (
                <div className="admin-modal-backdrop" onClick={() => setSelectedTicket(null)}>
                    <div className="admin-modal-card hq-settings-card-frame ticket-thread-modal-width" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <MessageSquare size={16} />
                                <h3>{selectedTicket.ticketId || `Ticket #${selectedTicket.id}`}</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setSelectedTicket(null)}>
                                <X size={14} />
                            </button>
                        </div>

                        <div className="settings-frame-body ticket-thread-body custom-scroll">
                            <div className="ticket-thread-meta-row">
                                <span className={`ticket-status-badge status-${selectedTicket.status?.toLowerCase()}`}>{selectedTicket.status}</span>
                                <span className="diff-pill font-bold ticket-category-pill">{selectedTicket.category}</span>
                                <span className="ticket-card-date"><Calendar size={11} className="inline-spacer" />Opened {new Date(selectedTicket.createdAt).toLocaleString()}</span>
                            </div>

                            <h4 className="ticket-thread-subject">{selectedTicket.subject}</h4>

                            <div className="ticket-thread-list">
                                <div className="ticket-msg-bubble user-bubble">
                                    <div className="ticket-msg-header">
                                        <span className="avatar-placeholder micro-avatar">{selectedTicket.username?.charAt(0).toUpperCase() || "U"}</span>
                                        <div>
                                            <strong>@{selectedTicket.username}</strong>
                                            <span className="ticket-msg-time">{new Date(selectedTicket.createdAt).toLocaleString()}</span>
                                        </div>
                                    </div>
                                    <p>{selectedTicket.description}</p>
                                </div>

                                {(selectedTicket.status === "RESOLVED" || selectedTicket.status === "CLOSED") && selectedTicket.adminResponse && (
                                    <div className="ticket-msg-bubble support-bubble">
                                        <div className="ticket-msg-header">
                                            <span className="avatar-placeholder micro-avatar support-avatar"><LifeBuoy size={14} /></span>
                                            <div>
                                                <strong>CodeXO Support</strong>
                                                <span className="ticket-msg-time">
                                                    {selectedTicket.resolvedAt ? new Date(selectedTicket.resolvedAt).toLocaleString() : "Response Sent"}
                                                </span>
                                            </div>
                                        </div>
                                        <p>{selectedTicket.adminResponse}</p>
                                        <span className="ticket-resolved-tag"><CheckCircle2 size={12} className="inline-spacer" />Ticket {selectedTicket.status === "CLOSED" ? "closed" : "resolved"}</span>
                                    </div>
                                )}
                            </div>

                            <div className="ticket-message-box" style={{ marginTop: '8px', backgroundColor: '#ffffff', padding: '20px', border: '1px solid #e4e4e7', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
                                <h4 className="settings-sub-heading" style={{ marginBottom: '16px' }}>Manage Ticket Resolution</h4>
                                
                                <div className="hq-input-group mb-3">
                                    <label className="font-bold">Admin Response / Notes (Optional)</label>
                                    <textarea
                                        rows="4"
                                        className="hq-textarea-input code-font"
                                        style={{ fontSize: '13px', lineHeight: '1.6' }}
                                        placeholder="Type your message to the candidate or resolution notes here..."
                                        value={adminReplyText}
                                        onChange={(e) => setAdminReplyText(e.target.value)}
                                    />
                                </div>

                                <div className="hq-input-group mb-0">
                                    <label className="font-bold">Update Ticket Status</label>
                                    <select
                                        className="hq-select-input font-bold"
                                        value={editTicketStatus}
                                        onChange={(e) => setEditTicketStatus(e.target.value)}
                                    >
                                        <option value="OPEN">Open</option>
                                        <option value="IN_PROGRESS">In Progress</option>
                                        <option value="RESOLVED">Resolved</option>
                                        <option value="CLOSED">Closed</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="hq-form-footer-action justify-between" style={{ padding: '16px 24px', backgroundColor: '#fafafa', borderTop: '1px solid #e4e4e7' }}>
                            <span className="asm-field-hint">Last updated: {new Date(selectedTicket.updatedAt || selectedTicket.createdAt).toLocaleString()}</span>
                            <div className="flex-cell-center gap-2">
                                <button type="button" className="hq-discard-btn font-bold" onClick={() => setSelectedTicket(null)}>Cancel</button>
                                <button 
                                    type="button" 
                                    className="hq-submit-btn font-bold flex-cell-center gap-1" 
                                    disabled={updatingTicket}
                                    onClick={submitTicketUpdate}
                                >
                                    {updatingTicket ? <RefreshCw size={14} className="spinning inline-spacer" /> : <CheckCircle2 size={14} className="inline-spacer" />}
                                    {updatingTicket ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* General Delete Modal */}
            {isDeleteModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsDeleteModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <UserX size={15} />
                                <h3>Confirm Deletion</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsDeleteModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                Are you sure you want to delete this user? This action is permanent and cannot be undone.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsDeleteModalOpen(false)} className="hq-discard-btn font-bold">Cancel</button>
                                <button type="button" className="hq-submit-btn font-bold" onClick={confirmDeleteUser}>Delete User</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* General Delete Problem Modal */}
            {isDeleteProblemModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsDeleteProblemModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Trash2 size={15} />
                                <h3>Confirm Deletion</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsDeleteProblemModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                Are you sure you want to delete this problem? All associated test cases and submissions will also be deleted.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsDeleteProblemModalOpen(false)} className="hq-discard-btn font-bold">Cancel</button>
                                <button type="button" className="hq-submit-btn font-bold" onClick={confirmDeleteProblem}>Delete Problem</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* General Delete Ticket Modal */}
            {isDeleteTicketModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsDeleteTicketModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Trash2 size={15} />
                                <h3>Delete Support Ticket</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsDeleteTicketModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                Are you sure you want to completely remove this ticket? This action is permanent.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsDeleteTicketModalOpen(false)} className="hq-discard-btn font-bold">Cancel</button>
                                <button type="button" className="hq-submit-btn font-bold" onClick={confirmDeleteTicket}>Delete Ticket</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* BULK DELETE MODALS */}
            {isBulkDeleteProblemModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsBulkDeleteProblemModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Trash2 size={15} />
                                <h3>Confirm Bulk Deletion</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsBulkDeleteProblemModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                You're about to permanently delete <strong>{selectedProblemIds.size}</strong> problem(s). All associated submissions and test cases will also be removed.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsBulkDeleteProblemModalOpen(false)} className="hq-discard-btn font-bold">Cancel</button>
                                <button type="button" className="hq-submit-btn font-bold" disabled={bulkDeleting} onClick={confirmBulkDeleteProblems}>
                                    {bulkDeleting ? "Deleting..." : `Delete ${selectedProblemIds.size} Problem(s)`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isBulkDeleteUserModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsBulkDeleteUserModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <UserX size={15} />
                                <h3>Confirm Bulk Deletion</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsBulkDeleteUserModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                You're about to permanently delete <strong>{selectedUserIds.size}</strong> user account(s). This action cannot be undone.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsBulkDeleteUserModalOpen(false)} className="hq-discard-btn font-bold">Cancel</button>
                                <button type="button" className="hq-submit-btn font-bold" disabled={bulkDeleting} onClick={confirmBulkDeleteUsers}>
                                    {bulkDeleting ? "Deleting..." : `Delete ${selectedUserIds.size} User(s)`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isBulkDeleteTicketModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsBulkDeleteTicketModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Trash2 size={15} />
                                <h3>Confirm Bulk Deletion</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsBulkDeleteTicketModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                You're about to permanently delete <strong>{selectedTicketIds.size}</strong> support ticket(s). This action cannot be undone.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsBulkDeleteTicketModalOpen(false)} className="hq-discard-btn font-bold">Cancel</button>
                                <button type="button" className="hq-submit-btn font-bold" disabled={bulkDeleting} onClick={confirmBulkDeleteTickets}>
                                    {bulkDeleting ? "Deleting..." : `Delete ${selectedTicketIds.size} Ticket(s)`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Issue Manual Certificate Modal */}
            {showIssueCertModal && (
                <div className="admin-modal-backdrop" onClick={() => setShowIssueCertModal(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Award size={16} style={{ color: '#ef4444' }} />
                                <h3>Grant Custom Certificate</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setShowIssueCertModal(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <form onSubmit={handleIssueCertSubmit} className="settings-frame-body hq-form-layout">
                            <div className="hq-input-group">
                                <label>Target Candidate Handle / Email</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. john_doe or john@example.com"
                                    value={issueCertForm.username}
                                    onChange={(e) => setIssueCertForm({ ...issueCertForm, username: e.target.value })}
                                />
                            </div>
                            <div className="hq-input-group">
                                <label>Certificate Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. CodeXO Backend Architecture Master"
                                    value={issueCertForm.title}
                                    onChange={(e) => setIssueCertForm({ ...issueCertForm, title: e.target.value })}
                                />
                            </div>
                            <div className="hq-input-group">
                                <label>Description / Citation</label>
                                <textarea
                                    rows="2"
                                    className="hq-textarea-input"
                                    placeholder="Describe why this certificate is being awarded..."
                                    value={issueCertForm.description}
                                    onChange={(e) => setIssueCertForm({ ...issueCertForm, description: e.target.value })}
                                />
                            </div>
                            <div className="hq-input-group">
                                <label>Milestone Category</label>
                                <select
                                    className="hq-select-input font-bold"
                                    value={issueCertForm.milestoneType}
                                    onChange={(e) => setIssueCertForm({ ...issueCertForm, milestoneType: e.target.value })}
                                >
                                    <option value="MANUAL_AWARD">Custom Administrative Award</option>
                                    <option value="PRO_250">Vanguard 250+ Solved</option>
                                    <option value="MASTER_500">Senior 500+ Solved</option>
                                    <option value="EXPERT_1000">Grandmaster 1000+ Solved</option>
                                </select>
                            </div>
                            <div className="hq-form-footer-action" style={{ marginTop: '16px' }}>
                                <button type="button" onClick={() => setShowIssueCertModal(false)} className="hq-discard-btn font-bold">
                                    Cancel
                                </button>
                                <button type="submit" className="hq-submit-btn font-bold" disabled={issuingCert}>
                                    {issuingCert ? "Issuing..." : "Issue & Award Certificate"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            
            {/* Delete Course Modal */}
            {isDeleteCourseModalOpen && (
                <div className="admin-modal-backdrop" onClick={() => setIsDeleteCourseModalOpen(false)}>
                    <div className="admin-modal-card hq-settings-card-frame" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Trash2 size={15} />
                                <h3>Delete Certification Course</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setIsDeleteCourseModalOpen(false)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body">
                            <p style={{ fontSize: '13.5px', color: '#52525b', marginBottom: '24px', lineHeight: '1.6' }}>
                                Are you sure you want to permanently delete this course? All associated questions and options will be erased. This action cannot be undone.
                            </p>
                            <div className="hq-form-footer-action">
                                <button type="button" onClick={() => setIsDeleteCourseModalOpen(false)} className="hq-discard-btn font-bold">
                                    Cancel
                                </button>
                                <button type="button" className="hq-submit-btn font-bold" onClick={confirmDeleteCourse}>
                                    Delete Course
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Certificate Inspection Modal */}
            {selectedCertModal && (
                <div className="admin-modal-backdrop" onClick={() => setSelectedCertModal(null)}>
                    <div className="admin-modal-card hq-settings-card-frame cert-inspect-modal-width" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <Award size={15} style={{color: '#ef4444'}}/>
                                <h3>Certificate Record</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setSelectedCertModal(null)}>
                                <X size={14} />
                            </button>
                        </div>
                        <div className="settings-frame-body" style={{backgroundColor: '#fafafa'}}>
                            <div className="cert-paper-mini" id="printable-certificate">
                                <div className="cert-border-mini">
                                    <div className="cert-brand-mini">Code<span>XO</span></div>
                                    <span className="cert-subtitle-mini">Certificate of Achievement</span>
                                    
                                    <div className="cert-body-mini">
                                        <p className="cert-lead-mini">This verifies that</p>
                                        <h2 className="cert-recipient-mini">{selectedCertModal.username}</h2>
                                        <p className="cert-email-mini">{selectedCertModal.userEmail}</p>
                                        
                                        <h3 className="cert-title-mini">{selectedCertModal.title}</h3>
                                        <p className="cert-desc-mini">{selectedCertModal.description}</p>
                                    </div>
                                    
                                    <div className="cert-footer-mini">
                                        <div style={{textAlign: 'left'}}>
                                            <span className="cert-meta-lbl-mini">Date Issued</span>
                                            <strong>{new Date(selectedCertModal.issuedAt).toLocaleDateString()}</strong>
                                        </div>
                                        <div style={{textAlign: 'right'}}>
                                            <span className="cert-meta-lbl-mini">Verification Hash</span>
                                            <code className="hq-hash-code" style={{fontSize: '11px', padding: '2px 6px'}}>{selectedCertModal.certificateHash}</code>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div className="hq-form-footer-action">
                            <button type="button" onClick={() => window.print()} className="hq-discard-btn font-bold flex-cell-center gap-1">
                                <Printer size={13}/> Print Record
                            </button>
                            <button type="button" onClick={() => setSelectedCertModal(null)} className="hq-submit-btn font-bold">
                                Close Inspector
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* CANDIDATE HOST VERIFICATION INSPECTION MODAL */}
            {selectedHostInspectModal && (
                <div className="admin-modal-backdrop" onClick={() => setSelectedHostInspectModal(null)}>
                    <div className="admin-modal-card hq-settings-card-frame candidate-inspect-modal-width" onClick={(e) => e.stopPropagation()}>
                        <div className="settings-frame-header justify-between">
                            <div className="flex-cell-center gap-2">
                                <ShieldCheck size={18} className="text-emerald" />
                                <h3>Host Application Inspection Dossier</h3>
                            </div>
                            <button aria-label="Dismiss Modal" type="button" className="hq-alert-dismiss" onClick={() => setSelectedHostInspectModal(null)}>
                                <X size={15} />
                            </button>
                        </div>

                        <div className="settings-frame-body inspect-modal-body custom-scroll">
                            {/* CANDIDATE HERO */}
                            <div className="inspect-candidate-hero">
                                {getProfileImageSrc(selectedHostInspectModal.profilePic) ? (
                                    <img src={getProfileImageSrc(selectedHostInspectModal.profilePic)} alt="Candidate Profile" className="inspect-candidate-avatar" />
                                ) : (
                                    <div className="avatar-placeholder inspect-candidate-avatar">
                                        {(selectedHostInspectModal.fullName || selectedHostInspectModal.name || selectedHostInspectModal.username || "U")[0].toUpperCase()}
                                    </div>
                                )}
                                <div className="inspect-candidate-meta">
                                    <h3 className="candidate-name flex-cell-center gap-2">
                                        {selectedHostInspectModal.fullName || selectedHostInspectModal.name || selectedHostInspectModal.username}
                                        {Boolean(selectedHostInspectModal.isHostVerified || selectedHostInspectModal.hostVerified) ? (
                                            <span className="hq-badge state-solved"><ShieldCheck size={12}/> Verified Host</span>
                                        ) : (
                                            <span className="hq-badge state-attempted"><Clock size={12}/> Verification Pending</span>
                                        )}
                                    </h3>
                                    <span className="candidate-submeta">
                                        @{selectedHostInspectModal.username} • {selectedHostInspectModal.email}
                                    </span>
                                </div>
                            </div>

                            {/* SUBMITTED HOST ORGANIZATION CREDENTIALS */}
                            {(() => {
                                const parsed = parseOrganizationDetails(selectedHostInspectModal.organizationDetails);
                                const companyName = parsed.company || selectedHostInspectModal.organization || (selectedHostInspectModal.institution && !parsed.company ? selectedHostInspectModal.institution : "");
                                const roleTitle = parsed.role;
                                const candidateVol = parsed.volume;
                                const useCaseText = parsed.useCase;
                                const extraNotes = parsed.unparsed?.join("\n");

                                const websiteUrl = parsed.website || selectedHostInspectModal.portfolioUrl;
                                const linkedinUrl = parsed.linkedIn || selectedHostInspectModal.linkedinUrl;
                                const githubUrl = selectedHostInspectModal.githubUrl;

                                return (
                                    <>
                                        <div className="inspect-detail-card mb-3">
                                            <h4 className="inspect-card-title flex-cell-center gap-2">
                                                <Building2 size={15} className="text-emerald" /> Submitted Organization & Verification Details
                                            </h4>
                                            <div className="inspect-org-grid">
                                                <div className="inspect-org-item">
                                                    <span className="org-label"><Building2 size={12}/> Company / Organization</span>
                                                    <span className="org-value">{companyName || "Not specified"}</span>
                                                </div>
                                                <div className="inspect-org-item">
                                                    <span className="org-label"><Briefcase size={12}/> Role / Designation</span>
                                                    <span className="org-value">{roleTitle || "Host Applicant"}</span>
                                                </div>
                                                <div className="inspect-org-item">
                                                    <span className="org-label"><Users size={12}/> Expected Candidate Volume</span>
                                                    <span className="org-value">{candidateVol || "Not specified"}</span>
                                                </div>
                                                <div className="inspect-org-item">
                                                    <span className="org-label"><ShieldCheck size={12}/> Account Role</span>
                                                    <span className="org-value">{selectedHostInspectModal.role || "USER"}</span>
                                                </div>
                                                {useCaseText && (
                                                    <div className="inspect-org-item full-width">
                                                        <span className="org-label"><FileText size={12}/> Intended Use Case</span>
                                                        <span className="org-value">{useCaseText}</span>
                                                    </div>
                                                )}
                                            </div>

                                            {extraNotes && (
                                                <div className="inspect-extra-notes mt-2">
                                                    <span className="org-label"><FileText size={12}/> Application Motivation & Notes</span>
                                                    <p className="extra-notes-content">{extraNotes}</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* ACADEMIC & BACKGROUND DOSSIER */}
                                        {(() => {
                                            const validInst = selectedHostInspectModal.institution && selectedHostInspectModal.institution !== companyName && selectedHostInspectModal.institution !== "Not specified";
                                            const validDegree = selectedHostInspectModal.degree && selectedHostInspectModal.degree !== "Not specified";
                                            const validYear = selectedHostInspectModal.graduationYear && selectedHostInspectModal.graduationYear !== "Not specified";
                                            const validLoc = selectedHostInspectModal.location && selectedHostInspectModal.location !== "Not specified";

                                            if (!validInst && !validDegree && !validYear && !validLoc) return null;

                                            return (
                                                <div className="inspect-detail-card mb-3">
                                                    <h4 className="inspect-card-title flex-cell-center gap-2">
                                                        <GraduationCap size={15} className="text-blue" /> Academic & Personal Background
                                                    </h4>
                                                    <div className="inspect-dossier-grid">
                                                        {validInst && (
                                                            <div className="dossier-item">
                                                                <span className="dossier-label"><GraduationCap size={12}/> Institution / University</span>
                                                                <span className="dossier-value">{selectedHostInspectModal.institution}</span>
                                                            </div>
                                                        )}
                                                        {validDegree && (
                                                            <div className="dossier-item">
                                                                <span className="dossier-label"><Award size={12}/> Degree / Specialization</span>
                                                                <span className="dossier-value">{selectedHostInspectModal.degree}</span>
                                                            </div>
                                                        )}
                                                        {validYear && (
                                                            <div className="dossier-item">
                                                                <span className="dossier-label"><Calendar size={12}/> Graduation Year</span>
                                                                <span className="dossier-value">{selectedHostInspectModal.graduationYear}</span>
                                                            </div>
                                                        )}
                                                        {validLoc && (
                                                            <div className="dossier-item">
                                                                <span className="dossier-label"><MapPin size={12}/> Location</span>
                                                                <span className="dossier-value">{selectedHostInspectModal.location}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        {/* TECHNICAL SKILLS */}
                                        {selectedHostInspectModal.skills && (
                                            <div className="inspect-detail-card mb-3">
                                                <h4 className="inspect-card-title flex-cell-center gap-2"><Code2 size={15} className="text-purple" /> Technical Skills & Stack</h4>
                                                <div className="flex-cell-center gap-2 flex-wrap" style={{ marginTop: '8px' }}>
                                                    {selectedHostInspectModal.skills.split(',').map((s, i) => (
                                                        <span key={i} className="hq-topic-tag">{s.trim()}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* CANDIDATE BIO */}
                                        {selectedHostInspectModal.bio && (
                                            <div className="inspect-detail-card mb-3">
                                                <h4 className="inspect-card-title flex-cell-center gap-2"><FileText size={15} /> Candidate Summary</h4>
                                                <p className="text-dim text-sm" style={{ margin: '6px 0 0 0', lineHeight: '1.6' }}>{selectedHostInspectModal.bio}</p>
                                            </div>
                                        )}

                                        {/* DEDUPLICATED EXTERNAL LINKS */}
                                        {(githubUrl || linkedinUrl || websiteUrl) && (
                                            <div className="inspect-detail-card mb-3">
                                                <h4 className="inspect-card-title flex-cell-center gap-2"><Globe size={15} className="text-amber" /> External Links & Verification Portfolios</h4>
                                                <div className="flex-cell-center gap-2 flex-wrap" style={{ marginTop: '8px' }}>
                                                    {githubUrl && (
                                                        <a href={githubUrl.startsWith('http') ? githubUrl : `https://${githubUrl}`} target="_blank" rel="noopener noreferrer" className="hq-code-tag flex-cell-center gap-2 text-dark">
                                                            <Github size={13} /> GitHub Profile
                                                        </a>
                                                    )}
                                                    {linkedinUrl && (
                                                        <a href={linkedinUrl.startsWith('http') ? linkedinUrl : `https://${linkedinUrl}`} target="_blank" rel="noopener noreferrer" className="hq-code-tag flex-cell-center gap-2 text-dark">
                                                            <Linkedin size={13} /> LinkedIn Profile
                                                        </a>
                                                    )}
                                                    {websiteUrl && (
                                                        <a href={websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`} target="_blank" rel="noopener noreferrer" className="hq-code-tag flex-cell-center gap-2 text-dark">
                                                            <Globe size={13} /> Organization / Portfolio Website
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                );
                            })()}
                        </div>

                        <div className="hq-form-footer-action justify-between" style={{ padding: '16px 24px', backgroundColor: '#fafafa', borderTop: '1px solid #e4e4e7', borderRadius: '0 0 14px 14px' }}>
                            <button type="button" className="hq-discard-btn font-bold" onClick={() => setSelectedHostInspectModal(null)}>Close</button>
                            
                            <div className="flex-cell-center gap-2">
                                <button
                                    type="button"
                                    className="hq-discard-btn flex-cell-center gap-2 font-bold reject-btn"
                                    onClick={() => {
                                        handleVerifyHost(selectedHostInspectModal.id, false);
                                        setSelectedHostInspectModal(null);
                                    }}
                                >
                                    <ShieldBan size={15}/> Reject Application
                                </button>
                                <button
                                    type="button"
                                    className="hq-submit-btn flex-cell-center gap-2 font-bold accept-btn"
                                    onClick={() => {
                                        handleVerifyHost(selectedHostInspectModal.id, true);
                                        setSelectedHostInspectModal(null);
                                    }}
                                >
                                    <ShieldCheck size={15}/> Grant Host Privileges
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            <ChatBot />
            
        </div>
    );
}

function SkeletonRows({ columns, template }) {
    return (
        <div className="hq-skeleton-wrap">
            {Array.from({ length: 6 }).map((_, rowIdx) => (
                <div key={rowIdx} className={`hq-table-row ${template}`}>
                    {Array.from({ length: columns }).map((__, colIdx) => (
                        <div key={colIdx} className="cell-aligned">
                            <span className="hq-skeleton-block" style={{ width: `${55 + ((rowIdx + colIdx) % 4) * 10}%` }} />
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}

export default AdminDashboard;
