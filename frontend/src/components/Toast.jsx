import { useStore } from '../store';
import Icon from './Icon';

export default function Toast() {
  const { toast } = useStore();
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {toast && <div className="toast"><Icon name="check" />{toast}</div>}
    </div>
  );
}
