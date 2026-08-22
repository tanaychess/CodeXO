import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";
import Input from "../../components/Input/Input";
import Toast from "../../components/Toast/Toast";
import { loginUser, googleLoginUser, forgotPassword, resetPassword } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { GoogleLogin } from "@react-oauth/google";

function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({ email: "", password: "" });
    const [toast, setToast] = useState({ show: false, message: "", type: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [showForgotModal, setShowForgotModal] = useState(false);
    const [forgotEmail, setForgotEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    const triggerToast = (message, type) => {
        setToast({ show: true, message, type });
    };

    const handleCloseToast = () => {
        setToast((prev) => ({ ...prev, show: false }));
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const validateForm = () => {
        if (!formData.email.trim()) {
            triggerToast("Please enter your email address", "error");
            return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            triggerToast("Please enter a valid email address", "error");
            return false;
        }
        if (formData.password.length < 6) {
            triggerToast("Password must be at least 6 characters long", "error");
            return false;
        }
        return true;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validateForm()) return;

        setIsSubmitting(true);
        try {
            const response = await loginUser(formData);
            
            if (response.data && response.data.user) {
                login(response.data.user);
                triggerToast(response.data.message || "Welcome back!", "success");

                const role = response.data.user?.role;

                setTimeout(() => {
                    if (role === "ADMIN" || role === "ROLE_ADMIN") {
                        navigate("/admin");
                    } else {
                        navigate("/dashboard");
                    }
                }, 600);
            } else {
                triggerToast("Login failed. Please check your credentials.", "error");
                setIsSubmitting(false);
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Server connection failed. Try again later.";
            triggerToast(errorMsg, "error");
            setIsSubmitting(false);
        }
    };

    const handleGoogleSuccess = async (credentialResponse) => {
        try {
            const res = await googleLoginUser(credentialResponse.credential);
            
            if (res.data && res.data.user) {
                login(res.data.user);
                triggerToast("Google sign-in successful!", "success");
                
                const role = res.data.user?.role;
                setTimeout(() => {
                    if (role === "ADMIN" || role === "ROLE_ADMIN") {
                        navigate("/admin");
                    } else {
                        navigate("/dashboard");
                    }
                }, 600);
            }
        } catch (err) {
            const errorMsg = err.response?.data?.message || "Google Login failed. Please try again.";
            triggerToast(errorMsg, "error");
        }
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        if (!forgotEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
            triggerToast("Please enter a valid email address.", "error");
            return;
        }
        setIsSendingOtp(true);
        try {
            await forgotPassword(forgotEmail);
            setOtpSent(true);
            triggerToast("If that email exists, an OTP has been sent!", "success");
        } catch (err) {
            triggerToast(err.response?.data?.message || "Failed to send OTP.", "error");
        } finally {
            setIsSendingOtp(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        if (!otp.trim() || otp.length < 4) {
            triggerToast("Please enter a valid OTP.", "error");
            return;
        }
        if (newPassword.length < 6) {
            triggerToast("New password must be at least 6 characters.", "error");
            return;
        }
        setIsResetting(true);
        try {
            await resetPassword({ email: forgotEmail, otp, newPassword });
            triggerToast("Password reset successful! You can now sign in.", "success");
            setTimeout(() => {
                setShowForgotModal(false);
                setOtpSent(false);
                setForgotEmail("");
                setOtp("");
                setNewPassword("");
            }, 1200);
        } catch (err) {
            triggerToast(err.response?.data?.message || "Password reset failed.", "error");
        } finally {
            setIsResetting(false);
        }
    };

    return (
        <div className="hq-login-root animate-fade-in">
            <Toast
                show={toast.show}
                message={toast.message}
                type={toast.type}
                onClose={handleCloseToast}
            />

            <div className="hq-login-container">
                <div className="hq-login-hero-panel">
                    <div className="hero-grid-pattern"></div>
                    <div className="hero-glow-blob"></div>

                    <div className="hero-brand-top">
                        <div className="hq-brand-title">
                            Code<span>XO</span>
                        </div>
                    </div>

                    <div className="hero-brand-center">
                        <h1 className="hero-heading">
                            Welcome Back. <br />
                            <span className="text-highlight">Ready to Code?</span>
                        </h1>
                        <p className="hero-subtext">
                            Solve coding problems, run your tests in real time, and track your progress on the global leaderboard.
                        </p>

                        <div className="hero-metrics-row">
                            <div className="hero-metric-card">
                                <div>
                                    <h4 className="metric-value">Fast Judging</h4>
                                    <span className="metric-desc">Instant Code Execution</span>
                                </div>
                            </div>

                            <div className="hero-metric-card">
                                <div>
                                    <h4 className="metric-value">Secure Sandbox</h4>
                                    <span className="metric-desc">Isolated Docker Containers</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="hero-brand-footer">
                        <span>CodeXO Coding Platform © 2026</span>
                    </div>
                </div>

                <div className="hq-login-form-panel">
                    <div className="hq-login-card animate-view-entry">
                        <div className="form-header-clean">
                            <h2>Sign In</h2>
                        </div>

                        <form onSubmit={handleSubmit} className="hq-form-layout">
                            <div className="hq-input-group">
                                <Input
                                    label="Email Address"
                                    type="email"
                                    name="email"
                                    placeholder="you@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required={true}
                                />
                            </div>

                            <div className="hq-input-group">
                                <Input
                                    label="Password"
                                    type="password"
                                    name="password"
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required={true}
                                />
                                <div className="forgot-pass-wrap">
                                    <button
                                        type="button"
                                        className="forgot-pass-btn"
                                        onClick={() => setShowForgotModal(true)}
                                    >
                                        Forgot Password?
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="hq-submit-btn full-width-btn"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? "Signing in..." : "Sign In"}
                            </button>
                        </form>

                        <div className="hq-divider">
                            <span>OR</span>
                        </div>

                        <div className="hq-google-btn-container">
                            <GoogleLogin
                                onSuccess={handleGoogleSuccess}
                                onError={() => triggerToast("Google Sign-In failed", "error")}
                                useOneTap={false}
                                shape="pill"
                                size="large"
                            />
                        </div>

                        <div className="form-footer-redirect">
                            <span>Don't have an account?</span>
                            <Link to="/register" className="hq-link">
                                Register
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {showForgotModal && (
                <div className="hq-modal-overlay" onClick={() => setShowForgotModal(false)}>
                    <div className="hq-modal-card animate-view-entry" onClick={(e) => e.stopPropagation()}>
                        <div className="hq-modal-header">
                            <h3>{otpSent ? "Reset Password" : "Forgot Password"}</h3>
                            <button className="hq-modal-close" onClick={() => setShowForgotModal(false)}>✕</button>
                        </div>

                        {!otpSent ? (
                            <form onSubmit={handleSendOtp} className="hq-form-layout">
                                <p className="hq-modal-subtext">
                                    Enter your registered email address to receive a 6-digit password reset OTP.
                                </p>
                                <div className="hq-input-group">
                                    <Input
                                        label="Email Address"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={forgotEmail}
                                        onChange={(e) => setForgotEmail(e.target.value)}
                                        required={true}
                                    />
                                </div>
                                <div className="hq-modal-actions">
                                    <button type="button" className="hq-cancel-btn" onClick={() => setShowForgotModal(false)}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="hq-submit-btn" disabled={isSendingOtp}>
                                        {isSendingOtp ? "Sending OTP..." : "Send OTP"}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleResetPassword} className="hq-form-layout">
                                <p className="hq-modal-subtext">
                                    An OTP was sent to <strong>{forgotEmail}</strong>. Enter the OTP and your new password below.
                                </p>
                                <div className="hq-input-group">
                                    <Input
                                        label="6-Digit OTP Code"
                                        type="text"
                                        placeholder="123456"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value)}
                                        required={true}
                                    />
                                </div>
                                <div className="hq-input-group">
                                    <Input
                                        label="New Password"
                                        type="password"
                                        placeholder="••••••••"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        required={true}
                                    />
                                </div>
                                <div className="hq-modal-actions">
                                    <button type="button" className="hq-cancel-btn" onClick={() => setOtpSent(false)}>
                                        Back
                                    </button>
                                    <button type="submit" className="hq-submit-btn" disabled={isResetting}>
                                        {isResetting ? "Updating..." : "Reset Password"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Login;
