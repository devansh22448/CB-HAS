import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BadgeCheck,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  HeartPulse,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { api, getApiError } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import DashboardLayout from "../components/DashboardLayout.jsx";
import DashboardHero from "../components/DashboardHero.jsx";
import MetricCard from "../components/MetricCard.jsx";
import { EmptyState, PanelError, PanelLoading } from "../components/PanelState.jsx";

const roleCopy = {
  admin: {
    title: "Operations overview",
    subtitle: "A clear view of your hospital workspace.",
    intro: "Your hospital at a glance",
  },
  doctor: {
    title: "Your clinical overview",
    subtitle: "A focused view of your care workspace.",
    intro: "Your practice at a glance",
  },
  patient: {
    title: "Your care overview",
    subtitle: "Your hospital information, gathered in one place.",
    intro: "Your care at a glance",
  },
};

function formatDate(value, includeTime = false) {
  if (!value) return "Not scheduled";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
}

function formatMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(amount);
}

function useDashboardData(user) {
  const [state, setState] = useState({ loading: true, error: "", data: {} });

  const load = useCallback(async () => {
    setState({ loading: true, error: "", data: {} });
    try {
      const requests = [api.get("/appointments")];
      if (user.role === "admin") {
        requests.push(api.get("/admin/users"));
      } else if (user.role === "doctor") {
        requests.push(api.get(`/doctors/${encodeURIComponent(user.id)}`));
      } else {
        requests.push(api.get("/billing"));
      }

      const [activityResponse, detailResponse] = await Promise.all(requests);
      setState({
        loading: false,
        error: "",
        data: {
          appointments: activityResponse.data.appointments,
          ...(user.role === "admin" ? { users: detailResponse.data.users } : {}),
          ...(user.role === "doctor" ? { doctor: detailResponse.data.doctor } : {}),
          ...(user.role === "patient" ? { invoices: detailResponse.data.invoices } : {}),
        },
      });
    } catch (error) {
      setState({
        loading: false,
        error: getApiError(error, "Dashboard information could not be loaded."),
        data: {},
      });
    }
  }, [user.id, user.role]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}

function ProfilePanel({ user, doctor }) {
  return (
    <section className="content-panel profile-panel" id="profile">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">ACCOUNT</span>
          <h2>Your profile</h2>
        </div>
        <span className="profile-verified"><BadgeCheck size={16} /> Verified account</span>
      </div>
      <div className="profile-details">
        <div className="profile-primary">
          <span className="avatar avatar-large">{user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U"}</span>
          <div><h3>{user.name}</h3><span className="role-pill">{user.role}</span></div>
        </div>
        <div className="profile-meta">
          <div><span>Email address</span><strong>{user.email}</strong></div>
          <div><span>Account since</span><strong>{formatDate(user.createdAt)}</strong></div>
          {doctor && (
            <>
              <div><span>Specialty</span><strong>{doctor.specialty || "Not provided"}</strong></div>
              <div><span>Department</span><strong>{doctor.department || "Not provided"}</strong></div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function AppointmentsPanel({ appointments, role }) {
  return (
    <section className="content-panel" id="activity">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">RECENT ACTIVITY</span>
          <h2>Appointments</h2>
        </div>
        <span className="panel-count">{appointments.length} total</span>
      </div>
      {appointments.length === 0 ? (
        <EmptyState>No appointment activity is available yet.</EmptyState>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Appointment</th>
                {role !== "patient" && <th>Patient</th>}
                {role !== "doctor" && <th>Doctor</th>}
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {appointments.slice(0, 6).map((appointment) => (
                <tr key={appointment.id}>
                  <td><span className="table-primary">Visit #{appointment.id}</span></td>
                  {role !== "patient" && <td>{appointment.patient_name}</td>}
                  {role !== "doctor" && <td>{appointment.doctor_name}</td>}
                  <td><span className={`status-pill status-${appointment.status}`}>{appointment.status}</span></td>
                  <td>{formatDate(appointment.appointment_at, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AdminSummary({ data }) {
  const users = data.users || [];
  const appointments = data.appointments || [];
  return (
    <>
      <div className="metrics-grid">
        <MetricCard label="Registered accounts" value={users.length} note="Across all roles" icon={UsersRound} />
        <MetricCard label="Doctors" value={users.filter((user) => user.role === "doctor").length} note="Active doctor accounts" icon={Stethoscope} tone="blue" />
        <MetricCard label="Patients" value={users.filter((user) => user.role === "patient").length} note="Registered patients" icon={HeartPulse} tone="slate" />
        <MetricCard label="Appointments" value={appointments.length} note="Across the hospital" icon={CalendarDays} tone="navy" />
      </div>
      <section className="content-panel role-list-panel" id="directory">
        <div className="panel-heading">
          <div><span className="panel-kicker">DIRECTORY</span><h2>Accounts</h2></div>
          <span className="panel-count">{users.length} accounts</span>
        </div>
        {users.length === 0 ? <EmptyState>No accounts are available.</EmptyState> : (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
              <tbody>{users.slice(0, 5).map((account) => (
                <tr key={account.id}>
                  <td><span className="table-primary">{account.name}</span></td>
                  <td>{account.email}</td>
                  <td><span className="role-pill">{account.role}</span></td>
                  <td>{formatDate(account.createdAt)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function DoctorSummary({ data }) {
  const appointments = data.appointments || [];
  const pending = appointments.filter((appointment) => appointment.status === "pending").length;
  const completed = appointments.filter((appointment) => appointment.status === "completed").length;
  const doctor = data.doctor;
  return (
    <>
      {doctor && (
        <section className="doctor-banner">
          <div className="doctor-banner-icon"><Stethoscope size={22} /></div>
          <div className="doctor-banner-copy">
            <span>{doctor.department || "Clinical team"}</span>
            <h2>{doctor.specialty || "Doctor profile"}</h2>
            <p>{doctor.bio || "Your doctor profile is ready. Contact your administrator to update profile details."}</p>
          </div>
          {doctor.consultation_fee != null && <div className="doctor-fee"><span>Consultation fee</span><strong>{formatMoney(doctor.consultation_fee)}</strong></div>}
        </section>
      )}
      <div className="metrics-grid metrics-grid-three">
        <MetricCard label="My appointments" value={appointments.length} note="Your assigned visits" icon={CalendarDays} />
        <MetricCard label="Awaiting review" value={pending} note="Pending appointments" icon={Clock3} tone="blue" />
        <MetricCard label="Completed visits" value={completed} note="Completed appointments" icon={BadgeCheck} tone="slate" />
      </div>
    </>
  );
}

function PatientSummary({ data }) {
  const appointments = data.appointments || [];
  const invoices = data.invoices || [];
  const upcoming = appointments.filter((appointment) =>
    new Date(appointment.appointment_at).getTime() > Date.now() &&
    ["pending", "confirmed"].includes(appointment.status),
  ).length;
  const unpaid = invoices.filter((invoice) => invoice.status === "unpaid").length;
  return (
    <>
      <div className="metrics-grid metrics-grid-three">
        <MetricCard label="My appointments" value={appointments.length} note="Your appointment history" icon={CalendarDays} />
        <MetricCard label="Upcoming visits" value={upcoming} note="Pending or confirmed" icon={Clock3} tone="blue" />
        <MetricCard label="Unpaid invoices" value={unpaid} note="For your records" icon={CircleDollarSign} tone="slate" />
      </div>
      {invoices.length > 0 && (
        <section className="content-panel invoice-panel">
          <div className="panel-heading">
            <div><span className="panel-kicker">BILLING</span><h2>Recent invoices</h2></div>
            <span className="panel-count">{invoices.length} total</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Invoice</th><th>Amount</th><th>Status</th><th>Due date</th></tr></thead>
              <tbody>{invoices.slice(0, 4).map((invoice) => (
                <tr key={invoice.id}>
                  <td><span className="table-primary">Invoice #{invoice.id}</span></td>
                  <td>{formatMoney(invoice.amount)}</td>
                  <td><span className={`status-pill status-${invoice.status}`}>{invoice.status}</span></td>
                  <td>{formatDate(invoice.due_at)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { loading, error, data, reload } = useDashboardData(user);
  const copy = roleCopy[user.role];
  const actionProps = user.role === "patient"
    ? { actionLabel: "Find a doctor", actionTo: "/#doctors" }
    : user.role === "doctor"
      ? { actionLabel: "View appointments", actionTo: "#activity" }
      : { actionLabel: "Refresh overview", onAction: reload };

  return (
    <DashboardLayout>
      <DashboardHero
        role={user.role}
        title={copy.title}
        subtitle={copy.subtitle}
        name={user.name}
        {...actionProps}
      />

      {loading ? (
        <div className="dashboard-loading"><PanelLoading /><span>Loading your latest information…</span></div>
      ) : error ? (
        <PanelError message={error} onRetry={reload} />
      ) : (
        <>
          <div className="section-title"><h2>{copy.intro}</h2><span>Based on your account data</span></div>
          {user.role === "admin" && <AdminSummary data={data} />}
          {user.role === "doctor" && <DoctorSummary data={data} />}
          {user.role === "patient" && <PatientSummary data={data} />}
          <AppointmentsPanel appointments={data.appointments || []} role={user.role} />
          <ProfilePanel user={user} doctor={data.doctor} />
        </>
      )}
    </DashboardLayout>
  );
}
