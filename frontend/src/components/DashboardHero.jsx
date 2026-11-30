import { ArrowRight, CalendarDays, HeartPulse, RotateCw, ShieldCheck, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";

const roleDetails = {
  admin: { label: "Hospital operations", icon: ShieldCheck },
  doctor: { label: "Clinical workspace", icon: Stethoscope },
  patient: { label: "Your care workspace", icon: HeartPulse },
};

export default function DashboardHero({
  role,
  title,
  subtitle,
  name,
  actionLabel,
  actionTo,
  onAction,
  preview = false,
}) {
  const { label, icon: Icon } = roleDetails[role];
  const ActionIcon = role === "patient" ? ArrowRight : role === "admin" ? RotateCw : CalendarDays;

  return (
    <section className="dashboard-hero">
      <div className="dashboard-hero-copy">
        <div className="dashboard-hero-kicker">
          <Icon size={15} />
          <span>{label}</span>
          {preview && <span className="dashboard-demo-pill">DEMO VIEW</span>}
        </div>
        <p className="dashboard-hero-greeting">{preview ? "A look around CareFlow" : `Welcome back, ${name}`}</p>
        <h1>{title}</h1>
        <p className="dashboard-hero-description">{subtitle}</p>
        {actionLabel && (
          actionTo ? (
            <Link className="dashboard-hero-action" to={actionTo}>
              {actionLabel}<ActionIcon size={16} />
            </Link>
          ) : (
            <button className="dashboard-hero-action" type="button" onClick={onAction}>
              {actionLabel}<ActionIcon size={16} />
            </button>
          )
        )}
      </div>
      <div className="dashboard-hero-image">
        <img
          src="https://images.unsplash.com/photo-1758691462123-8a17ae95d203?auto=format&fit=crop&w=900&q=85"
          alt="A doctor listening to a patient's heartbeat"
        />
      </div>
    </section>
  );
}
