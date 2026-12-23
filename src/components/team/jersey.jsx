import { CROWN_MARK, FOOTBALL_MARK } from "@/components/site/marks";

const FOOTBALL_CROWN = FOOTBALL_MARK.slice(0, FOOTBALL_MARK.indexOf("Z") + 1);

// Maillot dessiné, à la place d'une photo manquante. label : le numéro, ou les initiales du pseudo.
export function Jersey({ team = "football", label, className }) {
  const esport = team === "esport";
  // Sur le maillot d'e-sport, noir dans les deux thèmes, tout est écrit à la couleur de l'accent.
  const cloth = esport ? "#17140f" : "var(--foreground)";
  const print = esport ? "var(--primary)" : "var(--background)";

  return (
    <svg viewBox="0 0 200 212" aria-hidden="true" className={className}>
      <path
        d="M68 12C76 26 124 26 132 12L166 26C172 29 176 34 178 40L194 84C195 87 194 90 191 91L164 101C161 102 158 101 157 98L153 86L154 196C154 200 151 203 147 203L53 203C49 203 46 200 46 196L47 86L43 98C42 101 39 102 36 101L9 91C6 90 5 87 6 84L22 40C24 34 28 29 34 26Z"
        fill={cloth}
        stroke={esport ? print : undefined}
        strokeWidth="1.5"
      />
      <path d="M68 12C76 26 124 26 132 12L127 10C119 20 81 20 73 10Z" fill={print} />
      <path
        d="M47 86L43 98C42 101 39 102 36 101M153 86L157 98C158 101 161 102 164 101M47 182H153"
        fill="none"
        stroke={print}
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      <g transform={esport ? "translate(82 24) scale(0.56)" : "translate(83.5 32) scale(0.515)"} fill={print}>
        <path d={esport ? CROWN_MARK : FOOTBALL_CROWN} />
      </g>
      {label !== null && label !== undefined && (
        <text
          x="100"
          y={esport ? 134 : 142}
          textAnchor="middle"
          fill={print}
          fontSize={esport ? 64 : 92}
          fontWeight="800"
          letterSpacing={esport ? -3 : -5}
          style={{ fontFamily: "var(--font-geist-sans)" }}
        >
          {label}
        </text>
      )}
    </svg>
  );
}
