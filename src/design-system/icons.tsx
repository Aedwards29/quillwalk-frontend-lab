/**
 * Authored line icons, drawn on a 20-unit grid with a 1.6 stroke so they sit with the type.
 * Decorative by default: the control that holds one carries the accessible name.
 */
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, children, ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {children}
    </svg>
  );
}

export const IconBack = (p: IconProps) => <Icon {...p}><path d="M11.5 4.5 6 10l5.5 5.5M6.5 10H16" /></Icon>;
export const IconClose = (p: IconProps) => <Icon {...p}><path d="m5 5 10 10M15 5 5 15" /></Icon>;
export const IconNext = (p: IconProps) => <Icon {...p}><path d="M8.5 4.5 14 10l-5.5 5.5M13.5 10H4" /></Icon>;
/** A gramophone horn: the sound switch. Waves show only when sound is on. */
export const IconSound = ({ on, ...p }: IconProps & { on?: boolean }) => (
  <Icon {...p}>
    <path d="M3.5 8v4h3l4 3.5v-11L6.5 8z" />
    {on ? <path d="M13.5 7.2a4 4 0 0 1 0 5.6M15.7 5a7 7 0 0 1 0 10" /> : <path d="m13.5 8 4 4m0-4-4 4" />}
  </Icon>
);
/** Three slider rails with knobs: comfort settings. */
export const IconComfort = (p: IconProps) => (
  <Icon {...p}><path d="M4 6h12M4 10h12M4 14h12" strokeOpacity={0.55} /><circle cx="7.5" cy="6" r="1.7" fill="currentColor" /><circle cx="12.5" cy="10" r="1.7" fill="currentColor" /><circle cx="9" cy="14" r="1.7" fill="currentColor" /></Icon>
);
/** A door ajar with an arrow out: leave the nook. */
export const IconLeave = (p: IconProps) => <Icon {...p}><path d="M8 3.5H4.5v13H8M12 6.5 15.5 10 12 13.5M15.5 10H8" /></Icon>;
export const IconMinus = (p: IconProps) => <Icon size={12} {...p}><path d="M5 10h10" /></Icon>;
export const IconPlus = (p: IconProps) => <Icon size={12} {...p}><path d="M5 10h10M10 5v10" /></Icon>;
