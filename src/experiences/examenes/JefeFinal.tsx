import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { jefeFinal as J } from '../../content/experiencias';
import { SCENE_H, SCENE_W, backgroundCanvas, bossSprite, emmaSprite, whiteOf } from './jefe/pixel';

/**
 * Día 21: el último examen como jefe final. Combate por turnos en pixel art:
 * Emma (de espaldas) contra CONTABILIDAD. No se puede perder; cuando el jefe está débil
 * aparece el «Ánimo de Kike», que remata. Al ganar: NIVEL COMPLETADO.
 */

/* ─────────────── Sonido chiptune (Web Audio, sin archivos) ─────────────── */

let AC: AudioContext | null = null;
let muted = false;
function audio() {
  if (muted) return null;
  try {
    AC ??= new AudioContext();
    if (AC.state === 'suspended') void AC.resume();
    return AC;
  } catch {
    return null;
  }
}
function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.04, when = 0, slide = 0) {
  const A = audio();
  if (!A) return;
  const t0 = A.currentTime + when;
  const o = A.createOscillator(), g = A.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(A.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
function noise(dur = 0.14, vol = 0.08) {
  const A = audio();
  if (!A) return;
  const b = A.createBuffer(1, Math.floor(A.sampleRate * dur), A.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = A.createBufferSource(), g = A.createGain();
  s.buffer = b;
  g.gain.value = vol;
  s.connect(g).connect(A.destination);
  s.start();
}
const SFX = {
  blip: () => tone(1046, 0.025, 'square', 0.018),
  select: () => tone(660, 0.05, 'square', 0.04),
  hit: () => {
    noise(0.16, 0.1);
    tone(180, 0.18, 'square', 0.05, 0, -120);
  },
  hurt: () => {
    noise(0.1, 0.06);
    tone(320, 0.2, 'sawtooth', 0.03, 0, -200);
  },
  heal: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'triangle', 0.05, i * 0.07)),
  special: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.16, 'square', 0.035, i * 0.06)),
  win: () =>
    [
      [523, 0],
      [659, 0.12],
      [784, 0.24],
      [1046, 0.36],
      [784, 0.6],
      [1046, 0.72],
    ].forEach(([f, w]) => tone(f, w === 0.72 ? 0.6 : 0.14, 'square', 0.045, w)),
};

/* ─────────────── Motor de la escena (canvas a 192×128, escalado nítido) ─────────────── */

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; g: number };
type Float = { x: number; y: number; text: string; color: string; life: number };
type Fx = { kind: string; t: number; dur: number; done: () => void; seed: number };

const BOSS = { x: 111, y: 4 };
const EMMA = { x: 28, y: 86 };
const BOSS_CENTER = { x: 142, y: 40 };
const EMMA_CENTER = { x: 50, y: 100 };

function useEngine(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const S = useRef({
    shake: 0,
    bossFlash: 0,
    emmaFlash: 0,
    lunge: 0,
    screen: { color: '#fff', a: 0 },
    particles: [] as Particle[],
    floats: [] as Float[],
    fx: [] as Fx[],
    bossVisible: true,
    enter: 0, // 0→1 entrada de los dos personajes
    time: 0,
  });

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const bg = backgroundCanvas();
    const emma = emmaSprite(), emmaW = whiteOf(emma);
    const boss = bossSprite(false), bossBlink = bossSprite(true), bossW = whiteOf(boss);
    let raf = 0, last = performance.now();
    const st = S.current;
    const spawn = (p: Partial<Particle> & { x: number; y: number }) =>
      st.particles.push({ vx: 0, vy: 0, life: 0, max: 0.8, color: '#fff', size: 1, g: 0, ...p });

    const heart = (x: number, y: number, c: string) => {
      const m = ['01010', '11111', '11111', '01110', '00100'];
      ctx.fillStyle = c;
      m.forEach((r, j) => [...r].forEach((b, i) => b === '1' && ctx.fillRect(Math.round(x + i - 2), Math.round(y + j - 2), 1, 1)));
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      st.time += dt;
      st.enter = Math.min(1, st.enter + dt * 1.4);
      const e = 1 - Math.pow(1 - st.enter, 3);

      const sx = st.shake > 0 ? Math.round((Math.random() - 0.5) * st.shake * 2) : 0;
      const sy = st.shake > 0 ? Math.round((Math.random() - 0.5) * st.shake) : 0;
      st.shake = Math.max(0, st.shake - dt * 18);
      ctx.setTransform(1, 0, 0, 1, sx, sy);
      ctx.drawImage(bg, 0, 0);

      // jefe: respira, parpadea, embiste
      if (st.bossVisible) {
        const bob = Math.round(Math.sin(st.time * 2.2) * 1.2);
        const lx = Math.round(-st.lunge * 16), ly = Math.round(st.lunge * 6);
        const bxp = BOSS.x + Math.round((1 - e) * 90) + lx, byp = BOSS.y + bob + ly;
        ctx.fillStyle = 'rgba(10,4,16,.35)';
        ctx.fillRect(BOSS.x + 10 + lx, 68, 42, 3);
        const blink = st.time % 3.4 > 3.25;
        ctx.drawImage(blink ? bossBlink : boss, bxp, byp);
        if (st.bossFlash > 0) {
          ctx.globalAlpha = Math.min(1, st.bossFlash) * (Math.floor(st.time * 30) % 2 ? 1 : 0.4);
          ctx.drawImage(bossW, bxp, byp);
          ctx.globalAlpha = 1;
        }
      }
      st.bossFlash = Math.max(0, st.bossFlash - dt * 3);
      st.lunge = Math.max(0, st.lunge - dt * 2.6);

      // Emma: respiración suave
      const breathe = Math.round(Math.sin(st.time * 1.8) * 0.6);
      const exp = EMMA.x - Math.round((1 - e) * 80), eyp = EMMA.y + breathe;
      const blinkE = st.emmaFlash > 0 && Math.floor(st.time * 16) % 2;
      if (!blinkE) ctx.drawImage(emma, exp, eyp);
      else ctx.drawImage(emmaW, exp, eyp);
      st.emmaFlash = Math.max(0, st.emmaFlash - dt * 2.2);

      // efectos de los ataques
      for (const f of st.fx) {
        f.t += dt;
        const p = Math.min(1, f.t / f.dur);
        if (f.kind === 'asiento') {
          // monedas en arco de Emma al jefe
          for (let i = 0; i < 16; i++) {
            const q = (f.t - i * 0.035) / 0.5;
            if (q < 0 || q > 1) continue;
            const x = EMMA_CENTER.x + (BOSS_CENTER.x - EMMA_CENTER.x) * q + Math.sin(i) * 4;
            const y = EMMA_CENTER.y + (BOSS_CENTER.y - EMMA_CENTER.y) * q - Math.sin(q * Math.PI) * (26 + (i % 4) * 4);
            ctx.fillStyle = '#f2c14e';
            ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
            ctx.fillStyle = '#fff4c8';
            ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1);
          }
        } else if (f.kind === 'amortizar') {
          // gráfica que cae en picado sobre el jefe
          const pts = [
            [116, 12],
            [126, 20],
            [132, 16],
            [142, 32],
            [148, 28],
            [158, 52],
            [166, 60],
          ];
          const n = Math.min(pts.length - 1, Math.floor(p * 1.4 * (pts.length - 1)));
          ctx.strokeStyle = '#ff4a5e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i <= n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
          if (n === pts.length - 1) {
            ctx.fillStyle = '#ff4a5e';
            ctx.beginPath();
            ctx.moveTo(170, 64);
            ctx.lineTo(160, 62);
            ctx.lineTo(168, 54);
            ctx.fill();
          }
        } else if (f.kind === 'formula') {
          // tres tajos blancos
          for (let k = 0; k < 3; k++) {
            const q = (f.t - k * 0.13) / 0.18;
            if (q < 0 || q > 1.6) continue;
            const a = Math.min(1, q);
            const x0 = 120 + k * 10, y0 = 10 + k * 4;
            ctx.strokeStyle = `rgba(255,255,255,${1.6 - q})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x0 + 34 * a, y0 + 46 * a);
            ctx.stroke();
          }
          if (Math.random() < 0.5) spawn({ x: 120 + Math.random() * 44, y: 10 + Math.random() * 50, color: '#fff7c0', max: 0.3 });
        } else if (f.kind === 'cafe') {
          if (Math.random() < 0.6)
            spawn({ x: EMMA_CENTER.x - 14 + Math.random() * 28, y: 120, vy: -28 - Math.random() * 20, color: Math.random() < 0.5 ? '#8fe08a' : '#d8ffd0', max: 0.9, size: Math.random() < 0.3 ? 2 : 1 });
          if (Math.random() < 0.3) spawn({ x: EMMA_CENTER.x - 6 + Math.random() * 12, y: 96, vy: -14, vx: Math.sin(st.time * 5) * 6, color: 'rgba(255,255,255,.7)', max: 1.2 });
        } else if (f.kind === 'especial') {
          for (let i = 0; i < 12; i++) {
            const q = (f.t - i * 0.07) / 0.7;
            if (q < 0 || q > 1) continue;
            const x = EMMA_CENTER.x + (BOSS_CENTER.x - EMMA_CENTER.x) * q + Math.sin(q * 9 + i) * 6;
            const y = EMMA_CENTER.y + (BOSS_CENTER.y - EMMA_CENTER.y) * q - Math.sin(q * Math.PI) * 18;
            heart(x, y, i % 2 ? '#ff8fb1' : '#ffd1df');
          }
          if (f.t > 0.9 && f.t < 0.95) {
            st.screen = { color: '#ffd1df', a: 1 };
          }
        } else if (f.kind === 'ataque') {
          if (f.t < 0.05) st.lunge = 1;
          if (f.t > 0.22 && f.t < 0.26) {
            st.screen = { color: '#ff3048', a: 0.45 };
            st.shake = 5;
            st.emmaFlash = 1;
          }
        }
        if (f.t >= f.dur) f.done();
      }
      st.fx = st.fx.filter((f) => f.t < f.dur);

      // partículas
      for (const q of st.particles) {
        q.life += dt;
        q.vy += q.g * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        ctx.globalAlpha = Math.max(0, 1 - q.life / q.max);
        ctx.fillStyle = q.color;
        ctx.fillRect(Math.round(q.x), Math.round(q.y), q.size, q.size);
      }
      ctx.globalAlpha = 1;
      st.particles = st.particles.filter((q) => q.life < q.max);

      // números de daño
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      for (const f of st.floats) {
        f.life += dt;
        const y = f.y - f.life * 18;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, f.life - 0.6) / 0.5);
        ctx.fillStyle = '#16101c';
        ctx.fillText(f.text, f.x + 1, y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, y);
      }
      ctx.globalAlpha = 1;
      st.floats = st.floats.filter((f) => f.life < 1.1);

      // destello de pantalla completa
      if (st.screen.a > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = st.screen.a;
        ctx.fillStyle = st.screen.color;
        ctx.fillRect(0, 0, SCENE_W, SCENE_H);
        ctx.globalAlpha = 1;
        st.screen.a = Math.max(0, st.screen.a - dt * 2.5);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // el jefe se deshace en píxeles
    (st as unknown as { dissolve: () => void }).dissolve = () => {
      const c = document.createElement('canvas');
      c.width = boss.width;
      c.height = boss.height;
      const g = c.getContext('2d')!;
      g.drawImage(boss, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++) {
          const i = (y * c.width + x) * 4;
          if (d[i + 3] < 128) continue;
          spawn({ x: BOSS.x + x, y: BOSS.y + y, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 30 - (c.height - y) * 0.4, g: 60, color: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, max: 0.8 + Math.random() * 1.2 + y * 0.012 });
        }
      st.bossVisible = false;
      for (let i = 0; i < 40; i++) spawn({ x: BOSS_CENTER.x, y: BOSS_CENTER.y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 70, g: 120, color: i % 3 ? '#f2c14e' : '#fff4c8', size: 2, max: 1.6 });
    };
    return () => cancelAnimationFrame(raf);
  }, [canvasRef]);

  const play = useCallback(
    (kind: string, dur: number) =>
      new Promise<void>((done) => {
        S.current.fx.push({ kind, t: 0, dur, done, seed: Math.random() });
      }),
    [],
  );
  const hitBoss = useCallback((dmg: number, crit = false) => {
    const st = S.current;
    st.bossFlash = 1.2;
    st.shake = crit ? 7 : 4;
    st.floats.push({ x: BOSS_CENTER.x + (Math.random() - 0.5) * 10, y: 24, text: `-${dmg}`, color: crit ? '#ffd84a' : '#ffffff', life: 0 });
    for (let i = 0; i < 14; i++) st.particles.push({ x: BOSS_CENTER.x, y: BOSS_CENTER.y, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.8) * 70, g: 90, color: '#fff', size: 1, life: 0, max: 0.5 });
  }, []);
  const healEmma = useCallback((n: number) => {
    S.current.floats.push({ x: EMMA_CENTER.x, y: 86, text: `+${n}`, color: '#8fe08a', life: 0 });
  }, []);
  const hurtEmma = useCallback((n: number) => {
    if (n > 0) S.current.floats.push({ x: EMMA_CENTER.x + 10, y: 88, text: `-${n}`, color: '#ff8a8a', life: 0 });
  }, []);
  const dissolve = useCallback(() => (S.current as unknown as { dissolve: () => void }).dissolve(), []);
  const reset = useCallback(() => {
    Object.assign(S.current, { bossVisible: true, enter: 0, particles: [], floats: [], fx: [], shake: 0, bossFlash: 0 });
  }, []);
  return { play, hitBoss, healEmma, hurtEmma, dissolve, reset };
}

/* ─────────────── Componente ─────────────── */

type Phase = 'start' | 'talk' | 'menu' | 'end';

export default function JefeFinal() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useEngine(canvasRef);
  const [phase, setPhase] = useState<Phase>('start');
  const [bossHp, setBossHp] = useState(J.psJefe);
  const [hp, setHp] = useState(J.psJugadora);
  const [text, setText] = useState('');
  const [shown, setShown] = useState(0);
  const [special, setSpecial] = useState(false);
  const [mute, setMute] = useState(false);
  const waitRef = useRef<(() => void) | null>(null);
  const autoRef = useRef(0);
  const turn = useRef(0);
  const buff = useRef(1);
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  // máquina de escribir
  useEffect(() => {
    if (shown >= text.length) return;
    const t = setTimeout(() => {
      setShown((s) => s + 1);
      if (shown % 2 === 0) SFX.blip();
    }, 26);
    return () => clearTimeout(t);
  }, [shown, text]);

  const say = useCallback((t: string, auto = 0) => {
    setText(t);
    setShown(0);
    return new Promise<void>((res) => {
      waitRef.current = res;
      clearTimeout(autoRef.current);
      if (auto) autoRef.current = window.setTimeout(() => {
        if (waitRef.current === res) {
          waitRef.current = null;
          res();
        }
      }, auto + t.length * 26);
    });
  }, []);

  const advance = () => {
    if (shown < text.length) {
      setShown(text.length);
      return;
    }
    const w = waitRef.current;
    if (w) {
      waitRef.current = null;
      clearTimeout(autoRef.current);
      SFX.select();
      w();
    }
  };

  const start = async () => {
    muted = mute;
    audio();
    SFX.select();
    setPhase('talk');
    for (const line of J.intro.slice(0, -1)) await say(line);
    if (!alive.current) return;
    setText(J.intro[J.intro.length - 1]);
    setShown(J.intro[J.intro.length - 1].length);
    setPhase('menu');
  };

  const bossTurn = async (currentHp: number) => {
    const a = J.ataquesJefe[turn.current % J.ataquesJefe.length];
    turn.current++;
    await say(`¡${J.jefe} usó ${a.nombre.toUpperCase()}!`, 400);
    SFX.hurt();
    await engine.play('ataque', 0.6);
    const dmg = Math.min(a.dano, Math.max(0, currentHp - 20)); // nunca baja de 20 PS
    setHp(currentHp - dmg);
    engine.hurtEmma(dmg);
    await say(a.texto);
  };

  const doMove = async (id: string) => {
    if (phase !== 'menu') return;
    SFX.select();
    setPhase('talk');
    let boss = bossHp;
    let mine = hp;
    if (id === 'especial') {
      await say(`¡EMMA usó ${J.especial.nombre.replace('★ ', '').toUpperCase()}!`, 300);
      await say(J.especial.texto[0], 500);
      SFX.special();
      await engine.play('especial', 1.1);
      engine.hitBoss(boss, true);
      SFX.hit();
      setBossHp(0);
      await say(J.especial.texto[1], 600);
      // victoria
      SFX.win();
      engine.dissolve();
      await say(J.victoria[0]);
      for (const l of J.victoria.slice(1)) await say(l);
      if (alive.current) setPhase('end');
      return;
    }
    const m = J.movimientos.find((x) => x.id === id)!;
    await say(`¡EMMA usó ${m.nombre.toUpperCase()}!`, 300);
    if ('cura' in m && m.cura) {
      SFX.heal();
      await engine.play('cafe', 0.9);
      const n = Math.min(m.cura, J.psJugadora - mine);
      mine += n;
      setHp(mine);
      engine.healEmma(n);
      buff.current = 1.5;
      await say(m.texto);
    } else {
      await engine.play(m.id, m.id === 'asiento' ? 0.85 : 0.7);
      const crit = 'critico' in m && !!m.critico && Math.random() < m.critico;
      let dmg = Math.round((m.dano ?? 0) * buff.current * (crit ? 2 : 1));
      buff.current = 1;
      let holds = false;
      if (boss - dmg < 1) {
        dmg = boss - 1;
        holds = true;
      }
      boss -= dmg;
      engine.hitBoss(dmg, crit);
      SFX.hit();
      setBossHp(boss);
      if (crit && 'textoCritico' in m) await say(`${m.texto} ${m.textoCritico}`);
      else await say(m.texto);
      if (holds || boss <= J.psJefe / 3) {
        if (holds) await say(J.aguanta);
        if (!special) {
          setSpecial(true);
          await say(J.especial.aviso);
        }
      }
    }
    if (!alive.current) return;
    await bossTurn(mine);
    if (!alive.current) return;
    setText('¿Qué hará EMMA?');
    setShown(99);
    setPhase('menu');
  };

  const restart = () => {
    engine.reset();
    setBossHp(J.psJefe);
    setHp(J.psJugadora);
    setSpecial(false);
    turn.current = 0;
    buff.current = 1;
    setText('');
    setPhase('start');
  };

  const bar = (v: number, max: number) => {
    const p = Math.max(0, v / max);
    return <span className="jefe-bar-fill" style={{ width: `${p * 100}%`, background: p > 0.5 ? '#58d06a' : p > 0.2 ? '#f2c14e' : '#ff4a5e' }} />;
  };

  return (
    <div className="jefe">
      <div className="jefe-screen">
        <canvas ref={canvasRef} width={SCENE_W} height={SCENE_H} className="jefe-canvas" aria-label={`Combate: ${J.jugadora} contra ${J.jefe}`} />

        {phase !== 'start' && (
          <>
            <div className="jefe-hud jefe-hud-boss">
              <div className="jefe-hud-name">
                <span>{J.jefe}</span>
                <span>Nv{J.nivelJefe}</span>
              </div>
              <div className="jefe-bar">
                <small>PS</small>
                <span className="jefe-bar-track">{bar(bossHp, J.psJefe)}</span>
              </div>
            </div>
            <div className="jefe-hud jefe-hud-me">
              <div className="jefe-hud-name">
                <span>{J.jugadora}</span>
                <span>Nv{J.nivel}</span>
              </div>
              <div className="jefe-bar">
                <small>PS</small>
                <span className="jefe-bar-track">{bar(hp, J.psJugadora)}</span>
              </div>
              <div className="jefe-hud-num">
                {hp}/{J.psJugadora}
              </div>
            </div>
          </>
        )}

        <button type="button" className="jefe-mute" onClick={() => { muted = !mute; setMute(!mute); }} aria-label={mute ? 'Activar sonido' : 'Silenciar'}>
          {mute ? '🔇' : '🔊'}
        </button>

        {phase === 'start' && (
          <div className="jefe-start">
            <div className="jefe-start-title">JEFE FINAL</div>
            <div className="jefe-start-sub">Examen 8 de 8</div>
            <button type="button" className="jefe-btn" onClick={start}>
              ▶ Empezar
            </button>
          </div>
        )}
      </div>

      {phase !== 'start' && phase !== 'end' && (
        <div className="jefe-box" onClick={advance} role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && advance()}>
          <p>{text.slice(0, shown)}</p>
          {phase === 'talk' && shown >= text.length && waitRef.current && <span className="jefe-next">▼</span>}
        </div>
      )}

      {phase === 'menu' && (
        <div className="jefe-menu">
          {J.movimientos.map((m) => (
            <button key={m.id} type="button" className="jefe-move" onClick={() => doMove(m.id)}>
              {m.nombre}
            </button>
          ))}
          <AnimatePresence>
            {special && (
              <motion.button
                type="button"
                className="jefe-move jefe-special"
                onClick={() => doMove('especial')}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: [1, 1.04, 1] }}
                transition={{ scale: { repeat: Infinity, duration: 1.2 } }}
              >
                {J.especial.nombre}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {phase === 'end' && (
          <motion.div className="jefe-end" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="jefe-end-title">{J.final.titulo}</div>
            <div className="jefe-end-sub">{J.final.subtitulo}</div>
            <ul>
              {J.final.premios.map((p) => (
                <li key={p}>★ {p}</li>
              ))}
            </ul>
            <p>{J.final.texto}</p>
            <button type="button" className="jefe-btn jefe-btn-ghost" onClick={restart}>
              Jugar otra vez
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
