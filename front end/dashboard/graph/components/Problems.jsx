import { TriangleExclamationPoint } from 'lucide-react';

/* Validation errors, in the look of the shared inputs. */
export default function Problems({ errors }) {
  if (!errors.length) return null;
  return (
    <div className="arr-errors" role="alert">
      <TriangleExclamationPoint aria-hidden="true" />
      <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
    </div>
  );
}
