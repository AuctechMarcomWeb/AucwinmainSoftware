/**
 * AutoLogin.jsx  —  /auto-login?token=XXX&workspace=YYY
 *
 * Multi-SaaS Flow (Works with any domain):
 *   Step 1 — app.example.com/auto-login?token=X&workspace=W
 *             → Redirect to W.example.com/auto-login?token=X&workspace=W
 *
 *   Step 2 — W.example.com/auto-login?token=X&workspace=W
 *             → Save token to localStorage (now on correct subdomain)
 *             → Navigate to / (same domain)
 *             → AuthProvider picks up token and loads profile
 *
 * Supports:
 *   - localhost:5173 → workspace.localhost:5173
 *   - app.aucwin.com → workspace.aucwin.com
 *   - Any custom domain
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { setToken, setWorkspace, getWorkspace } from '@/lib/http';
import { useAuth } from '@/lib/auth';
import { Loader2, AlertCircle } from 'lucide-react';

/**
 * Extract base domain from current hostname
 * Examples:
 *   localhost:5173 → localhost
 *   testing.localhost:5173 → localhost
 *   app.aucwin.com → aucwin.com
 *   workspace.aucwin.com → aucwin.com
 */
function getBaseDomain() {
  const host = window.location.hostname;
  
  // Special case: localhost
  if (host === 'localhost' || host.endsWith('.localhost')) {
    return 'localhost';
  }
  
  // For other domains, get the last 2 parts (e.g., aucwin.com from app.aucwin.com)
  const parts = host.split('.');
  if (parts.length >= 2) {
    return parts.slice(-2).join('.');
  }
  
  return host;
}

/**
 * Build target URL with workspace subdomain
 */
function buildWorkspaceUrl(workspace, path = '/') {
  const protocol = window.location.protocol; // http: or https:
  const port = window.location.port;
  const baseDomain = getBaseDomain();
  
  const targetHost = baseDomain === 'localhost' 
    ? `${workspace}.localhost`
    : `${workspace}.${baseDomain}`;
  
  const targetUrl = `${protocol}//${targetHost}${port ? ':' + port : ''}${path}`;
  
  return targetUrl;
}

/**
 * Check if we're already on the workspace subdomain
 */
function isOnWorkspaceSubdomain(workspace) {
  const host = window.location.hostname;
  const baseDomain = getBaseDomain();
  
  if (baseDomain === 'localhost') {
    return host === `${workspace}.localhost`;
  }
  
  return host === `${workspace}.${baseDomain}`;
}

export default function AutoLogin() {
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('processing');
  const ran = useRef(false);
  const navigate = useNavigate();
  const { profile, loading } = useAuth();

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const token     = searchParams.get('token');
    const workspace = searchParams.get('workspace');

    console.log('🔐 AutoLogin started:', { 
      token: token?.substring(0, 20) + '...', 
      workspace,
      currentUrl: window.location.href,
      currentHost: window.location.hostname,
      baseDomain: getBaseDomain()
    });

    if (!token) {
      setError('No login token provided. Please try again from the admin panel.');
      return;
    }

    if (!workspace) {
      setError('No workspace provided. Please try again from the admin panel.');
      return;
    }

    // Check if we're on the correct subdomain
    const alreadyOnCorrectSubdomain = isOnWorkspaceSubdomain(workspace);

    console.log('🌐 Subdomain check:', { 
      workspace,
      currentHost: window.location.hostname,
      baseDomain: getBaseDomain(),
      alreadyOnCorrectSubdomain
    });

    if (!alreadyOnCorrectSubdomain) {
      // Need to redirect to workspace subdomain WITH the token in URL
      console.log('🔄 Redirecting to workspace subdomain...');
      setStatus('redirecting');
      
      const targetUrl = buildWorkspaceUrl(
        workspace, 
        `/auto-login?token=${encodeURIComponent(token)}&workspace=${encodeURIComponent(workspace)}`
      );
      
      console.log('🔗 Target URL:', targetUrl);
      
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 100);
      return;
    }

    // We're on the correct subdomain - save token and workspace
    console.log('✅ On correct subdomain, saving credentials...');
    console.log('💾 Saving workspace:', workspace);
    setWorkspace(workspace);
    
    console.log('💾 Saving token...');
    setToken(token);
    
    console.log('✅ Credentials saved to localStorage (on correct subdomain)');
    console.log('🔄 Navigating to dashboard...');
    
    setStatus('waiting');

  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Monitor profile loading
  useEffect(() => {
    if (status === 'waiting' && !loading) {
      if (profile) {
        console.log('✅ Profile loaded! User:', profile.email, profile.role);
        console.log('🎯 Redirecting to dashboard...');
        setTimeout(() => {
          navigate('/', { replace: true });
        }, 100);
      } else {
        console.error('❌ Profile not loaded after AuthProvider finished');
        console.log('🔍 Debug: Checking localStorage...');
        console.log('  - Token in localStorage:', localStorage.getItem('aucwin.token') ? 'YES' : 'NO');
        console.log('  - Workspace in localStorage:', localStorage.getItem('aucwin.workspace'));
        setError('Authentication failed. Token may not have been saved properly. Please try again.');
      }
    }
  }, [profile, loading, status, navigate]);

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

  const statusText = {
    processing: 'Processing login...',
    redirecting: 'Redirecting to workspace...',
    waiting: 'Authenticating...',
  }[status] || 'Opening CRM…';

  return (
    <div className="flex min-h-screen items-center justify-center bg-mist">
      <div className="flex flex-col items-center gap-4">
        <Loader2 size={36} className="animate-spin text-teal-600" />
        <p className="text-sm font-medium text-slate-500">{statusText}</p>
        <p className="text-xs text-slate-400">Please wait...</p>
      </div>
    </div>
  );
}
