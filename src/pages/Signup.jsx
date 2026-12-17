import React, { useState, useRef, useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { MIN_BIRTHDATE, maxBirthdate, validateBirthdate, formatBirthdate } from '../utils/birthday.js';
import ContactField, { emptyContactField, validateContactField } from '../components/ContactField.jsx';

const STEPS = [
  { key: 'contact', label: 'Phone or Email' },
  { key: 'name', label: 'Your Name' },
  { key: 'birthday', label: 'Birthday' },
  { key: 'password', label: 'Password' },
];

function validateStep(stepKey, formData, contactField) {
  if (stepKey === 'contact') {
    return validateContactField(contactField).error || '';
  }

  if (stepKey === 'name') {
    if (!formData.name.trim()) return 'Enter your full name.';
    if (formData.name.trim().length < 2) return 'Name must be at least 2 characters.';
    return '';
  }

  if (stepKey === 'birthday') {
    return validateBirthdate(formData.birthdate).error || '';
  }

  if (stepKey === 'password') {
    if (!formData.password) return 'Enter a password.';
    if (formData.password.length < 6) return 'Password must be at least 6 characters.';
    if (formData.password !== formData.confirmPassword) return 'Passwords do not match.';
    return '';
  }

  return '';
}

export default function Signup() {
  const { isAuthenticated, signup } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [stepIndex, setStepIndex] = useState(0);
  const [contactField, setContactField] = useState(emptyContactField);
  const [formData, setFormData] = useState({
    name: '',
    birthdate: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const activeInputRef = useRef(null);

  const currentStep = STEPS[stepIndex];
  const isLastStep = stepIndex === STEPS.length - 1;

  // Focus the relevant input whenever the step changes
  useEffect(() => {
    activeInputRef.current?.focus();
  }, [stepIndex]);

  // Signed-in users can still open this page to add a SECOND account (account switcher)
  const addMode = !!location.state?.addAccount;
  if (isAuthenticated && !addMode) {
    return <Navigate to="/chat" replace />;
  }

  const handleFieldChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const goToNextStep = () => {
    const stepError = validateStep(currentStep.key, formData, contactField);
    if (stepError) {
      setError(stepError);
      return;
    }
    setError('');
    setStepIndex((prev) => Math.min(prev + 1, STEPS.length - 1));
  };

  const goToPreviousStep = () => {
    setError('');
    setStepIndex((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isLastStep) {
      goToNextStep();
      return;
    }

    // Re-check every step so a bad phone number can never slip through
    const contactResult = validateContactField(contactField);
    if (!contactResult.ok) {
      setStepIndex(0);
      setError(contactResult.error);
      return;
    }
    const stepError = validateStep('password', formData, contactField);
    if (stepError) {
      setError(stepError);
      return;
    }

    const result = await signup({
      contact: contactResult.value,
      name: formData.name,
      password: formData.password,
      birthdate: formData.birthdate,
    });

    if (!result.success) {
      setError(result.error);
      return;
    }

    setError('');
    navigate('/chat', { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-600 to-slackpurple-500 px-4 py-10 dark:from-gray-950 dark:to-gray-900">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-500 text-2xl" aria-hidden="true">
            💬
          </span>
          <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-gray-50">
            WhatsAppSlack Lite
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {addMode ? 'Create another account on this device.' : 'Create your account to get started.'}
          </p>
        </div>

        {/* Step progress indicator */}
        <ol className="mb-6 flex items-center justify-center gap-2" aria-label="Sign-up progress">
          {STEPS.map((step, index) => (
            <li key={step.key} className="flex items-center gap-2">
              <span
                aria-current={index === stepIndex ? 'step' : undefined}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                  index < stepIndex
                    ? 'bg-brand-500 text-white'
                    : index === stepIndex
                    ? 'bg-brand-100 text-brand-700 ring-2 ring-brand-500 dark:bg-gray-800 dark:text-brand-400'
                    : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600'
                }`}
              >
                {index < stepIndex ? '✓' : index + 1}
              </span>
              {index < STEPS.length - 1 && (
                <span
                  className={`h-0.5 w-6 rounded-full ${
                    index < stepIndex ? 'bg-brand-500' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                  aria-hidden="true"
                />
              )}
            </li>
          ))}
        </ol>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {currentStep.key === 'contact' && (
            <div>
              <ContactField
                field={contactField}
                onChange={(next) => { setContactField(next); if (error) setError(''); }}
                idPrefix="signup"
                label="Your phone number or email"
                inputRef={activeInputRef}
                error={error}
                describedBy={error ? 'login-error' : undefined}
              />
              <p className="mt-2 text-xs text-gray-400">We'll use this to identify your account.</p>
            </div>
          )}

          {currentStep.key === 'name' && (
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Your name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                ref={activeInputRef}
                value={formData.name}
                onChange={handleFieldChange('name')}
                placeholder="e.g. Priya Sharma"
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
              <p className="mt-1 text-xs text-gray-400">This is what teammates will see in chat.</p>
            </div>
          )}

          {currentStep.key === 'birthday' && (
            <div>
              <label htmlFor="birthdate" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Your date of birth <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <input
                id="birthdate"
                name="birthdate"
                type="date"
                autoComplete="bday"
                ref={activeInputRef}
                min={MIN_BIRTHDATE}
                max={maxBirthdate()}
                value={formData.birthdate}
                onChange={handleFieldChange('birthdate')}
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : 'birthdate-help'}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
              <p id="birthdate-help" className="mt-1.5 text-xs text-gray-400">
                🎂 Your contacts get a birthday reminder, with a cake next to your name in their chats.
                {formData.birthdate && validateBirthdate(formData.birthdate).ok && (
                  <span className="mt-1 block font-medium text-brand-600 dark:text-brand-400">{formatBirthdate(formData.birthdate)}</span>
                )}
              </p>
              {!formData.birthdate && (
                <button type="button" onClick={goToNextStep} className="mt-2 text-xs font-semibold text-gray-500 hover:text-gray-700 hover:underline dark:hover:text-gray-300">
                  Skip for now
                </button>
              )}
            </div>
          )}

          {currentStep.key === 'password' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  ref={activeInputRef}
                  value={formData.password}
                  onChange={handleFieldChange('password')}
                  placeholder="At least 6 characters"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleFieldChange('confirmPassword')}
                  placeholder="Re-enter your password"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                />
              </div>
            </div>
          )}

          {error && (
            <p id="login-error" role="alert" className="text-xs text-red-500">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={goToPreviousStep}
                className="w-1/3 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              className={`rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 ${
                stepIndex > 0 ? 'w-2/3' : 'w-full'
              }`}
            >
              {isLastStep ? 'Create account' : 'Next'}
            </button>
          </div>
        </form>

        <p className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Log in
          </Link>
        </p>

        <button
          type="button"
          onClick={toggleTheme}
          className="mx-auto mt-5 block text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
        >
          Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </button>
      </div>
    </main>
  );
}
