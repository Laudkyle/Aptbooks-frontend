import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck, Send, ShieldCheck } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Input } from '../../../shared/components/ui/Input.jsx';
import { Button } from '../../../shared/components/ui/Button.jsx';
import { useAuth } from '../../../shared/hooks/useAuth.js';
import { ROUTES } from '../../../app/constants/routes.js';
import { normalizeError } from '../../../shared/api/errors.js';
import { useToast } from '../../../shared/components/ui/Toast.jsx';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();

  // After sign-in the route guards send the user to the organization picker,
  // which returns them to the page they originally asked for.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function submitCredentials({ requestNewCode = false } = {}) {
    setLoading(true);
    setError(null);
    try {
      const result = await login({
        email,
        password,
        ...(!requestNewCode && challengeId && otp ? { challengeId, otp } : {})
      });
      if (result?.twoFactorRequired) {
        setChallengeId(result.challengeId || '');
        setMaskedEmail(result.maskedEmail || email);
        setOtp('');
        toast.success(`Verification code sent to ${result.maskedEmail || email}.`);
        return;
      }
      toast.success('Signed in successfully.');
    } catch (e2) {
      const ne = normalizeError(e2);
      setError(ne);
      toast.error(ne.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Sign in" subtitle="Use your organization account">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submitCredentials();
        }}
      >
        <Input label="Email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setChallengeId(''); setOtp(''); }} required disabled={Boolean(challengeId)} />
        <Input label="Password" type="password" value={password} onChange={(e) => { setPassword(e.target.value); setChallengeId(''); setOtp(''); }} required disabled={Boolean(challengeId)} />

        {challengeId ? (
          <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex items-start gap-3">
              <MailCheck className="mt-0.5 h-5 w-5 text-emerald-700" />
              <div>
                <div className="text-sm font-semibold text-emerald-950">Check your email</div>
                <div className="mt-1 text-xs leading-5 text-emerald-800">Enter the 6-digit verification code sent to {maskedEmail || email}. The code expires after 10 minutes.</div>
              </div>
            </div>
            <Input label="Email verification code" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" required />
            <button type="button" className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline" onClick={() => submitCredentials({ requestNewCode: true })} disabled={loading}>
              <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Send a new code
            </button>
          </div>
        ) : null}

        {error ? <div className="text-sm text-red-600">{error.message}</div> : null}

        <Button leftIcon={ShieldCheck} className="w-full" type="submit" disabled={loading || (challengeId && otp.length !== 6)}>
          {loading ? 'Please wait…' : challengeId ? 'Verify and sign in' : 'Sign in'}
        </Button>

        <div className="flex items-center justify-between text-sm">
          <Link className="text-brand-primary hover:underline" to={ROUTES.forgotPassword}>Forgot password?</Link>
          <Link className="text-brand-primary hover:underline" to={ROUTES.register}>Create organization</Link>
        </div>
      </form>
    </AuthLayout>
  );
}
