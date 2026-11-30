import CareFlowLogo from "./CareFlowLogo.jsx";

export default function LoadingScreen({ label = "Loading your secure workspace" }) {
  return (
    <main className="loading-screen" aria-live="polite">
      <CareFlowLogo />
      <span className="loading-line" aria-hidden="true"><span /></span>
      <p>{label}</p>
    </main>
  );
}
