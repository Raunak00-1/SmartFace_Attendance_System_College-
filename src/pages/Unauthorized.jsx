import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldX, ArrowLeft } from 'lucide-react';

export default function Unauthorized() {
  const navigate = useNavigate();

  return (
    <div className="empty-state" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="empty-state-icon" style={{ color: 'var(--color-error)' }}>
          <ShieldX size={56} />
        </div>
        <h2 className="empty-state-title" style={{ color: 'var(--color-error)' }}>Access Denied</h2>
        <p className="empty-state-desc">
          You don't have permission to view this page.<br />
          This area is restricted to administrators only.
        </p>
        <button className="btn btn--secondary" onClick={() => navigate('/')}>
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
