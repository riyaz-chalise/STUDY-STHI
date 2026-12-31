import { useState } from 'react';
import { Atom, Box, CheckCircle2, RotateCcw, Zap } from 'lucide-react';
import { CHEMICAL_EQUATIONS } from '../data/phase2';

interface InteractiveExplorersProps {
  onEarnXp: (amount: number, topic?: string) => void;
  embedded?: boolean;
}

export function InteractiveExplorers({ onEarnXp, embedded = false }: InteractiveExplorersProps) {
  const [lab, setLab] = useState<'ohm' | 'geometry' | 'chemistry'>('ohm');

  // Ohm's Law state
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(6);
  const current = voltage / resistance;
  const power = voltage * current;
  const isHighLoad = current > 4;

  // 3D Geometry Explorer state
  const [rotX, setRotX] = useState(-22);
  const [rotY, setRotY] = useState(32);
  const [sideLen, setSideLen] = useState(6);
  const [wireframe, setWireframe] = useState(false);
  const volume = sideLen ** 3;
  const surfaceArea = 6 * sideLen ** 2;

  // Chemical Equation Balancer state
  const [eqIdx, setEqIdx] = useState(0);
  const eq = CHEMICAL_EQUATIONS[eqIdx];
  const [coeffs, setCoeffs] = useState<number[]>(eq.left.concat(eq.right).map(() => 1));

  const switchEq = (idx: number) => {
    setEqIdx(idx);
    const target = CHEMICAL_EQUATIONS[idx];
    setCoeffs(target.left.concat(target.right).map(() => 1));
  };

  const countAtoms = (
    species: { formula: string; atoms: Record<string, number | undefined> }[],
    offset: number,
  ) => {
    const totals: Record<string, number> = {};
    species.forEach((sp, i) => {
      const c = coeffs[offset + i] ?? 1;
      Object.entries(sp.atoms).forEach(([el, count]) => {
        if (count !== undefined) {
          totals[el] = (totals[el] ?? 0) + count * c;
        }
      });
    });
    return totals;
  };

  const leftTotals = countAtoms(eq.left, 0);
  const rightTotals = countAtoms(eq.right, eq.left.length);
  const allElements = Array.from(new Set([...Object.keys(leftTotals), ...Object.keys(rightTotals)]));
  const isBalanced = allElements.every((el) => (leftTotals[el] ?? 0) === (rightTotals[el] ?? 0));

  const animDuration = `${Math.max(0.5, 4 / Math.max(0.4, current)).toFixed(2)}s`;

  return (
    <section
      id="explorers"
      className={embedded ? 'space-y-6' : 'py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10'}
    >
      <div className={embedded ? 'w-full' : 'max-w-[1200px] mx-auto'}>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
          <div>
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#FBBF24] mb-1">
              Classes 6–12 · Interactive science &amp; math labs
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111827] dark:text-white [text-wrap:balance]">
              3D Visual Concept Explorers
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Interactive concept explorer"
            className="inline-flex items-center p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/10 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={lab === 'ohm'}
              onClick={() => setLab('ohm')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                lab === 'ohm'
                  ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                  : 'text-[#4B5563] dark:text-slate-300'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Ohm’s Law Lab
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lab === 'geometry'}
              onClick={() => setLab('geometry')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                lab === 'geometry'
                  ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                  : 'text-[#4B5563] dark:text-slate-300'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Geometry
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lab === 'chemistry'}
              onClick={() => setLab('chemistry')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                lab === 'chemistry'
                  ? 'bg-white dark:bg-[#FBBF24] text-[#111827] dark:text-[#0B1021] shadow-sm'
                  : 'text-[#4B5563] dark:text-slate-300'
              }`}
            >
              <Atom className="w-3.5 h-3.5" />
              Balance Equations
            </button>
          </div>
        </div>

        {/* Lab 1: Ohm's Law Interactive Circuit */}
        {lab === 'ohm' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-[#0D1328] border border-white/10 p-6 flex flex-col justify-between text-white">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-300">Formula: I = V / R</span>
                <span className={`font-semibold ${isHighLoad ? 'text-[#F87171]' : 'text-[#34D399]'}`}>
                  {isHighLoad ? '▲ ELEVATED CURRENT' : '● NOMINAL FLOW'}
                </span>
              </div>

              <svg
                viewBox="0 0 420 200"
                className="w-full h-48 sm:h-56 my-2"
                aria-label="Interactive electrical circuit diagram"
              >
                <rect
                  x="50"
                  y="35"
                  width="320"
                  height="130"
                  rx="18"
                  fill="none"
                  stroke={isHighLoad ? '#EF4444' : '#38BDF8'}
                  strokeWidth="4"
                  strokeDasharray="10 12"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="44"
                    to="0"
                    dur={animDuration}
                    repeatCount="indefinite"
                  />
                </rect>

                {/* Battery node */}
                <rect x="26" y="74" width="48" height="52" rx="10" fill="#1E293B" stroke="#FBBF24" strokeWidth="2" />
                <text x="50" y="98" textAnchor="middle" fill="#FBBF24" fontSize="13" fontWeight="700" fontFamily="IBM Plex Mono">
                  {voltage}V
                </text>
                <text x="50" y="114" textAnchor="middle" fill="#94A3B8" fontSize="9">
                  Battery
                </text>

                {/* Resistor node */}
                <rect x="165" y="16" width="90" height="38" rx="10" fill="#1E293B" stroke="#60A5FA" strokeWidth="2" />
                <text x="210" y="34" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="IBM Plex Mono">
                  R = {resistance}Ω
                </text>
                <text x="210" y="47" textAnchor="middle" fill="#94A3B8" fontSize="9">
                  Resistor
                </text>

                {/* Bulb glow indicator */}
                <circle
                  cx="370"
                  cy="100"
                  r={Math.min(34, 16 + current * 3.5)}
                  fill={isHighLoad ? '#EF4444' : '#FBBF24'}
                  opacity={Math.min(0.45, 0.12 + current * 0.06)}
                />
                <circle cx="370" cy="100" r="18" fill="#1E293B" stroke={isHighLoad ? '#EF4444' : '#FBBF24'} strokeWidth="2" />
                <text x="370" y="104" textAnchor="middle" fill="#FDE68A" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono">
                  {current.toFixed(1)}A
                </text>
              </svg>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 font-mono text-center tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-400">Current (I)</div>
                  <div className="text-xl font-bold text-[#38BDF8]">{current.toFixed(2)} A</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Power (V×I)</div>
                  <div className="text-xl font-bold text-[#FBBF24]">{power.toFixed(1)} W</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Voltage / R</div>
                  <div className="text-xl font-bold text-white">{voltage}/{resistance}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                    Adjust Circuit Controls
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                    Slide Voltage up or Resistance down to watch electron speed and bulb power change instantly.
                  </p>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#111827] dark:text-white mb-2">
                    <label htmlFor="voltage-slider">Voltage (V)</label>
                    <span className="font-mono tabular-nums text-[#2563EB] dark:text-[#FBBF24]">{voltage} V</span>
                  </div>
                  <input
                    id="voltage-slider"
                    type="range"
                    min={1}
                    max={24}
                    value={voltage}
                    onChange={(e) => setVoltage(Number(e.target.value))}
                    className="w-full accent-[#2563EB] dark:accent-[#FBBF24]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#111827] dark:text-white mb-2">
                    <label htmlFor="res-slider">Resistance (Ω)</label>
                    <span className="font-mono tabular-nums text-[#059669] dark:text-[#10B981]">{resistance} Ω</span>
                  </div>
                  <input
                    id="res-slider"
                    type="range"
                    min={1}
                    max={20}
                    value={resistance}
                    onChange={(e) => setResistance(Number(e.target.value))}
                    className="w-full accent-[#059669] dark:accent-[#10B981]"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">
                <strong className="text-[#111827] dark:text-white">SEE Exam Note:</strong> Keep temperature constant when stating Ohm’s Law. Doubling Voltage doubles Current; doubling Resistance halves Current.
              </div>
            </div>
          </div>
        )}

        {/* Lab 2: Interactive 3D Geometry Cube */}
        {lab === 'geometry' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-[#0D1328] border border-white/10 p-6 flex flex-col items-center justify-center min-h-[320px] overflow-hidden">
              <div style={{ perspective: '900px' }} className="w-44 h-44 flex items-center justify-center">
                <div
                  className="relative w-32 h-32 transition-transform duration-150"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
                  }}
                >
                  {[
                    { transform: 'translateZ(64px)', label: `a = ${sideLen}` },
                    { transform: 'rotateY(180deg) translateZ(64px)', label: 'Back' },
                    { transform: 'rotateY(90deg) translateZ(64px)', label: 'Side' },
                    { transform: 'rotateY(-90deg) translateZ(64px)', label: 'Side' },
                    { transform: 'rotateX(90deg) translateZ(64px)', label: 'Top' },
                    { transform: 'rotateX(-90deg) translateZ(64px)', label: 'Base' },
                  ].map((face, i) => (
                    <div
                      key={i}
                      className={`absolute inset-0 flex items-center justify-center text-xs font-mono font-bold border-2 border-[#FBBF24] ${
                        wireframe
                          ? 'bg-transparent text-[#FBBF24]'
                          : 'bg-[#2563EB]/55 text-white backdrop-blur-[1px]'
                      }`}
                      style={{ transform: face.transform }}
                    >
                      {face.label}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-8 font-mono text-center text-white tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-400">Volume (a³)</div>
                  <div className="text-xl font-bold text-[#FBBF24]">{volume} cm³</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Surface Area (6a²)</div>
                  <div className="text-xl font-bold text-[#38BDF8]">{surfaceArea} cm²</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                  Spin &amp; Measure the Cube
                </h3>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#111827] dark:text-white mb-1">
                    <label htmlFor="side-slider">Edge Length (a)</label>
                    <span className="font-mono tabular-nums">{sideLen} cm</span>
                  </div>
                  <input id="side-slider" type="range" min={2} max={12} value={sideLen} onChange={(e) => setSideLen(Number(e.target.value))} className="w-full accent-[#2563EB]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#111827] dark:text-white mb-1">
                    <label htmlFor="rx-slider">Rotate X-Axis</label>
                    <span className="font-mono tabular-nums">{rotX}°</span>
                  </div>
                  <input id="rx-slider" type="range" min={-90} max={90} value={rotX} onChange={(e) => setRotX(Number(e.target.value))} className="w-full accent-[#2563EB]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#111827] dark:text-white mb-1">
                    <label htmlFor="ry-slider">Rotate Y-Axis</label>
                    <span className="font-mono tabular-nums">{rotY}°</span>
                  </div>
                  <input id="ry-slider" type="range" min={-180} max={180} value={rotY} onChange={(e) => setRotY(Number(e.target.value))} className="w-full accent-[#2563EB]" />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setWireframe((w) => !w)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer"
                >
                  {wireframe ? 'Show Solid Faces' : 'Show Wireframe'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRotX(-22);
                    setRotY(32);
                    setSideLen(6);
                  }}
                  className="inline-flex items-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Lab 3: Chemical Equation Balancer */}
        {lab === 'chemistry' && (
          <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {CHEMICAL_EQUATIONS.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchEq(i)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      i === eqIdx
                        ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent'
                        : 'border-slate-200 dark:border-white/15 text-[#374151] dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span
                className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                  isBalanced ? 'text-[#059669] dark:text-[#10B981]' : 'text-[#D97706] dark:text-[#FBBF24]'
                }`}
              >
                {isBalanced ? <CheckCircle2 className="w-4 h-4" /> : null}
                {isBalanced ? 'Equation Balanced!' : 'Adjust numbers to balance both sides'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 py-6 rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10">
              {eq.left.map((sp, i) => (
                <div key={`L-${sp.formula}`} className="flex items-center gap-2">
                  <select
                    value={coeffs[i]}
                    aria-label={`Coefficient for ${sp.formula}`}
                    onChange={(e) => {
                      const next = [...coeffs];
                      next[i] = Number(e.target.value);
                      setCoeffs(next);
                      const nowBalanced = allElements.every((el) => {
                        const l = eq.left.reduce((acc, s, idx) => acc + (s.atoms[el] ?? 0) * (next[idx] ?? 1), 0);
                        const r = eq.right.reduce((acc, s, idx) => acc + (s.atoms[el] ?? 0) * (next[eq.left.length + idx] ?? 1), 0);
                        return l === r;
                      });
                      if (nowBalanced) onEarnXp(25, `Balanced ${eq.label}`);
                    }}
                    className="w-14 h-11 rounded-xl border border-slate-300 dark:border-white/20 bg-white dark:bg-[#131A33] text-center font-mono text-lg font-bold text-[#2563EB] dark:text-[#FBBF24]"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <span className="font-mono text-2xl font-bold text-[#111827] dark:text-white">{sp.formula}</span>
                  {i < eq.left.length - 1 && <span className="text-xl text-slate-400">+</span>}
                </div>
              ))}

              <span className="font-mono text-2xl font-bold text-slate-400">→</span>

              {eq.right.map((sp, i) => {
                const idx = eq.left.length + i;
                return (
                  <div key={`R-${sp.formula}`} className="flex items-center gap-2">
                    <select
                      value={coeffs[idx]}
                      aria-label={`Coefficient for ${sp.formula}`}
                      onChange={(e) => {
                        const next = [...coeffs];
                        next[idx] = Number(e.target.value);
                        setCoeffs(next);
                        const nowBalanced = allElements.every((el) => {
                          const l = eq.left.reduce((acc, s, j) => acc + (s.atoms[el] ?? 0) * (next[j] ?? 1), 0);
                          const r = eq.right.reduce((acc, s, j) => acc + (s.atoms[el] ?? 0) * (next[eq.left.length + j] ?? 1), 0);
                          return l === r;
                        });
                        if (nowBalanced) onEarnXp(25, `Balanced ${eq.label}`);
                      }}
                      className="w-14 h-11 rounded-xl border border-slate-300 dark:border-white/20 bg-white dark:bg-[#131A33] text-center font-mono text-lg font-bold text-[#2563EB] dark:text-[#FBBF24]"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                    <span className="font-mono text-2xl font-bold text-[#111827] dark:text-white">{sp.formula}</span>
                    {i < eq.right.length - 1 && <span className="text-xl text-slate-400">+</span>}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
              {allElements.map((el) => {
                const matched = (leftTotals[el] ?? 0) === (rightTotals[el] ?? 0);
                return (
                  <div
                    key={el}
                    className={`rounded-xl p-3 border text-center ${
                      matched
                        ? 'bg-[#ECFDF5] dark:bg-[#0F2A24] border-[#A7F3D0] dark:border-[#10B981]/30 text-[#047857] dark:text-[#6EE7B7]'
                        : 'bg-[#FEF3C7] dark:bg-[#2E2410] border-[#FDE68A] dark:border-[#FBBF24]/30 text-[#92400E] dark:text-[#FCD34D]'
                    }`}
                  >
                    <div className="font-bold text-sm">{el} atoms</div>
                    <div>Left {leftTotals[el] ?? 0} = Right {rightTotals[el] ?? 0}</div>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-[#4B5563] dark:text-slate-300">
              Hint: {eq.tip}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
