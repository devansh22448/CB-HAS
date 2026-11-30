import { HeartPulse } from "lucide-react";

export default function CareFlowLogo({ light = false, compact = false }) {
  return (
    <span className={`careflow-logo ${light ? "careflow-logo-light" : ""}`}>
      <span className="careflow-logo-mark" aria-hidden="true">
        <HeartPulse size={compact ? 17 : 20} strokeWidth={2.1} />
      </span>
      <span className="careflow-logo-name">CareFlow</span>
    </span>
  );
}
