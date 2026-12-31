import React from 'react';
import type { SpiralOrientation, TriangleOrientation } from '../../types';

interface IconProps {
    size?: number;
    className?: string;
}

export const ResetIcon: React.FC<IconProps> = ({ size = 13, className }) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
    </svg>
);

export const SwapIcon: React.FC<IconProps> = ({ size = 14, className }) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <path d="M7 16V4m0 0L3 8m4-4 4 4" transform="rotate(90 12 12)" />
        <path d="M17 8v12m0 0 4-4m-4 4-4-4" transform="rotate(90 12 12)" />
    </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 13, className }) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
    </svg>
);

export const GlobeIcon: React.FC<IconProps> = ({ size = 14, className }) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8" />
        <path d="M3.6 15h16.8" />
        <path d="M12 3a14 14 0 0 1 0 18" />
        <path d="M12 3a14 14 0 0 0 0 18" />
    </svg>
);

export const HeartIcon: React.FC<IconProps> = ({ size = 14, className }) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        className={className}
        aria-hidden="true"
    >
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
);

const SPIRAL_ICON_TRANSFORMS: Record<SpiralOrientation, string> = {
    0: 'none',
    1: 'scale(-1, 1)',
    2: 'scale(-1, -1)',
    3: 'scale(1, -1)',
};

export const SpiralCornerIcon: React.FC<IconProps & { orientation: SpiralOrientation }> = ({
    orientation,
    size = 14,
    className,
}) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        style={{ transform: SPIRAL_ICON_TRANSFORMS[orientation] }}
        aria-hidden="true"
    >
        <path d="M4 20A14 14 0 0 1 18 6h2" />
        <path d="m16 3 4 3-4 3" />
    </svg>
);

export const TriangleDirectionIcon: React.FC<IconProps & { orientation: TriangleOrientation }> = ({
    orientation,
    size = 15,
    className,
}) => (
    <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <rect x="3" y="5" width="18" height="14" rx="1.5" opacity={0.45} />
        {orientation === 0 ? (
            <>
                <path d="M3 19 21 5" />
                <path d="M3 5 9.8 13.7" opacity={0.85} />
                <path d="M21 19 14.2 10.3" opacity={0.85} />
            </>
        ) : (
            <>
                <path d="M3 5 21 19" />
                <path d="M3 19 9.8 10.3" opacity={0.85} />
                <path d="M21 5 14.2 13.7" opacity={0.85} />
            </>
        )}
    </svg>
);
