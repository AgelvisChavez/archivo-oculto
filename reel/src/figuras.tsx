// Siluetas vectoriales hechas a mano (sin derechos de terceros).
import React from "react";

type P = { color?: string; ancho: number; style?: React.CSSProperties };

// Pterosaurio visto desde arriba: alas largas y puntiagudas, cresta en la cabeza
export const Pterosaurio: React.FC<P> = ({ color = "#111", ancho, style }) => (
  <svg viewBox="0 0 200 80" width={ancho} height={ancho * 0.4} style={style}>
    <path
      fill={color}
      d="M100 30 C108 30 112 33 116 36 L150 30 L199 18 L170 38 L130 48 L114 50 L108 62 L100 70 L92 62 L86 50 L70 48 L30 38 L1 18 L50 30 L84 36 C88 33 92 30 100 30 Z
         M96 31 L99 8 L92 -6 L106 6 L104 31 Z"
    />
  </svg>
);

// Ave grande (garza/pelícano) desde arriba: alas anchas y redondeadas, cuello corto
export const Ave: React.FC<P> = ({ color = "#111", ancho, style }) => (
  <svg viewBox="0 0 200 80" width={ancho} height={ancho * 0.4} style={style}>
    <path
      fill={color}
      d="M100 28 C106 28 110 32 112 36 C130 30 160 22 192 26 C186 34 180 36 172 40 C178 42 176 46 168 46 C150 48 128 50 114 52 L110 66 L104 74 L100 76 L96 74 L90 66 L86 52 C72 50 50 48 32 46 C24 46 22 42 28 40 C20 36 14 34 8 26 C40 22 70 30 88 36 C90 32 94 28 100 28 Z
         M97 29 C97 22 98 16 100 12 C102 16 103 22 103 29 Z"
    />
  </svg>
);

// Persona de pie (para dar escala)
export const Persona: React.FC<P & { alto: number }> = ({ color = "#111", alto, style }) => (
  <svg viewBox="0 0 40 100" width={alto * 0.4} height={alto} style={style}>
    <circle cx="20" cy="9" r="8" fill={color} />
    <path fill={color} d="M10 20 H30 Q34 20 34 25 V52 H29 V98 H22 V58 H18 V98 H11 V52 H6 V25 Q6 20 10 20 Z" />
  </svg>
);

export const FIGURAS: Record<string, React.FC<P>> = { pterosaurio: Pterosaurio, ave: Ave };
