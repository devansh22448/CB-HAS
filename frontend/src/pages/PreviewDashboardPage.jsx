import {
  Activity,
  BadgeCheck,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { Navigate, Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout.jsx";
import DashboardHero from "../components/DashboardHero.jsx";
import MetricCard from "../components/MetricCard.jsx";
import { EmptyState } from "../components/PanelState.jsx";

const previews = {
  admin: {
    title: "Operations overview",
    subtitle: "A clear view of your hospital workspace.",
    intro: "Your hospital at a glance",
    name: "Admin dashboard preview",
    icon: ShieldCheck,
    metrics: [
      ["Registered accounts", UsersRound, ""],
      ["Doctors", Stethoscope, "blue"],
      ["Patients", HeartPulse, "slate"],
      ["Appointments", CalendarDays, "navy"],
    ],
    panelTitle: "Account directory",
    panelDescription: "Live account records appear here after connecting the API with a real admin account.",
  },
  doctor: {
    title: "Your clinical overview",
    subtitle: "A focused view of your care workspace.",
    intro: "Your practice at a glance",
    name: "Doctor dashboard preview",
    icon: Stethoscope,
    metrics: [
      ["My appointments", CalendarDays, ""],
      ["Awaiting review", Clock3, "blue"],
      ["Completed visits", BadgeCheck, "slate"],
    ],
    panelTitle: "Doctor profile",
    panelDescription: "Doctor profile details appear here after connecting the API with a real doctor account.",
  },
  patient: {
    title: "Your care overview",
    subtitle: "Your hospital information, gathered in one place.",
    intro: "Your care at a glance",
    name: "Patient dashboard preview",
    icon: HeartPulse,
    metrics: [
      ["My appointments", CalendarDays, ""],
      ["Upcoming visits", Clock3, "blue"],
      ["Unpaid invoices", CircleDollarSign, "slate"],
    ],
    panelTitle: "Billing overview",
    panelDescription: "Invoice records appear here after connecting the API with a real patient account.",
  },
};

function PreviewMetrics({ metrics }) {
  return (
    <div className={`metrics-grid${metrics.length === 3 ? " metrics-grid-three" : ""}`}>
      {metrics.map(([label, icon, tone]) => (
        <MetricCard
          key={label}
          label={label}
          value="—"
          note="Live data unavailable in preview"
          icon={icon}
          tone={tone}
        />
      ))}
    </div>
  );
}

function PreviewPanel({ kicker, title, description }) {
  return (
    <section className="content-panel">
      <div className="panel-heading">
        <div><span className="panel-kicker">{kicker}</span><h2>{title}</h2></div>
        <span className="panel-count">Preview only</span>
      </div>
      <EmptyState>{description}</EmptyState>
    </section>
  );
}

function PreviewProfile({ role }) {
  return (
    <section className="content-panel profile-panel">
      <div className="panel-heading">
        <div><span className="panel-kicker">ACCOUNT</span><h2>Profile layout</h2></div>
        <span className="profile-verified profile-not-connected">Not authenticated</span>
      </div>
      <div className="profile-primary">
        <span className="avatar avatar-large"><Activity size={18} /></span>
        <div><h3>Profile information</h3><span className="role-pill">{role} layout</span></div>
      </div>
      <div className="profile-meta">
        <div><span>Name and email</span><strong>Available after authentication</strong></div>
        <div><span>Account details</span><strong>Live profile data is not loaded in preview</strong></div>
      </div>
    </section>
  );
}

export default function PreviewDashboardPage({ role }) {
  const preview = previews[role];
  if (!preview) {
    return <Navigate to="/__preview" replace />;
  }

  const displayUser = { name: preview.name, role };

  return (
    <DashboardLayout displayUser={displayUser} preview>
      <div className="preview-notice" role="status">
        <span className="preview-notice-icon"><ShieldCheck size={18} /></span>
        <div>
          <strong>Development preview · no account is signed in</strong>
          <span>Live API data is not requested or displayed here. This view cannot unlock protected routes.</span>
        </div>
        <Link to="/__preview">Switch role</Link>
      </div>

      <DashboardHero
        role={role}
        title={preview.title}
        subtitle={preview.subtitle}
        name={preview.name}
        actionLabel="Explore CareFlow"
        actionTo="/"
        preview
      />

      <div className="section-title"><h2>{preview.intro}</h2><span>Sample dashboard layout · no live data</span></div>
      <PreviewMetrics metrics={preview.metrics} />
      <PreviewPanel
        kicker="DASHBOARD"
        title={preview.panelTitle}
        description={preview.panelDescription}
      />
      <PreviewPanel
        kicker="RECENT ACTIVITY"
        title="Appointments"
        description="Appointment activity will appear here after real authentication and a successful API response."
      />
      <PreviewProfile role={role} />
    </DashboardLayout>
  );
}
