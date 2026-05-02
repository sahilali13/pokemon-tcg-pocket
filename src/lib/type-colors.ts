export const TYPE_COLORS: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  Fire: { bg: "#ef4444", border: "#dc2626", text: "#fecaca", glow: "rgba(239,68,68,0.15)" },
  Water: { bg: "#60a5fa", border: "#3b82f6", text: "#bfdbfe", glow: "rgba(96,165,250,0.12)" },
  Grass: { bg: "#4ade80", border: "#22c55e", text: "#bbf7d0", glow: "rgba(74,222,128,0.15)" },
  Lightning: { bg: "#fbbf24", border: "#f59e0b", text: "#fef08a", glow: "rgba(251,191,36,0.15)" },
  Psychic: { bg: "#c084fc", border: "#a855f7", text: "#e9d5ff", glow: "rgba(192,132,252,0.15)" },
  Fighting: { bg: "#fb923c", border: "#f97316", text: "#fed7aa", glow: "rgba(251,146,60,0.15)" },
  Darkness: { bg: "#818cf8", border: "#6366f1", text: "#c7d2fe", glow: "rgba(129,140,248,0.12)" },
  Metal: { bg: "#94a3b8", border: "#64748b", text: "#e2e8f0", glow: "rgba(148,163,184,0.12)" },
  Dragon: { bg: "#a78bfa", border: "#8b5cf6", text: "#ddd6fe", glow: "rgba(167,139,250,0.12)" },
  Colorless: { bg: "#d1d5db", border: "#9ca3af", text: "#f3f4f6", glow: "rgba(209,213,219,0.12)" },
};

export function getTypeColor(type: string | null | undefined) {
  if (!type) return TYPE_COLORS.Colorless;
  return TYPE_COLORS[type] ?? TYPE_COLORS.Colorless;
}
