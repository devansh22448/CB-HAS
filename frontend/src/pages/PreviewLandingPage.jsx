import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  CircleCheck,
  Clock3,
  HeartHandshake,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRoundCheck,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import CareFlowLogo from "../components/CareFlowLogo.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { demoDoctors } from "../data/demoDoctors.js";
import { platformStats } from "../data/platformStats.js";
import { specialities } from "../data/specialities.js";

const faqItems = [
  ["How can I find a doctor on CareFlow?", "Use the doctor search on the homepage to enter a name, choose a speciality, or combine both. Matching seeded demo profiles will appear in the doctors section."],
  ["How do I create an account?", "Select Register and enter your name, email, and a password. Public registration creates a patient account through the existing CareFlow authentication service."],
  ["Can I search doctors by speciality?", "Yes. Select a speciality from the hero search or use View Doctors on any speciality card to filter the featured doctor profiles."],
  ["How can I book an appointment?", "Booking UI is not yet available in the current application. The Book Appointment button will take you to sign in or display a clear notice when you are already signed in."],
  ["Do I need an account to book an appointment?", "Yes. The existing application uses account-based access. Sign in to continue to the appropriate CareFlow workspace."],
  ["How can I access my appointments?", "After signing in, patients, doctors, and admins can use their existing role-based dashboard. Appointment information is available through the connected backend when configured."],
  ["Is CareFlow available on mobile devices?", "Yes. The CareFlow website is designed to adapt to phones, tablets, laptops, and desktop screens."],
];

const benefits = [
  ["Trusted Healthcare Professionals", "Explore experienced doctors across a range of medical specialities.", ShieldCheck],
  ["Easy Doctor Discovery", "Find healthcare professionals using doctor names and specialities.", Search],
  ["Convenient Appointment Access", "Discover appointment options and manage your healthcare more conveniently.", CalendarCheck],
  ["Simple User Experience", "Navigate your healthcare journey through an easy-to-use platform.", Sparkles],
  ["Patient-Focused Experience", "Designed to make finding and accessing healthcare simpler.", HeartHandshake],
];

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function PreviewLandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [name, setName] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [activeSpeciality, setActiveSpeciality] = useState("");
  const [openFaq, setOpenFaq] = useState(0);
  const [bookingNotice, setBookingNotice] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState({ name: "", specialization: "" });
  const doctorSectionRef = useRef(null);

  useEffect(() => {
    let firstFrame;
    let secondFrame;
    firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setLoading(false));
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, []);

  useEffect(() => {
    document.body.classList.add("careflow-public");
    return () => document.body.classList.remove("careflow-public");
  }, []);

  const filteredDoctors = demoDoctors.filter((doctor) => {
    const matchesName = doctor.name.toLowerCase().includes(submittedSearch.name.trim().toLowerCase());
    const matchesSpeciality = !submittedSearch.specialization ||
      doctor.specialization === submittedSearch.specialization;
    const matchesActive = !activeSpeciality || doctor.specialization === activeSpeciality;
    return matchesName && matchesSpeciality && matchesActive;
  });

  const searchDoctors = (event) => {
    event.preventDefault();
    setActiveSpeciality("");
    setSubmittedSearch({ name, specialization });
    window.requestAnimationFrame(() => scrollToId("doctors"));
  };

  const filterBySpeciality = (specialityName) => {
    setActiveSpeciality(specialityName);
    setSubmittedSearch({ name: "", specialization: specialityName });
    setSpecialization(specialityName);
    window.requestAnimationFrame(() => scrollToId("doctors"));
  };

  const clearFilters = () => {
    setName("");
    setSpecialization("");
    setActiveSpeciality("");
    setSubmittedSearch({ name: "", specialization: "" });
  };

  const handleBooking = (doctor) => {
    if (!user) {
      navigate("/login", { state: { from: "appointment", doctor: doctor.name } });
      return;
    }
    setBookingNotice(`Demo appointment for ${doctor.name} is not connected to the booking system yet. No appointment was created.`);
  };

  if (loading) {
    return (
      <main className="branded-loader">
        <CareFlowLogo />
        <span className="brand-loader-track"><span /></span>
      </main>
    );
  }

  return (
    <div className="public-site">
      <header className="public-nav">
        <div className="public-nav-inner">
          <Link className="public-brand" to="/" aria-label="CareFlow homepage"><CareFlowLogo /></Link>
          <nav className="public-nav-links" aria-label="Primary navigation">
            <button type="button" onClick={() => scrollToId("doctors")}>Find Doctors</button>
            <button type="button" onClick={() => scrollToId("specialities")}>Specialists</button>
          </nav>
          <div className="public-nav-actions">
            <Link className="nav-login" to="/login">Login</Link>
            <Link className="nav-register" to="/register">Register</Link>
            <button
              className="mobile-menu-button"
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="mobile-public-nav" aria-label="Mobile navigation">
            <button type="button" onClick={() => { setMenuOpen(false); scrollToId("doctors"); }}>Find Doctors</button>
            <button type="button" onClick={() => { setMenuOpen(false); scrollToId("specialities"); }}>Specialists</button>
            <Link to="/login" onClick={() => setMenuOpen(false)}>Login</Link>
            <Link className="mobile-register" to="/register" onClick={() => setMenuOpen(false)}>Register</Link>
          </nav>
        )}
      </header>

      <main>
        <section className="public-hero" aria-labelledby="hero-title">
          <div className="public-container hero-grid">
            <div className="hero-copy">
              <p className="hero-eyebrow"><span /> Accessible healthcare starts here</p>
              <h1 id="hero-title">Your Health, Our Priority. Find the Right Doctor Today.</h1>
              <p className="hero-description">Book appointments with trusted doctors, explore medical specialities, and manage your healthcare journey — all in one place.</p>
              <form className="doctor-search" onSubmit={searchDoctors}>
                <label className="search-field">
                  <Search size={17} aria-hidden="true" />
                  <span className="sr-only">Search doctor by name</span>
                  <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Search doctor by name" />
                </label>
                <label className="speciality-field">
                  <span className="sr-only">Select specialization</span>
                  <select value={specialization} onChange={(event) => setSpecialization(event.target.value)}>
                    <option value="">Select specialization</option>
                    {specialities.map((item) => <option value={item.name} key={item.name}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={16} aria-hidden="true" />
                </label>
                <button type="submit" className="find-doctor-button">Find Doctor <ArrowRight size={16} /></button>
              </form>
            </div>
            <div className="hero-visual">
              <img
                src="https://media.istockphoto.com/id/2267048139/photo/doctor-consulting-senior-woman-patient-in-bright-clinic-office-showing-trust-and-compassion.jpg?s=1024x1024&w=is&k=20&c=P-8BhY47jzU8IGY0plANGf_nBgNlngtdHRJyLXAOb1Q="
                alt="Doctor speaking with a patient in a bright care setting"
              />
            </div>
          </div>
        </section>

        <section className="stats-section" aria-label="CareFlow platform statistics">
          <div className="public-container">
            <div className="stats-grid">
              {platformStats.map((stat, index) => (
                <div className="stat-item" key={stat.label}>
                  <span className="stat-index">{String(index + 1).padStart(2, "0")}</span>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
            <p className="demo-disclosure">Demo statistics — illustrative platform data, not live database records.</p>
          </div>
        </section>

        <section className="specialities-section" id="specialities" aria-labelledby="specialities-title">
          <div className="public-container">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Specialist care</p>
                <h2 id="specialities-title">Explore Medical Specialities</h2>
              </div>
              <p>Find the right care for your needs with experienced specialists across a range of medical fields.</p>
            </div>
            <div className="specialities-grid">
              {specialities.map(({ name, description, icon: Icon }) => (
                <article className="speciality-card" key={name}>
                  <span className="speciality-icon"><Icon size={21} strokeWidth={1.8} /></span>
                  <h3>{name}</h3>
                  <p>{description}</p>
                  <button type="button" onClick={() => filterBySpeciality(name)}>View Doctors <ArrowRight size={15} /></button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="doctors-section" id="doctors" ref={doctorSectionRef} aria-labelledby="doctors-title">
          <div className="public-container">
            <div className="section-heading doctors-heading">
              <div>
                <p className="section-kicker">Our care team</p>
                <h2 id="doctors-title">Meet Our Doctors</h2>
              </div>
              <p>Explore experienced healthcare professionals and find a doctor who fits your needs.</p>
            </div>
            {(activeSpeciality || submittedSearch.name || submittedSearch.specialization) && (
              <div className="filter-bar" aria-live="polite">
                <span>
                  {activeSpeciality || submittedSearch.specialization
                    ? `Showing ${activeSpeciality || submittedSearch.specialization}`
                    : `Search: "${submittedSearch.name}"`}
                </span>
                <button type="button" onClick={clearFilters}><X size={14} /> Clear filters</button>
              </div>
            )}
            {bookingNotice && (
              <div className="booking-notice" role="status">
                <CircleCheck size={18} />
                <p><strong>Demo booking notice</strong><br />{bookingNotice}</p>
                <button type="button" aria-label="Dismiss notice" onClick={() => setBookingNotice("")}><X size={16} /></button>
              </div>
            )}
            {filteredDoctors.length ? (
              <div className="doctors-grid">
                {filteredDoctors.map((doctor) => (
                  <article className="doctor-card" key={doctor.id}>
                    <div className="doctor-photo">
                      <img src={doctor.photo} alt={`${doctor.name}, ${doctor.specialization}`} loading="lazy" />
                      <span>Demo profile</span>
                    </div>
                    <div className="doctor-card-body">
                      <p className="doctor-specialization">{doctor.specialization}</p>
                      <h3>{doctor.name}</h3>
                      <p className="doctor-experience">{doctor.experience} experience</p>
                      <div className="doctor-meta">
                        <div><span>Consultation fee</span><strong>{doctor.fee}</strong></div>
                        <div><span>Available</span><strong><Clock3 size={13} /> {doctor.slot}</strong></div>
                      </div>
                      <button type="button" onClick={() => handleBooking(doctor)}>Book Appointment <ArrowRight size={16} /></button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-doctors">
                <Stethoscope size={30} />
                <h3>No matching doctors found</h3>
                <p>Try another name or speciality, or clear the filters to view all demo doctors.</p>
                <button type="button" onClick={clearFilters}>View all doctors</button>
              </div>
            )}
          </div>
        </section>

        <section className="how-section" aria-labelledby="how-title">
          <div className="public-container">
            <div className="how-heading">
              <p className="section-kicker">Getting started</p>
              <h2 id="how-title">Your Care, Made Simple</h2>
            </div>
            <div className="steps-grid">
              <article>
                <span className="step-number">01</span>
                <div className="step-icon"><UserRoundCheck size={22} /></div>
                <h3>Create Your Account</h3>
                <p>Register with CareFlow to access your personalized healthcare experience.</p>
              </article>
              <article>
                <span className="step-number">02</span>
                <div className="step-icon"><Search size={22} /></div>
                <h3>Find Your Doctor</h3>
                <p>Explore doctors and medical specialities to find the right healthcare professional.</p>
              </article>
              <article>
                <span className="step-number">03</span>
                <div className="step-icon"><CalendarCheck size={22} /></div>
                <h3>Book Appointment</h3>
                <p>Choose a convenient appointment and take the next step toward better health.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="why-section" aria-labelledby="why-title">
          <div className="public-container why-grid">
            <div className="why-heading">
              <p className="section-kicker">Why CareFlow</p>
              <h2 id="why-title">Healthcare That Fits Your Life</h2>
              <p>One clear place to discover care, understand your options, and connect with the right professional.</p>
            </div>
            <div className="benefits-list">
              {benefits.map(([title, description, Icon]) => (
                <article key={title}>
                  <span><Icon size={20} /></span>
                  <div><h3>{title}</h3><p>{description}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="faq-section" aria-labelledby="faq-title">
          <div className="public-container faq-grid">
            <div className="faq-heading">
              <p className="section-kicker">Common questions</p>
              <h2 id="faq-title">Frequently Asked Questions</h2>
              <p>Clear answers about the CareFlow experience.</p>
            </div>
            <div className="faq-list">
              {faqItems.map(([question, answer], index) => (
                <article className={openFaq === index ? "faq-item faq-open" : "faq-item"} key={question}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={openFaq === index}
                      onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                    >
                      <span>{question}</span>
                      <ChevronDown size={18} />
                    </button>
                  </h3>
                  <div className="faq-answer"><p>{answer}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="public-footer">
        <div className="public-container footer-grid">
          <div className="footer-brand">
            <Link to="/" aria-label="CareFlow homepage"><CareFlowLogo light /></Link>
            <p>Helping you find the right healthcare professional and make your healthcare journey simpler.</p>
          </div>
          <div>
            <h3>Navigation</h3>
            <Link to="/">Home</Link>
            <button type="button" onClick={() => scrollToId("doctors")}>Find Doctors</button>
            <button type="button" onClick={() => scrollToId("specialities")}>Specialists</button>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </div>
          <div>
            <h3>Specialities</h3>
            {["Cardiology", "Dermatology", "Neurology", "Orthopedic Surgery"].map((item) => (
              <button type="button" key={item} onClick={() => filterBySpeciality(item)}>{item}</button>
            ))}
          </div>
        </div>
        <div className="public-container footer-bottom">
          <span>© {new Date().getFullYear()} CareFlow. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
