import { useState, useEffect, useCallback } from 'react';

let _toasts = [];
let _setToasts = null;

export function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  _setToasts = setToasts;

  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast${t.type === 'error' ? ' error' : ''}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
}

export function toast(message, type = 'success') {
  if (!_setToasts) return;
  const id = Date.now();
  _setToasts(prev => [...prev, { id, message, type }]);
  setTimeout(() => {
    _setToasts(prev => prev.filter(t => t.id !== id));
  }, 3500);
}
