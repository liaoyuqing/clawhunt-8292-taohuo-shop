import { useId } from 'react';
import type { Glaze } from '../lib/types';

interface Props {
  itemCode: string;
  glaze: Glaze;
  className?: string;
  label?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mix(hex: string, target: string, weight: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * weight));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
const lighten = (hex: string, w: number) => mix(hex, '#ffffff', w);
const darken = (hex: string, w: number) => mix(hex, '#1d1812', w);

/** 十二件器物 × 四釉色的原创矢量线稿/釉面插画；无外部图片资源。 */
export function VesselArt({ itemCode, glaze, className, label }: Props) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const hex = glaze.hex;
  const deep = glaze.deep;
  const stroke = glaze.code === 'SW' ? '#9D9078' : 'rgba(26,20,14,.32)';
  const softStroke = 'rgba(255,255,255,.32)';
  const bodyFill = 'url(#' + uid + '-body)';
  const shadowFill = 'url(#' + uid + '-shadow)';
  const interior = darken(hex, 0.42);
  const rimFill = lighten(hex, 0.22);

  const Shadow = ({ cx = 160, cy = 214, rx = 84, ry = 11 }: { cx?: number; cy?: number; rx?: number; ry?: number }) => (
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={shadowFill} />
  );
  const Highlight = ({ d }: { d: string }) => (
    <path d={d} fill="none" stroke={softStroke} strokeWidth="4.5" strokeLinecap="round" />
  );

  let art: React.ReactNode;
  switch (itemCode) {
    case 'C01': // 云脚杯：撇足薄胎宽口
      art = (
        <g>
          <Shadow cx={160} cy={224} rx={80} ry={10} />
          <path d="M138 170 L131 203 C143 210 177 210 189 203 L182 170 Z" fill="#C9AE85" stroke="#8C7655" strokeWidth="1.4" />
          <path d="M138 198 C146 203 174 203 182 198" fill="none" stroke="rgba(90,70,40,.35)" strokeWidth="1.4" />
          <path d="M94 104 C95 140 116 170 160 171 C204 170 225 140 226 104 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="104" rx="66" ry="13" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="105" rx="55" ry="9" fill={interior} opacity="0.55" />
          <path d="M137 171 C146 176 174 176 183 171" fill="none" stroke="rgba(90,70,40,.28)" strokeWidth="2" />
          <Highlight d="M112 122 C118 146 130 160 148 166" />
          <path d="M186 170 C200 166 214 148 220 124" fill="none" stroke="rgba(0,0,0,.14)" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
      break;
    case 'C02': // 松风杯：旋纹高盏
      art = (
        <g>
          <Shadow cx={160} cy={216} rx={72} ry={9} />
          <path d="M136 172 L134 199 C146 204 174 204 186 199 L184 172 Z" fill={deep} stroke={stroke} strokeWidth="1.2" />
          <path d="M108 62 C110 112 118 156 138 176 C150 182 170 182 182 176 C202 156 210 112 212 62 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="62" rx="52" ry="10" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="63" rx="43" ry="7" fill={interior} opacity="0.55" />
          <path d="M117 92 C136 100 184 100 203 92" fill="none" stroke="rgba(255,255,255,.24)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M120 118 C140 126 180 126 200 118" fill="none" stroke="rgba(255,255,255,.24)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M124 144 C142 152 178 152 196 144" fill="none" stroke="rgba(255,255,255,.24)" strokeWidth="2.4" strokeLinecap="round" />
          <Highlight d="M118 80 C120 108 124 132 134 152" />
        </g>
      );
      break;
    case 'C03': // 月白压手杯：直壁略沉
      art = (
        <g>
          <Shadow cx={160} cy={214} rx={72} ry={9} />
          <path d="M132 176 L136 201 C148 206 172 206 184 201 L188 176 Z" fill={deep} stroke={stroke} strokeWidth="1.2" />
          <path d="M102 76 L116 180 C132 187 188 187 204 180 L218 76 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="76" rx="58" ry="11" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="77" rx="48" ry="7.5" fill={interior} opacity="0.55" />
          <path d="M118 100 C120 128 124 152 132 172" fill="none" stroke={softStroke} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M198 100 C196 126 193 148 187 168" fill="none" stroke="rgba(0,0,0,.14)" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
      break;
    case 'B01': // 苔痕饭碗：圆润小碗
      art = (
        <g>
          <Shadow cx={160} cy={212} rx={82} ry={10} />
          <path d="M128 176 L126 199 C142 205 178 205 194 199 L192 176 Z" fill="#C9AE85" stroke="#8C7655" strokeWidth="1.4" />
          <path d="M78 92 C80 136 110 175 160 178 C210 175 240 136 242 92 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="92" rx="82" ry="15" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="93" rx="69" ry="10" fill={interior} opacity="0.5" />
          <ellipse cx="196" cy="140" rx="9" ry="5" fill="rgba(255,255,255,.14)" transform="rotate(-24 196 140)" />
          <ellipse cx="186" cy="155" rx="5" ry="3" fill="rgba(255,255,255,.12)" transform="rotate(-24 186 155)" />
          <Highlight d="M94 118 C100 140 112 156 130 166" />
        </g>
      );
      break;
    case 'B02': // 霜降大碗：深腹
      art = (
        <g>
          <Shadow cx={160} cy={218} rx={92} ry={11} />
          <path d="M124 190 L122 212 C140 218 180 218 198 212 L196 190 Z" fill="#C9AE85" stroke="#8C7655" strokeWidth="1.4" />
          <path d="M70 76 C72 130 106 186 160 192 C214 186 248 130 250 76 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="76" rx="90" ry="16" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="77" rx="77" ry="11" fill={interior} opacity="0.5" />
          <Highlight d="M88 104 C94 136 110 160 134 176" />
          <path d="M214 118 C210 142 200 160 184 174" fill="none" stroke="rgba(0,0,0,.15)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
      break;
    case 'B03': // 山霭汤碗：敞口留白
      art = (
        <g>
          <Shadow cx={160} cy={216} rx={84} ry={10} />
          <path d="M134 182 L136 204 C148 209 172 209 184 204 L186 182 Z" fill={deep} stroke={stroke} strokeWidth="1.2" />
          <path d="M72 86 C88 136 120 176 160 180 C200 176 232 136 248 86 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <path d="M80 102 C96 142 124 172 160 176 C196 172 224 142 240 102" fill="none" stroke="rgba(255,255,255,.26)" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="160" cy="86" rx="88" ry="15" fill={lighten(hex, 0.4)} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="87" rx="75" ry="10" fill={interior} opacity="0.42" />
          <Highlight d="M96 124 C108 148 126 164 146 172" />
        </g>
      );
      break;
    case 'P01': // 溪石平盘：浅盘微凹（俯视带侧壁）
      art = (
        <g>
          <Shadow cx={160} cy={194} rx={116} ry={15} />
          <path d="M48 134 C48 178 108 204 160 204 C212 204 272 178 272 134 L272 126 C272 170 212 194 160 194 C108 194 48 170 48 126 Z" fill={deep} opacity="0.9" />
          <ellipse cx="160" cy="130" rx="112" ry="46" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="132" rx="84" ry="29" fill={interior} opacity="0.36" />
          <path d="M62 124 C76 108 112 96 144 94" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M70 152 C92 170 126 178 160 178" fill="none" stroke="rgba(0,0,0,.14)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
      break;
    case 'P02': // 莲瓣浅盘：花口
      art = (
        <g>
          <Shadow cx={160} cy={192} rx={116} ry={15} />
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i / 12) * Math.PI * 2;
            const px = 160 + Math.cos(ang) * 97;
            const py = 130 + Math.sin(ang) * 37;
            const rot = (ang * 180) / Math.PI;
            return (
              <ellipse key={i} cx={px} cy={py} rx="26" ry="15" transform={'rotate(' + rot + ' ' + px + ' ' + py + ')'} fill={bodyFill} stroke={stroke} strokeWidth="1.2" />
            );
          })}
          <ellipse cx="160" cy="132" rx="102" ry="40" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="133" rx="76" ry="26" fill={interior} opacity="0.4" />
          <path d="M76 120 C94 104 128 94 158 92" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
      break;
    case 'P03': // 松烟圆盘：立沿深盘
      art = (
        <g>
          <Shadow cx={160} cy={196} rx={110} ry={15} />
          <path d="M56 124 C56 162 104 186 160 186 C216 186 264 162 264 124 L264 136 C264 174 216 198 160 198 C104 198 56 174 56 136 Z" fill={deep} opacity="0.92" />
          <ellipse cx="160" cy="120" rx="104" ry="42" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="124" rx="80" ry="28" fill={interior} opacity="0.42" />
          <path d="M68 118 C82 102 114 92 144 90" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M76 142 C98 158 128 164 160 164" fill="none" stroke="rgba(0,0,0,.15)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
      break;
    case 'T01': // 鹤颈壶
      art = (
        <g>
          <Shadow cx={172} cy={218} rx={92} ry={10} />
          <path d="M126 134 C84 120 76 178 114 190" fill="none" stroke={deep} strokeWidth="12" strokeLinecap="round" />
          <path d="M122 136 C92 130 92 168 114 180" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M226 166 C252 152 262 112 274 74 L283 76 C278 122 260 168 230 190 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M114 154 C114 124 138 104 170 104 C204 104 232 124 232 156 C232 190 206 210 170 210 C136 210 114 190 114 154 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <path d="M130 104 C140 84 200 84 210 104 Z" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="170" cy="104" rx="42" ry="9" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <circle cx="170" cy="82" r="7.5" fill={deep} stroke={stroke} strokeWidth="1" />
          <Highlight d="M132 150 C134 166 146 182 162 188" />
          <path d="M214 150 C224 162 222 180 208 192" fill="none" stroke="rgba(0,0,0,.14)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
      break;
    case 'T02': // 公道分茶杯：鹰嘴
      art = (
        <g>
          <Shadow cx={162} cy={212} rx={68} ry={9} />
          <path d="M107 110 C74 104 72 156 106 170" fill="none" stroke={deep} strokeWidth="10" strokeLinecap="round" />
          <path d="M106 114 C84 112 82 140 98 156" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M136 178 L134 199 C146 204 174 204 186 199 L184 178 Z" fill={deep} stroke={stroke} strokeWidth="1.2" />
          <path d="M104 94 C106 130 116 168 140 182 C152 188 168 188 180 182 C204 168 214 130 216 94 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <path d="M210 96 C226 88 236 92 238 100 C226 98 218 99 210 102 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <ellipse cx="160" cy="94" rx="56" ry="11" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="95" rx="46" ry="7.5" fill={interior} opacity="0.52" />
          <Highlight d="M124 114 C126 136 132 154 142 168" />
        </g>
      );
      break;
    case 'T03': // 藏茶罐：软木盖
      art = (
        <g>
          <Shadow cx={160} cy={218} rx={74} ry={9} />
          <path d="M96 92 L102 188 C104 204 128 213 160 213 C192 213 216 204 218 188 L224 92 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="92" rx="64" ry="13" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="92" rx="54" ry="9" fill={interior} opacity="0.6" />
          <path d="M114 112 C115 142 117 170 122 190" fill="none" stroke={softStroke} strokeWidth="4.5" strokeLinecap="round" />
          <rect x="186" y="138" width="17" height="24" rx="2" fill="#B4553A" opacity="0.88" />
          <path d="M190 145 H199 M190 151 H199 M190 157 H196" stroke="rgba(255,245,230,.7)" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="160" cy="84" rx="60" ry="14" fill="#C8A87A" stroke="#97754C" strokeWidth="1.4" />
          <ellipse cx="160" cy="77" rx="46" ry="9" fill="#D9BE96" stroke="#97754C" strokeWidth="1.2" />
        </g>
      );
      break;
    default:
      art = (
        <g>
          <Shadow cx={160} cy={214} rx={80} ry={10} />
          <path d="M100 96 C102 140 118 174 160 178 C202 174 218 140 220 96 Z" fill={bodyFill} stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="160" cy="96" rx="60" ry="12" fill={rimFill} stroke={stroke} strokeWidth="1.4" />
          <Highlight d="M116 116 C122 140 134 156 150 166" />
        </g>
      );
  }

  return (
    <svg
      viewBox="0 0 320 260"
      className={className}
      role="img"
      aria-label={label ?? ('原创器物插画 · ' + glaze.name + '釉')}
    >
      <defs>
        <linearGradient id={uid + '-body'} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={lighten(hex, 0.34)} />
          <stop offset="45%" stopColor={hex} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
        <radialGradient id={uid + '-shadow'} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(36,29,20,.28)" />
          <stop offset="100%" stopColor="rgba(36,29,20,0)" />
        </radialGradient>
      </defs>
      {art}
    </svg>
  );
}

