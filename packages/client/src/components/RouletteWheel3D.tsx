import React, { useEffect, useRef, useState } from 'react';
import { getRouletteColor } from '@casino/core';

// Official European single-zero 37-pocket wheel sequence
export const EUROPEAN_WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

interface RouletteWheel3DProps {
  targetNumber: number | null;
  spinning: boolean;
}

const SLICE_DEG = 360 / 37;

export const RouletteWheel3D: React.FC<RouletteWheel3DProps> = ({
  targetNumber,
  spinning,
}) => {
  const [wheelDeg, setWheelDeg] = useState(0);
  const [ballDeg, setBallDeg] = useState(0);
  const [ballRadius, setBallRadius] = useState(84);
  const [settled, setSettled] = useState(true);

  const stateRef = useRef({
    wheelDeg: 0,
    ballDeg: 0,
    ballRadius: 84,
  });

  useEffect(() => {
    let rafId = 0;

    if (spinning) {
      setSettled(false);
      let last = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        stateRef.current.wheelDeg += dt * 280; // clockwise rotor
        stateRef.current.ballDeg -= dt * 620; // counter-clockwise fast orbit
        stateRef.current.ballRadius = 117 + Math.sin(now * 0.018) * 1.2;

        setWheelDeg(stateRef.current.wheelDeg);
        setBallDeg(stateRef.current.ballDeg);
        setBallRadius(stateRef.current.ballRadius);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafId);
    }

    if (targetNumber !== null) {
      setSettled(false);
      const idx = EUROPEAN_WHEEL_ORDER.indexOf(targetNumber);
      const pocketAngle = idx * SLICE_DEG;

      const startWheel = stateRef.current.wheelDeg;
      const startBall = stateRef.current.ballDeg;
      const endWheel = startWheel + 360 + (Math.random() * 60);

      // Compute final ball angle so it lands strictly in pocketAngle relative to endWheel
      const desiredMod = (((endWheel + pocketAngle) % 360) + 360) % 360;
      const startMod = ((startBall % 360) + 360) % 360;
      let deltaMod = desiredMod - startMod;
      if (deltaMod > 0) deltaMod -= 360; // keep counter-clockwise motion
      const endBall = startBall + deltaMod - 720;

      const duration = 1650;
      const t0 = performance.now();

      const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
      const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

      const animateDrop = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const wProg = easeOutCubic(t);
        const bProg = easeOutQuart(t);

        const curWheel = startWheel + (endWheel - startWheel) * wProg;
        const curBall = startBall + (endBall - startBall) * bProg;

        // Ball spirals inward from track (117) to pocket (84) with deflector bounces
        let curR = 117;
        if (t < 0.35) {
          curR = 117 - (t / 0.35) * 6;
        } else if (t < 0.88) {
          const dropT = (t - 0.35) / 0.53;
          const baseR = 111 - dropT * 27;
          const bounce = Math.abs(Math.sin(dropT * Math.PI * 3.5)) * (1 - dropT) * 11;
          curR = baseR + bounce;
        } else {
          curR = 84;
        }

        stateRef.current = { wheelDeg: curWheel, ballDeg: curBall, ballRadius: curR };
        setWheelDeg(curWheel);
        setBallDeg(curBall);
        setBallRadius(curR);

        if (t < 1) {
          rafId = requestAnimationFrame(animateDrop);
        } else {
          setSettled(true);
        }
      };

      rafId = requestAnimationFrame(animateDrop);
      return () => cancelAnimationFrame(rafId);
    }
  }, [spinning, targetNumber]);

  const winColor = targetNumber !== null ? getRouletteColor(targetNumber) : null;
  const showTrail = spinning || !settled;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div
        className="roulette-3d-stage"
        style={{
          position: 'relative',
          width: 320,
          height: 310,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: 900,
        }}
      >
        {/* Ambient Golden Under-Glow */}
        <div
          style={{
            position: 'absolute',
            width: 280,
            height: 280,
            borderRadius: '50%',
            background:
              spinning || !settled
                ? 'radial-gradient(circle, rgba(245,197,66,0.34) 0%, rgba(0,0,0,0) 70%)'
                : 'radial-gradient(circle, rgba(245,197,66,0.18) 0%, rgba(0,0,0,0) 70%)',
            filter: 'blur(12px)',
            pointerEvents: 'none',
          }}
        />

        <svg
          viewBox="-150 -150 300 300"
          style={{
            width: 310,
            height: 310,
            filter: 'drop-shadow(0 22px 32px rgba(0,0,0,0.88))',
            transform: 'rotateX(22deg)',
          }}
        >
          <defs>
            <radialGradient id="mahoganyBowl" cx="45%" cy="40%" r="60%">
              <stop offset="55%" stopColor="#2d1206" />
              <stop offset="76%" stopColor="#5c2811" />
              <stop offset="90%" stopColor="#3b1608" />
              <stop offset="100%" stopColor="#1b0903" />
            </radialGradient>
            <linearGradient id="goldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="35%" stopColor="#d97706" />
              <stop offset="70%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id="brassTurret" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="85%" stopColor="#92400e" />
              <stop offset="100%" stopColor="#451a03" />
            </radialGradient>
            <radialGradient id="ivoryBall" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="65%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#64748b" />
            </radialGradient>
            <radialGradient id="centerCone" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="65%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>

          {/* Outer Mahogany & Gold Rim */}
          <circle cx="0" cy="0" r="144" fill="url(#mahoganyBowl)" stroke="url(#goldBezel)" strokeWidth="4.5" />
          {/* Recessed Ball Track */}
          <circle cx="0" cy="0" r="126" fill="none" stroke="rgba(253,224,71,0.35)" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="113" fill="none" stroke="rgba(0,0,0,0.65)" strokeWidth="3" />

          {/* 8 Diamond Brass Deflectors */}
          {Array.from({ length: 8 }, (_, i) => {
            const angDeg = i * 45;
            return (
              <g key={i} transform={`rotate(${angDeg}) translate(0, -124)`}>
                <polygon
                  points="0,-5 3.5,0 0,5 -3.5,0"
                  fill="url(#goldBezel)"
                  stroke="#451a03"
                  strokeWidth="0.6"
                />
              </g>
            );
          })}

          {/* Rotating 37-Pocket Rotor */}
          <g style={{ transform: `rotate(${wheelDeg}deg)`, transformOrigin: '0px 0px' }}>
            {EUROPEAN_WHEEL_ORDER.map((num, i) => {
              const a0 = ((i * SLICE_DEG - 90 - SLICE_DEG / 2) * Math.PI) / 180;
              const a1 = (((i + 1) * SLICE_DEG - 90 - SLICE_DEG / 2) * Math.PI) / 180;
              const rOut = 110;
              const rMid = 84;
              const rIn = 60;

              const x1 = Math.cos(a0) * rOut;
              const y1 = Math.sin(a0) * rOut;
              const x2 = Math.cos(a1) * rOut;
              const y2 = Math.sin(a1) * rOut;
              const x3 = Math.cos(a1) * rIn;
              const y3 = Math.sin(a1) * rIn;
              const x4 = Math.cos(a0) * rIn;
              const y4 = Math.sin(a0) * rIn;

              const col = getRouletteColor(num);
              const fill = col === 'green' ? '#15803d' : col === 'red' ? '#b91c1c' : '#0f172a';
              const isWinner = settled && !spinning && targetNumber === num;
              const midAng = i * SLICE_DEG;

              return (
                <g key={num}>
                  <path
                    d={`M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`}
                    fill={fill}
                    stroke={isWinner ? '#fef08a' : '#d4af37'}
                    strokeWidth={isWinner ? 2.4 : 0.85}
                  />
                  {/* Pocket Inner Ring Fret */}
                  <line
                    x1={Math.cos(a0) * rMid}
                    y1={Math.sin(a0) * rMid}
                    x2={Math.cos(a0) * rOut}
                    y2={Math.sin(a0) * rOut}
                    stroke="rgba(253,224,71,0.55)"
                    strokeWidth="0.9"
                  />
                  {isWinner && (
                    <circle
                      cx={Math.cos(((midAng - 90) * Math.PI) / 180) * 84}
                      cy={Math.sin(((midAng - 90) * Math.PI) / 180) * 84}
                      r="9"
                      fill="rgba(253, 224, 71, 0.35)"
                      stroke="#fef08a"
                      strokeWidth="1.5"
                    />
                  )}
                  <text
                    x="0"
                    y="-96"
                    textAnchor="middle"
                    fill={isWinner ? '#fef08a' : '#f8fafc'}
                    fontSize="7.4"
                    fontWeight="900"
                    transform={`rotate(${midAng})`}
                  >
                    {num}
                  </text>
                </g>
              );
            })}

            {/* Inner Gold Fret Ring */}
            <circle cx="0" cy="0" r="81" fill="none" stroke="rgba(253,224,71,0.45)" strokeWidth="1.2" />

            {/* Central Cone & 4-Arm Brass Turret */}
            <circle cx="0" cy="0" r="59" fill="url(#centerCone)" stroke="url(#goldBezel)" strokeWidth="2.5" />
            <circle cx="0" cy="0" r="46" fill="none" stroke="rgba(245,197,66,0.28)" strokeWidth="1" />

            {/* 4 Sculpted Brass Turret Arms */}
            {[0, 90, 180, 270].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <line x1="0" y1="0" x2="44" y2="0" stroke="url(#goldBezel)" strokeWidth="4.2" strokeLinecap="round" />
                <circle cx="44" cy="0" r="4.2" fill="url(#brassTurret)" />
              </g>
            ))}
            <circle cx="0" cy="0" r="20" fill="url(#brassTurret)" stroke="#fef08a" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="7" fill="#fef9c3" />
          </g>

          {/* Orbiting Ivory Ball + Motion Trail */}
          <g style={{ transform: `rotate(${ballDeg}deg)`, transformOrigin: '0px 0px' }}>
            {showTrail && (
              <>
                <circle cx="9" cy={-ballRadius + 1} r="4.2" fill="rgba(255,255,255,0.32)" />
                <circle cx="17" cy={-ballRadius + 2.5} r="3" fill="rgba(253,224,71,0.2)" />
              </>
            )}
            <circle
              cx="0"
              cy={-ballRadius}
              r="5.8"
              fill="url(#ivoryBall)"
              stroke="rgba(15,23,42,0.45)"
              strokeWidth="0.9"
            />
          </g>
        </svg>

        {/* Center Result Medallion */}
        {settled && !spinning && targetNumber !== null && (
          <div
            className="pop-in"
            style={{
              position: 'absolute',
              bottom: -4,
              padding: '6px 18px',
              borderRadius: 999,
              background:
                winColor === 'red'
                  ? 'linear-gradient(135deg, #dc2626, #991b1b)'
                  : winColor === 'green'
                  ? 'linear-gradient(135deg, #16a34a, #14532d)'
                  : 'linear-gradient(135deg, #1e293b, #020617)',
              border: '2px solid #fde047',
              color: '#fff',
              fontWeight: 900,
              fontSize: 14,
              boxShadow: '0 8px 24px rgba(0,0,0,0.75), 0 0 18px rgba(245,197,66,0.45)',
            }}
          >
            🎯 RESULT: {targetNumber} ({winColor === 'red' ? 'RED' : winColor === 'green' ? 'GREEN 0' : 'BLACK'})
          </div>
        )}
      </div>
    </div>
  );
};
