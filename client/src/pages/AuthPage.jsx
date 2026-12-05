import { useEffect, useState } from 'react';
import { versionAssetUrl } from '../data/products.js';
import ForgotProgressBar from '../components/common/ForgotProgressBar.jsx';
import {
  forgotPasswordApi,
  googleLoginApi,
  loginApi,
  registerApi,
  resetPasswordApi,
  sendSignupOtpApi,
  verifyOtpApi,
  verifySignupOtpApi,
} from '../services/api.js';

function loadGoogleScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-google-gsi="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleGsi = 'true';
    script.onload = () => resolve(Boolean(window.google?.accounts));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export default function AuthPage({
  initialMode = 'login',
  authConfig,
  onBack,
  onAuthSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [isFlipping, setIsFlipping] = useState(false);
  const [displayMode, setDisplayMode] = useState(initialMode);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Create account (3-step OTP flow: details -> otp -> password)
  const [signupStep, setSignupStep] = useState('details'); // 'details' | 'otp' | 'password'
  const [signupOtp, setSignupOtp] = useState('');

  // Forgot password (3-step OTP flow: email -> otp -> reset)
  const [forgotStep, setForgotStep] = useState(''); // '' | 'email' | 'otp' | 'reset'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Switch mode with 3D flip: fade out → swap content → fade in
  const handleModeChange = (newMode) => {
    if (newMode === mode && !forgotStep) return;
    if (isFlipping) return;
    setIsFlipping(true);
    setTimeout(() => {
      setMode(newMode);
      setDisplayMode(newMode);
      setForgotStep('');
      setSignupStep('details');
      setSignupOtp('');
      setPassword('');
      setErrorMsg('');
    }, 280);
    setTimeout(() => {
      setIsFlipping(false);
    }, 560);
  };

  useEffect(() => {
    const m = initialMode === 'register' ? 'register' : 'login';
    setMode(m);
    setDisplayMode(m);
    setSignupStep('details');
    setSignupOtp('');
    setPassword('');
    setErrorMsg('');
  }, [initialMode]);

  useEffect(() => {
    if (authConfig?.googleEnabled && authConfig?.googleClientId) {
      loadGoogleScript();
    }
  }, [authConfig]);

  const handleGoogleButtonClick = async () => {
    setErrorMsg('');
    if (authConfig?.googleEnabled && authConfig?.googleClientId) {
      const loaded = await loadGoogleScript();
      if (loaded && window.google?.accounts?.oauth2) {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: authConfig.googleClientId,
          scope: 'openid email profile',
          callback: async (tokenResponse) => {
            if (!tokenResponse?.access_token) {
              setErrorMsg('Google authorization was cancelled.');
              return;
            }
            setSubmitting(true);
            try {
              const data = await googleLoginApi({ accessToken: tokenResponse.access_token });
              onAuthSuccess(data.user, data.message);
            } catch (err) {
              setErrorMsg(err.message || 'Google Sign-In failed.');
            } finally {
              setSubmitting(false);
            }
          },
        });
        client.requestAccessToken();
        return;
      }
    }

    setErrorMsg('Google Sign-In could not load. Please check your connection and try again.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const data = await loginApi({ email, password });
      setPassword('');
      onAuthSuccess(data.user, data.message);
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendSignupOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await sendSignupOtpApi({ name, email });
      setSignupOtp('');
      setSignupStep('otp');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to send verification OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await verifySignupOtpApi({ email, otp: signupOtp });
      setSignupStep('password');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteSignup = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const data = await registerApi({ name, email, otp: signupOtp, password });
      setPassword('');
      setSignupOtp('');
      setSignupStep('details');
      onAuthSuccess(data.user, data.message);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await forgotPasswordApi({ email: forgotEmail, portal: 'user' });
      setForgotStep('otp');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtpStep = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await verifyOtpApi({ email: forgotEmail, otp: forgotOtp, portal: 'user' });
      setForgotStep('reset');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordStep = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await resetPasswordApi({
        email: forgotEmail,
        otp: forgotOtp,
        newPassword: forgotNewPassword,
        portal: 'user',
      });
      setEmail(forgotEmail);
      setForgotOtp('');
      setForgotNewPassword('');
      setForgotStep('');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-full-page" aria-label="VELOR Account Authentication">

      {/* Left — full-screen image */}
      <div className="auth-split-visual">
        <img
          src={versionAssetUrl('/assets/images/login_image2.png')}
          alt="VELOR Haute Parfumerie Signature Collection"
          className="auth-split-img"
        />
        <div className="auth-split-ltr-fade" aria-hidden="true" />
      </div>

      {/* Right — form panel */}
      <div className="auth-split-panel">
        <button type="button" className="auth-back-btn auth-back-corner" onClick={onBack}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>
          <span>Back to Boutique</span>
        </button>

        <div className="auth-panel-inner">

          {/* Brand mark centered above tabs */}
          <div className="auth-panel-top">
            <span className="auth-brand-mark" aria-label="VELOR">
              <svg width="26" height="22" viewBox="0 0 36 30" fill="none">
                <path d="M4 4L18 26L32 4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M11 4L18 16L25 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7"/>
              </svg>
              <span>VELOR</span>
            </span>
          </div>

          {/* Mode tabs — OUTSIDE the flip, they toggle instantly */}
          <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-mode-tab${mode === 'login' ? ' active' : ''}`}
              onClick={() => handleModeChange('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-mode-tab${mode === 'register' ? ' active' : ''}`}
              onClick={() => handleModeChange('register')}
            >
              Create Account
            </button>
          </div>

          {/* ── 3D Flip Card ── */}
          <div className="auth-flip-scene">
            <div className={`auth-flip-card${isFlipping ? ' is-flipping' : ''}`}>

              {/* Title */}
              <h1 className="auth-page-title">
                {forgotStep
                  ? 'Reset Password'
                  : displayMode === 'login'
                    ? 'Welcome Back'
                    : 'Create Account'}
              </h1>

              {errorMsg && (
                <div className="auth-error-banner" role="alert">{errorMsg}</div>
              )}

              {forgotStep && <ForgotProgressBar step={forgotStep} />}

              {forgotStep === 'email' ? (
                <form className="auth-form-stack" onSubmit={handleSendOtp}>
                  <p className="auth-forgot-note">
                    Enter your registered email address and we&apos;ll send a 6-digit verification OTP.
                  </p>
                  <div className="auth-field-group">
                    <label htmlFor="forgot-email-input">Email Address</label>
                    <input
                      id="forgot-email-input"
                      type="email"
                      placeholder="enter your email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-gold-luxury auth-submit-btn"
                    disabled={submitting}
                  >
                    {submitting ? 'Sending OTP...' : 'Next Step · Send OTP'}
                  </button>
                  <button
                    type="button"
                    className="auth-link-btn"
                    onClick={() => {
                      setForgotStep('');
                      setErrorMsg('');
                    }}
                  >
                    Back to Sign In
                  </button>
                </form>
              ) : forgotStep === 'otp' ? (
                <form className="auth-form-stack" onSubmit={handleVerifyOtpStep}>
                  <p className="auth-forgot-note">
                    Enter the 6-digit OTP sent to <strong>{forgotEmail}</strong>.
                  </p>
                  <div className="auth-field-group">
                    <label htmlFor="forgot-otp-input">6-Digit OTP</label>
                    <input
                      id="forgot-otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="123456"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-gold-luxury auth-submit-btn"
                    disabled={submitting}
                  >
                    {submitting ? 'Verifying OTP...' : 'Verify OTP'}
                  </button>
                  <div className="auth-forgot-actions">
                    <button
                      type="button"
                      className="auth-link-btn"
                      onClick={() => {
                        setErrorMsg('');
                        setForgotStep('email');
                      }}
                    >
                      Change Email
                    </button>
                    <button
                      type="button"
                      className="auth-link-btn"
                      onClick={() => {
                        setForgotStep('');
                        setErrorMsg('');
                      }}
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              ) : forgotStep === 'reset' ? (
                <form className="auth-form-stack" onSubmit={handleResetPasswordStep}>
                  <p className="auth-forgot-note">
                    OTP verified for <strong>{forgotEmail}</strong>. Set your new password below.
                  </p>
                  <div className="auth-field-group">
                    <label htmlFor="forgot-newpass-input">New Password</label>
                    <div className="auth-password-wrap">
                      <input
                        id="forgot-newpass-input"
                        type={showForgotPassword ? 'text' : 'password'}
                        placeholder="Minimum 6 characters"
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        className="auth-eye-btn"
                        onClick={() => setShowForgotPassword((prev) => !prev)}
                        aria-label={showForgotPassword ? 'Hide password' : 'Show password'}
                      >
                        {showForgotPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="btn-gold-luxury auth-submit-btn"
                    disabled={submitting}
                  >
                    {submitting ? 'Updating Password...' : 'Set New Password'}
                  </button>
                  <button
                    type="button"
                    className="auth-link-btn"
                    onClick={() => {
                      setForgotStep('');
                      setErrorMsg('');
                    }}
                  >
                    Back to Sign In
                  </button>
                </form>
              ) : displayMode === 'register' ? (
                <>
                  <ForgotProgressBar step={signupStep} variant="signup" />

                  {signupStep === 'details' ? (
                    <>
                      <form className="auth-form-stack" onSubmit={handleSendSignupOtp}>
                        <div className="auth-field-group">
                          <label htmlFor="auth-full-name">Full Name</label>
                          <input
                            id="auth-full-name"
                            type="text"
                            placeholder="Aarav Mehta"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            minLength={2}
                          />
                        </div>

                        <div className="auth-field-group">
                          <label htmlFor="auth-email-input">Email Address</label>
                          <input
                            id="auth-email-input"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          className="btn-gold-luxury auth-submit-btn"
                          disabled={submitting}
                        >
                          {submitting ? 'Sending OTP...' : 'Next Step · Send OTP'}
                        </button>
                      </form>

                      <div className="auth-divider">
                        <span>OR CONTINUE WITH</span>
                      </div>

                      <button
                        type="button"
                        className="auth-google-btn"
                        onClick={handleGoogleButtonClick}
                        disabled={submitting}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#EA4335"
                            d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
                          />
                          <path
                            fill="#34A853"
                            d="M3.3 7.6l3.2 2.3C7.4 7.8 9.5 6.3 12 6.3c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 8.2 2.2 4.9 4.4 3.3 7.6z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5C4.8 19.6 8.1 21.8 12 21.8z"
                          />
                          <path
                            fill="#4285F4"
                            d="M21.6 14.5c0-.5-.1-.9-.1-1.3H12v3.9h5.5c-.3 1.4-1.1 2.5-2.1 3.2l3 2.4c1.8-1.6 3.2-4.1 3.2-8.2z"
                          />
                        </svg>
                        <span>Continue with Google</span>
                      </button>
                    </>
                  ) : signupStep === 'otp' ? (
                    <form className="auth-form-stack" onSubmit={handleVerifySignupOtp}>
                      <p className="auth-forgot-note">
                        Enter the 6-digit verification OTP sent to <strong>{email}</strong>.
                      </p>
                      <div className="auth-field-group">
                        <label htmlFor="signup-otp-input">6-Digit OTP</label>
                        <input
                          id="signup-otp-input"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          value={signupOtp}
                          onChange={(e) => setSignupOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn-gold-luxury auth-submit-btn"
                        disabled={submitting}
                      >
                        {submitting ? 'Verifying OTP...' : 'Verify OTP'}
                      </button>
                      <div className="auth-forgot-actions">
                        <button
                          type="button"
                          className="auth-link-btn"
                          onClick={() => {
                            setErrorMsg('');
                            setSignupStep('details');
                          }}
                        >
                          Edit Details
                        </button>
                        <button
                          type="button"
                          className="auth-link-btn"
                          disabled={submitting}
                          onClick={handleSendSignupOtp}
                        >
                          Resend OTP
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form className="auth-form-stack" onSubmit={handleCompleteSignup}>
                      <p className="auth-forgot-note">
                        Email verified for <strong>{email}</strong>. Set your password to sign in.
                      </p>
                      <div className="auth-field-group">
                        <label htmlFor="auth-password-input">Set Password</label>
                        <div className="auth-password-wrap">
                          <input
                            id="auth-password-input"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Minimum 6 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                          />
                          <button
                            type="button"
                            className="auth-eye-btn"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? 'Hide' : 'Show'}
                          </button>
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="btn-gold-luxury auth-submit-btn"
                        disabled={submitting}
                      >
                        {submitting ? 'Creating Account...' : 'Set Password & Sign In'}
                      </button>
                      <button
                        type="button"
                        className="auth-link-btn"
                        onClick={() => {
                          setErrorMsg('');
                          setSignupStep('details');
                        }}
                      >
                        Edit Details
                      </button>
                    </form>
                  )}
                </>
              ) : (
              <>
              {/* Sign In Form */}
              <form className="auth-form-stack" onSubmit={handleSubmit}>
                <div className="auth-field-group">
                  <label htmlFor="auth-email-input">Email Address</label>
                  <input
                    id="auth-email-input"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="auth-field-group">
                  <div className="auth-label-row">
                    <label htmlFor="auth-password-input">Password</label>
                    <button
                      type="button"
                      className="auth-forgot-link"
                      onClick={() => {
                        setForgotEmail('');
                        setForgotOtp('');
                        setForgotNewPassword('');
                        setForgotStep('email');
                        setErrorMsg('');
                      }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="auth-password-wrap">
                    <input
                      id="auth-password-input"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-gold-luxury auth-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? 'Please wait...' : 'Sign In'}
                </button>
              </form>

              <div className="auth-divider">
                <span>OR CONTINUE WITH</span>
              </div>

              <button
                type="button"
                className="auth-google-btn"
                onClick={handleGoogleButtonClick}
                disabled={submitting}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M3.3 7.6l3.2 2.3C7.4 7.8 9.5 6.3 12 6.3c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 8.2 2.2 4.9 4.4 3.3 7.6z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5C4.8 19.6 8.1 21.8 12 21.8z"
                  />
                  <path
                    fill="#4285F4"
                    d="M21.6 14.5c0-.5-.1-.9-.1-1.3H12v3.9h5.5c-.3 1.4-1.1 2.5-2.1 3.2l3 2.4c1.8-1.6 3.2-4.1 3.2-8.2z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
              </>
              )}

            </div>{/* auth-flip-card */}
          </div>{/* auth-flip-scene */}

        </div>
      </div>
    </section>
  );
}
