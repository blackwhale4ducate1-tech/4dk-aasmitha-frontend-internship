import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Note } from "@/lib/notes-types";
import { NOTE_COLORS } from "@/lib/notes-types";

interface Props {
  notes: Note[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function ThreeSidebar({ notes, activeId, onSelect }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    cards: THREE.Mesh[];
    floaters: THREE.Mesh[];
    raf?: number;
    raycaster?: THREE.Raycaster;
    mouse?: THREE.Vector2;
    targetCamY: number;
    targetCamX: number;
  }>({ cards: [], floaters: [], targetCamY: 0, targetCamX: 0 });

  // notes/active refs to avoid recreating scene
  const notesRef = useRef(notes);
  const activeRef = useRef(activeId);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);
  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // init scene
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a0a14, 6, 18);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    // lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(3, 4, 5);
    scene.add(dir);
    const purple = new THREE.PointLight(0x8b5cf6, 1.2, 20);
    purple.position.set(-3, 2, 2);
    scene.add(purple);
    const cyan = new THREE.PointLight(0x22d3ee, 0.8, 20);
    cyan.position.set(3, -2, 3);
    scene.add(cyan);

    // floating decorative books/documents
    const floaters: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const geo = new THREE.BoxGeometry(0.6, 0.8, 0.06);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(Math.random(), 0.4, 0.4),
        roughness: 0.6,
        metalness: 0.1,
        transparent: true,
        opacity: 0.25,
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 10,
        -3 - Math.random() * 4,
      );
      m.rotation.set(Math.random(), Math.random(), Math.random());
      m.userData.spin = {
        x: (Math.random() - 0.5) * 0.005,
        y: (Math.random() - 0.5) * 0.005,
      };
      m.userData.float = Math.random() * Math.PI * 2;
      scene.add(m);
      floaters.push(m);
    }

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    stateRef.current = {
      renderer,
      scene,
      camera,
      cards: [],
      floaters,
      raycaster,
      mouse,
      targetCamY: 0,
      targetCamX: 0,
    };

    // animation loop
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      // floaters bob
      floaters.forEach((f) => {
        f.rotation.x += f.userData.spin.x;
        f.rotation.y += f.userData.spin.y;
        f.position.y += Math.sin(t + f.userData.float) * 0.0015;
      });
      // cards subtle hover
      stateRef.current.cards.forEach((c) => {
        const baseY = c.userData.baseY as number;
        c.position.y = baseY + Math.sin(t * 0.8 + c.userData.phase) * 0.04;
        const targetRotY = c.userData.targetRotY ?? 0;
        c.rotation.y += (targetRotY - c.rotation.y) * 0.08;
      });
      // ease camera to target
      camera.position.y += (stateRef.current.targetCamY - camera.position.y) * 0.08;
      camera.position.x += (stateRef.current.targetCamX - camera.position.x) * 0.08;
      camera.lookAt(stateRef.current.targetCamX, stateRef.current.targetCamY, 0);
      renderer.render(scene, camera);
      stateRef.current.raf = requestAnimationFrame(animate);
    };
    animate();

    // resize
    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    // click handling
    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(stateRef.current.cards, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.noteId as string;
        if (id) onSelectRef.current(id);
      }
    };
    const onMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(stateRef.current.cards, false);
      renderer.domElement.style.cursor = hits.length > 0 ? "pointer" : "default";
      stateRef.current.cards.forEach((c) => {
        c.userData.targetRotY = 0;
      });
      if (hits.length > 0) {
        (hits[0].object as THREE.Mesh).userData.targetRotY = 0.3;
      }
    };
    renderer.domElement.addEventListener("click", onClick);
    renderer.domElement.addEventListener("mousemove", onMove);

    return () => {
      if (stateRef.current.raf) cancelAnimationFrame(stateRef.current.raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("mousemove", onMove);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  // sync cards with notes
  useEffect(() => {
    const s = stateRef.current;
    if (!s.scene) return;
    // remove old
    s.cards.forEach((c) => {
      s.scene!.remove(c);
      (c.geometry as THREE.BufferGeometry).dispose();
      (c.material as THREE.Material).dispose();
    });
    s.cards = [];

    const sorted = [...notes].sort((a, b) => a.order - b.order);
    sorted.forEach((n, i) => {
      const color = NOTE_COLORS.find((c) => c.id === n.color)?.hex ?? "#64748b";
      const geo = new THREE.BoxGeometry(1.6, 1, 0.08);
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness: 0.35,
        metalness: 0.25,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.12,
      });
      const card = new THREE.Mesh(geo, mat);
      const y = -i * 1.4;
      card.position.set(0, y, 0);
      card.userData.baseY = y;
      card.userData.phase = i * 0.7;
      card.userData.noteId = n.id;
      s.scene!.add(card);
      s.cards.push(card);
    });
  }, [notes]);

  // camera animate to active
  useEffect(() => {
    const s = stateRef.current;
    const idx = [...notesRef.current]
      .sort((a, b) => a.order - b.order)
      .findIndex((n) => n.id === activeId);
    if (idx >= 0) {
      s.targetCamY = -idx * 1.4;
      s.targetCamX = 0;
    }
    // highlight emissive
    s.cards.forEach((c) => {
      const mat = c.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = c.userData.noteId === activeId ? 0.55 : 0.12;
    });
  }, [activeId, notes]);

  return <div ref={mountRef} className="absolute inset-0 pointer-events-auto" />;
}
