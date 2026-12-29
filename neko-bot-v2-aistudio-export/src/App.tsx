import React, { useEffect, useRef, useState } from 'react';
import { NekoBotScene } from './companion/NekoBotScene';
import { NEKO_EXPRESSION_LIST, type NekoExpression, type NekoSkin } from './companion/NekoFaceCanvas';
import { NEKO_TRICK_LIST, type NekoBotVisualState, type NekoIdleBehavior, type NekoPose } from './companion/NekoV2Backbone';
import type { NekoMiniGameState } from './companion/NekoMiniGame';

const POSES: NekoPose[] = ['stand', 'prowl', 'loaf', 'sit', 'wave', 'cheeks', 'hearts', 'nap', 'dance', 'run'];
const BEHAVIORS: NekoIdleBehavior[] = ['explore', 'walk', 'sniff', 'groom', 'stalk_pounce', 'loaf_rest', 'stretch'];
const BOT_STATES: NekoBotVisualState[] = ['idle', 'listening', 'speaking', 'thinking', 'success', 'warning'];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<NekoBotScene | null>(null);
  const [skin, setSkin] = useState<NekoSkin>('local');
  const [camDeg, setCamDeg] = useState(0);
  const [fftMode, setFftMode] = useState<'off' | 'vibing' | 'rave'>('off');
  const [mgState, setMgState] = useState<NekoMiniGameState | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = new NekoBotScene(canvas, 640, undefined, undefined, true, 420);
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (fftMode === 'off') {
      (window as any).__NEKO_DEMO__?.setSimulatedAudio(null);
      return;
    }
    let ph = 0;
    const id = window.setInterval(() => {
      ph = (ph + 0.12) % 1;
      const rave = fftMode === 'rave';
      const beat = Math.pow(Math.max(0, 1 - ph * 2.2), 2);
      (window as any).__NEKO_DEMO__?.setSimulatedAudio({
        playing: true,
        bpm: rave ? 142 : 124,
        beatPhase: ph,
        overall: rave ? 0.72 + beat * 0.25 : 0.42 + beat * 0.20,
        bass: rave ? 0.65 + beat * 0.35 : 0.35 + beat * 0.25,
        high: rave ? 0.6 : 0.3
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [fftMode]);

  const toggleSkin = (next: NekoSkin) => {
    setSkin(next);
    sceneRef.current?.setSkin(next, true);
  };

  const toggleMiniGame = () => {
    const s = sceneRef.current;
    if (!s) return;
    if (mgState?.active) {
      s.stopMiniGame();
      setMgState(null);
    } else {
      s.startMiniGame((st) => setMgState({ ...st }));
    }
  };

  const btnStyle: React.CSSProperties = {
    padding: '5px 9px', borderRadius: 6, border: '1px solid #334155',
    background: '#1e293b', color: '#e2e8f0', cursor: 'pointer', fontSize: 12
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <canvas
          ref={canvasRef}
          width={640}
          height={420}
          style={{ width: 640, height: 420, borderRadius: 12, background: 'radial-gradient(circle at 50% 65%, #162036 0%, #090e1a 75%)', cursor: 'pointer' }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
            const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
            sceneRef.current?.setPointerNormalized(nx, ny);
            sceneRef.current?.handlePointerMove(nx, ny);
          }}
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
            const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
            sceneRef.current?.handlePointerDown(nx, ny);
          }}
        />
        <div style={{ marginTop: 12, display: 'flex', gap: 12, alignItems: 'center', fontSize: 13 }}>
          <button style={btnStyle} onClick={() => toggleSkin('local')}>Skin Local (Obsidienne/Cyan)</button>
          <button style={btnStyle} onClick={() => toggleSkin('api')}>Skin API (Porcelaine/Or/Halo)</button>
          <button style={btnStyle} onClick={toggleMiniGame}>{mgState?.active ? `Fermer Mini-Jeu (Score: ${mgState.score})` : '🎮 Lancer Mini-Jeu'}</button>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Caméra {camDeg}°
            <input
              type="range" min={-180} max={180} value={camDeg}
              onChange={(e) => {
                const deg = Number(e.target.value);
                setCamDeg(deg);
                (window as any).__NEKO_DEMO__?.setCameraAngle((deg * Math.PI) / 180);
              }}
            />
          </label>
        </div>
      </div>

      <aside style={{ width: 340, padding: 14, overflowY: 'auto', borderLeft: '1px solid #1e293b', background: '#0f172a', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 15 }}>Neko-Bot v2 — Workbench ({skin.toUpperCase()})</h3>

        <section>
          <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>POSTURES</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {POSES.map((p) => <button key={p} style={btnStyle} onClick={() => sceneRef.current?.setPose(p)}>{p}</button>)}
          </div>
        </section>

        <section>
          <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>COMPORTEMENTS AUTONOMES</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {BEHAVIORS.map((b) => <button key={b} style={btnStyle} onClick={() => (window as any).__NEKO_DEMO__?.setIdleBehavior(b)}>{b}</button>)}
          </div>
        </section>

        <section>
          <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>18 TRICKS</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {NEKO_TRICK_LIST.map((tr) => <button key={tr} style={btnStyle} onClick={() => sceneRef.current?.triggerTrick(tr)}>{tr}</button>)}
          </div>
        </section>

        <section>
          <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>ÉTATS BOT & DANSE FFT</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {BOT_STATES.map((st) => <button key={st} style={btnStyle} onClick={() => sceneRef.current?.setBotVisualState(st, st === 'speaking' ? 0.85 : 0)}>{st}</button>)}
            {(['off', 'vibing', 'rave'] as const).map((m) => (
              <button key={m} style={{ ...btnStyle, borderColor: fftMode === m ? '#38bdf8' : '#334155' }} onClick={() => setFftMode(m)}>FFT: {m}</button>
            ))}
          </div>
        </section>

        <section>
          <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>22 EXPRESSIONS LED</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {NEKO_EXPRESSION_LIST.map((ex: NekoExpression) => (
              <button key={ex} style={btnStyle} onClick={() => sceneRef.current?.triggerExpression(ex, 4)}>{ex}</button>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}
