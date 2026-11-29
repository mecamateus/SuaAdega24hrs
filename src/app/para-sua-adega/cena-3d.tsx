"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/** Progresso da rolagem da página inteira (0 no topo, 1 no fim). Lido a cada quadro. */
function progresso() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
}

const fracao = (x: number) => x - Math.floor(x);

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Perfil do copo (girado em volta do eixo Y): base grossa, parede fina, boca levemente aberta. */
function perfilCopo() {
  const p: THREE.Vector2[] = [];
  p.push(new THREE.Vector2(0, -1.25));
  p.push(new THREE.Vector2(0.78, -1.25));
  p.push(new THREE.Vector2(0.82, -1.2));
  p.push(new THREE.Vector2(0.98, 1.25));
  p.push(new THREE.Vector2(0.93, 1.25));
  p.push(new THREE.Vector2(0.75, -1.02));
  p.push(new THREE.Vector2(0, -1.02));
  return p;
}

function Copo({ estatico }: { estatico: boolean }) {
  const grupo = useRef<THREE.Group>(null);
  const liquido = useRef<THREE.Mesh>(null);
  const gelos = useRef<(THREE.Group | null)[]>([]);
  const bolhas = useRef<THREE.InstancedMesh>(null);
  const perfil = useMemo(() => perfilCopo(), []);
  const larg = typeof window !== "undefined" ? window.innerWidth : 1200;
  const celular = larg < 768;

  // cada gelo cai de uma altura e para num ponto dentro do copo
  const GELOS = useMemo(
    () => [
      { x: -0.28, z: 0.12, y: 0.55, de: 0.0, rot: [0.4, 0.2, 0.1] },
      { x: 0.3, z: -0.1, y: 0.35, de: 0.03, rot: [0.1, 0.7, 0.3] },
      { x: 0.02, z: 0.3, y: 0.85, de: 0.06, rot: [0.6, 0.1, 0.5] },
    ],
    [],
  );
  const N = 40;
  // pseudoaleatório determinístico (mesmo resultado a cada render)
  const sementes = useMemo(() => Array.from({ length: N }, (_, i) => [0, 1, 2].map((k) => fracao(Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453))), []);
  const tmp = useMemo(() => new THREE.Object3D(), []);

  useFrame((estado, dt) => {
    // movimento reduzido: copo parado, cheio e com gelo, na posição do herói
    const p = estatico ? 0.16 : progresso();
    const t = estatico ? 0 : estado.clock.elapsedTime;
    const g = grupo.current;
    if (!g) return;

    // trajetória: herói (direita) → acompanha as seções girando → volta ao centro no fim
    // desktop: copo à direita do texto; celular: copo acima do título, depois "espiando" na borda
    const meio = estatico ? 0 : suave(0.05, 0.2, p);
    const fim = suave(0.965, 1, p);
    const x = celular ? THREE.MathUtils.lerp(0, 1.25, meio) - 1.25 * fim : THREE.MathUtils.lerp(2.1, 3.2, meio) - 3.2 * fim;
    const y = Math.sin(t * 0.8) * 0.06 + (celular ? THREE.MathUtils.lerp(1.15, -0.4, meio) + 1.75 * fim : -0.4 * meio + 1.7 * fim);
    const escala = celular ? THREE.MathUtils.lerp(0.52, 0.42, meio) + 0.1 * fim : THREE.MathUtils.lerp(0.82, 0.62, meio) + 0.25 * fim;
    if (estatico) {
      g.position.set(x, y, 0);
      g.scale.setScalar(escala);
    } else {
      g.position.lerp(new THREE.Vector3(x, y, 0), Math.min(1, dt * 4));
      g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, escala, 4, dt));
    }
    g.rotation.y = estatico ? 0.5 : p * Math.PI * 4 + t * 0.15;
    g.rotation.z = Math.sin(t * 0.5) * 0.04 + (p - 0.5) * 0.1;

    // o copo enche nos primeiros 15% da rolagem
    const nivel = 0.5 + 0.42 * suave(0, 0.15, p);
    if (liquido.current) {
      liquido.current.scale.y = nivel;
      liquido.current.position.y = -1.0 + 1.0 * nivel;
    }

    // gelos caem conforme a rolagem e depois boiam
    GELOS.forEach((c, i) => {
      const m = gelos.current[i];
      if (!m) return;
      const queda = suave(c.de, c.de + 0.1, p);
      const alvoY = -1.0 + 2.0 * nivel - 0.35 + c.y * 0.4;
      m.position.set(c.x, THREE.MathUtils.lerp(3.2 + i * 0.6, alvoY, queda) + Math.sin(t * 1.3 + i) * 0.03 * queda, c.z);
      m.rotation.set(c.rot[0] + t * 0.2 * (1 - queda), c.rot[1] + p * 2, c.rot[2]);
    });

    // bolhas subindo dentro do líquido
    if (bolhas.current) {
      const topo = -1.0 + 2.0 * nivel;
      sementes.forEach(([a, b, c], i) => {
        const ciclo = (t * (0.25 + a * 0.35) + b) % 1;
        const ang = c * Math.PI * 2;
        const r = 0.15 + a * 0.5;
        tmp.position.set(Math.cos(ang) * r, -0.95 + ciclo * (topo + 0.95), Math.sin(ang) * r);
        tmp.scale.setScalar(0.015 + a * 0.025);
        tmp.updateMatrix();
        bolhas.current!.setMatrixAt(i, tmp.matrix);
      });
      bolhas.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={grupo}>
      {/* vidro */}
      <mesh castShadow>
        <latheGeometry args={[perfil, 96]} />
        <meshPhysicalMaterial
          transparent
          opacity={0.22}
          roughness={0.02}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.02}
          color="#f8fafc"
          envMapIntensity={2.2}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* bebida âmbar */}
      <mesh ref={liquido} position={[0, -0.5, 0]}>
        <cylinderGeometry args={[0.9, 0.76, 2, 64, 1]} />
        <meshPhysicalMaterial
          color="#f59e0b"
          transparent
          opacity={0.88}
          roughness={0.08}
          clearcoat={1}
          envMapIntensity={1.2}
          emissive="#b45309"
          emissiveIntensity={0.55}
        />
      </mesh>
      {/* gelo */}
      {GELOS.map((_, i) => (
        <group key={i} ref={(el) => void (gelos.current[i] = el)}>
          <RoundedBox args={[0.42, 0.42, 0.42]} radius={0.07} smoothness={4}>
            <meshPhysicalMaterial transparent opacity={0.55} roughness={0.15} clearcoat={1} color="#e0f2fe" envMapIntensity={2} emissive="#7dd3fc" emissiveIntensity={0.12} />
          </RoundedBox>
        </group>
      ))}
      <instancedMesh ref={bolhas} args={[undefined, undefined, N]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color="#fde68a" transparent opacity={0.55} emissive="#fbbf24" emissiveIntensity={0.4} />
      </instancedMesh>
    </group>
  );
}

/** Fundo 3D fixo da página de marketing. Sem arquivos externos: luzes e reflexos são gerados aqui. */
export default function Cena3D({ estatico = false }: { estatico?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={estatico ? "demand" : "always"}
      camera={{ position: [0, 0.3, 6.2], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      // parado: o copo fica só no topo e rola junto com a página
      style={estatico ? { position: "absolute", top: 0, left: 0, width: "100%", height: "100dvh", zIndex: 0, pointerEvents: "none" } : { position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff4d6" />
      <pointLight position={[-3, -1, 2]} intensity={14} color="#f59e0b" distance={8} />
      <pointLight position={[2.5, 2, -2]} intensity={10} color="#7dd3fc" distance={8} />
      <Copo estatico={estatico} />
      {/* "estúdio" de luz para os reflexos do vidro, gerado localmente */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 2]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={2} color="#fbbf24" position={[-4, 0, 1]} rotation-y={Math.PI / 2} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#7dd3fc" position={[4, 1, -1]} rotation-y={-Math.PI / 2} scale={[4, 6, 1]} />
        <Lightformer form="ring" intensity={2} position={[0, 0, -5]} scale={3} />
      </Environment>
    </Canvas>
  );
}
