import { Activity, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import CareFlowLogo from "./CareFlowLogo.jsx";

export default function AuthLayout({ children, eyebrow, title, description, footer }) {
  return (
    <main className="auth-page">
      <section className="auth-aside">
        <Link className="brand brand-light" to="/" aria-label="CareFlow home">
          <CareFlowLogo light />
        </Link>
        <div className="aside-copy">
          <span className="eyebrow eyebrow-light"><Activity size={14} /> YOUR CARE, IN ONE PLACE</span>
          <h1>Better care starts with a clearer connection.</h1>
          <p>A secure workspace for the people who make every visit matter.</p>
        </div>
        <div className="aside-note">
          <ShieldCheck size={18} />
          <span>Your account is protected with secure, role-based access.</span>
        </div>
        <span className="aside-decoration aside-decoration-one" />
        <span className="aside-decoration aside-decoration-two" />
      </section>
      <section className="auth-main">
        <div className="auth-mobile-brand">
          <Link className="brand" to="/">
            <CareFlowLogo />
          </Link>
        </div>
        <div className="auth-card">
          <div className="auth-heading">
            <span className="eyebrow">{eyebrow}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          {children}
          <div className="auth-footer">{footer}</div>
        </div>
        <p className="legal-note">Private, secure access for your healthcare team.</p>
      </section>
    </main>
  );
}
