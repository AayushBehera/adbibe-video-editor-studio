/**
 * Adbibe brand: a restrained monospace ASCII mountain mark and wordmark.
 * Adbibe brand components.
 */

import type { SVGProps } from "react";

interface BrandProps extends Omit<SVGProps<SVGSVGElement>, "viewBox"> {
  /** Rendered height in px; the width follows the artwork's aspect. */
  height?: number;
}

/** Compact Adbibe mark: ASCII mountain motif. */
export function AdbibeMark({ height = 18, ...props }: BrandProps) {
  const w = (height * 64) / 40;
  return (
    <svg
      viewBox="0 0 64 40"
      height={height}
      width={w}
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <g
        fill="currentColor"
        fontFamily="ui-monospace,'SF Mono',Menlo,Consolas,monospace"
        fontSize="8.5"
      >
        <text x="0" y="11" xmlSpace="preserve">{`    /\\`}</text>
        <text x="0" y="20" xmlSpace="preserve">{`   /  \\  /\\`}</text>
        <text x="0" y="29" xmlSpace="preserve">{`  /    \\/  \\`}</text>
      </g>
    </svg>
  );
}

/** Full Adbibe wordmark with ASCII mountain identity. */
export function AdbibeLogo({ height = 18, ...props }: BrandProps) {
  const w = (height * 220) / 44;
  return (
    <svg
      viewBox="0 0 220 44"
      height={height}
      width={w}
      fill="none"
      role="img"
      aria-label="Adbibe Video Editor"
      {...props}
    >
      <g
        fill="currentColor"
        fontFamily="ui-monospace,'SF Mono',Menlo,Consolas,monospace"
        fontSize="7.2"
      >
        <text x="0" y="10" xmlSpace="preserve">{`      /\\`}</text>
        <text x="0" y="18" xmlSpace="preserve">{`     /  \\    /\\`}</text>
        <text x="0" y="26" xmlSpace="preserve">{` /\\ /    \\  /  \\`}</text>
        <text x="0" y="34" xmlSpace="preserve">{`/  \\      \\/    \\`}</text>
      </g>
      <text
        x="78"
        y="24"
        fill="currentColor"
        fontFamily="-apple-system,BlinkMacSystemFont,'SF Pro Text',system-ui,sans-serif"
        fontSize="20"
        fontWeight="600"
        letterSpacing="0.2"
      >
        Adbibe
      </text>
      <text
        x="79"
        y="34"
        fill="currentColor"
        fillOpacity=".55"
        fontFamily="-apple-system,BlinkMacSystemFont,'SF Pro Text',system-ui,sans-serif"
        fontSize="7.5"
        letterSpacing="1.8"
      >
        VIDEO EDITOR
      </text>
    </svg>
  );
}
