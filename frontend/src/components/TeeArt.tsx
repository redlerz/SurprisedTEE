import React from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Text as SvgText } from 'react-native-svg';
import { palette } from '../theme';

/** Tee silhouette in a 240x240 box. */
export const TEE_BODY =
  'M92 22 C104 50 136 50 148 22 L192 36 L230 86 L198 108 L184 92 L184 214 Q184 222 176 222 L64 222 Q56 222 56 214 L56 92 L42 108 L10 86 L48 36 Z';
export const COLLAR = 'M92 22 Q120 12 148 22 C136 50 104 50 92 22 Z';

/** Viewbox used by every tee drawing: a little room for the outline and the offset shadow. */
export const TEE_VIEWBOX = { x: -8, y: -8, size: 258 };
/** Chest print area inside the 240 box. */
export const CHEST = { x: 74, y: 64, w: 92, h: 124 };

/**
 * The surprised face. blink (0..1) closes the eyes; shock (0..1) widens eyes and mouth for the tap reaction.
 * Both default to 0, which is the original drawing.
 */
export function SurprisedFace({ cx = 120, cy = 118, scale = 1, blink = 0, shock = 0 }: { cx?: number; cy?: number; scale?: number; blink?: number; shock?: number }) {
  const I = palette.ink;
  const r = 14 + 3.5 * shock;
  const ry = Math.max(1.6, r * (1 - blink));
  const pupil = Math.max(0, 6 - 2 * shock);
  return (
    <G transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <Path d="M-31 -27 Q-22 -38 -13 -29 M13 -29 Q22 -38 31 -27" stroke={I} strokeWidth={5} fill="none" strokeLinecap="round" translateY={-7 * shock} />
      <Ellipse cx={-20} cy={-8} rx={r} ry={ry} fill="#fff" stroke={I} strokeWidth={5} />
      <Ellipse cx={20} cy={-8} rx={r} ry={ry} fill="#fff" stroke={I} strokeWidth={5} />
      {blink < 0.6 ? (
        <>
          <Circle cx={-20} cy={-9.5} r={pupil} fill={I} />
          <Circle cx={20} cy={-9.5} r={pupil} fill={I} />
          {shock < 0.3 ? (
            <>
              <Circle cx={-18} cy={-11.5} r={2} fill="#fff" />
              <Circle cx={22} cy={-11.5} r={2} fill="#fff" />
            </>
          ) : null}
        </>
      ) : null}
      <Ellipse cx={0} cy={26 + 3 * shock} rx={11 + 3.5 * shock} ry={14 + 6 * shock} fill={I} />
      <Ellipse cx={0} cy={33 + 6 * shock} rx={7 + 2 * shock} ry={6 + 1.5 * shock} fill={palette.pink} />
    </G>
  );
}

export function shade(hex: string, f: number) {
  const h = hex.replace('#', '');
  const n = (i: number) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - f));
  return `rgb(${n(0)},${n(2)},${n(4)})`;
}

export type TeeArtProps = {
  size: number;
  fill?: string;
  face?: boolean;
  /** Big "?!" on the chest, used while the quiz is running. */
  mystery?: boolean;
  /** Face animation state, see SurprisedFace. */
  blink?: number;
  shock?: number;
  shadow?: boolean;
  stroke?: number;
  children?: React.ReactNode;
};

/** The drawn tee: outlined silhouette with sleeve shading, collar and hard shadow. Children draw on the 240 box. */
export function TeeArt({ size, fill = palette.pink, face, mystery, shadow = true, stroke = 6, blink = 0, shock = 0, children }: TeeArtProps) {
  const I = palette.ink;
  const { x, y, size: vb } = TEE_VIEWBOX;
  // Unique per instance: web resolves url(#id) document-wide, and hidden stack screens keep their SVGs mounted.
  const clipId = `teeBody${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={size} height={size} viewBox={`${x} ${y} ${vb} ${vb}`}>
      <Defs>
        <ClipPath id={clipId}>
          <Path d={TEE_BODY} />
        </ClipPath>
      </Defs>
      {shadow ? <Path d={TEE_BODY} fill={I} stroke={I} strokeWidth={stroke} strokeLinejoin="round" translateX={7} translateY={8} /> : null}
      <Path d={TEE_BODY} fill={fill} />
      <G clipPath={`url(#${clipId})`}>
        <Path d="M56 92 L56 222 L66 222 L66 100 Z" fill="#000" opacity={0.06} />
        <Path d="M184 92 L184 222 L174 222 L174 100 Z" fill="#000" opacity={0.06} />
        <Path d="M56 92 L42 108 L10 86 L48 36 L56 60 Z" fill="#000" opacity={0.1} />
        <Path d="M184 92 L198 108 L230 86 L192 36 L184 60 Z" fill="#000" opacity={0.1} />
      </G>
      <Path d={COLLAR} fill={shade(fill, 0.35)} />
      <Path d={TEE_BODY} fill="none" stroke={I} strokeWidth={stroke} strokeLinejoin="round" />
      <Path d="M92 22 C104 50 136 50 148 22" fill="none" stroke={I} strokeWidth={stroke} strokeLinecap="round" />
      {face ? <SurprisedFace blink={blink} shock={shock} /> : null}
      {mystery ? (
        <G rotation={-6} origin="120, 120">
          <SvgText x={120} y={156} textAnchor="middle" fontSize={100} fontFamily="LilitaOne_400Regular" fill={I} stroke={I} strokeWidth={14} strokeLinejoin="round">
            ?!
          </SvgText>
          <SvgText x={120} y={156} textAnchor="middle" fontSize={100} fontFamily="LilitaOne_400Regular" fill={palette.sun}>
            ?!
          </SvgText>
        </G>
      ) : null}
      {children}
    </Svg>
  );
}
