/**
 * AutoLogin.jsx  —  /auto-login?token=XXX&workspace=YYY
 *
 * Flow:
 *   Step 1 — localhost:5173/auto-login?token=X&workspace=W
 *             → token+workspace ko localStorage mein save karo
 *             → aucwin-crm.localhost:5173/ pe redirect karo (plain /, no /auto-login)
 *
 *   Step 2 — aucwin-crm.localhost:5173/
 *             → AuthProvider localStorage se token padhta hai
 *             → getWorkspace() URL se "aucwin-crm" extract karta hai
 *             → loadProfile() → /api/auth/me → workspace middleware sahi DB use karta hai
 *             → User logged in ✅
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { setToken, setWorkspace } from '@/lib/http';
import { Loader2, AlertCircle } from 'lucide-react';

export default function AutoLogin() {
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const token     = searchParams.get('token');
    const workspace = searchParams.get('workspace');

    if (!token) {
      setError('No login token provided. Please try again from the admin panel.');
      return;
    }

    // Always save to localStorage first
    if (workspace) setWorkspace(workspace);
    setToken(token);

    const currentHost = window.location.hostname;
    const currentPort = window.location.port;

    if (workspace) {
      const alreadyOnSubdomain = currentHost === `${workspace}.localhost`;

      if (!alreadyOnSubdomain) {
        // Redirect to subdomain root — AuthProvider will pick up token from localStorage
        window.location.href =
          `${window.location.protocol}//${workspace}.localhost${currentPort ? ':' + currentPort : ''}/`;
        return;
      }
    }

    // Already on correct subdomain — just go to root
    window.location.href = '/';

  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mist p-6">
        <div className="flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-red-100 bg-white p-8 text-center shadow-lift">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
            <AlertCircle size={28} className="text-red-500" />
          </div>
          <h2 className="text-lg font-bold text-slate-800">Login Failed</h2>
          <p className="text-sm text-slate-500">{error}</p>
          <a href="/login" className="mt-2 text-sm font-semibold text-teal-700 hover:underline">
            Go to Login page
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-mist">
      <div className="flex flex-col items-center gap-4">
        <Loader2 size={36} className="animate-spin text-teal-600" />
        <p className="text-sm font-medium text-slate-500">Opening CRM…</p>
      </div>
    </div>
  );
}
