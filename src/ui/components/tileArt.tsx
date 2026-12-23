import type { ReactNode } from "react";

/**
 * Dessins des cases du monde 1, repris de la maquette « Proposition 4 ». Une case = 100 unités, origine au centre.
 * Les couleurs propres à une illustration restent dans l'illustration ; celles qui portent un sens
 * (libre, passée, départ, bloquée) sont des tokens, appliqués dans TileBoard.module.css.
 */

/** Trois textures de sol (grains, cailloux), en noir ou blanc transparent : elles vont sur toutes les couleurs de case. */
export const GROUNDS: ReactNode[] = [
  <g key="0">
    <path d="M-38 -8Q-30 -34 -4 -31Q26 -36 35 -10Q42 14 24 28Q0 38 -22 29Q-42 18 -38 -8Z" fill="#fffaf0" fillOpacity="0.13" />
    <ellipse cx="-20" cy="-14" rx="5.5" ry="3.6" transform="rotate(-12 -20 -14)" fill="#5a3a12" fillOpacity="0.2" />
    <ellipse cx="22" cy="17" rx="6.5" ry="4.2" transform="rotate(8 22 17)" fill="#5a3a12" fillOpacity="0.2" />
    <ellipse cx="-21" cy="-15.4" rx="3.4" ry="1.6" transform="rotate(-12 -21 -15.4)" fill="#fffaf0" fillOpacity="0.4" />
    <ellipse cx="21" cy="15.4" rx="4" ry="1.9" transform="rotate(8 21 15.4)" fill="#fffaf0" fillOpacity="0.4" />
    <ellipse cx="-33" cy="12" rx="1.8" ry="1.17" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-6" cy="-34" rx="1.7" ry="1.1" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="8" cy="-6" rx="1.6" ry="1.04" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="34" cy="-14" rx="1.9" ry="1.23" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-10" cy="24" rx="1.8" ry="1.17" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-28" cy="-32" rx="1.5" ry="0.98" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="3" cy="36" rx="1.6" ry="1.04" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="36" cy="34" rx="1.7" ry="1.1" fill="#5a3a12" fillOpacity="0.26" />
    <path d="M-6 6q7 -4 14 0M-30 30q6 -3 11 0" fill="none" stroke="#5a3a12" strokeOpacity="0.16" strokeWidth="2.4" strokeLinecap="round" />
  </g>,
  <g key="1">
    <path d="M-34 -22Q-10 -38 18 -30Q40 -20 36 6Q34 32 6 32Q-28 36 -36 12Q-40 -6 -34 -22Z" fill="#fffaf0" fillOpacity="0.13" />
    <ellipse cx="14" cy="-20" rx="6" ry="3.8" transform="rotate(10 14 -20)" fill="#5a3a12" fillOpacity="0.2" />
    <ellipse cx="-24" cy="18" rx="4.6" ry="3" transform="rotate(-8 -24 18)" fill="#5a3a12" fillOpacity="0.2" />
    <ellipse cx="13" cy="-21.4" rx="3.6" ry="1.7" transform="rotate(10 13 -21.4)" fill="#fffaf0" fillOpacity="0.4" />
    <ellipse cx="-24.6" cy="17" rx="2.8" ry="1.3" transform="rotate(-8 -24.6 17)" fill="#fffaf0" fillOpacity="0.4" />
    <ellipse cx="-14" cy="-8" rx="1.8" ry="1.17" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="30" cy="6" rx="1.8" ry="1.17" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-36" cy="-6" rx="1.5" ry="0.98" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="4" cy="18" rx="1.9" ry="1.23" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-4" cy="-36" rx="1.6" ry="1.04" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="24" cy="34" rx="1.7" ry="1.1" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-32" cy="36" rx="1.6" ry="1.04" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="36" cy="-32" rx="1.7" ry="1.1" fill="#5a3a12" fillOpacity="0.26" />
    <path d="M8 4q6 -4 12 0M-22 -24q6 -3 11 0" fill="none" stroke="#5a3a12" strokeOpacity="0.16" strokeWidth="2.4" strokeLinecap="round" />
  </g>,
  <g key="2">
    <path d="M-36 -14Q-24 -32 4 -33Q32 -32 37 -4Q36 26 10 33Q-20 34 -34 18Q-40 2 -36 -14Z" fill="#fffaf0" fillOpacity="0.13" />
    <ellipse cx="-4" cy="22" rx="6" ry="3.8" transform="rotate(-6 -4 22)" fill="#5a3a12" fillOpacity="0.2" />
    <ellipse cx="4" cy="28" rx="3" ry="2" fill="#5a3a12" fillOpacity="0.2" />
    <ellipse cx="-5" cy="20.6" rx="3.6" ry="1.7" transform="rotate(-6 -5 20.6)" fill="#fffaf0" fillOpacity="0.4" />
    <ellipse cx="-26" cy="-10" rx="1.9" ry="1.23" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="20" cy="-24" rx="1.7" ry="1.1" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="30" cy="14" rx="1.8" ry="1.17" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-10" cy="-26" rx="1.6" ry="1.04" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="12" cy="2" rx="1.6" ry="1.04" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-34" cy="28" rx="1.7" ry="1.1" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="36" cy="-14" rx="1.5" ry="0.98" fill="#5a3a12" fillOpacity="0.26" />
    <ellipse cx="-16" cy="36" rx="1.6" ry="1.04" fill="#5a3a12" fillOpacity="0.26" />
    <path d="M-16 0q6 -4 13 0M18 24q5 -3 10 0" fill="none" stroke="#5a3a12" strokeOpacity="0.16" strokeWidth="2.4" strokeLinecap="round" />
  </g>,
];

export const BUSH = (
  <>
    <ellipse cx="0" cy="37" rx="45" ry="10" fill="#2f5220" fillOpacity="0.35" />
    <path d="M-38 38C-52 34 -52 12 -39 8C-44 -12 -28 -26 -14 -22C-8 -40 16 -40 21 -23C38 -25 47 -8 40 7C53 13 51 35 38 38Q0 45 -38 38Z" fill="#3f7a3a" />
    <path d="M-42 22q4.5 -6 10 -1.5M-37 32q4.5 -6 10 -1.5M-24 35q4.5 -6 10 -1.5M-8 37q4.5 -6 10 -1.5M9 37q4.5 -6 10 -1.5M25 34q4.5 -6 10 -1.5M34 26q4.5 -6 10 -1.5" fill="none" stroke="#2f6330" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M-32 24C-44 20 -42 6 -32 4C-36 -12 -24 -20 -12 -16C-6 -32 13 -31 17 -17C31 -19 39 -7 33 4C43 8 42 21 32 24Q0 32 -32 24Z" fill="#58984a" />
    <path d="M-34 16q4.5 -6 10 -1.5M-20 20q4.5 -6 10 -1.5M-3 22q4.5 -6 10 -1.5M14 20q4.5 -6 10 -1.5M25 13q4.5 -6 10 -1.5M-14 6q4.5 -6 10 -1.5M3 8q4.5 -6 10 -1.5M-28 0q4.5 -6 10 -1.5M20 -2q4.5 -6 10 -1.5" fill="none" stroke="#47853d" strokeWidth="3.4" strokeLinecap="round" />
    <path d="M-22 -8q4.5 -6 10 -1.5M-6 -20q4.5 -6 10 -1.5M8 -18q4.5 -6 10 -1.5M-8 -6q4.5 -6 10 -1.5M8 -6q4.5 -6 10 -1.5M22 -9q4.5 -6 10 -1.5" fill="none" stroke="#86c068" strokeWidth="3.4" strokeLinecap="round" />
  </>
);

export const BERRIES = (
  <>
    <g fill="#ff6b5e">
    <circle cx="-20" cy="11" r="4" />
    <circle cx="15" cy="2" r="4" />
    <circle cx="4" cy="17" r="4" />
    </g>
    <g fill="#ffd9d2">
    <circle cx="-21.2" cy="9.8" r="1.3" />
    <circle cx="13.8" cy="0.8" r="1.3" />
    <circle cx="2.8" cy="15.8" r="1.3" />
    </g>
  </>
);
