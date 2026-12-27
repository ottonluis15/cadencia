import type { ReactNode } from 'react';
import { normalizeText } from '../utils/normalize';

export interface EquipmentIconProps {
  equipment: string;
  size?: number;
  className?: string;
}

function renderIconPath(key: string): ReactNode {
  switch (key) {
    case 'barra':
    case 'barbell':
      return (
        <>
          <line x1="2" y1="12" x2="22" y2="12" />
          <rect x="4" y="7" width="2.5" height="10" rx="1" />
          <rect x="7" y="9" width="2" height="6" rx="0.5" />
          <rect x="17.5" y="7" width="2.5" height="10" rx="1" />
          <rect x="15" y="9" width="2" height="6" rx="0.5" />
        </>
      );
    case 'barra w':
    case 'ez bar':
      return (
        <>
          <path d="M3 12h3l2-2.5 2 5 2-5 2 5 2-2.5h5" />
          <rect x="2.5" y="8" width="2" height="8" rx="0.5" />
          <rect x="19.5" y="8" width="2" height="8" rx="0.5" />
        </>
      );
    case 'barra hexagonal':
    case 'trap bar':
      return (
        <>
          <polygon points="8,7 16,7 19,12 16,17 8,17 5,12" fill="none" />
          <line x1="2" y1="12" x2="5" y2="12" />
          <line x1="19" y1="12" x2="22" y2="12" />
          <line x1="2" y1="9" x2="2" y2="15" />
          <line x1="22" y1="9" x2="22" y2="15" />
        </>
      );
    case 'halter':
    case 'dumbbell':
      return (
        <>
          <line x1="6" y1="12" x2="18" y2="12" />
          <rect x="3" y="8" width="3" height="8" rx="1" />
          <rect x="18" y="8" width="3" height="8" rx="1" />
        </>
      );
    case 'kettlebell':
      return (
        <>
          <path d="M8.5 9V6.5a3.5 3.5 0 0 1 7 0V9" fill="none" />
          <path d="M6.5 11.5a5.5 5.5 0 0 1 11 0v4.2a3.8 3.8 0 0 1-3.8 3.8h-3.4a3.8 3.8 0 0 1-3.8-3.8z" />
          <circle cx="12" cy="14" r="1.2" fill="currentColor" stroke="none" />
        </>
      );
    case 'peso corporal':
    case 'bodyweight':
      return (
        <>
          <circle cx="12" cy="5.5" r="2.2" />
          <line x1="12" y1="8" x2="12" y2="15" />
          <line x1="6" y1="10.5" x2="18" y2="10.5" />
          <line x1="12" y1="15" x2="8.5" y2="21" />
          <line x1="12" y1="15" x2="15.5" y2="21" />
        </>
      );
    case 'anilha':
    case 'weight plate':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="2" />
        </>
      );
    case 'polia (cabo)':
    case 'cable':
      return (
        <>
          <circle cx="12" cy="5.5" r="2.5" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="16" x2="16" y2="16" />
          <line x1="8" y1="16" x2="8" y2="19.5" />
          <line x1="16" y1="16" x2="16" y2="19.5" />
          <line x1="4" y1="3" x2="20" y2="3" />
        </>
      );
    case 'bola suica':
    case 'stability ball':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M5 10.5c2.2 1.2 4.6 1.8 7 1.8s4.8-.6 7-1.8" />
          <path d="M5.5 14.2c2.1 1 4.2 1.5 6.5 1.5s4.4-.5 6.5-1.5" />
        </>
      );
    case 'medicine ball':
    case 'slam ball':
    case 'wall ball':
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M6.5 6.5c2.5 3.2 2.5 7.8 0 11" />
          <path d="M17.5 6.5c-2.5 3.2-2.5 7.8 0 11" />
          <line x1="4" y1="12" x2="20" y2="12" />
        </>
      );
    case 'roda abdominal':
    case 'ab wheel':
      return (
        <>
          <circle cx="12" cy="12" r="6.5" />
          <circle cx="12" cy="12" r="2.2" />
          <line x1="2.5" y1="12" x2="9.8" y2="12" />
          <line x1="14.2" y1="12" x2="21.5" y2="12" />
        </>
      );
    case 'barra fixa':
    case 'pull up bar':
      return (
        <>
          <line x1="4" y1="5" x2="20" y2="5" />
          <line x1="6" y1="5" x2="6" y2="20" />
          <line x1="18" y1="5" x2="18" y2="20" />
          <line x1="4" y1="20" x2="8" y2="20" />
          <line x1="16" y1="20" x2="20" y2="20" />
        </>
      );
    case 'argolas':
    case 'gymnastic rings':
      return (
        <>
          <line x1="8" y1="3" x2="8" y2="11" />
          <line x1="16" y1="3" x2="16" y2="11" />
          <circle cx="8" cy="15" r="4" />
          <circle cx="16" cy="15" r="4" />
        </>
      );
    case 'fita de suspensao':
    case 'suspension trainer':
      return (
        <>
          <circle cx="12" cy="4" r="1.5" />
          <line x1="12" y1="5.5" x2="6.5" y2="16" />
          <line x1="12" y1="5.5" x2="17.5" y2="16" />
          <line x1="4.5" y1="16" x2="8.5" y2="16" />
          <line x1="15.5" y1="16" x2="19.5" y2="16" />
          <path d="M4.5 16v3h4v-3" />
          <path d="M15.5 16v3h4v-3" />
        </>
      );
    case 'paralelas baixas':
    case 'parallette bars':
      return (
        <>
          <line x1="4" y1="10" x2="20" y2="10" />
          <line x1="7" y1="10" x2="7" y2="18" />
          <line x1="17" y1="10" x2="17" y2="18" />
          <line x1="4.5" y1="18" x2="9.5" y2="18" />
          <line x1="14.5" y1="18" x2="19.5" y2="18" />
        </>
      );
    case 'corda naval':
    case 'battle ropes':
      return (
        <>
          <path d="M3 10c2.5-4 5 4 7.5 0s5 4 7.5 0 2.5-2 3-1" />
          <path d="M3 15.5c2.5-4 5 4 7.5 0s5 4 7.5 0 2.5-2 3-1" />
        </>
      );
    case 'corda de escalada':
    case 'climbing rope':
      return (
        <>
          <line x1="12" y1="3" x2="12" y2="21" />
          <line x1="9.5" y1="6.5" x2="14.5" y2="8" />
          <line x1="9.5" y1="10.5" x2="14.5" y2="12" />
          <line x1="9.5" y1="14.5" x2="14.5" y2="16" />
          <line x1="9.5" y1="18.5" x2="14.5" y2="20" />
        </>
      );
    case 'elastico':
    case 'resistance band':
    case 'superband':
      return (
        <>
          <ellipse cx="12" cy="12" rx="8.5" ry="4" transform="rotate(-30 12 12)" />
          <ellipse cx="12" cy="12" rx="5.5" ry="2" transform="rotate(-30 12 12)" />
        </>
      );
    case 'miniband':
      return (
        <>
          <ellipse cx="12" cy="12" rx="7.5" ry="3.8" />
          <path d="M4.5 12v2.4c0 2.1 3.4 3.8 7.5 3.8s7.5-1.7 7.5-3.8V12" />
        </>
      );
    case 'clava (clubbell)':
    case 'clubbell':
    case 'clava indiana':
    case 'indian club':
      return (
        <>
          <path d="M16.5 4.5l3 3-8.5 10.5a3 3 0 0 1-4.3-4.3z" />
          <circle cx="18.5" cy="5.5" r="1.2" />
        </>
      );
    case 'maca (macebell)':
    case 'macebell':
      return (
        <>
          <line x1="5" y1="19" x2="15" y2="9" />
          <circle cx="17.5" cy="6.5" r="3.5" />
          <circle cx="4.5" cy="19.5" r="1.2" />
        </>
      );
    case 'saco de areia':
    case 'sandbag':
    case 'saco de areia pesado':
    case 'heavy sandbag':
      return (
        <>
          <rect x="4" y="8" width="16" height="10" rx="4.5" />
          <path d="M8.5 8V6.2a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5V8" />
          <line x1="12" y1="8" x2="12" y2="18" />
        </>
      );
    case 'saco bulgaro':
    case 'bulgarian bag':
      return (
        <>
          <path d="M4.5 14a7.5 7.5 0 0 1 15 0c0 2.2-1.2 4-3 4-1.5 0-2.5-2-4.5-2s-3 2-4.5 2c-1.8 0-3-1.8-3-4z" />
          <circle cx="8" cy="10" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="16" cy="10" r="0.8" fill="currentColor" stroke="none" />
        </>
      );
    case 'landmine':
      return (
        <>
          <rect x="3" y="17" width="4" height="3" rx="0.5" />
          <line x1="5" y1="17" x2="18.5" y2="5.5" />
          <line x1="16" y1="4" x2="21" y2="8.5" />
          <line x1="14.5" y1="5.5" x2="19.5" y2="10" />
        </>
      );
    case 'discos deslizantes':
    case 'sliders':
      return (
        <>
          <ellipse cx="8.5" cy="14" rx="5" ry="2.6" />
          <ellipse cx="15.5" cy="9.5" rx="5" ry="2.6" />
          <path d="M4 18.5h6" />
        </>
      );
    case 'treno':
    case 'sled':
      return (
        <>
          <path d="M4 18h14c2 0 3-1 3.5-2.5" />
          <line x1="7" y1="18" x2="7" y2="7" />
          <line x1="14" y1="18" x2="14" y2="7" />
          <rect x="8.5" y="13" width="4" height="5" />
        </>
      );
    case 'pneu':
    case 'tire':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4" />
          <line x1="12" y1="3.5" x2="12" y2="5.5" />
          <line x1="12" y1="18.5" x2="12" y2="20.5" />
          <line x1="3.5" y1="12" x2="5.5" y2="12" />
          <line x1="18.5" y1="12" x2="20.5" y2="12" />
        </>
      );
    default:
      return (
        <>
          <circle cx="12" cy="12" r="7.5" />
          <line x1="12" y1="8.5" x2="12" y2="15.5" />
          <line x1="8.5" y1="12" x2="15.5" y2="12" />
        </>
      );
  }
}

export function EquipmentIcon({ equipment, size = 24, className }: EquipmentIconProps) {
  const key = normalizeText(equipment);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0 }}
    >
      {renderIconPath(key)}
    </svg>
  );
}
