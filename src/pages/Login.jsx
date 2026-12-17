import React, { useState, useRef, useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import ContactField, { emptyContactField, validateContactField } from '../components/ContactField.jsx';


const inputClass =
  'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100';

export default function Login() {
  const { isAuthenticated, login, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [field, setField] = useState(emptyContactField);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const contactRef = useRef(null);

  useEffect(() => {
    contactRef.current?.focus();
  }, []);

  // Signed-in users can still open this page to add a SECOND account (account switcher)
  const addMode = !!location.state?.addAccount;
  if (isAuthenticated && !addMode) {
    const redirectTo = location.state?.from?.pathname || '/chat';
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const checked = validateContactField(field);
    if (!checked.ok) return setError(checked.error);
    if (!password) return setError('Enter your password.');

    setSubmitting(true);
    const result = await login({ contact: checked.value, password });
    setSubmitting(false);

    if (!result.success) return setError(result.error);
    navigate(addMode ? '/chat' : location.state?.from?.pathname || '/chat', { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-600 to-slackpurple-500 px-4 py-10 dark:from-gray-950 dark:to-gray-900">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-2xl" aria-hidden="true">
            💬
          </span>
          <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">{addMode ? 'Add account' : 'Welcome back'}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {addMode ? `You're signed in as ${user?.name}. Log in to another account to switch between them.` : 'Log in to continue to WhatsAppSlack Lite.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <ContactField
            field={field}
            onChange={(next) => { setField(next); if (error) setError(''); }}
            idPrefix="login"
            label="Phone number or email"
            inputRef={contactRef}
            error={error && !error.toLowerCase().includes('password') ? error : ''}
            describedBy={error ? 'login-error' : undefined}
          />

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
                placeholder="Enter your password"
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                className={`${inputClass} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {error && (
            <p id="login-error" role="alert" className="text-xs text-red-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-60"
          >
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">
          New here?{' '}
          <Link to="/signup" state={location.state} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Create an account
          </Link>
        </p>

        <button
          type="button"
          onClick={toggleTheme}
          className="mx-auto mt-4 block text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </button>
      </div>
    </main>
  );
}
