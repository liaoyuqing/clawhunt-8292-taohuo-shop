interface IconProps { className?: string; size?: number }
const base = (size?: number) => ({ width: size ?? 18, height: size ?? 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const });

export function SearchIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>;
}
export function BagIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M5.5 8.5h13l-1 11.5h-11z" /><path d="M9 8.5c0-2 1.3-3.5 3-3.5s3 1.5 3 3.5" /></svg>;
}
export function ArrowRightIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M4.5 12h15M13.5 6l6 6-6 6" /></svg>;
}
export function ArrowLeftIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M19.5 12h-15M10.5 6l-6 6 6 6" /></svg>;
}
export function MinusIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M5 12h14" /></svg>;
}
export function PlusIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M12 5v14M5 12h14" /></svg>;
}
export function CloseIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="m6 6 12 12M18 6 6 18" /></svg>;
}
export function TrashIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10 10.5v5.5M14 10.5v5.5" /></svg>;
}
export function CheckIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="m5 12.5 4.5 4.5L19 7" /></svg>;
}
export function TruckIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M3 6.5h11v10H3zM14 10h4l3 3v3.5h-7M7 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM17.5 19a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z" /></svg>;
}
export function KilnIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M4 20h16M5.5 20V10.5L12 5l6.5 5.5V20M9.5 20v-5.5a2.5 2.5 0 0 1 5 0V20M12 9.5c1 1 1 2.5 0 3.5" /></svg>;
}
export function LeafIcon({ className, size }: IconProps) {
  return <svg {...base(size)} className={className}><path d="M5 19c0-8 5-13 14-14-1 9-5 14-14 14ZM5 19c3-4 6-7 10-9" /></svg>;
}
export function EmptyBagArt({ className }: IconProps) {
  return (
    <svg viewBox="0 0 220 180" className={className} role="img" aria-label="手绘空器物托盘插画">
      <ellipse cx="110" cy="150" rx="78" ry="12" fill="rgba(71,84,60,.10)" />
      <path d="M58 72h104l-9 70c-16 9-70 9-86 0z" fill="#EAE2D3" stroke="#B9AE99" strokeWidth="1.6" />
      <path d="M80 72c0-24 14-38 30-38s30 14 30 38" fill="none" stroke="#B9AE99" strokeWidth="3" strokeLinecap="round" />
      <path d="M84 104c14 8 38 8 52 0" fill="none" stroke="#C9BEA6" strokeWidth="2" strokeLinecap="round" />
      <circle cx="168" cy="42" r="4" fill="#B4553A" opacity="0.7" />
      <circle cx="46" cy="128" r="3" fill="#6E7C55" opacity="0.6" />
    </svg>
  );
}

