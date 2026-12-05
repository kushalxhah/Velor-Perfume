/**
 * CurveArch — reusable concave arch divider
 *
 * Props:
 *   flip   {boolean} — false (default) = top arch (page bg bites into section from top)
 *                      true            = bottom arch (page bg bites into section from bottom)
 *   color  {string}  — fill colour of the "bite" shape, defaults to var(--ivory-100)
 *   height {number}  — SVG height in px, defaults to 80
 */
export default function CurveArch({ flip = false, color, height = 80 }) {
  const fill = color || 'var(--ivory-100)';

  /* Top arch: the page-background colour fills the top corners, leaving a
     concave bowl shape at the top edge of the section beneath it.
     Bottom arch: mirror image — bowl at the bottom edge.                    */
  const topPath    = `M0,${height} Q360,0 720,${Math.round(height * 0.22)} Q1080,${Math.round(height * 0.44)} 1440,0 L1440,${height} Z`;
  const topStroke  = `M0,${height} Q360,0 720,${Math.round(height * 0.22)} Q1080,${Math.round(height * 0.44)} 1440,0`;
  const botPath    = `M0,0 Q360,${height} 720,${Math.round(height * 0.78)} Q1080,${Math.round(height * 0.56)} 1440,${height} L1440,0 Z`;
  const botStroke  = `M0,0 Q360,${height} 720,${Math.round(height * 0.78)} Q1080,${Math.round(height * 0.56)} 1440,${height}`;

  return (
    <div className={`page-arch${flip ? ' page-arch--bottom' : ' page-arch--top'}`} aria-hidden="true">
      <svg
        viewBox={`0 0 1440 ${height}`}
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block', width: '100%', height: `${height}px` }}
      >
        <path d={flip ? botPath   : topPath}   fill={fill} />
        <path d={flip ? botStroke : topStroke} fill="none" stroke="rgba(196,155,82,0.20)" strokeWidth="1" />
      </svg>
    </div>
  );
}
