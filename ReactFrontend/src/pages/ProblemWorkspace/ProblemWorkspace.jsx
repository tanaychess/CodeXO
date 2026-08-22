import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ChevronLeft,
    Timer,
    HardDrive,
    Layers,
    Code2,
    Play,
    Send,
    CheckCircle2,
    XCircle,
    FileText,
    ChevronDown,
    ChevronUp,
    CornerDownRight,
    LayoutGrid,
    HelpCircle,
    Eye,
    EyeOff,
    ZoomIn,
    ZoomOut,
    Copy,
    Check,
    RotateCcw,
    Maximize2,
    Minimize2,
    X,
    Clock,
    Cpu,
    BookOpen,
    Lightbulb,
    AlertTriangle,
    AlertCircle
} from "lucide-react";
import API from "../../services/api";
import "./ProblemWorkspace.css";
import { useAuth } from "../../context/AuthContext";

const COMMENT_PREFIX = { java: "//", cpp: "//", javascript: "//", python: "#" };
const MIN_FONT_SIZE = 11;
const MAX_FONT_SIZE = 20;

function ProblemWorkspace() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    // Core State
    const [problem, setProblem] = useState(null);
    const [loading, setLoading] = useState(true);
    const [language, setLanguage] = useState("java");
    const [code, setCode] = useState("");
    const [output, setOutput] = useState("");
    const [metrics, setMetrics] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [actionType, setActionType] = useState("");
    const [testCaseArray, setTestCaseArray] = useState([]);
    const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
    const [activeTab, setActiveTab] = useState("description");
    const [errorLineNumber, setErrorLineNumber] = useState(null);

    // Panel Controls
    const [isLeftPaneVisible, setIsLeftPaneVisible] = useState(true);
    const [isConsoleExpanded, setIsConsoleExpanded] = useState(true);
    const [isNotesVisible, setIsNotesVisible] = useState(false);
    const [isFocusMode, setIsFocusMode] = useState(false);
    const containerRef = useRef(null);
    const [leftWidthPercent, setLeftWidthPercentage] = useState(42);
    const [consoleHeightPx, setConsoleHeightPx] = useState(260);

    // Editor State
    const [fontSize, setFontSize] = useState(13.5);
    const [copyFeedback, setCopyFeedback] = useState(false);
    const [notes, setNotes] = useState("");
    const textareaRef = useRef(null);
    const lineNumbersRef = useRef(null);
    const codeCacheRef = useRef({});
    const prevLanguageRef = useRef(language);
    const focusRestoreRef = useRef({ left: true, console: true });

    useEffect(() => {
        if (id) fetchProblemDetails();
    }, [id]);

    useEffect(() => {
        if (!problem) return;
        const prevLang = prevLanguageRef.current;
        if (prevLang !== language) {
            codeCacheRef.current[prevLang] = code;
        }
        const cached = codeCacheRef.current[language];
        setCode(cached !== undefined ? cached : formatCodeString(getStarterForLanguage(problem, language)));
        prevLanguageRef.current = language;
    }, [language, problem]);

    useEffect(() => {
        if (!id) return;
        try {
            const saved = window.localStorage.getItem(`pw_notes_${id}`);
            setNotes(saved || "");
        } catch {
            setNotes("");
        }
    }, [id]);

    useEffect(() => {
        try {
            const savedSize = window.localStorage.getItem("pw_font_size");
            if (savedSize) setFontSize(Number(savedSize));
        } catch {}
    }, []);

    const fetchProblemDetails = async () => {
        setLoading(true);
        try {
            const response = await API.get(`/problems/${id}`);
            const problemData = response.data;
            setProblem(problemData);

            let rawCases = [];
            try {
                const tcRes = await API.get(`/testcases/problem/${id}`);
                if (Array.isArray(tcRes.data) && tcRes.data.length > 0) {
                    rawCases = tcRes.data;
                }
            } catch (e) {
                console.warn("Dedicated testcases endpoint fallback...", e);
            }

            if (rawCases.length === 0 && Array.isArray(problemData.testCases) && problemData.testCases.length > 0) {
                rawCases = problemData.testCases;
            }

            let parsedCases = [];
            if (rawCases.length > 0) {
                const publicOnly = rawCases.filter((tc) => tc.isSample === true || tc.hidden === false || tc.is_sample === true);
                const displaySet = publicOnly.length > 0 ? publicOnly : rawCases;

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
                parsedCases = normalizeCases(problemData.sampleInput, problemData.sampleOutput);
            }

            setTestCaseArray(parsedCases);
        } catch (error) {
            console.error("Workspace Fetch Error:", error);
            setOutput("System fault: Unable to load problem specifications.");
        } finally {
            setLoading(false);
        }
    };

    const formatCodeString = (rawCode) => {
        if (!rawCode) return "";
        return rawCode.replace(/\\n/g, "\n").replace(/\\t/g, "    ").replace(/\\r/g, "");
    };

    const getStarterForLanguage = (problemRef, lang) => {
        if (!problemRef) return "";
        const lowerLang = (lang || "").toLowerCase();
        if (lowerLang === "java") return problemRef.starterCodeJava || problemRef.starter_code_java || "";
        if (lowerLang === "cpp") return problemRef.starterCodeCpp || problemRef.starter_code_cpp || "";
        if (lowerLang === "python") return problemRef.starterCodePython || problemRef.starter_code_python || "";
        if (lowerLang === "javascript") {
            return problemRef.starterCodeJavaScript || problemRef.starter_code_javascript ||
                'const fs = require("fs");\n\nfunction main() {\n    const input = fs.readFileSync(0, "utf-8").trim();\n    // Write your solution here\n}\n\nmain();';
        }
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
        const patterns = [
            /Solution\.(?:java|cpp|js|py):(\d+):/i,
            /line (\d+)/i,
            /:(\d+):\d+/
        ];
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

        if (results.length > existingCases.length) {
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
        }

        return existingCases.map((existingCase, index) => {
            const runtimeData = results[index];
            if (!runtimeData) return existingCase;

            return {
                ...existingCase,
                status: runtimeData.status || "RUNTIME_ERROR",
                input: runtimeData.input != null ? formatCodeString(runtimeData.input) : existingCase.input,
                expected: runtimeData.expected != null ? formatCodeString(runtimeData.expected) : existingCase.expected,
                actual: formatCodeString(runtimeData.actual ?? runtimeData.output ?? runtimeData.errorMessage ?? ""),
                time: Number(runtimeData.executionTime || 0),
                memory: Number(runtimeData.memoryUsed || 0)
            };
        });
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

        try {
            const response = await API.post("/submissions/run", { problemId: id, language, code });
            const results = response.data.testCases || response.data.results || [];
            const mapped = mapRuntimeCases(results, testCaseArray);

            setTestCaseArray(mapped);
            setMetrics({
                status: response.data.status || "COMPLETED",
                time: Number(response.data.executionTime || 0),
                memory: Number(response.data.memoryUsed || 0)
            });

            if (response.data.output && !results.length) {
                setOutput(response.data.output);
                setErrorLineNumber(extractErrorLineNumber(response.data.output));
            }
        } catch (error) {
            const backendMessage = error.response?.data?.message || error.response?.data?.error || "Runtime Error: Execution pipeline failed.";
            setOutput(backendMessage);
            setErrorLineNumber(extractErrorLineNumber(backendMessage));
            setMetrics({ status: "COMPILATION_ERROR", time: 0, memory: 0 });
        } finally {
            setSubmitting(false);
            setActionType("");
        }
    };

    const handleSubmitCode = async () => {
        if (submitting) return;
        setSubmitting(true);
        setActionType("submit");
        setMetrics(null);
        setOutput("");
        setErrorLineNumber(null);
        setIsConsoleExpanded(true);

        const currentUserId = user?.id || user?.userId || user?.nodeId || 2;
        try {
            const response = await API.post("/submissions/submit", { problemId: id, userId: currentUserId, language, code });
            const submissionData = response.data;
            const results = submissionData.testCases || submissionData.results || [];
            const mapped = mapRuntimeCases(results, testCaseArray);

            setTestCaseArray(mapped);
            setMetrics({
                status: submissionData.status || "SUBMITTED",
                time: Number(submissionData.executionTime || 0),
                memory: Number(submissionData.memoryUsed || 0)
            });

            if ((submissionData.output || submissionData.errorMessage) && !results.length) {
                const errText = submissionData.output || submissionData.errorMessage;
                setOutput(errText);
                setErrorLineNumber(extractErrorLineNumber(errText));
            }
        } catch (error) {
            const backendMessage = error.response?.data?.message || error.response?.data?.error || "Compiler Error: Evaluation pipeline failed.";
            setOutput(backendMessage);
            setErrorLineNumber(extractErrorLineNumber(backendMessage));
            setMetrics({ status: "COMPILATION_ERROR", time: 0, memory: 0 });
        } finally {
            setSubmitting(false);
            setActionType("");
        }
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

    const toggleLineComment = (ta) => {
        const prefix = COMMENT_PREFIX[language] || "//";
        const { selectionStart, selectionEnd, value } = ta;
        const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
        let lineEnd = value.indexOf("\n", selectionEnd);
        if (lineEnd === -1) lineEnd = value.length;

        const block = value.slice(lineStart, lineEnd);
        const lines = block.split("\n");
        const allCommented = lines.every((l) => l.trim() === "" || l.trimStart().startsWith(prefix));

        const newLines = lines.map((l) => {
            if (l.trim() === "") return l;
            if (allCommented) return l.replace(new RegExp(`^(\\s*)${prefix}\\s?`), "$1");
            return l.replace(/^(\s*)/, `$1${prefix} `);
        });

        const newBlock = newLines.join("\n");
        const newValue = value.slice(0, lineStart) + newBlock + value.slice(lineEnd);
        applyCodeChange(newValue, lineStart, lineStart + newBlock.length);
    };

    const handleEditorKeyDown = (e) => {
        const ta = e.target;
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            if (e.shiftKey) handleSubmitCode();
            else handleRunCode();
            return;
        }

        if ((e.ctrlKey || e.metaKey) && e.key === "/") {
            e.preventDefault();
            toggleLineComment(ta);
            return;
        }

        if (e.key === "Tab") {
            e.preventDefault();
            const { selectionStart, selectionEnd, value } = ta;
            if (e.shiftKey) {
                const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
                if (value.slice(lineStart, lineStart + 4) === "    ") {
                    const newValue = value.slice(0, lineStart) + value.slice(lineStart + 4);
                    const shift = selectionStart - lineStart >= 4 ? 4 : selectionStart - lineStart;
                    applyCodeChange(newValue, selectionStart - shift, selectionEnd - shift);
                }
            } else {
                const newValue = value.slice(0, selectionStart) + "    " + value.slice(selectionEnd);
                applyCodeChange(newValue, selectionStart + 4, selectionStart + 4);
            }
            return;
        }

        if (e.key === "Enter") {
            const { selectionStart, selectionEnd, value } = ta;
            const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
            const currentLine = value.slice(lineStart, selectionStart);
            const indentMatch = currentLine.match(/^\s*/);
            let indent = indentMatch ? indentMatch[0] : "";
            const lastChar = currentLine.trim().slice(-1);
            if (["{", "[", "("].includes(lastChar)) {
                indent += "    ";
            }
            e.preventDefault();
            const insertion = "\n" + indent;
            const newValue = value.slice(0, selectionStart) + insertion + value.slice(selectionEnd);
            const newPos = selectionStart + insertion.length;
            applyCodeChange(newValue, newPos, newPos);
            return;
        }

        const pairs = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
        if (pairs[e.key] && ta.selectionStart === ta.selectionEnd) {
            e.preventDefault();
            const { selectionStart, value } = ta;
            const newValue = value.slice(0, selectionStart) + e.key + pairs[e.key] + value.slice(selectionStart);
            applyCodeChange(newValue, selectionStart + 1, selectionStart + 1);
            return;
        }

        if ([")", "]", "}", '"', "'"].includes(e.key)) {
            const { selectionStart, value } = ta;
            if (value[selectionStart] === e.key) {
                e.preventDefault();
                applyCodeChange(value, selectionStart + 1, selectionStart + 1);
            }
        }
    };

    const syncGutterScroll = (e) => {
        if (lineNumbersRef.current) {
            lineNumbersRef.current.scrollTop = e.target.scrollTop;
        }
    };

    const handleCopyCode = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopyFeedback(true);
            setTimeout(() => setCopyFeedback(false), 1500);
        } catch {}
    };

    const handleResetCode = () => {
        if (!window.confirm("Reset code to starter template? Your edits for this language will be lost.")) return;
        delete codeCacheRef.current[language];
        setCode(formatCodeString(getStarterForLanguage(problem, language)));
        setErrorLineNumber(null);
    };

    const adjustFontSize = (delta) => {
        setFontSize((prev) => {
            const next = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, prev + delta));
            try {
                window.localStorage.setItem("pw_font_size", String(next));
            } catch {}
            return next;
        });
    };

    const toggleFocusMode = () => {
        if (!isFocusMode) {
            focusRestoreRef.current = { left: isLeftPaneVisible, console: isConsoleExpanded };
            setIsLeftPaneVisible(false);
            setIsConsoleExpanded(false);
        } else {
            setIsLeftPaneVisible(focusRestoreRef.current.left);
            setIsConsoleExpanded(focusRestoreRef.current.console);
        }
        setIsFocusMode(!isFocusMode);
    };

    const renderMarkdownCards = (text) => {
        if (!text) return null;
        const cleanedText = text.replace(/\\n/g, "\n");
        const parts = cleanedText.split(/(?=###\s+Approach|Solution Overview:)/gi).filter(Boolean);

        return parts.map((part, cardIdx) => {
            const lines = part.trim().split("\n");
            let title = `Approach ${cardIdx + 1}`;
            const contentLines = [];

            lines.forEach((line) => {
                const trimmed = line.trim();
                if (trimmed.startsWith("### ")) {
                    title = trimmed.replace("### ", "");
                } else if (trimmed) {
                    contentLines.push(trimmed);
                }
            });

            return (
                <section key={cardIdx} className="desc-section spec-card editorial-sub-card mb-4">
                    <div className="spec-card-header">
                        <BookOpen size={13} />
                        <h4>{title}</h4>
                    </div>
                    <div className="editorial-card-body">
                        {contentLines.map((line, lIdx) => {
                            let formatted = line
                                .replace(/&/g, "&amp;")
                                .replace(/</g, "&lt;")
                                .replace(/>/g, "&gt;")
                                .replace(/"/g, "&quot;")
                                .replace(/'/g, "&#039;")
                                .replace(/\$(.*?)\$/g, "$1");

                            if (formatted.startsWith("- ")) {
                                formatted = formatted.replace("- ", "").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
                                return (
                                    <div key={lIdx} className="editorial-bullet-row">
                                        <span className="bullet-dot">•</span>
                                        <span dangerouslySetInnerHTML={{ __html: formatted }} />
                                    </div>
                                );
                            }
                            formatted = formatted.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
                            return <p key={lIdx} className="editorial-p-text" style={{ whiteSpace: "pre-line" }} dangerouslySetInnerHTML={{ __html: formatted }} />;
                        })}
                    </div>
                </section>
            );
        });
    };

    if (loading) {
        return (
            <div className="workspace-loader-container">
                <div className="workspace-spinner"></div>
                <p className="font-semibold">Provisioning workspace environment...</p>
            </div>
        );
    }

    if (!problem) {
        return (
            <div className="workspace-error-container">
                <XCircle size={40} className="text-fail mb-3" />
                <h2>Failed to Load Workspace</h2>
                <p>{output || "The requested problem statement could not be parsed."}</p>
                <button className="back-to-library-btn mt-3" onClick={() => navigate("/dashboard")}>
                    <ChevronLeft size={14} className="inline-spacer" /> Return to Dashboard
                </button>
            </div>
        );
    }

    const lineCount = code.split("\n").length;
    const passedCount = testCaseArray.filter((tc) => isPassedStatus(tc.status)).length;
    const evaluatedCount = testCaseArray.filter((tc) => tc.status !== "PENDING").length;
    const hasVerdicts = evaluatedCount > 0;
    const currentCase = testCaseArray[selectedCaseIdx] || testCaseArray[0];

    return (
        <div className="workspace-layout full-frame-stage animate-fade-in">
            <div className="workspace-panes-container" ref={containerRef}>
                {/* Left Description Pane */}
                <div
                    className={`workspace-left-pane ${!isLeftPaneVisible ? "pane-collapsed-hidden" : ""}`}
                    style={{ width: isLeftPaneVisible ? `${leftWidthPercent}%` : "0px" }}
                >
                    <div className="pane-inner-header problem-identity-context">
                        <div className="identity-badge-row">
                            <span className="problem-id-slug">Problem #{id}</span>
                            {isLeftPaneVisible && (
                                <div className="compact-specs-row">
                                    <span className="spec-item"><Timer size={12} /> {problem.timeLimit}s</span>
                                    <span className="spec-item"><HardDrive size={12} /> {problem.memoryLimit}MB</span>
                                </div>
                            )}
                        </div>
                        <h2 className="workspace-problem-title">{problem.title}</h2>

                        <div className="problem-workspace-tabs mt-3">
                            <button
                                className={`workspace-tab-btn ${activeTab === "description" ? "active" : ""}`}
                                onClick={() => setActiveTab("description")}
                            >
                                Description
                            </button>
                            <button
                                className={`workspace-tab-btn ${activeTab === "editorial" ? "active" : ""}`}
                                onClick={() => setActiveTab("editorial")}
                            >
                                Editorial
                            </button>
                            <button
                                className={`workspace-tab-btn ${activeTab === "hint" ? "active" : ""}`}
                                onClick={() => setActiveTab("hint")}
                            >
                                Hint
                            </button>
                        </div>
                    </div>

                    <div className="pane-scroll-content">
                        {activeTab === "description" ? (
                            <>
                                <div className="problem-meta-row">
                                    <span className={`diff-badge diff-${problem.difficulty?.toLowerCase() || "easy"}`}>
                                        {problem.difficulty || "EASY"}
                                    </span>
                                    <span className="topic-tag"><Layers size={12} /> {problem.topic}</span>
                                </div>

                                <section className="desc-section">
                                    <p className="markdown-desc">{problem.description}</p>
                                </section>

                                {problem.constraints && (
                                    <section className="desc-section spec-card">
                                        <div className="spec-card-header"><LayoutGrid size={13} /> <h4>Constraints</h4></div>
                                        <pre className="spec-block font-mono">{formatCodeString(problem.constraints)}</pre>
                                    </section>
                                )}

                                {(problem.inputFormat || problem.outputFormat) && (
                                    <section className="desc-section spec-card">
                                        <div className="spec-card-header"><CornerDownRight size={13} /> <h4>Input / Output Format</h4></div>
                                        {problem.inputFormat && (
                                            <div className="spec-subgroup">
                                                <h5>Input Layout</h5>
                                                <p>{problem.inputFormat}</p>
                                            </div>
                                        )}
                                        {problem.outputFormat && (
                                            <div className="spec-subgroup">
                                                <h5>Output Layout</h5>
                                                <p>{problem.outputFormat}</p>
                                            </div>
                                        )}
                                    </section>
                                )}
                            </>
                        ) : activeTab === "editorial" ? (
                            <div className="editorial-tab-container">
                                {problem.editorial ? (
                                    renderMarkdownCards(problem.editorial)
                                ) : (
                                    <div className="empty-editorial text-dim text-center py-5">
                                        <p>No editorial has been published for this problem yet.</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <section className="desc-section">
                                {problem.hint ? (
                                    <div className="spec-card editorial-sub-card">
                                        <div className="spec-card-header">
                                            <Lightbulb size={13} />
                                            <h4>Problem Hint</h4>
                                        </div>
                                        <div className="editorial-card-body">
                                            <p className="editorial-p-text" style={{ whiteSpace: "pre-line" }}>
                                                {problem.hint.replace(/\\n/g, "\n")}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="empty-editorial text-dim text-center py-5">
                                        <p>No hints available for this problem.</p>
                                    </div>
                                )}
                            </section>
                        )}
                    </div>
                </div>

                {/* Clean Horizontal Resizer Handle (No Raw Icon) */}
                {isLeftPaneVisible && (
                    <div 
                        className="workspace-drag-handle-h" 
                        onMouseDown={startHorizontalResize}
                        title="Drag to resize pane"
                    />
                )}

                {/* Right Code & Evaluation Pane */}
                <div className="workspace-right-pane">
                    {/* Controls Bar */}
                    <div className="editor-controls-bar">
                        <div className="controls-left">
                            <button
                                className={`toolbar-toggle-btn ${!isLeftPaneVisible ? "active" : ""}`}
                                onClick={() => setIsLeftPaneVisible(!isLeftPaneVisible)}
                                title={isLeftPaneVisible ? "Hide description panel" : "Show description panel"}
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

                        <div className="controls-right">
                            <button
                                className={`toolbar-toggle-btn ${isFocusMode ? "active" : ""}`}
                                onClick={toggleFocusMode}
                                title="Toggle Focus Mode"
                            >
                                {isFocusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                                <span className="btn-label">Focus</span>
                            </button>
                            <button
                                className={`toolbar-toggle-btn ${isNotesVisible ? "active" : ""}`}
                                onClick={() => setIsNotesVisible(!isNotesVisible)}
                                title="Toggle scratch notes"
                            >
                                <FileText size={14} />
                                <span className="btn-label">Notes</span>
                            </button>
                            <div className="header-divider small"></div>
                            <div className="font-size-control">
                                <button className="icon-only-btn" onClick={() => adjustFontSize(-0.5)} title="Decrease font size" disabled={fontSize <= MIN_FONT_SIZE}>
                                    <ZoomOut size={13} />
                                </button>
                                <span className="font-size-indicator">{fontSize}px</span>
                                <button className="icon-only-btn" onClick={() => adjustFontSize(0.5)} title="Increase font size" disabled={fontSize >= MAX_FONT_SIZE}>
                                    <ZoomIn size={13} />
                                </button>
                            </div>
                            <div className="header-divider small"></div>
                            <button className="icon-only-btn" onClick={handleCopyCode} title="Copy code">
                                {copyFeedback ? <Check size={14} className="text-pass" /> : <Copy size={14} />}
                            </button>
                            <button className="icon-only-btn" onClick={handleResetCode} title="Reset code" disabled={submitting}>
                                <RotateCcw size={14} />
                            </button>
                            <button className="icon-only-btn" title={"Shortcuts:\nCtrl/Cmd + Enter — Run code\nCtrl/Cmd + Shift + Enter — Submit"}>
                                <HelpCircle size={14} />
                            </button>
                        </div>
                    </div>

                    {/* Editor & Test Cases */}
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
                                    onChange={(e) => setCode(e.target.value)}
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

                        {/* Testcases & Evaluation Panel */}
                        <div className={`testcases-panel ${!isConsoleExpanded ? "console-collapsed" : ""}`} style={{ height: isConsoleExpanded ? `${consoleHeightPx}px` : "36px" }}>
                            {isConsoleExpanded && (
                                <div className="workspace-drag-handle-v" onMouseDown={startVerticalResize} title="Drag to resize" />
                            )}
                            <div className="panel-header-bar" onClick={() => setIsConsoleExpanded(!isConsoleExpanded)}>
                                <div className="panel-tabs-row">
                                    <span className="panel-title font-semibold">Testcase Results</span>
                                    {hasVerdicts && metrics && (
                                        <span className={`status-pill ${isPassedStatus(metrics.status) ? "status-accepted" : "status-failed"}`}>
                                            {metrics.status} ({passedCount}/{testCaseArray.length} Passed)
                                        </span>
                                    )}
                                </div>
                                <div className="panel-header-actions">
                                    {hasVerdicts && metrics && (
                                        <div className="metric-tags">
                                            <span><Clock size={11} /> {formatRuntime(metrics.time)}</span>
                                            <span><Cpu size={11} /> {formatMemory(metrics.memory)}</span>
                                        </div>
                                    )}
                                    <button className="collapse-toggle-btn">
                                        {isConsoleExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
                                    </button>
                                </div>
                            </div>

                            {isConsoleExpanded && (
                                <div className="panel-body">
                                    {/* Compilation or Critical Error Display */}
                                    {output && (
                                        <div className="compiler-error-container">
                                            {errorLineNumber && (
                                                <div className="compiler-line-badge">
                                                    <AlertTriangle size={13} />
                                                    <span>Line {errorLineNumber} Error</span>
                                                </div>
                                            )}
                                            <pre className="compiler-error-text font-mono">{output}</pre>
                                        </div>
                                    )}

                                    {/* Case Tabs Selector */}
                                    {testCaseArray.length > 0 && (
                                        <div className="testcase-tab-bar">
                                            {testCaseArray.map((tc, idx) => {
                                                const evaluated = tc.status !== "PENDING";
                                                const passed = isPassedStatus(tc.status);
                                                return (
                                                    <button
                                                        key={tc.id || idx}
                                                        className={`tc-tab-btn ${selectedCaseIdx === idx ? "active" : ""}`}
                                                        onClick={() => setSelectedCaseIdx(idx)}
                                                    >
                                                        {evaluated && (
                                                            <span className={`status-dot ${passed ? "dot-pass" : "dot-fail"}`} />
                                                        )}
                                                        Case {idx + 1}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Selected Case I/O Details */}
                                    {currentCase && (
                                        <div className="case-detail-container">
                                            <div className="io-group">
                                                <label className="io-label">Input</label>
                                                <div className="io-box font-mono">{currentCase.input || "—"}</div>
                                            </div>

                                            {currentCase.status !== "PENDING" && (
                                                <div className="io-group">
                                                    <label className="io-label">Your Output</label>
                                                    <div className={`io-box font-mono ${isPassedStatus(currentCase.status) ? "text-pass" : "text-fail"}`}>
                                                        {currentCase.actual || "No stdout"}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="io-group">
                                                <label className="io-label">Expected Output</label>
                                                <div className="io-box font-mono">{currentCase.expected || "—"}</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Scratch Notes Drawer */}
                        <div className={`notes-drawer ${isNotesVisible ? "open" : ""}`}>
                            <div className="notes-drawer-header">
                                <span><FileText size={13} /> Scratch Notes</span>
                                <button className="icon-only-btn" onClick={() => setIsNotesVisible(false)} title="Close notes">
                                    <X size={14} />
                                </button>
                            </div>
                            <textarea
                                className="notes-textarea font-mono"
                                value={notes}
                                onChange={(e) => {
                                    setNotes(e.target.value);
                                    try { window.localStorage.setItem(`pw_notes_${id}`, e.target.value); } catch {}
                                }}
                                placeholder="Jot down notes, logic, or scratchwork..."
                            />
                            <div className="notes-drawer-footer">Auto-saved locally</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Footer Action Bar */}
            <footer className="editor-actions-footer">
                <button className="back-to-library-btn flex-cell-center" onClick={() => navigate("/dashboard")}>
                    <ChevronLeft size={14} className="inline-spacer" />
                    <span>Exit Workspace</span>
                </button>

                <div className="footer-action-compilers-right">
                    <button className="run-btn flex-cell-center" onClick={handleRunCode} disabled={submitting} title="Ctrl/Cmd + Enter">
                        <Play size={13} className="inline-spacer" />
                        <span>{submitting && actionType === "run" ? "Running..." : "Run Code"}</span>
                    </button>
                    <button className="submit-btn flex-cell-center" onClick={handleSubmitCode} disabled={submitting} title="Ctrl/Cmd + Shift + Enter">
                        <Send size={13} className="inline-spacer" />
                        <span>{submitting && actionType === "submit" ? "Submitting..." : "Submit Solution"}</span>
                    </button>
                </div>
            </footer>
        </div>
    );
}

export default ProblemWorkspace;
