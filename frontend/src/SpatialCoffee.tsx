import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import "./spatial-coffee.css";

gsap.registerPlugin(useGSAP);

/** Decorative scene: authentication remains usable while WebGL loads or fails. */
export function SpatialCoffee({
  className = "",
  tone = "dark",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const host = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const controller = useRef<((paused: boolean) => void) | null>(null);
  const pausedRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const gradient = useId().replace(/:/g, "");

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useGSAP(
    (_context, contextSafe) => {
      if (reduced || !surface.current || !host.current || !contextSafe) return;
      const container = surface.current;
      const root = host.current;
      let disposed = false;
      let release = () => {};

      void import("three")
        .then(
          contextSafe((THREE: typeof import("three")) => {
            if (disposed) return;
            let renderer: InstanceType<typeof THREE.WebGLRenderer>;
            try {
              renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true,
                powerPreference: "low-power",
              });
            } catch {
              return;
            }
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
            renderer.setClearColor(0x000000, 0);
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.1;
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            renderer.domElement.setAttribute("aria-hidden", "true");
            container.appendChild(renderer.domElement);

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
            camera.position.set(3.1, 3.2, 6.1);
            camera.lookAt(0, 0.75, 0);
            const group = new THREE.Group();
            scene.add(group);
            const ceramic = new THREE.MeshPhysicalMaterial({
              color: 0xf0e6d3,
              roughness: 0.23,
              metalness: 0,
              clearcoat: 0.5,
              clearcoatRoughness: 0.25,
            });
            const coffee = new THREE.MeshPhysicalMaterial({
              color: 0x29150d,
              roughness: 0.2,
              clearcoat: 0.7,
            });
            const profiles = [
              [0, 0.12],
              [0.55, 0.12],
              [0.63, 0.22],
              [0.76, 0.62],
              [0.91, 1.43],
              [0.94, 1.62],
              [0.93, 1.69],
              [0.87, 1.69],
              [0.85, 1.62],
              [0.72, 0.65],
              [0.56, 0.28],
              [0, 0.28],
            ];
            const cup = new THREE.Mesh(
              new THREE.LatheGeometry(
                profiles.map(([x, y]) => new THREE.Vector2(x, y)),
                64,
              ),
              ceramic,
            );
            cup.castShadow = true;
            cup.receiveShadow = true;
            group.add(cup);
            const handle = new THREE.Mesh(
              new THREE.TorusGeometry(0.46, 0.105, 12, 40),
              ceramic,
            );
            handle.position.set(1.01, 0.94, 0);
            handle.scale.set(1, 1.16, 1);
            handle.castShadow = true;
            group.add(handle);
            const drink = new THREE.Mesh(
              new THREE.CylinderGeometry(0.848, 0.848, 0.028, 64),
              coffee,
            );
            drink.position.y = 1.5;
            group.add(drink);
            const saucer = new THREE.Mesh(
              new THREE.LatheGeometry(
                [
                  [0, -0.08],
                  [0.65, -0.08],
                  [1.35, -0.02],
                  [1.58, 0.1],
                  [1.59, 0.15],
                  [1.51, 0.16],
                  [1.24, 0.05],
                  [0.64, 0.02],
                  [0, 0.02],
                ].map(([x, y]) => new THREE.Vector2(x, y)),
                64,
              ),
              ceramic,
            );
            saucer.receiveShadow = true;
            saucer.castShadow = true;
            group.add(saucer);

            scene.add(new THREE.HemisphereLight(0xfff3dd, 0x223d31, 2.3));
            const key = new THREE.DirectionalLight(0xffead1, 4.2);
            key.position.set(-3, 5, 4);
            key.castShadow = true;
            key.shadow.mapSize.set(1024, 1024);
            key.shadow.camera.left = -3;
            key.shadow.camera.right = 3;
            key.shadow.camera.top = 3;
            key.shadow.camera.bottom = -3;
            key.shadow.normalBias = 0.04;
            scene.add(key);
            const rim = new THREE.DirectionalLight(0xd4efd8, 2.1);
            rim.position.set(4, 3, -3);
            scene.add(rim);
            const shadow = new THREE.Mesh(
              new THREE.PlaneGeometry(8, 8),
              new THREE.ShadowMaterial({ opacity: 0.18 }),
            );
            shadow.rotation.x = -Math.PI / 2;
            shadow.position.y = -0.14;
            shadow.receiveShadow = true;
            scene.add(shadow);

            const pose = { scale: 0.86, lift: -0.16, yaw: -0.23 };
            const intro = gsap.to(pose, {
              scale: 1,
              lift: 0,
              yaw: 0,
              duration: 1.5,
              ease: "power3.out",
            });
            let inView = true;
            let isPaused = pausedRef.current;
            let lost = false;
            let frame = 0;
            let elapsed = 0;
            let previous = 0;
            let pointerX = 0;
            let pointerY = 0;
            let currentX = 0;
            let currentY = 0;
            const canAnimate = () =>
              !disposed && !lost && inView && !document.hidden && !isPaused;
            const draw = (time: number) => {
              frame = 0;
              if (!canAnimate()) return;
              const delta = previous
                ? Math.min((time - previous) / 1000, 0.05)
                : 0;
              previous = time;
              elapsed += delta;
              const follow = 1 - Math.exp(-4 * delta);
              currentX += (pointerX - currentX) * follow;
              currentY += (pointerY - currentY) * follow;
              group.scale.setScalar(pose.scale);
              group.position.y = pose.lift + Math.sin(elapsed * 0.75) * 0.045;
              group.rotation.y =
                pose.yaw + currentX * 0.13 + Math.sin(elapsed * 0.35) * 0.04;
              group.rotation.x = currentY * 0.045;
              renderer.render(scene, camera);
              frame = requestAnimationFrame(draw);
            };
            const sync = () => {
              if (canAnimate()) {
                intro.resume();
                if (!frame) {
                  previous = 0;
                  frame = requestAnimationFrame(draw);
                }
              } else {
                intro.pause();
                cancelAnimationFrame(frame);
                frame = 0;
              }
            };
            const resize = () => {
              const bounds = container.getBoundingClientRect();
              if (!bounds.width || !bounds.height) return;
              camera.aspect = bounds.width / bounds.height;
              camera.updateProjectionMatrix();
              renderer.setSize(bounds.width, bounds.height, false);
              if (!lost) renderer.render(scene, camera);
            };
            const pointer = (event: PointerEvent) => {
              if (event.pointerType !== "mouse" || isPaused) return;
              const bounds = root.getBoundingClientRect();
              pointerX = Math.max(
                -1,
                Math.min(
                  1,
                  ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
                ),
              );
              pointerY = Math.max(
                -1,
                Math.min(
                  1,
                  ((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
                ),
              );
            };
            const leave = () => {
              pointerX = 0;
              pointerY = 0;
            };
            const contextLost = (event: Event) => {
              event.preventDefault();
              lost = true;
              root.removeAttribute("data-scene-ready");
              sync();
            };
            const observer = new IntersectionObserver(
              ([entry]) => {
                inView = entry.isIntersecting;
                sync();
              },
              { threshold: 0.05 },
            );
            observer.observe(root);
            const sizing = new ResizeObserver(resize);
            sizing.observe(container);
            document.addEventListener("visibilitychange", sync);
            root.addEventListener("pointermove", pointer);
            root.addEventListener("pointerleave", leave);
            renderer.domElement.addEventListener(
              "webglcontextlost",
              contextLost,
            );
            controller.current = (value) => {
              isPaused = value;
              sync();
            };
            resize();
            root.setAttribute("data-scene-ready", "true");
            sync();
            release = () => {
              controller.current = null;
              intro.kill();
              cancelAnimationFrame(frame);
              observer.disconnect();
              sizing.disconnect();
              document.removeEventListener("visibilitychange", sync);
              root.removeEventListener("pointermove", pointer);
              root.removeEventListener("pointerleave", leave);
              renderer.domElement.removeEventListener(
                "webglcontextlost",
                contextLost,
              );
              const geometries = new Set<
                InstanceType<typeof THREE.BufferGeometry>
              >();
              const materials = new Set<InstanceType<typeof THREE.Material>>();
              scene.traverse((object) => {
                if (object instanceof THREE.Mesh) {
                  geometries.add(object.geometry);
                  for (const material of Array.isArray(object.material)
                    ? object.material
                    : [object.material])
                    materials.add(material);
                }
              });
              geometries.forEach((geometry) => geometry.dispose());
              materials.forEach((material) => material.dispose());
              key.shadow.map?.dispose();
              renderer.dispose();
              renderer.forceContextLoss();
              renderer.domElement.remove();
              root.removeAttribute("data-scene-ready");
            };
          }),
        )
        .catch(() => {
          release();
          root.removeAttribute("data-scene-ready");
        });
      return () => {
        disposed = true;
        release();
      };
    },
    { scope: host, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <div
      ref={host}
      className={`spatial-coffee spatial-coffee--${tone} ${className}`}
    >
      <div className="spatial-coffee__halo" aria-hidden="true" />
      <div className="spatial-coffee__fallback" aria-hidden="true">
        <svg viewBox="0 0 500 430" fill="none">
          <defs>
            <linearGradient
              id={`${gradient}-ceramic`}
              x1="170"
              y1="130"
              x2="350"
              y2="340"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#fff8e7" />
              <stop offset="0.5" stopColor="#e9dcc6" />
              <stop offset="1" stopColor="#bcab90" />
            </linearGradient>
            <radialGradient id={`${gradient}-coffee`}>
              <stop stopColor="#69412a" />
              <stop offset="1" stopColor="#26150f" />
            </radialGradient>
          </defs>
          <ellipse
            cx="253"
            cy="339"
            rx="146"
            ry="26"
            fill="#071b12"
            opacity="0.17"
          />
          <ellipse
            cx="250"
            cy="313"
            rx="145"
            ry="44"
            fill={`url(#${gradient}-ceramic)`}
          />
          <ellipse
            cx="250"
            cy="303"
            rx="128"
            ry="33"
            stroke="#fff5dd"
            strokeWidth="3"
          />
          <path
            d="M335 171C399 151 410 248 341 250"
            stroke="#d8c8ad"
            strokeWidth="21"
          />
          <path
            d="M154 156L173 276C183 323 307 323 320 276L341 156H154Z"
            fill={`url(#${gradient}-ceramic)`}
          />
          <ellipse cx="248" cy="156" rx="94" ry="37" fill="#fbf0d9" />
          <ellipse
            cx="248"
            cy="160"
            rx="83"
            ry="29"
            fill={`url(#${gradient}-coffee)`}
          />
          <path
            d="M181 150C205 131 263 132 289 138"
            stroke="#a27448"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M182 189L191 249"
            stroke="#fff9eb"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.4"
          />
        </svg>
      </div>
      <div
        ref={surface}
        className="spatial-coffee__canvas"
        aria-hidden="true"
      />
      {!reduced && (
        <button
          type="button"
          className="spatial-coffee__pause"
          onClick={() => {
            const next = !paused;
            pausedRef.current = next;
            controller.current?.(next);
            setPaused(next);
          }}
          aria-label={
            paused
              ? "Tiếp tục chuyển động minh họa"
              : "Tạm dừng chuyển động minh họa"
          }
          aria-pressed={paused}
        >
          {paused ? (
            <Play size={14} aria-hidden="true" />
          ) : (
            <Pause size={14} aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
