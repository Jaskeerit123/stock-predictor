function ReasoningModal({ reasoning, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <h3>Why this prediction?</h3>
        <p>{reasoning}</p>
      </div>
    </div>
  );
}

export default ReasoningModal;
