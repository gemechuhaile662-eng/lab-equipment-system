import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/api/auth/forgot-password', { email });
      setMessage('✅ Reset link sent! Please check your email inbox.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send email');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9' }}>
      <div style={{ backgroundColor: '#fff', padding: '40px', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', width: '100%', maxWidth: '400px' }}>
        <h2 style={{ marginTop: 0, color: '#0f172a', textAlign: 'center' }}>Forgot Password</h2>
        <p style={{ color: '#64748b', textAlign: 'center', marginBottom: '20px', fontSize: '14px' }}>Enter your email to receive a reset link.</p>
        
        {message && <div style={{ padding: '10px', backgroundColor: '#dcfce7', color: '#15803d', borderRadius: '8px', marginBottom: '15px', fontSize: '14px' }}>{message}</div>}
        {error && <div style={{ padding: '10px', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '15px', fontSize: '14px' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input 
            type="email" 
            placeholder="Enter your email" 
            required 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: '14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '15px', outline: 'none' }}
          />
          <button type="submit" style={{ padding: '14px', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer' }}>
            Send Reset Link
          </button>
        </form>
        
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <span onClick={() => navigate('/')} style={{ color: '#2563eb', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>
            ← Back to Login
          </span>
        </div>
      </div>
    </div>
  );
}