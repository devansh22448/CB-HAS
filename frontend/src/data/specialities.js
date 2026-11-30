import {
  Bone,
  Brain,
  HeartPulse,
  Wind,
  ShieldPlus,
  Sparkles,
  Stethoscope,
  Activity,
  Droplets,
} from "lucide-react";

export const specialities = [
  { name: "Cardiology", description: "Heart and blood vessels.", icon: HeartPulse },
  { name: "Dermatology", description: "Skin, hair, nails, and related allergies.", icon: Sparkles },
  { name: "Endocrinology", description: "Hormones, metabolism, diabetes, and thyroid issues.", icon: Activity },
  { name: "Gastroenterology", description: "Digestive tract, stomach, liver, gallbladder, and pancreas.", icon: Stethoscope },
  { name: "Nephrology", description: "Kidneys.", icon: Droplets },
  { name: "Neurology", description: "Brain, spinal cord, and nervous system.", icon: Brain },
  { name: "Pulmonology", description: "Lungs and respiratory system.", icon: Wind },
  { name: "Rheumatology", description: "Autoimmune conditions, joints, and musculoskeletal pain.", icon: ShieldPlus },
  { name: "Orthopedic Surgery", description: "Bones, joints, ligaments, and musculoskeletal injuries.", icon: Bone },
];
