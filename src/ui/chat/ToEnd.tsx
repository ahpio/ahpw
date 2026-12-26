import { Button } from '../control/Button.js';
import { EMOJIcon } from '../../resources/emojis.js';
import './ToEnd.css';

// ahpw component: the button that takes a chat back to its last message, at the
// end of the turns and over them. It holds no room of its own, so the turns and
// the composer sit as they would without it.
export interface ToEndProps {
  // What it does, as its tooltip and its accessible name.
  label: string;
  onClick: () => void;
}

export function ToEnd({ label, onClick }: ToEndProps) {
  return (
    <div className="oo-to-end">
      <Button variant="tool" shape="round" size="md" ariaLabel={label} title={label} onClick={onClick}>
        {EMOJIcon.toEnd}
      </Button>
    </div>
  );
}
