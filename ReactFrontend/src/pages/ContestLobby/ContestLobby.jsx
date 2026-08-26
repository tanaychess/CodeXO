import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { 
    Clock, ShieldAlert, Users, Play, ChevronLeft, 
    Calendar, Lock, Globe, Camera, Mic, CheckCircle2, 
    AlertTriangle, Key, ArrowRight, Video, Timer,
    UserCircle, MonitorX, CopyX
} from "lucide-react";
import "./ContestLobby.css";

function ContestLobby() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth(); 

    const [contest, setContest] = useState(null);
    const [loading, setLoading] = useState(true);
    const [joining, setJoining] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [timeRemaining, setTimeRemaining] = useState(0);

    // Wizard State
    const [step, setStep] = useState(1);
    const [passkey, setPasskey] = useState("");
    const [permissionsGranted, setPermissionsGranted] = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [hasJoinedLobby, setHasJoinedLobby] = useState(false);
    
    const videoRef = useRef(null);
    const streamRef = useRef(null);

    const isHost = contest?.hostUserId === (user?.id || user?.userId);

    useEffect(() => {
        if (id) fetchContestInfo();
        return () => stopMediaTracks();
    }, [id]);

    useEffect(() => {
        if (!contest) return;
        const interval = setInterval(() => {
            const now = new Date().getTime();
            const start = new Date(contest.startTime).getTime();
            const diff = Math.max(0, Math.floor((start - now) / 1000));
            setTimeRemaining(diff);
            
            if (diff === 0 && contest.status === "UPCOMING") {
                fetchContestInfo();
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [contest]);

    useEffect(() => {
        if (step === 3 && permissionsGranted && streamRef.current && videoRef.current) {
            videoRef.current.srcObject = streamRef.current;
        }
    }, [step, permissionsGranted]);

    const fetchContestInfo = async () => {
        setLoading(true);
        try {
            const res = await API.get(`/contests/${id}`);
            setContest(res.data);
            const now = new Date().getTime();
            const start = new Date(res.data.startTime).getTime();
            setTimeRemaining(Math.max(0, Math.floor((start - now) / 1000)));
        } catch (err) {
            setErrorMsg(err.response?.data?.message || "Failed to load assessment details.");
        } finally {
            setLoading(false);
        }
    };

    const getDuration = () => {
        if (!contest) return "";
        const diffMins = contest.durationMinutes;
        if (!diffMins) return "No Limit";
        const hrs = Math.floor(diffMins / 60);
        const mins = diffMins % 60;
        return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
    };

    const stopMediaTracks = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    };

    const requestHardwarePermissions = async () => {
        setErrorMsg("");
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setPermissionsGranted(true);
        } catch (err) {
            setPermissionsGranted(false);
            setErrorMsg("Camera & Mic access denied. Please allow permissions in your browser settings to proceed.");
        }
    };

    const handleNextStep = async () => {
        setErrorMsg("");
        
        if (step === 1) {
            setStep(2);
        } else if (step === 2) {
            if (contest.isPrivate && !isHost) {
                if (!passkey.trim()) {
                    setErrorMsg("Access code is required for private arenas.");
                    return;
                }

                setVerifying(true);
                try {
                    await API.post(`/contests/${id}/join`, null, {
                        params: { password: passkey.trim() }
                    });
                    setHasJoinedLobby(true);
                } catch (err) {
                    setErrorMsg(err.response?.data?.message || "Invalid passkey. Please try again.");
                    setVerifying(false);
                    return;
                }
                setVerifying(false);
            }
            
            setStep(3);
            if (!permissionsGranted) {
                requestHardwarePermissions();
            }
        } else if (step === 3) {
            if (!permissionsGranted) {
                setErrorMsg("Hardware verification is required to proceed.");
                return;
            }
            setStep(4);
        }
    };

    const handlePrevStep = () => {
        setErrorMsg("");
        if (step > 1) setStep(step - 1);
    };

    const handleJoinAndEnter = async () => {
        if (!user) return setErrorMsg("You must be logged in to participate.");
        
        setJoining(true);
        setErrorMsg("");
        try {
            if (!hasJoinedLobby) {
                const params = {};
                if (contest.isPrivate && passkey) {
                    params.password = passkey.trim();
                }
                await API.post(`/contests/${id}/join`, null, { params });
            }
            stopMediaTracks(); 
            navigate(`/contest/${id}/workspace`);
        } catch (err) {
            setErrorMsg(err.response?.data?.message || "Invalid passkey or could not join the arena.");
        } finally {
            setJoining(false);
        }
    };

    const formatCountdown = (seconds) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    };

    if (loading) {
        return (
            <div className="lobby-root-frame">
                <div className="lobby-loader-box">
                    <div className="codexo-spinner-ring"></div>
                    <p>Securing connection...</p>
                </div>
            </div>
        );
    }

    if (!contest) return (
        <div className="lobby-root-frame">
            <div className="hq-alert alert-error flex-cell-center">
                <ShieldAlert size={14} className="inline-spacer" /> <span>Arena not found or unavailable.</span>
            </div>
        </div>
    );

    const isLive = contest.status === "LIVE";
    const isEnded = contest.status === "ENDED";
    const isAttempted = contest.hasAttempted;
    const canProceedFromStep1 = !isEnded && !isAttempted;

    return (
        <div className="lobby-root-frame animate-fade-in">
            <div className="lobby-wizard-card">
                
                {/* 1. WIZARD HEADER */}
                <div className="lobby-card-header">
                    <div className="header-top-row">
                        <button className="hq-back-btn" onClick={() => { stopMediaTracks(); navigate("/dashboard"); }}>
                            <ChevronLeft size={13} /> Back to Dashboard
                        </button>
                        
                        <div className="status-indicator">
                            {isEnded ? (
                                <span className="status-badge ended">Concluded</span>
                            ) : isLive ? (
                                <span className="status-badge live">
                                    <span className="pulse-dot" /> LIVE NOW
                                </span>
                            ) : (
                                <span className="status-badge upcoming">
                                    <Clock size={11} /> 
                                    Starts: <strong className="timer-mono">{formatCountdown(timeRemaining)}</strong>
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="header-title-row">
                        <h1>{contest?.title}</h1>
                        <span className={`giant-badge ${contest?.isPrivate ? "private" : "public"}`}>
                            {contest?.isPrivate ? <Lock size={12} /> : <Globe size={12} />}
                            {contest?.isPrivate ? "PRIVATE" : "PUBLIC"}
                        </span>
                    </div>

                    {/* Stepper Navigation */}
                    <div className="wizard-stepper">
                        <div className={`w-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
                            <div className="w-step-circle">{step > 1 ? <CheckCircle2 size={12} /> : "1"}</div>
                            <span>Overview</span>
                        </div>
                        <div className={`w-line ${step >= 2 ? 'active' : ''}`} />
                        
                        <div className={`w-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
                            <div className="w-step-circle">{step > 2 ? <CheckCircle2 size={12} /> : "2"}</div>
                            <span>Access</span>
                        </div>
                        <div className={`w-line ${step >= 3 ? 'active' : ''}`} />
                        
                        <div className={`w-step ${step >= 3 ? 'active' : ''} ${step > 3 ? 'completed' : ''}`}>
                            <div className="w-step-circle">{step > 3 ? <CheckCircle2 size={12} /> : "3"}</div>
                            <span>Hardware</span>
                        </div>
                        <div className={`w-line ${step >= 4 ? 'active' : ''}`} />
                        
                        <div className={`w-step ${step === 4 ? 'active' : ''}`}>
                            <div className="w-step-circle">4</div>
                            <span>Rules</span>
                        </div>
                    </div>
                </div>

                {/* 2. WIZARD BODY */}
                <div className="lobby-card-body">
                    {errorMsg && (
                        <div className="lobby-alert-banner">
                            <AlertTriangle size={14} /> <span>{errorMsg}</span>
                        </div>
                    )}

                    {/* STEP 1: OVERVIEW */}
                    {step === 1 && (
                        <div className="wizard-pane animate-slide-in">
                            <div className="pane-header">
                                <h3>Assessment Details</h3>
                                <p>Review the schedule, format, and ensure you are ready to begin.</p>
                            </div>
                            
                            <div className="pane-content info-grid-2x2">
                                <div className="info-tile">
                                    <div className="tile-icon red-bg"><Calendar size={14} className="text-red" /></div>
                                    <div className="tile-text">
                                        <label>Start Schedule</label>
                                        <strong>{new Date(contest?.startTime).toLocaleString()}</strong>
                                    </div>
                                </div>
                                <div className="info-tile">
                                    <div className="tile-icon red-bg"><Timer size={14} className="text-red" /></div>
                                    <div className="tile-text">
                                        <label>Time Limit</label>
                                        <strong>{getDuration()} per candidate</strong>
                                    </div>
                                </div>
                                <div className="info-tile">
                                    <div className="tile-icon gray-bg"><Users size={14} className="text-dim" /></div>
                                    <div className="tile-text">
                                        <label>Candidates Enrolled</label>
                                        <strong>{contest?.totalParticipants || 0} Developers</strong>
                                    </div>
                                </div>
                                <div className="info-tile">
                                    <div className="tile-icon gray-bg"><ShieldAlert size={14} className="text-dim" /></div>
                                    <div className="tile-text">
                                        <label>Security Protocol</label>
                                        <strong>Proctored Environment</strong>
                                    </div>
                                </div>
                            </div>

                            {(isEnded || isAttempted) && (
                                <div className="terminal-state-box mt-3">
                                    <Lock size={16} />
                                    <div>
                                        <strong>Access Closed</strong>
                                        <span>{isAttempted ? "You have already submitted an attempt for this assessment." : "This assessment arena has concluded and is no longer accepting submissions."}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 2: AUTHENTICATION */}
                    {step === 2 && (
                        <div className="wizard-pane animate-slide-in">
                            <div className="pane-header">
                                <h3>Access Validation</h3>
                                <p>Verify your identity to enter the assessment arena.</p>
                            </div>

                            <div className="pane-content centered-content">
                                {contest.isPrivate ? (
                                    isHost ? (
                                        <div className="auth-success-box">
                                            <ShieldAlert size={28} className="text-green mb-2" />
                                            <h3>Host Override</h3>
                                            <p>As the creator of this arena, you bypass the passkey requirement.</p>
                                        </div>
                                    ) : (
                                        <div className="private-auth-form">
                                            <div className="auth-user-lock">
                                                <UserCircle size={16} className="text-dim" />
                                                <span>{user?.email}</span>
                                            </div>
                                            <div className="passkey-input-wrapper">
                                                <label>Secure Access Code</label>
                                                <div className="input-with-icon">
                                                    <Key size={14} className="icon-left" />
                                                    <input 
                                                        type="password" 
                                                        className="hq-passkey-input" 
                                                        placeholder="Enter the code sent to your email..."
                                                        value={passkey}
                                                        onChange={(e) => { setPasskey(e.target.value); setErrorMsg(""); }}
                                                        autoFocus
                                                    />
                                                </div>
                                                <span className="input-hint">Unique 8-character passkey is required.</span>
                                            </div>
                                        </div>
                                    )
                                ) : (
                                    <div className="auth-success-box">
                                        <Globe size={28} className="text-green mb-2" />
                                        <h3>Public Arena</h3>
                                        <p>No access code is required. Open for all registered developers.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* STEP 3: HARDWARE CHECK */}
                    {step === 3 && (
                        <div className="wizard-pane animate-slide-in">
                            <div className="pane-header">
                                <h3>Hardware Verification</h3>
                                <p>Proctoring requires active camera and microphone permissions.</p>
                            </div>

                            <div className="pane-content hardware-content">
                                <div className="video-preview-shell">
                                    <div className="video-preview-wrapper">
                                        {!permissionsGranted && (
                                            <div className="video-overlay">
                                                <Camera size={22} className="mb-2 text-dim" />
                                                <span>Hardware access required</span>
                                                <button className="hq-secondary-btn mt-3" onClick={requestHardwarePermissions}>
                                                    Grant Permissions
                                                </button>
                                            </div>
                                        )}
                                        <video ref={videoRef} autoPlay playsInline muted className={`hw-video ${permissionsGranted ? 'active' : 'hidden'}`}></video>

                                        {permissionsGranted && (
                                            <div className="hw-overlay-tags">
                                                <span className="hw-tag"><span className="pulse-dot-small"/> Live Feed</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="hardware-status-row">
                                    <div className={`hw-status-pill ${permissionsGranted ? 'success' : 'pending'}`}>
                                        <Camera size={14} /> 
                                        <div>
                                            <strong>Camera</strong>
                                            <span>{permissionsGranted ? "Verified & Active" : "Waiting for Access"}</span>
                                        </div>
                                    </div>
                                    <div className={`hw-status-pill ${permissionsGranted ? 'success' : 'pending'}`}>
                                        <Mic size={14} /> 
                                        <div>
                                            <strong>Microphone</strong>
                                            <span>{permissionsGranted ? "Verified & Active" : "Waiting for Access"}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 4: RULES */}
                    {step === 4 && (
                        <div className="wizard-pane animate-slide-in">
                            <div className="pane-header">
                                <h3>Rules & Acknowledgment</h3>
                                <p>Please read the strict guidelines for this proctored environment.</p>
                            </div>

                            <div className="pane-content rules-content">
                                <div className="strict-rules-list">
                                    <div className="rule-item">
                                        <div className="rule-icon"><MonitorX size={16}/></div>
                                        <div className="rule-text">
                                            <strong>Strict Fullscreen Enforcement</strong>
                                            <span>Exiting fullscreen or switching tabs will trigger a warning strike. 5 strikes result in immediate disqualification and auto-submission.</span>
                                        </div>
                                    </div>
                                    <div className="rule-item">
                                        <div className="rule-icon"><Video size={16}/></div>
                                        <div className="rule-text">
                                            <strong>Continuous Monitoring</strong>
                                            <span>Your camera and microphone feeds will be monitored to ensure academic integrity throughout the session.</span>
                                        </div>
                                    </div>
                                    <div className="rule-item">
                                        <div className="rule-icon"><CopyX size={16}/></div>
                                        <div className="rule-text">
                                            <strong>No External Assistance</strong>
                                            <span>Copy-pasting from external sources, using AI extensions, or communicating with others is strictly prohibited.</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <label className="custom-check-box">
                                <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
                                <span className="check-mark"></span>
                                <span className="check-label">I acknowledge the rules, agree to be recorded, and promise to maintain academic integrity.</span>
                            </label>
                        </div>
                    )}
                </div>

                {/* 3. WIZARD FOOTER */}
                <div className="lobby-card-footer">
                    <button 
                        type="button" 
                        className="hq-back-btn-solid" 
                        onClick={handlePrevStep}
                        style={{ visibility: step > 1 ? "visible" : "hidden" }}
                    >
                        Back
                    </button>
                    
                    {step < 4 ? (
                        <button 
                            className="hq-primary-btn" 
                            onClick={handleNextStep}
                            disabled={!canProceedFromStep1 || verifying}
                        >
                            {verifying ? <div className="btn-spinner" /> : <span>Next Step</span>}
                            {!verifying && <ArrowRight size={13} />}
                        </button>
                    ) : (
                        <button 
                            className="hq-enter-btn" 
                            disabled={joining || !termsAccepted || contest.status === "UPCOMING"}
                            onClick={handleJoinAndEnter}
                        >
                            {joining ? <div className="btn-spinner" /> : <Play size={13} fill="currentColor" />}
                            <span>{joining ? "Authenticating..." : "Enter Live Workspace"}</span>
                        </button>
                    )}
                </div>

            </div>
        </div>
    );
}

export default ContestLobby;
