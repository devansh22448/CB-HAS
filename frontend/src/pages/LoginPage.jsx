import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getApiError } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { dashboardPath } from "../auth/routeHelpers.js";
import AuthLayout from "../components/AuthLayout.jsx";
import FormField from "../components/FormField.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (!form.password) {
      setError("Enter your password to continue.");
      return;
    }

    if (import.meta.env.DEV) {
      navigate("/__preview/patient", { replace: true });
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      navigate(dashboardPath(user.role), { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError, "We couldn't sign you in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="WELCOME BACK"
      title="Sign in to your account"
      description="Use your registered email and password to continue."
      footer={
        <>
          New to Careflow? <Link to="/register">Create a patient account <ArrowRight size={14} /></Link>
          {import.meta.env.DEV && (
            <span className="dev-preview-link">
              <Link to="/__preview">Preview dashboards</Link><span>Development only</span>
            </span>
          )}
        </>
      }
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        {error && <div className="form-alert" role="alert">{error}</div>}
        {import.meta.env.DEV && (
          <div className="demo-auth-note" role="note">
            <div>
              <strong>Frontend demo mode</strong>
              <span>No database or account is required.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setForm({ email: "patient.demo@example.test", password: "DemoPassword123!" });
                setError("");
              }}
            >
              Use demo details
            </button>
          </div>
        )}
        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@hospital.com"
          value={form.email}
          onChange={update}
          maxLength={254}
        />
        <div className="password-field">
          <FormField
            id="password"
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={form.password}
            onChange={update}
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        <div className="secure-hint"><LockKeyhole size={15} /> Protected by secure account authentication</div>
        <button className="button button-primary button-wide" type="submit" disabled={submitting}>
          {submitting ? <><span className="button-spinner" /> Signing in…</> : <>Sign in <ArrowRight size={17} /></>}
        </button>
      </form>
    </AuthLayout>
  );
}
