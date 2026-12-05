const SIGNUP_LABELS = ['Details', 'Verify OTP', 'Password'];
const RESET_LABELS = ['Email', 'Verify OTP', 'Password'];

export default function ForgotProgressBar({ step, variant = 'reset' }) {
  const stepNumber =
    step === 'reset' || step === 'password' ? 3 : step === 'otp' ? 2 : 1;
  const labels = variant === 'signup' ? SIGNUP_LABELS : RESET_LABELS;

  return (
    <div
      className="fp-progress-wrap"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={3}
      aria-valuenow={stepNumber}
      aria-label={`${variant === 'signup' ? 'Account creation' : 'Password reset'} step ${stepNumber} of 3`}
    >
      <div className="fp-progress-meta">
        <span>Step {stepNumber} of 3</span>
        <strong>{labels[stepNumber - 1]}</strong>
      </div>
      <div className="fp-progress-segments">
        {[1, 2, 3].map((idx) => (
          <span
            key={idx}
            className={`fp-progress-piece${
              stepNumber > idx ? ' done' : stepNumber === idx ? ' active' : ''
            }`}
          />
        ))}
      </div>
    </div>
  );
}
