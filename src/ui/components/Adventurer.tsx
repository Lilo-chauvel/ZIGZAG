import type { ReactNode } from "react";
import type { Dir } from "../../core/types";
import s from "./Adventurer.module.css";

/** Ce que montre le personnage : là où il dashe, ou face au joueur s'il est bloqué ou a gagné. */
export type Look = Dir | "bloqué" | "gagné";

/** Couleurs de l'illustration, propres à ce personnage. */
const C = {
  hood: "#3c7fd6", hoodShade: "#2c62ad", rim: "#234f8f",
  body: "#46568a", bodyShade: "#36446f", dark: "#1d2747",
  leg: "#3a4875", sole: "#262f50", belt: "#ff7a5c", zigzag: "#ffcf5e",
  skin: "#d9966c", skinShade: "#b8754e", eye: "#1b1b1b",
  map: "#f3e3bd", mapShade: "#d2b67f", mapCore: "#a98a55",
};
const SHADOW: Record<"normal" | "bloqué" | "gagné", string> = { normal: "#000000", bloqué: "#ff5a4b", gagné: "#6fd39b" };

/** Même silhouette de capuche pour toutes les vues ; la pointe en éclair penche vers l'arrière. */
const HOOD_RIGHT = "M-35 -29C-30 -36 -29 -44 -29 -52C-29 -69 -18 -80 -4 -80L4 -94Q6 -98 8.5 -94L12 -86L23 -92Q28 -94 26 -89L17 -75C25 -70 29 -62 29 -52C29 -44 30 -36 35 -29Q19 -23 0 -17Q-19 -23 -35 -29Z";
const HOOD_LEFT = "M35 -29C30 -36 29 -44 29 -52C29 -69 18 -80 4 -80L-4 -94Q-6 -98 -8.5 -94L-12 -86L-23 -92Q-28 -94 -26 -89L-17 -75C-25 -70 -29 -62 -29 -52C-29 -44 -30 -36 -35 -29Q-19 -23 0 -17Q19 -23 35 -29Z";
const SHADE_RIGHT = "M10 -100Q24 -62 15 -40Q11 -28 0 -15H44V-100Z";
const SHADE_LEFT = "M-44 -100H-8Q-26 -66 -18 -42Q-13 -28 0 -15H-44Z";

function Hood({ left = false, children }: { left?: boolean; children: ReactNode }) {
  const d = left ? HOOD_LEFT : HOOD_RIGHT, clip = left ? "aventurier-capuche-g" : "aventurier-capuche-d";
  return (
    <>
      <clipPath id={clip}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={C.hood} />
      <g clipPath={`url(#${clip})`}>
        {children}
        <path
          d="M-21 -63l3 -2M-14 -72l3 -1.4M-25 -50l1 -3M-24 -41l1 -3M3 -76l3 0.6M20 -66l1.6 2.4M25 -52l0.4 3M23 -41l1.4 2.6M-6 -70l3 -0.6M12 -70l2.6 1.2"
          stroke="#ffffff" strokeOpacity={0.22} strokeWidth={1.7} strokeLinecap="round" fill="none"
        />
      </g>
      <path
        d="M-29 -31.5L-23.5 -27L-19 -31L-13 -24.5L-8 -28.5L0 -21.5L8 -28.5L13 -24.5L19 -31L23.5 -27L29 -31.5"
        fill="none" stroke={C.zigzag} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round"
      />
    </>
  );
}

const Leg = ({ x }: { x: number }) => (
  <>
    <rect x={x} y={-15} width={13} height={15} rx={5} fill={C.leg} />
    <path d={`M${x} -4.5h13q0 4.5 -5 4.5h-3q-5 0 -5 -4.5Z`} fill={C.sole} />
  </>
);

const Body = () => (
  <>
    <rect x={-24} y={-38} width={48} height={29} rx={10} fill={C.body} />
    <path d="M8 -38H14Q24 -38 24 -28V-19Q24 -9 14 -9H7Q14 -22 8 -38Z" fill={C.bodyShade} />
    <path d="M-24 -30Q0 -11 24 -30V-24Q0 -7 -24 -24Z" fill={C.dark} fillOpacity={0.45} />
    <rect x={-24} y={-16.5} width={48} height={5} fill={C.belt} />
  </>
);

const Arm = ({ x, tilt }: { x: number; tilt: number }) => (
  <g transform={`translate(${x} -30) rotate(${tilt})`}>
    <rect x={-5.5} y={-4} width={11} height={19} rx={5.5} fill={C.bodyShade} />
    <circle cy={14} r={5} fill={C.skin} />
  </g>
);

/** La carte roulée qu'il porte dans le dos. */
const RolledMap = ({ x, y, length, tilt }: { x: number; y: number; length: number; tilt: number }) => {
  const h = length / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <rect x={-h} y={-6.5} width={length} height={13} rx={4} fill={C.map} />
      <path d={`M${-h} 1H${h}V2.5Q${h} 6.5 ${h - 4} 6.5H${-h + 4}Q${-h} 6.5 ${-h} 2.5Z`} fill={C.mapShade} />
      <ellipse cx={h - 1} rx={3.4} ry={6.5} fill={C.mapShade} />
      <ellipse cx={h - 1} rx={1.4} ry={3} fill={C.mapCore} />
    </g>
  );
};

const Eyes = ({ at, look }: { at: [number, number]; look: Look }) => (
  <>
    {at.map((x) =>
      look === "bloqué" ? (
        <path key={x} d={`M${x - 4} -48l8 8m0 -8l-8 8`} stroke={C.eye} strokeWidth={3.8} strokeLinecap="round" fill="none" />
      ) : look === "gagné" ? (
        <path key={x} d={`M${x - 5} -41.5q5 -8 10 0`} stroke={C.eye} strokeWidth={4} strokeLinecap="round" fill="none" />
      ) : (
        <rect key={x} x={x - 3} y={-49.5} width={6} height={11} rx={3} fill={C.eye} />
      ),
    )}
  </>
);

const Bandage = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y}) rotate(-24)`}>
    <rect x={-5} y={-2.3} width={10} height={4.6} rx={2.3} fill={C.map} />
    <rect x={-1.6} y={-2.3} width={3.2} height={4.6} fill={C.mapShade} />
  </g>
);

const Front = ({ look }: { look: Look }) => (
  <>
    <g className={s.body}><RolledMap x={0} y={-31} length={84} tilt={-20} /></g>
    <g className={s.legA}><Leg x={-17} /></g>
    <g className={s.legB}><Leg x={4} /></g>
    <g className={s.body}>
      <Arm x={-26} tilt={8} />
      <Arm x={26} tilt={-8} />
      <Body />
      <Hood><path d={SHADE_RIGHT} fill={C.hoodShade} fillOpacity={0.75} /></Hood>
      <rect x={-22.5} y={-60} width={45} height={29} rx={13} fill={C.rim} />
      <rect x={-18.5} y={-56.5} width={37} height={22.5} rx={10} fill={C.skin} />
      <path d="M-18.5 -46.5Q-18.5 -56.5 -8.5 -56.5H8.5Q18.5 -56.5 18.5 -46.5Q14 -53 0 -53T-18.5 -46.5Z" fill={C.skinShade} />
      <Eyes at={[-8, 8]} look={look} />
      <Bandage x={13.5} y={-37.5} />
    </g>
  </>
);

/** De profil, vers la droite ; la gauche est son miroir. */
const Side = ({ look }: { look: Look }) => (
  <g className={s.lean}>
    <g className={s.body}><RolledMap x={-25} y={-34} length={46} tilt={-72} /></g>
    <g className={s.strideA}><Leg x={-15} /></g>
    <g className={s.strideB}><Leg x={2} /></g>
    <g className={s.body}>
      <Body />
      <Hood left><path d={SHADE_LEFT} fill={C.hoodShade} fillOpacity={0.75} /></Hood>
      <path d="M8 -60H25Q29 -58 29 -52Q29 -40 31.5 -34.5Q29 -31 22 -31H8Q-4 -31 -4 -43V-48Q-4 -60 8 -60Z" fill={C.rim} />
      <path d="M9 -56.5H28.4Q29 -54 29 -50Q29 -40 30.6 -35.5Q29 -34 24 -34H9Q0 -34 0 -43V-47.5Q0 -56.5 9 -56.5Z" fill={C.skin} />
      <path d="M0 -46.5Q0 -56.5 9 -56.5H28.4L29 -52Q24 -53 17 -53Q4 -53 0 -46.5Z" fill={C.skinShade} />
      <Eyes at={[11, 23.5]} look={look} />
      <Bandage x={6} y={-38} />
      <g className={s.arm}><Arm x={-4} tilt={8} /></g>
    </g>
  </g>
);

const Back = () => (
  <>
    <g className={s.legA}><Leg x={-17} /></g>
    <g className={s.legB}><Leg x={4} /></g>
    <g className={s.body}>
      <Arm x={-26} tilt={8} />
      <Arm x={26} tilt={-8} />
      <Body />
      <Hood left>
        <path d={SHADE_RIGHT} fill={C.hoodShade} fillOpacity={0.75} />
        <path d="M-1 -78Q3 -60 0 -44" stroke={C.hoodShade} strokeWidth={3} strokeLinecap="round" fill="none" />
      </Hood>
      <path d="M-20 -58L19 -25" stroke={C.dark} strokeOpacity={0.35} strokeWidth={15} strokeLinecap="round" />
      <RolledMap x={0} y={-43} length={62} tilt={38} />
      <path d="M-6 -35L6 -51" stroke={C.belt} strokeWidth={4.5} />
    </g>
  </>
);

function View({ look }: { look: Look }) {
  if (look === "haut") return <Back />;
  if (look === "droite") return <Side look={look} />;
  if (look === "gauche") return <g transform="scale(-1 1)"><Side look={look} /></g>;
  return <Front look={look} />;
}

/**
 * L'aventurier, premier personnage du jeu. Origine entre ses pieds, environ 100 unités de haut.
 * Dessiné deux fois : la copie de dessous, cernée de crème, le détache des cases bleues
 * (un filtre SVG ferait pareil, mais recalculé à chaque image de la course).
 */
export function Adventurer({ look, running }: { look: Look; running: boolean }) {
  const shadow = SHADOW[look === "bloqué" || look === "gagné" ? look : "normal"], strong = shadow === SHADOW.normal ? [0.5, 0.36] : [0.95, 0.8];
  return (
    <g className={running ? s.running : undefined}>
      <radialGradient id="aventurier-ombre">
        <stop offset="0" stopColor={shadow} stopOpacity={strong[0]} />
        <stop offset="0.65" stopColor={shadow} stopOpacity={strong[1]} />
        <stop offset="1" stopColor={shadow} stopOpacity={0} />
      </radialGradient>
      <ellipse cy={-1} rx={32} ry={11} fill="url(#aventurier-ombre)" />
      <g key={look}>
        <g className={s.outline}><View look={look} /></g>
        <View look={look} />
      </g>
    </g>
  );
}
