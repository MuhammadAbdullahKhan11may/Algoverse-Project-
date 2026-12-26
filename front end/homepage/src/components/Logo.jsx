import { CodeXml } from 'lucide-react';

export default function Logo({ className = '' }) {
  return (
    <span className={`logo ${className}`}>
      <CodeXml className="logo__icon" aria-hidden="true" strokeWidth={2.4} />
      <span className="logo__text">
        Algo<span className="logo__accent">Verse</span>
      </span>
    </span>
  );
}
