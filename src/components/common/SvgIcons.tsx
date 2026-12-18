import React from 'react';
import Svg, {
  Path,
  Rect,
  Circle,
  Polyline,
  Line,
  SvgProps,
} from 'react-native-svg';

interface IconProps extends SvgProps {
  size?: number;
  color?: string;
}

export function MedicalLogo({ size = 32, color = '#F08A6B', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" {...props}>
      <Path
        d="M24 42S6 31.5 6 18.5C6 12.4 10.7 8.5 15.8 8.5c3.5 0 6.5 1.9 8.2 4.8 1.7-2.9 4.7-4.8 8.2-4.8C37.3 8.5 42 12.4 42 18.5 42 31.5 24 42 24 42z"
        fill={color}
      />
      <Path
        d="M24 16.5v14M17 23.5h14"
        stroke="#ffffff"
        strokeWidth={3.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function EmergencyIcon({ size = 16, color = '#dc2626', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Circle cx={12} cy={12} r={10} />
      <Line x1={12} y1={8} x2={12} y2={12} />
      <Line x1={12} y1={16} x2={12.01} y2={16} />
    </Svg>
  );
}

export function VerifiedStarIcon({ size = 10, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} {...props}>
      <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </Svg>
  );
}

export function CheckIcon({ size = 14, color = '#059669', strokeWidth = 2.5, ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Polyline points="20 6 9 17 4 12" />
    </Svg>
  );
}

export function DoubleCheckIcon({ size = 12, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Polyline points="18 6 7 17 2 12" />
      <Path d="M22 10l-7.5 7.5L13 16" />
    </Svg>
  );
}

export function BackIcon({ size = 20, color = '#1c1917', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Polyline points="15 18 9 12 15 6" />
    </Svg>
  );
}

export function HistoryIcon({ size = 18, color = '#57534e', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M4 6h16M4 12h16M4 18h10" />
    </Svg>
  );
}

export function PlusIcon({ size = 18, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Line x1={12} y1={5} x2={12} y2={19} />
      <Line x1={5} y1={12} x2={19} y2={12} />
    </Svg>
  );
}

export function SearchIcon({ size = 16, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Circle cx={11} cy={11} r={7} />
      <Path d="M20 20l-3.5-3.5" />
    </Svg>
  );
}

export function PaperclipIcon({ size = 20, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M21 12.5l-8.5 8.5a5.5 5.5 0 01-7.8-7.8l9-9a3.7 3.7 0 015.2 5.2l-9 9a1.8 1.8 0 01-2.6-2.6l8.3-8.3" />
    </Svg>
  );
}

export function SendIcon({ size = 18, color = '#ffffff', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} {...props}>
      <Path d="M3 20.5l18-8.5L3 3.5v6.6l11 1.9-11 1.9z" />
    </Svg>
  );
}

export function CameraIcon({ size = 22, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </Svg>
  );
}

export function GalleryIcon({ size = 22, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Rect x={3} y={4} width={18} height={16} rx={3} />
      <Circle cx={9} cy={10} r={1.6} />
      <Path d="M21 16l-5-5-8 9" />
    </Svg>
  );
}

export function DocumentIcon({ size = 22, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <Polyline points="14 2 14 8 20 8" />
      <Line x1={9} y1={13} x2={15} y2={13} />
      <Line x1={9} y1={17} x2={15} y2={17} />
    </Svg>
  );
}

export function WarningTriangleIcon({ size = 16, color = '#dc2626', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <Line x1={12} y1={9} x2={12} y2={13} />
      <Line x1={12} y1={17} x2={12.01} y2={17} />
    </Svg>
  );
}

export function BanIcon({ size = 13, color = '#dc2626', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Circle cx={12} cy={12} r={10} />
      <Line x1={4.93} y1={4.93} x2={19.07} y2={19.07} />
    </Svg>
  );
}

export function CopyIcon({ size = 13, color = '#57534e', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Rect x={9} y={9} width={13} height={13} rx={2} />
      <Path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </Svg>
  );
}

export function FollowUpChatIcon({ size = 13, color = '#57534e', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </Svg>
  );
}

export function CloseIcon({ size = 16, color = '#1c1917', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Line x1={18} y1={6} x2={6} y2={18} />
      <Line x1={6} y1={6} x2={18} y2={18} />
    </Svg>
  );
}

export function MoreHorizontalIcon({ size = 18, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Circle cx={12} cy={12} r={1.2} fill={color} />
      <Circle cx={19} cy={12} r={1.2} fill={color} />
      <Circle cx={5} cy={12} r={1.2} fill={color} />
    </Svg>
  );
}

export function TrashIcon({ size = 14, color = '#dc2626', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Polyline points="3 6 5 6 21 6" />
      <Path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
    </Svg>
  );
}

export function EditIcon({ size = 14, color = '#1c1917', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M12 20h9" />
      <Path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
    </Svg>
  );
}

export function LockIcon({ size = 18, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Rect x={5} y={11} width={14} height={10} rx={3} />
      <Path d="M8 11V8a4 4 0 018 0v3" />
    </Svg>
  );
}

export function MailIcon({ size = 18, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Rect x={3} y={5} width={18} height={14} rx={3} />
      <Path d="M3.5 7l8.5 6 8.5-6" />
    </Svg>
  );
}

export function UserIcon({ size = 18, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </Svg>
  );
}

export function PhoneIcon({ size = 18, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
    </Svg>
  );
}

export function GoogleLogo({ size = 18, ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" {...props}>
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

// Topic Icons
export function SymptomsIcon({ size = 22, color = '#c4563a' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M14 14.5V5a2 2 0 00-4 0v9.5a4 4 0 104 0z" />
      <Path d="M12 9v7" />
    </Svg>
  );
}

export function MedicinesIcon({ size = 22, color = '#a8730f' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M10.5 20.5a5 5 0 01-7-7l10-10a5 5 0 017 7z" />
      <Path d="M8.5 8.5l7 7" />
    </Svg>
  );
}

export function ReportsIcon({ size = 22, color = '#2f7096' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={5} y={4} width={14} height={17} rx={2.5} />
      <Path d="M9 4V3h6v1M9 11h6M9 15h4" />
    </Svg>
  );
}

export function DietIcon({ size = 22, color = '#2d7a62' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 8c-2-2.4-6-1.6-6 3 0 4 3 9 6 9s6-5 6-9c0-4.6-4-5.4-6-3z" />
      <Path d="M12 8c0-2 1-3.5 3-4" />
    </Svg>
  );
}

export function FirstAidIcon({ size = 22, color = '#c8403a' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={7} width={18} height={13} rx={3} />
      <Path d="M9 7V5h6v2M12 11v5M9.5 13.5h5" />
    </Svg>
  );
}

export function ChildCareIcon({ size = 22, color = '#6e4fb0' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={9} />
      <Path d="M8.5 14a4 4 0 007 0M9 9.5h.01M15 9.5h.01" />
    </Svg>
  );
}

export function UsersIcon({ size = 18, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
      <Circle cx={9} cy={7} r={4} />
      <Path d="M22 21v-2a4 4 0 00-3-3.87" />
      <Path d="M16 3.13a4 4 0 010 7.75" />
    </Svg>
  );
}

export function HeartPulseIcon({ size = 18, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M19.5 12.572l-7.5 7.428-7.5-7.428A5 5 0 1112 6.006a5 5 0 117.5 6.572z" />
      <Path d="M7 12h2l1.5-3 2 6 1.5-3h3" />
    </Svg>
  );
}

export function ChevronDownIcon({ size = 18, color = '#78716c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Polyline points="6 9 12 15 18 9" />
    </Svg>
  );
}

export function PlayIcon({ size = 16, color = '#ffffff', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} {...props}>
      <Path d="M6 4l15 8-15 8V4z" />
    </Svg>
  );
}

export function TourArrowIcon({ size = 28, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...props}>
      <Path
        d="M12 2.5L4.5 11.5h4.7v9h5.6v-9h4.7L12 2.5z"
        fill={color}
        stroke="#ffffff"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BellAlertIcon({ size = 18, color = '#dc2626', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <Path d="M13.73 21a2 2 0 01-3.46 0" />
    </Svg>
  );
}

export function SosShieldIcon({ size = 18, color = '#ffffff', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M12 3l8 3.5v5.5c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6.5L12 3z" />
      <Path d="M12 8.5v4.5M12 16h.01" />
    </Svg>
  );
}

export function MenuIcon({ size = 20, color = '#ffffff', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Line x1={4} y1={7} x2={20} y2={7} />
      <Line x1={4} y1={12} x2={16} y2={12} />
      <Line x1={4} y1={17} x2={20} y2={17} />
    </Svg>
  );
}

export function SparkleIcon({ size = 18, color = '#c2410c', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color} {...props}>
      <Path d="M11.5 2c.7 5.2 4.3 8.8 9.5 9.5-5.2.7-8.8 4.3-9.5 9.5-.7-5.2-4.3-8.8-9.5-9.5 5.2-.7 8.8-4.3 9.5-9.5z" />
      <Path
        d="M19.5 2.5c.3 1.7 1.3 2.7 3 3-1.7.3-2.7 1.3-3 3-.3-1.7-1.3-2.7-3-3 1.7-.3 2.7-1.3 3-3z"
        opacity={0.7}
      />
    </Svg>
  );
}

export function LogOutIcon({ size = 18, color = '#dc2626', ...props }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <Path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
      <Polyline points="16 17 21 12 16 7" />
      <Line x1={21} y1={12} x2={9} y2={12} />
    </Svg>
  );
}
