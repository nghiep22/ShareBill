import { appName, planePath } from './brand';

export function AppWordmark() {
  return <>
    <span className="brand-icon">
      <svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true">
        <path d={planePath} transform="rotate(-32 12 12)" />
      </svg>
    </span>
    <strong>{appName}</strong>
  </>;
}
