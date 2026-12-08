import { Lock, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function StaffLogin() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role) {
      navigate(`/staff/${user.role}`, { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(username.trim(), password);
      navigate(`/staff/${loggedUser.role}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5EFE5] px-4 py-12">
      <div className="w-full max-w-md bg-[#FFFCF6] border border-[#E4DED2] p-8">
        <div className="text-center mb-8">
          <p className="font-serif text-3xl text-[#174B38] tracking-tight">AGAM MUSTIKA</p>
          <p className="text-xs uppercase tracking-[0.18em] text-[#77766F] mt-1">
            Staff Management Portal
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 bg-[#F04438]/10 border border-[#F04438] text-[#F04438] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#77766F] mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FFFCF6] border border-[#E4DED2] text-sm text-[#252923] focus:outline-none focus:border-[#174B38]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#77766F] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#77766F] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-4 py-2.5 bg-[#FFFCF6] border border-[#E4DED2] text-sm text-[#252923] focus:outline-none focus:border-[#174B38]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#174B38] hover:bg-[#245B45] text-[#FFFCF6] text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
