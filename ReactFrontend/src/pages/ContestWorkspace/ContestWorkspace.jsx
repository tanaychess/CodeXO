import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ChevronLeft,
    Timer,
    HardDrive,
    Layers,
    Code2,
    Terminal,
    Play,
    Send,
    CheckCircle2,
    XCircle,
    ChevronDown,
    ChevronUp,
    ArrowLeftRight,
    LayoutGrid,
    Eye,
    EyeOff,
    Clock,
    Cpu,
    ShieldAlert,
    AlertTriangle,
    AlertCircle,
    LogOut,
    Maximize2
} from "lucide-react";
import API from "../../services/api";
import "./ContestWorkspace.css";
import { useAuth } from "../../context/AuthContext";

function ContestWorkspace() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    // Contest & Proctoring State
    const [contest, setContest] = useState(null);
    const [problemsList, setProblemsList] = useState([]);
    const [activeProblemIndex, setActiveProblemIndex] = useState(0);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [strikesCount, setStrikesCount] = useState(0);
    const [showWarningModal, setShowWarningModal] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);
    const [warningMessage, setWarningMessage] = useState("");
    const [isDisqualified, setIsDisqualified] = useState(false);
    const [isFullscreenActive, setIsFullscreenActive] = useState(false);

    // Active Problem Core State
    const [loading, setLoading] = useState(true);
    const [language, setLanguage] = useState("java");
    const [code, setCode] = useState("");
    const [output, setOutput] = useState("");
    const [metrics, setMetrics] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [actionType, setActionType] = useState("");
    const [testCaseArray, setTestCaseArray] = useState([]);
    const [errorLineNumber, setErrorLineNumber] = useState(null);

    // Panel Controls
    const [isLeftPaneVisible, setIsLeftPaneVisible] = useState(true);
    const [isConsoleExpanded, setIsConsoleExpanded] = useState(true);
    const containerRef = useRef(null);
    const [leftWidthPercent, setLeftWidthPercentage] = useState(42);
    const [consoleHeightPx, setConsoleHeightPx] = useState(380);

    // Editor State
    const [fontSize] = useState(13.5);
    const textareaRef = useRef(null);
    const lineNumbersRef = useRef(null);
    const codeCacheRef = useRef({}); 
    const prevLanguageRef = useRef(language);
    const autoSubmitTriggeredRef = useRef(false);
    const lastStrikeTimestampRef = useRef(0);

    const handleAutoSubmitAll = useCallback(async (reason) => {
        if (autoSubmitTriggeredRef.current) return;
        autoSubmitTriggeredRef.current = true;

        setSubmitting(true);
        try {
            await handleSubmitCode();
        } catch {
            /* no-op */
        } finally {
            try {
                await API.post(`/contests/${id}/complete`);
            } catch (err) {
                console.error("Failed to mark contest as completed", err);
            }

            alert(reason || "Contest completed. Returning to dashboard...");
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
            }
            navigate(`/dashboard`);
        }
    }, [id, navigate]);

    const fetchContestDetails = useCallback(async () => {
        setLoading(true);
        try {
            const res = await API.get(`/contests/${id}`);
            const contestData = res.data;
            setContest(contestData);

            if (contestData.hasAttempted) {
                alert("You have already completed this contest.");
                navigate("/dashboard");
                return;
            }

            // Calculate personalized duration countdown
            if (typeof contestData.remainingSeconds === "number") {
                setTimeRemaining(contestData.remainingSeconds);
            } else {
                const now = new Date().getTime();
                const targetEnd = new Date(contestData.userEndTime || contestData.endTime).getTime();
                const diffInSeconds = Math.max(0, Math.floor((targetEnd - now) / 1000));
                setTimeRemaining(diffInSeconds);
            }

            let aggregatedProblems = [];
            
            if (contestData.problemIds && contestData.problemIds.length > 0) {
                try {
                    const idsParam = contestData.problemIds.join(',');
                    const probRes = await API.get(`/problems/batch?ids=${idsParam}`);
                    aggregatedProblems.push(...probRes.data);
                } catch (err) {
                    console.error("Failed to fetch library problems batch", err);
                }
            }

            if (contestData.customProblems && contestData.customProblems.length > 0) {
                const mappedCustom = contestData.customProblems.map((cp, idx) => ({
                    id: cp.id || `custom-${idx}`,
                    title: cp.title,
                    description: cp.description,
                    constraints: cp.constraints,
                    starterCodeJava: cp.starterCodeJava,
                    starterCodeCpp: cp.starterCodeCpp,
                    starterCodePython: cp.starterCodePython,
                    starterCodeJavaScript: cp.starterCodeJavaScript,
                    difficulty: cp.difficulty || "EASY",
                    topic: cp.topic || "Custom Contest Problem",
                    timeLimit: 5.0,
                    memoryLimit: 256.0,
                    testCases: cp.testCases || [],
                    isCustom: true,
                    allowedLanguages: cp.allowedLanguages || ["JAVA", "CPP", "PYTHON", "JAVASCRIPT"]
                }));
                aggregatedProblems = [...aggregatedProblems, ...mappedCustom];
            }

            setProblemsList(aggregatedProblems);

            if (aggregatedProblems.length > 0) {
                loadProblemIntoEditor(aggregatedProblems[0]);
            }
        } catch (error) {
            console.error("Failed to load contest workspace:", error);
            setOutput("System Error: Unable to provision contest workspace environment.");
        } finally {
            setLoading(false);
        }
    }, [id, navigate]);

    useEffect(() => {
        if (id) fetchContestDetails();
    }, [id, fetchContestDetails]);

    // Fixed countdown timer (Finding 5.1: Removed timeRemaining from dependencies)
    useEffect(() => {
        if (!contest || isDisqualified) return;

        const interval = setInterval(() => {
            setTimeRemaining((prev) => {
                if (prev <= 1) {
                    clearInterval(interval);
                    handleAutoSubmitAll("Contest duration expired. Solutions auto-submitted.");
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [contest, isDisqualified, handleAutoSubmitAll]);

    // Fixed Proctoring & Fullscreen management with Debouncing (Finding 5.2)
    const triggerStrikeWarning = useCallback(async (message) => {
        const now = Date.now();
        // Debounce violation alerts within 1.5 seconds to prevent double strikes from tab changes
        if (now - lastStrikeTimestampRef.current < 1500) return;
        lastStrikeTimestampRef.current = now;

        try {
            const res = await API.post(`/contests/${id}/warning`);
            const data = res.data;
            setStrikesCount(data.strikesCount);
            setWarningMessage(message || data.message);
            setShowWarningModal(true);

            if (data.disqualified) {
                setIsDisqualified(true);
                handleAutoSubmitAll("5 Proctoring Violations reached. You have been auto-submitted and disqualified.");
            }
        } catch (err) {
            console.error("Warning notification failed:", err);
        }
    }, [id, handleAutoSubmitAll]);

    useEffect(() => {
        const enterFullscreen = async () => {
            try {
                if (!document.fullscreenElement) {
                    await document.documentElement.requestFullscreen();
                    setIsFullscreenActive(true);
                }
            } catch (err) {
                console.warn("Fullscreen request denied by browser policy:", err);
                setIsFullscreenActive(false);
            }
        };

        enterFullscreen();

        const handleFullscreenChange = () => {
            const inFull = !!document.fullscreenElement;
            setIsFullscreenActive(inFull);

            if (!inFull && !isDisqualified && !autoSubmitTriggeredRef.current) {
                triggerStrikeWarning("You exited full screen mode! Please maintain full screen during the contest.");
            }
        };

        const handleVisibilityChange = () => {
            if (document.hidden && !isDisqualified && !autoSubmitTriggeredRef.current) {
                triggerStrikeWarning("Tab switching detected! Tab switching is strictly prohibited.");
            }
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [id, isDisqualified, triggerStrikeWarning]);

    useEffect(() => {
        if (problemsList.length > 0 && problemsList[activeProblemIndex]) {
            loadProblemIntoEditor(problemsList[activeProblemIndex]);
        }
    }, [activeProblemIndex, problemsList]);

    useEffect(() => {
        if (!problemsList[activeProblemIndex]) return;
        const prevLang = prevLanguageRef.current;
        if (prevLang !== language) {
            if (!codeCacheRef.current[activeProblemIndex]) {
                codeCacheRef.current[activeProblemIndex] = {};
            }
            codeCacheRef.current[activeProblemIndex][prevLang] = code;
        }

        const cachedCode = codeCacheRef.current[activeProblemIndex]?.[language];
        const currentProblem = problemsList[activeProblemIndex];
        setCode(cachedCode !== undefined ? cachedCode : formatCodeString(getStarterForLanguage(currentProblem, language)));
        prevLanguageRef.current = language;
    }, [language, activeProblemIndex, problemsList]);

    const loadProblemIntoEditor = (problemObj) => {
        setOutput("");
        setMetrics(null);
        setErrorLineNumber(null);

        let parsedCases = [];
        if (Array.isArray(problemObj.testCases) && problemObj.testCases.length > 0) {
            const publicOnly = problemObj.testCases.filter((tc) => tc.isSample === true || tc.hidden === false);
            const displaySet = publicOnly.length > 0 ? publicOnly : problemObj.testCases;

            parsedCases = displaySet.map((tc, idx) => ({
                id: tc.id || idx + 1,
                status: "PENDING",
                input: formatCodeString(tc.input || ""),
                expected: formatCodeString(tc.expectedOutput || tc.expected || ""),
                actual: "",
                time: 0,
                memory: 0,
                hidden: tc.hidden || false
            }));
        } else {
            parsedCases = normalizeCases(problemObj.sampleInput, problemObj.sampleOutput);
        }
        setTestCaseArray(parsedCases);

        const allowedLangs = problemObj.allowedLanguages
            ? problemObj.allowedLanguages.map((l) => l.toLowerCase())
            : ["java", "cpp", "python", "javascript"];

        const activeLang = allowedLangs.includes(language.toLowerCase()) ? language : allowedLangs[0] || "java";
        setLanguage(activeLang);

        const cachedCode = codeCacheRef.current[activeProblemIndex]?.[activeLang];
        setCode(cachedCode !== undefined ? cachedCode : formatCodeString(getStarterForLanguage(problemObj, activeLang)));
    };

    const formatCodeString = (rawCode) => {
        if (!rawCode) return "";
        return rawCode.replace(/\\n/g, "\n").replace(/\\t/g, "    ").replace(/\\r/g, "");
    };

    const getStarterForLanguage = (problemRef, lang) => {
        if (!problemRef) return "";
        const lowerLang = (lang || "").toLowerCase();
        if (lowerLang === "java") return problemRef.starterCodeJava || problemRef.starter_code_java || "public class Solution {\n    public static void main(String[] args) {\n        // Code\n    }\n}";
        if (lowerLang === "cpp") return problemRef.starterCodeCpp || problemRef.starter_code_cpp || "#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}";
        if (lowerLang === "python") return problemRef.starterCodePython || problemRef.starter_code_python || "def main():\n    pass\n\nif __name__ == '__main__':\n    main()";
        if (lowerLang === "javascript") return problemRef.starterCodeJavaScript || problemRef.starter_code_javascript || 'const fs = require("fs");\nfunction main() {\n    const input = fs.readFileSync(0, "utf-8").trim();\n}\nmain();';
        return "";
    };

    const normalizeCases = (rawInput, rawOutput) => {
        const inputs = rawInput ? rawInput.split("---case---").map((v) => v.trim()).filter(Boolean) : [];
        const outputs = rawOutput ? rawOutput.split("---case---").map((v) => v.trim()).filter(Boolean) : [];
        if (inputs.length === 0 && rawInput) inputs.push(rawInput.trim());
        if (outputs.length === 0 && rawOutput) outputs.push(rawOutput.trim());

        return inputs.map((input, index) => ({
            id: index + 1,
            status: "PENDING",
            input: formatCodeString(input),
            expected: formatCodeString(outputs[index] || ""),
            actual: "",
            time: 0,
            memory: 0,
            hidden: false
        }));
    };

    const formatTimeRemaining = (seconds) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    };

    const formatRuntime = (seconds) => {
        const numericSeconds = Number(seconds);
        if (!Number.isFinite(numericSeconds) || numericSeconds < 0) return "0 ms";
        const milliseconds = numericSeconds * 1000;
        return milliseconds < 100 ? `${milliseconds.toFixed(2)} ms` : `${milliseconds.toFixed(0)} ms`;
    };

    const formatMemory = (memoryMb) => {
        const numericMemory = Number(memoryMb);
        if (!Number.isFinite(numericMemory) || numericMemory < 0) return "0.00 MB";
        return `${numericMemory.toFixed(2)} MB`;
    };

    const extractErrorLineNumber = (errorText) => {
        if (!errorText) return null;
        const patterns = [/Solution\.(?:java|cpp|js|py):(\d+):/i, /line (\d+)/i, /:(\d+):\d+/];
        for (const pattern of patterns) {
            const match = errorText.match(pattern);
            if (match && match[1]) {
                const lineNum = parseInt(match[1], 10);
                if (!isNaN(lineNum) && lineNum > 0) return lineNum;
            }
        }
        return null;
    };

    const mapRuntimeCases = (results, existingCases = []) => {
        if (!Array.isArray(results) || results.length === 0) return existingCases;
        return results.map((runtimeData, index) => ({
            id: runtimeData.id || index + 1,
            status: runtimeData.status || "RUNTIME_ERROR",
            input: runtimeData.input != null ? formatCodeString(runtimeData.input) : "Hidden Input",
            expected: runtimeData.expected != null ? formatCodeString(runtimeData.expected) : "Hidden Expected",
            actual: formatCodeString(runtimeData.actual ?? runtimeData.output ?? runtimeData.errorMessage ?? ""),
            time: Number(runtimeData.executionTime || 0),
            memory: Number(runtimeData.memoryUsed || 0),
            hidden: runtimeData.hidden || false
        }));
    };

    const isPassedStatus = (status) => status === "SUCCESS" || status === "ACCEPTED";

    const handleRunCode = async () => {
        if (submitting) return;
        setSubmitting(true);
        setActionType("run");
        setMetrics(null);
        setOutput("");
        setErrorLineNumber(null);
        setIsConsoleExpanded(true);

        const currentProb = problemsList[activeProblemIndex];
        try {
            const response = await API.post("/submissions/run", { problemId: currentProb.id, language, code });
            const results = response.data.testCases || response.data.results || [];
            const mapped = mapRuntimeCases(results, testCaseArray);

            setTestCaseArray(mapped);
            setMetrics({
                status: response.data.status || "COMPLETED",
                time: Number(response.data.executionTime || 0),
                memory: Number(response.data.memoryUsed || 0)
            });

            if (response.data.output) {
                setOutput(response.data.output);
                setErrorLineNumber(extractErrorLineNumber(response.data.output));
            }
        } catch (error) {
            const backendMessage = error.response?.data?.message || "Runtime Error: Sandbox execution failed.";
            setOutput(backendMessage);
            setErrorLineNumber(extractErrorLineNumber(backendMessage));
            setMetrics({ status: "COMPILATION_ERROR", time: 0, memory: 0 });
        } finally {
            setSubmitting(false);
            setActionType("");
        }
    };

    const handleSubmitCode = async () => {
        if (submitting && actionType !== "submit") return;
        setSubmitting(true);
        setActionType("submit");
        setMetrics(null);
        setOutput("");
        setErrorLineNumber(null);
        setIsConsoleExpanded(true);

        const currentProb = problemsList[activeProblemIndex];
        try {
            const response = await API.post("/submissions/submit", {
                problemId: currentProb.id,
                contestId: Number(id),
                isCustomProblem: currentProb.isCustom === true,
                userId: user?.id || user?.userId,
                language,
                code
            });
            const submissionData = response.data;
            const results = submissionData.testCases || submissionData.results || [];
            const mapped = mapRuntimeCases(results, testCaseArray);

            setTestCaseArray(mapped);
            setMetrics({
                status: submissionData.status || "SUBMITTED",
                time: Number(submissionData.executionTime || 0),
                memory: Number(submissionData.memoryUsed || 0)
            });

            if (submissionData.output || submissionData.errorMessage) {
                const errText = submissionData.output || submissionData.errorMessage;
                setOutput(errText);
                setErrorLineNumber(extractErrorLineNumber(errText));
            }
        } catch (error) {
            const backendMessage = error.response?.data?.message || "Compiler Error: Evaluation pipeline failed.";
            setOutput(backendMessage);
            setErrorLineNumber(extractErrorLineNumber(backendMessage));
            setMetrics({ status: "COMPILATION_ERROR", time: 0, memory: 0 });
        } finally {
            setSubmitting(false);
            setActionType("");
        }
    };

    const reEnableFullscreen = async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
                setIsFullscreenActive(true);
            }
        } catch (err) {
            console.warn("Fullscreen permission error:", err);
        }
        setShowWarningModal(false);
    };

    const startHorizontalResize = (e) => {
        e.preventDefault();
        const startX = e.clientX;
        const startWidthPercent = leftWidthPercent;
        const containerWidth = containerRef.current.getBoundingClientRect().width;

        const handleMouseMove = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const newPercent = startWidthPercent + (deltaX / containerWidth) * 100;
            if (newPercent > 20 && newPercent < 75) setLeftWidthPercentage(newPercent);
        };
        const handleMouseUp = () => {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        };
        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);
    };

    const startVerticalResize = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const startY = e.clientY;
        const startHeight = consoleHeightPx;
        const stageHeight = containerRef.current?.getBoundingClientRect().height || window.innerHeight;

        const handleMouseMove = (moveEvent) => {
            const deltaY = startY - moveEvent.clientY;
            const newHeight = startHeight + deltaY;
            const maxHeight = stageHeight * 0.85;
            if (newHeight > 120 && newHeight < maxHeight) setConsoleHeightPx(newHeight);
        };
        const handleMouseUp = () => {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        };
        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);
    };

    const handleCodeChange = (value) => setCode(value);

    const applyCodeChange = (newValue, selStart, selEnd) => {
        setCode(newValue);
        requestAnimationFrame(() => {
            if (textareaRef.current) {
                textareaRef.current.selectionStart = selStart;
                textareaRef.current.selectionEnd = selEnd;
                textareaRef.current.focus();
            }
        });
    };

    const handleEditorKeyDown = (e) => {
        const ta = e.target;
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            if (e.shiftKey) handleSubmitCode();
            else handleRunCode();
            return;
        }
        if (e.key === "Tab") {
            e.preventDefault();
            const { selectionStart, selectionEnd, value } = ta;
            const newValue = value.slice(0, selectionStart) + "    " + value.slice(selectionEnd);
            applyCodeChange(newValue, selectionStart + 4, selectionStart + 4);
        }
    };

    const syncGutterScroll = (e) => {
        if (lineNumbersRef.current) lineNumbersRef.current.scrollTop = e.target.scrollTop;
    };

    if (loading) {
        return (
            <div className="workspace-loader-container">
                <div className="workspace-spinner"></div>
                <p className="font-semibold">Loading Contest Environment & Secure Proctoring Engine...</p>
            </div>
        );
    }

    const currentProblem = problemsList[activeProblemIndex];
    const lineCount = code.split("\n").length;
    const passedCount = testCaseArray.filter((tc) => isPassedStatus(tc.status)).length;

    return (
        <div className="workspace-layout full-frame-stage contest-mode-stage animate-fade-in">
            {/* CONTEST PROCTORING TOP HUD */}
            <header className="contest-workspace-header">
                <div className="contest-title-brand">
                    <ShieldAlert size={18} className="text-red" />
                    <div>
                        <h3>{contest?.title || "Live Contest Workspace"}</h3>
                        <span className="proctor-status-tag">PROCTORED CONTEST SESSION</span>
                    </div>
                </div>

                {/* MULTI-PROBLEM SWITCHER TABS */}
                <div className="contest-problem-tabs">
                    {problemsList.map((prob, pIdx) => (
                        <button
                            key={prob.id || pIdx}
                            className={`contest-prob-btn ${pIdx === activeProblemIndex ? "active" : ""}`}
                            onClick={() => setActiveProblemIndex(pIdx)}
                        >
                            <span className="prob-label">P{pIdx + 1}</span>
                            <span className="prob-name">{prob.title}</span>
                        </button>
                    ))}
                </div>

                <div className="contest-proctor-hud">
                    {!isFullscreenActive && (
                        <button className="enter-fullscreen-btn" onClick={reEnableFullscreen}>
                            <Maximize2 size={13} /> Fullscreen
                        </button>
                    )}
                    <div className="hud-metric-box timer-box">
                        <Clock size={14} className="text-red" />
                        <span className="timer-countdown">{formatTimeRemaining(timeRemaining)}</span>
                    </div>
                    <div className={`hud-metric-box strikes-box ${strikesCount > 0 ? "has-strikes" : ""}`}>
                        <AlertTriangle size={14} />
                        <span>Strikes: {strikesCount}/5</span>
                    </div>
                </div>
            </header>

            {/* MAIN WORKSPACE PANES */}
            <div className="workspace-panes-container" ref={containerRef}>
                <div
                    className={`workspace-left-pane ${!isLeftPaneVisible ? "pane-collapsed-hidden" : ""}`}
                    style={{ width: isLeftPaneVisible ? `${leftWidthPercent}%` : "0px" }}
                >
                    <div className="pane-inner-header problem-identity-context">
                        <div className="identity-badge-row">
                            <span className="problem-id-slug">Problem P{activeProblemIndex + 1}</span>
                            {isLeftPaneVisible && currentProblem && (
                                <div className="compact-specs-row">
                                    <span className="spec-item"><Timer size={12} /> {currentProblem.timeLimit || 5.0}s</span>
                                    <span className="spec-item"><HardDrive size={12} /> {currentProblem.memoryLimit || 256}MB</span>
                                </div>
                            )}
                        </div>
                        <h2 className="workspace-problem-title">{currentProblem?.title}</h2>
                    </div>

                    <div className="pane-scroll-content custom-scroll">
                        <div className="problem-meta-row">
                            <span className={`diff-badge diff-${currentProblem?.difficulty?.toLowerCase() || "easy"}`}>
                                {currentProblem?.difficulty || "EASY"}
                            </span>
                            <span className="topic-tag"><Layers size={12} /> {currentProblem?.topic || "General"}</span>
                        </div>

                        <section className="desc-section">
                            <p className="markdown-desc">{currentProblem?.description}</p>
                        </section>

                        {currentProblem?.constraints && (
                            <section className="desc-section spec-card">
                                <div className="spec-card-header"><LayoutGrid size={13} /> <h4>Constraints</h4></div>
                                <pre className="spec-block font-mono">{formatCodeString(currentProblem.constraints)}</pre>
                            </section>
                        )}
                    </div>
                </div>

                {isLeftPaneVisible && (
                    <div className="workspace-drag-handle-h" onMouseDown={startHorizontalResize}>
                        <ArrowLeftRight size={12} className="drag-icon-indicator" />
                    </div>
                )}

                <div className="workspace-right-pane">
                    <div className="editor-controls-bar">
                        <div className="controls-left">
                            <button
                                className={`toolbar-toggle-btn ${!isLeftPaneVisible ? "active" : ""}`}
                                onClick={() => setIsLeftPaneVisible(!isLeftPaneVisible)}
                            >
                                {isLeftPaneVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                                <span className="btn-label">{isLeftPaneVisible ? "Hide Info" : "Show Info"}</span>
                            </button>
                            <div className="header-divider small"></div>
                            <Code2 size={14} className="text-dim" />
                            <select
                                value={language}
                                onChange={(e) => setLanguage(e.target.value)}
                                className="lang-select-dropdown font-semibold"
                                disabled={submitting}
                            >
                                <option value="java">Java 17 (OpenJDK)</option>
                                <option value="cpp">C++ 17 (GCC)</option>
                                <option value="python">Python 3.10</option>
                                <option value="javascript">JavaScript (Node.js)</option>
                            </select>
                        </div>
                    </div>

                    <div className="workspace-main-stage">
                        <div className="code-input-wrapper">
                            <div className="code-editor-shell">
                                <div className="line-numbers-gutter" ref={lineNumbersRef} aria-hidden="true">
                                    {Array.from({ length: lineCount }, (_, i) => {
                                        const lineNum = i + 1;
                                        const isErrorLine = errorLineNumber === lineNum;
                                        return (
                                            <div 
                                                key={i} 
                                                className={`gutter-line ${isErrorLine ? "gutter-error-highlight" : ""}`} 
                                                style={{ fontSize: `${fontSize}px` }}
                                            >
                                                {isErrorLine && <AlertCircle size={10} className="gutter-err-icon" />}
                                                {lineNum}
                                            </div>
                                        );
                                    })}
                                </div>
                                <textarea
                                    ref={textareaRef}
                                    value={code}
                                    onChange={(e) => handleCodeChange(e.target.value)}
                                    onKeyDown={handleEditorKeyDown}
                                    onScroll={syncGutterScroll}
                                    className="raw-code-editor font-mono"
                                    style={{ fontSize: `${fontSize}px` }}
                                    spellCheck="false"
                                    wrap="off"
                                    disabled={submitting}
                                    placeholder="// Write your solution implementation here..."
                                />
                            </div>
                        </div>

                        <div className={`execution-output-panel ${!isConsoleExpanded ? "console-collapsed" : ""}`} style={{ height: isConsoleExpanded ? `${consoleHeightPx}px` : "40px" }}>
                            {isConsoleExpanded && (
                                <div className="workspace-drag-handle-v" onMouseDown={startVerticalResize} title="Drag to resize console" />
                            )}
                            <div className="output-header" onClick={() => setIsConsoleExpanded(!isConsoleExpanded)}>
                                <div className="terminal-title">
                                    <Terminal size={14} />
                                    <span>Contest Evaluation Terminal ({testCaseArray.length})</span>
                                </div>
                                <div className="terminal-header-actions">
                                    {metrics && (
                                        <span className={`metrics-badge animate-fade-in ${isPassedStatus(metrics.status) ? "status-accepted" : "status-failed"}`}>
                                            Verdict: {metrics.status} | <Clock size={11} className="inline-spacer" /> {formatRuntime(metrics.time)} | <Cpu size={11} className="inline-spacer" /> {formatMemory(metrics.memory)}
                                        </span>
                                    )}
                                    <div className="header-divider small"></div>
                                    {isConsoleExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                </div>
                            </div>

                            {isConsoleExpanded && (
                                <div className="terminal-body custom-scroll">
                                    {metrics && (
                                        <div className={`verdict-hero-banner ${isPassedStatus(metrics.status) ? "banner-accepted" : "banner-failed"}`}>
                                            <div className="banner-status-badge flex-cell-center gap-2">
                                                {isPassedStatus(metrics.status) ? (
                                                    <CheckCircle2 size={18} className="text-pass" />
                                                ) : (
                                                    <XCircle size={18} className="text-fail" />
                                                )}
                                                <h3 className="banner-status-title">{metrics.status || "EVALUATED"}</h3>
                                            </div>

                                            <div className="banner-metrics-pills">
                                                <span className="banner-metric-pill"><Clock size={12} /> {formatRuntime(metrics.time)}</span>
                                                <span className="banner-metric-pill"><Cpu size={12} /> {formatMemory(metrics.memory)}</span>
                                                <span className="banner-metric-pill"><CheckCircle2 size={12} /> {passedCount}/{testCaseArray.length} Passed</span>
                                            </div>
                                        </div>
                                    )}

                                    {output && (
                                        <div className="output-body-terminal-wrap">
                                            {errorLineNumber && (
                                                <div className="compiler-line-alert">
                                                    <AlertTriangle size={13} />
                                                    <span>Error detected at line {errorLineNumber} in source code.</span>
                                                </div>
                                            )}
                                            <pre className="output-body-terminal font-mono">{output}</pre>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <footer className="editor-actions-footer">
                <button className="back-to-library-btn flex-cell-center" onClick={() => setShowExitModal(true)}>
                    <ChevronLeft size={14} className="inline-spacer" />
                    <span>Exit Contest</span>
                </button>

                <div className="footer-action-compilers-right">
                    <button className="run-btn flex-cell-center" onClick={handleRunCode} disabled={submitting} title="Ctrl/Cmd + Enter">
                        <Play size={13} className="inline-spacer" />
                        <span>{submitting && actionType === "run" ? "Testing..." : "Run Sample"}</span>
                    </button>
                    <button className="submit-btn flex-cell-center" onClick={handleSubmitCode} disabled={submitting} title="Ctrl/Cmd + Shift + Enter">
                        <Send size={13} className="inline-spacer" />
                        <span>{submitting && actionType === "submit" ? "Submitting..." : "Submit Problem Solution"}</span>
                    </button>
                </div>
            </footer>

            {/* EXIT CONFIRMATION MODAL */}
            {showExitModal && (
                <div className="proctor-modal-backdrop" onClick={() => setShowExitModal(false)}>
                    <div className="contest-confirm-modal-card" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header-icon bg-red-tint">
                            <LogOut size={24} className="text-red" />
                        </div>
                        <h2>Exit & Finish Contest?</h2>
                        <p>
                            Are you sure you want to exit the contest? Your current progress will be 
                            automatically submitted and you <strong>will not</strong> be able to re-enter this workspace.
                        </p>
                        <div className="modal-action-buttons">
                            <button className="hq-discard-btn" onClick={() => setShowExitModal(false)}>
                                Cancel
                            </button>
                            <button className="hq-submit-btn" onClick={() => {
                                setShowExitModal(false);
                                handleAutoSubmitAll("You have manually exited and completed the contest.");
                            }}>
                                Yes, Submit & Exit
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* UN-DISMISSABLE PROCTORING WARNING MODAL */}
            {showWarningModal && (
                <div className="proctor-modal-backdrop">
                    <div className="proctor-modal-card">
                        <ShieldAlert size={48} className="proctor-warning-icon" />
                        <h2>Proctoring Warning Violation</h2>
                        <p>{warningMessage}</p>
                        <div className="strike-count-badge">
                            Violation Strike {strikesCount} of 5
                        </div>
                        <p className="proctor-subnote">
                            Leaving fullscreen mode or tab switching 5 times will trigger immediate automatic submission and disqualification.
                        </p>
                        <button className="re-enter-fullscreen-btn" onClick={reEnableFullscreen}>
                            Return to Fullscreen Mode
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ContestWorkspace;
