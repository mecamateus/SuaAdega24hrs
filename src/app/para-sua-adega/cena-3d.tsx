"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { PRODUTOS_CARROSSEL } from "./produtos";


/** Progresso da rolagem da página inteira (0 no topo, 1 no fim). */
function progresso() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
}
const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

type Anel = { itens: string[]; raio: number; y: number; inclinacao: number; sentido: 1 | -1; tamanho: number; brilho: number };
type Estado = { giro: number; raio: number; opacidade: number; velocidade: number };

/** Um anel de produtos girando em volta do centro, cada produto sempre de frente para a câmera. */
function AnelProdutos({ anel, estado }: { anel: Anel; estado: RefObject<Estado> }) {
  const texturas = useTexture(anel.itens.map((s) => `/marketing/carrossel/${s}.webp`), (ts) =>
    ts.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace)),
  );
  const grupo = useRef<THREE.Group>(null);
  const malhas = useRef<(THREE.Mesh | null)[]>([]);
  const n = anel.itens.length;
  const v = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera }) => {
    const g = grupo.current;
    if (!g) return;
    const e = estado.current;
    g.rotation.set(anel.inclinacao, 0, 0);
    for (let i = 0; i < n; i++) {
      const m = malhas.current[i];
      if (!m) continue;
      const ang = (i / n) * Math.PI * 2 + e.giro * anel.sentido;
      const r = anel.raio * e.raio;
      m.position.set(Math.cos(ang) * r, anel.y, Math.sin(ang) * r);
      m.getWorldPosition(v);
      m.quaternion.copy(camera.quaternion); // sempre de frente
      // atrás fica mais apagado e menor, na frente mais forte
      const frente = THREE.MathUtils.clamp((v.z + r) / (2 * r), 0, 1);
      (m.material as THREE.MeshBasicMaterial).opacity = e.opacidade * anel.brilho * (0.2 + 0.8 * frente);
      m.scale.setScalar(anel.tamanho * (0.8 + 0.35 * frente));
    }
  });

  return (
    <group ref={grupo}>
      {texturas.map((t, i) => (
        <mesh key={i} ref={(el) => void (malhas.current[i] = el)}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={t} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Carrossel({ reduzido }: { reduzido: boolean }) {
  const { size } = useThree();
  const celular = size.width < 768;
  const estado = useRef<Estado>({ giro: 0, raio: 1, opacidade: 1, velocidade: reduzido ? 0.25 : 16 });

  const aneis = useMemo<Anel[]>(() => {
    const a = PRODUTOS_CARROSSEL;
    return celular
      ? [
          { itens: a.slice(0, 12), raio: 2.3, y: -0.9, inclinacao: 0.22, sentido: 1, tamanho: 1.2, brilho: 1 },
          { itens: a.slice(12, 24), raio: 3.2, y: 2.2, inclinacao: -0.12, sentido: -1, tamanho: 0.8, brilho: 0.4 },
        ]
      : [
          { itens: a.slice(0, 16), raio: 4.4, y: -1.1, inclinacao: 0.2, sentido: 1, tamanho: 1.5, brilho: 1 },
          { itens: a.slice(16, 28), raio: 5.8, y: 2.1, inclinacao: -0.1, sentido: -1, tamanho: 1, brilho: 0.38 },
          { itens: a.slice(28), raio: 3, y: -3, inclinacao: 0.35, sentido: -1, tamanho: 0.8, brilho: 0.28 },
        ];
  }, [celular]);

  useFrame(({ camera }, dt) => {
    const e = estado.current;
    const p = progresso();
    // abertura: começa girando muito rápido, como uma roleta, e desacelera para o giro normal (que continua rápido)
    e.velocidade = THREE.MathUtils.damp(e.velocidade, reduzido ? 0.25 : 1.15, 1.4, dt);
    // ao rolar o herói, acelera e a câmera mergulha no centro do carrossel
    const mergulho = reduzido ? 0 : suave(0, 0.11, p);
    const fim = suave(0.955, 1, p);
    e.giro += dt * (e.velocidade + mergulho * 8 * (1 - fim));
    e.raio = 1 + mergulho * 1.8 * (1 - fim);
    e.opacidade = Math.max(0, 1 - suave(0.07, 0.12, p)) + fim * 0.85;
    camera.position.z = THREE.MathUtils.lerp(celular ? 9.5 : 10, 1.5, mergulho * (1 - fim));
    camera.position.y = 0.6 - mergulho * 0.6;
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      {aneis.map((a, i) => (
        <AnelProdutos key={i} anel={a} estado={estado} />
      ))}
    </>
  );
}

/** Fundo 3D fixo da página comercial: carrossel de produtos que gira sozinho e reage à rolagem. */
export default function Cena3D({ reduzido = false }: { reduzido?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.6, 10], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => (gl.outputColorSpace = THREE.SRGBColorSpace)}
      style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}
      aria-hidden
    >
      <Carrossel reduzido={reduzido} />
    </Canvas>
  );
}
