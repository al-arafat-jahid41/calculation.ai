import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LockKeyhole, Mail, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try { await login(email, password); navigate('/dashboard'); }
    catch (e) { setError(e.response?.data?.message || 'Unable to connect to the server'); }
    finally { setLoading(false); }
  };

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-brand"><div className="brand-mark light">N</div><div><strong>Noborsho</strong><span>Financial Management</span></div></div>
        <div className="visual-copy">
          <span className="eyebrow">ADMIN PORTAL</span>
          <h1>Manage finances with clarity.</h1>
          <p>Monthly contributions and fine records, organized in one secure workspace.</p>
        </div>
        <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
      </section>
      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <div className="secure-icon"><ShieldCheck size={24} /></div>
          <h2>Welcome back</h2>
          <p>Sign in to manage your organization.</p>
          {error && <div className="form-error">{error}</div>}
          <label>Email address
            <div className="input-wrap"><Mail size={18} /><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          </label>
          <label>Password
            <div className="input-wrap"><LockKeyhole size={18} /><input type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /><button type="button" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
          </label>
          <div className="login-options"><label><input type="checkbox" /> Remember me</label><button type="button">Forgot password?</button></div>
          <button className="primary-button full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'} <span>→</span></button>
        </form>
      </section>
    </main>
  );
}
