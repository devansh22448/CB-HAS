import { useState } from "react";
import { ArrowRight, Eye, EyeOff, UserRoundPlus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getApiError } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { dashboardPath } from "../auth/routeHelpers.js";
import AuthLayout from "../components/AuthLayout.jsx";
import FormField from "../components/FormField.jsx";

function validate(form) {
  const errors = {};
  if (!form.name.trim() || form.name.trim().length > 100) {
    errors.name = "Enter a name between 1 and 100 characters.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.email.length > 254) {
    errors.email = "Enter a valid email address.";
  }
  if (form.password.length < 12 || new TextEncoder().encode(form.password).length > 72) {
    errors.password = "Use at least 12 characters and no more than 72 UTF-8 bytes.";
  }
  if (form.confirmPassword !== form.password) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, form: "", [event.target.name]: "" }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    if (import.meta.env.DEV) {
      navigate("/__preview/patient", { replace: true });
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate(dashboardPath(user.role), { replace: true });
    } catch (requestError) {
      setErrors({ form: getApiError(requestError, "We couldn't create your account. Please try again.") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="PATIENT REGISTRATION"
      title="Create your account"
      description="Set up your secure patient account to get started."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in <ArrowRight size={14} /></Link>
          {import.meta.env.DEV && (
            <span className="dev-preview-link">
              <Link to="/__preview">Preview dashboards</Link><span>Development only</span>
            </span>
          )}
        </>
      }
    >
      <form className="auth-form register-form" onSubmit={submit} noValidate>
        {errors.form && <div className="form-alert" role="alert">{errors.form}</div>}
        {import.meta.env.DEV && (
          <div className="demo-auth-note" role="note">
            <div>
              <strong>Frontend demo registration</strong>
              <span>This creates a preview view only; no account is stored.</span>
            </div>
          </div>
        )}
        <FormField
          id="name"
          label="Full name"
          autoComplete="name"
          placeholder="Your full name"
          value={form.name}
          onChange={update}
          maxLength={100}
          error={errors.name}
        />
        <FormField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={update}
          maxLength={254}
          error={errors.email}
        />
        <div className="password-field">
          <FormField
            id="password"
            label="Password"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 12 characters"
            value={form.password}
            onChange={update}
            error={errors.password}
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
            onClick={() => setShowPasswords((visible) => !visible)}
          >
            {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        <div className="password-field">
          <FormField
            id="confirmPassword"
            label="Confirm password"
            type={showPasswords ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={update}
            error={errors.confirmPassword}
          />
        </div>
        <div className="registration-note">
          <UserRoundPlus size={16} />
          <p>Public sign-up creates a patient account. Hospital admins manage doctor access.</p>
        </div>
        <button className="button button-primary button-wide" type="submit" disabled={submitting}>
          {submitting ? <><span className="button-spinner" /> Creating account…</> : <>Create patient account <ArrowRight size={17} /></>}
        </button>
      </form>
    </AuthLayout>
  );
}
