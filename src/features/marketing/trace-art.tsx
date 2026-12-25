const COS = 0.866;
const RIBBON = [
  "var(--ev-logo-pink)",
  "var(--ev-logo-orange)",
  "var(--ev-logo-yellow)",
  "var(--ev-logo-violet)",
  "var(--ev-logo-blue)",
];

/** Maps flat drawing units onto an isometric plane whose top corner sits at (x, y). */
const iso = (x: number, y: number) => `matrix(${COS} 0.5 ${-COS} 0.5 ${x} ${y})`;

const Slab = ({
  x,
  y,
  size,
  depth = 16,
  radius = 26,
  children,
}: {
  x: number;
  y: number;
  size: number;
  depth?: number;
  radius?: number;
  children?: React.ReactNode;
}) => (
  <>
    {Array.from({ length: depth }, (_, index) => (
      <rect
        key={index}
        width={size}
        height={size}
        rx={radius}
        transform={iso(x, y + depth - index)}
        fill="var(--s-side)"
        stroke={index === 0 ? "var(--s-line-strong)" : "none"}
      />
    ))}
    <g transform={iso(x, y)}>
      <rect
        width={size}
        height={size}
        rx={radius}
        fill="var(--s-face)"
        stroke="var(--s-edge)"
        strokeWidth={1.2}
      />
      {children}
    </g>
  </>
);

const Bar = ({
  x,
  y,
  w,
  h = 9,
  fill = "var(--s-line-strong)",
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  fill?: string;
}) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />;

const LAYERS = [
  { label: "Your review", detail: "Ready to share", y: 88 },
  { label: "Skills", detail: "Matched and confirmed", y: 284 },
  { label: "Your work", detail: "Saved each week", y: 408 },
] as const;

/**
 * One strand: across the bottom slab, a round turn on the left, over the middle,
 * a round turn on the right, then up to the top. Each strand keeps the same turn
 * centres and changes only the radius, so the ribbon stays evenly spaced.
 */
const strand = (index: number) => {
  const offset = (index - 2) * 10;
  const dx = COS * offset;
  const dy = offset / 2;
  const left = { x: 53, y: 332.5, r: 35.8 - COS * offset };
  const right = { x: 447, y: 187.5, r: 35.8 + COS * offset };
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return [
    `M${at(250 - dx, 405 + dy)}`,
    `L${at(left.x + left.r / 2, left.y - COS * left.r)}`,
    `A${left.r} ${left.r} 0 1 0 ${at(left.x + left.r / 2, left.y + COS * left.r)}`,
    `L${at(right.x - right.r / 2, right.y - COS * right.r)}`,
    `A${right.r} ${right.r} 0 1 1 ${at(right.x - right.r / 2, right.y + COS * right.r)}`,
    `L${at(250 - dx, 115 + dy)}`,
  ].join(" ");
};

/** Hero picture: the logo ribbon runs from saved work, through skills, into the review. */
export const TraceStack = () => (
  <svg
    viewBox="-4 0 570 530"
    className="mx-auto w-full max-w-[600px]"
    role="img"
    aria-label="Your work connects to skills, and skills connect to your review"
  >
    <Slab x={250} y={310} size={190}>
      <Bar x={26} y={146} w={74} h={8} fill="var(--s-edge)" />
      <Bar x={26} y={162} w={46} h={6} />
      <Bar x={122} y={146} w={42} h={8} />
    </Slab>
    <Slab x={250} y={165} size={190}>
      {[0, 1, 2, 3].map((cell) => (
        <rect
          key={cell}
          x={20 + (cell % 2) * 80}
          y={20 + Math.floor(cell / 2) * 80}
          width={70}
          height={70}
          rx={14}
          fill="var(--s-raised)"
          stroke="var(--s-line-strong)"
        />
      ))}
    </Slab>
    <Slab x={250} y={20} size={190}>
      <Bar x={26} y={26} w={96} h={13} fill="var(--s-ink)" />
      <Bar x={26} y={48} w={56} h={7} />
      <Bar x={26} y={146} w={138} h={7} />
      <Bar x={26} y={146} w={102} h={7} fill="var(--s-edge)" />
    </Slab>
    {RIBBON.map((color, index) => (
      <path
        key={color}
        className="site-trace"
        pathLength={1}
        d={strand(index)}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ animationDelay: `${0.15 + index * 0.08}s` }}
      />
    ))}
    {LAYERS.map((layer) => (
      <g key={layer.label} className="max-sm:hidden">
        <text x={440} y={layer.y} fontSize={14} fontWeight={500} fill="var(--s-ink)">
          {layer.label}
        </text>
        <text x={440} y={layer.y + 17} fontSize={11.5} fill="var(--s-mute)">
          {layer.detail}
        </text>
      </g>
    ))}
  </svg>
);

const line = { fill: "none", stroke: "var(--s-edge)", strokeWidth: 1.2 } as const;

/** Small line drawings for the step cards. One ribbon colour each, taken from the logo. */
export const StepArt = ({ kind }: { kind: "skills" | "save" | "review" }) => {
  if (kind === "skills") {
    return (
      <svg viewBox="0 0 240 170" className="h-40 w-full" aria-hidden>
        {[0, 1, 2, 3].map((cell) => (
          <Slab
            key={cell}
            x={120 + ((cell % 2) - Math.floor(cell / 2)) * 58}
            y={16 + ((cell % 2) + Math.floor(cell / 2)) * 34 - (cell === 3 ? 12 : 0)}
            size={56}
            depth={8}
            radius={10}
          />
        ))}
        <path
          d="M109 100 l8 8 l15 -16"
          fill="none"
          stroke="var(--ev-logo-violet)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "save") {
    return (
      <svg viewBox="0 0 240 170" className="h-40 w-full" aria-hidden>
        {[2, 1, 0].map((layer) => (
          <Slab key={layer} x={120} y={14 + layer * 26} size={92} depth={6} radius={12}>
            {layer === 0 && (
              <>
                <Bar x={16} y={20} w={42} h={6} fill="var(--s-edge)" />
                <Bar x={16} y={38} w={58} h={5} />
                <Bar x={16} y={66} w={30} h={9} fill="var(--ev-logo-blue)" />
              </>
            )}
          </Slab>
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 240 170" className="h-40 w-full" aria-hidden>
      <Slab x={120} y={30} size={104} depth={8} radius={12}>
        {[0, 1, 2].map((row) => (
          <Bar
            key={row}
            x={16}
            y={26 + row * 24}
            w={70 - row * 16}
            h={8}
            fill={row === 0 ? "var(--ev-logo-pink)" : "var(--s-line-strong)"}
          />
        ))}
      </Slab>
      <path d="M120 8 v26 M111 25 l9 9 l9 -9" {...line} />
    </svg>
  );
};
