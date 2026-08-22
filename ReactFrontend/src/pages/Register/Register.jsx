import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Register.css";
import Input from "../../components/Input/Input";
import Toast from "../../components/Toast/Toast";
import { registerUser, googleLoginUser } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { GoogleLogin } from "@react-oauth/google";

function Register() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        fullName: "",
        username: "",
        email: "",
        password: "",
        role: "USER",
        active: true
    });
    const [toast, setToast] = useState({ show: false, message: "", type: "" });
    const [isSubmitting, setIsSubmitting] = useState(false);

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
        if (!formData.fullName.trim()) {
            triggerToast("Full Name is required", "error");
            return false;
        }
        if (formData.username.length < 3 || formData.username.length > 30) {
            triggerToast("Username must be between 3 and 30 characters", "error");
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
            const response = await registerUser(formData);
            triggerToast(response.data.message || "Account created successfully!", "success");
            setTimeout(() => navigate("/login"), 1200);
        } catch (error) {
            const errorMsg = error.response?.data?.message || "Unable to connect to server.";
            triggerToast(errorMsg, "error");
            setIsSubmitting(false);
        }
    };

    const handleGoogleSuccess = async (credentialResponse) => {
        try {
            const res = await googleLoginUser(credentialResponse.credential);
            if (res.data?.user) {
                login(res.data.user);
                
                triggerToast("Account signed in via Google!", "success");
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
            const errorMsg = err.response?.data?.message || "Google registration failed. Please try again.";
            triggerToast(errorMsg, "error");
        }
    };

    return (
        <div className="hq-register-root animate-fade-in">
            <Toast
                show={toast.show}
                message={toast.message}
                type={toast.type}
                onClose={handleCloseToast}
            />

            <div className="hq-register-container">
                <div className="hq-register-hero-panel">
                    <div className="hero-grid-pattern"></div>
                    <div className="hero-glow-blob"></div>

                    <div className="hero-brand-top">
                        <div className="hq-brand-title">
                            Code<span>XO</span>
                        </div>
                    </div>

                    <div className="hero-brand-center">
                        <h1 className="hero-heading">
                            Master the Code. <br />
                            <span className="text-highlight">Own the Sandbox.</span>
                        </h1>
                        <p className="hero-subtext">
                            Join an advanced compilation workspace built for algorithmic testing, automated scoring, and real-time execution.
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

                <div className="hq-register-form-panel">
                    <div className="hq-register-card animate-view-entry">
                        <div className="form-header-clean">
                            <h2>Create Account</h2>
                        </div>

                        <form onSubmit={handleSubmit} className="hq-form-layout">
                            <div className="hq-input-group">
                                <Input
                                    label="Full Name"
                                    type="text"
                                    name="fullName"
                                    placeholder="John Doe"
                                    value={formData.fullName}
                                    onChange={handleChange}
                                    required={true}
                                />
                            </div>

                            <div className="hq-input-group">
                                <Input
                                    label="Username"
                                    type="text"
                                    name="username"
                                    placeholder="johndoe_dev"
                                    value={formData.username}
                                    onChange={handleChange}
                                    required={true}
                                />
                            </div>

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
                            </div>

                            <button
                                type="submit"
                                className="hq-submit-btn full-width-btn"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? "Creating Account..." : "Create Account"}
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
                            <span>Already registered?</span>
                            <Link to="/login" className="hq-link">
                                Sign In
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Register;
