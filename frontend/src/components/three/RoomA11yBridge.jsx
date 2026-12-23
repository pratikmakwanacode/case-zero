/**
 * Visually hidden ARIA live region announcing key 3D room state transitions
 * to screen readers without cluttering the visual canvas.
 */
export default function RoomA11yBridge({ announcement = '' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
    >
      {announcement}
    </div>
  );
}
