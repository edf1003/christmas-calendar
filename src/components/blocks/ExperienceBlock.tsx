import { Component, Suspense, type ReactNode } from 'react';
import type { ExperienceName } from '../../content/types';
import { experiences, experienceTitles } from '../../experiences/registry';

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="experience-pending">Esto no ha cargado. Prueba a recargar.</div>
    ) : (
      this.props.children
    );
  }
}

export function ExperienceBlock({ name, day }: { name: ExperienceName; day: number }) {
  const Exp = experiences[name];
  if (!Exp) {
    return (
      <div className="block experience-pending">
        <span className="experience-pending-title">{experienceTitles[name]}</span>
        <span>Esta sorpresa todavía se está preparando.</span>
      </div>
    );
  }
  return (
    <div className="block block-experience">
      <Boundary>
        <Suspense fallback={<div className="experience-loading" aria-label="Cargando" />}>
          <Exp day={day} />
        </Suspense>
      </Boundary>
    </div>
  );
}
