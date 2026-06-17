// Dev tools — accessible from browser console on localhost
// Usage: window.fitflowDev.resetAll()  or  window.fitflowDev.listAccounts()

if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
  window.fitflowDev = {
    // List all registered accounts
    listAccounts: () => {
      const accounts = JSON.parse(localStorage.getItem('ff_accounts') || '{}');
      console.table(Object.entries(accounts).map(([email, data]) => ({ email, name: data.name, emailVerified: data.emailVerified })));
      return accounts;
    },

    // Force-verify an email (unlocks account without OTP)
    verifyEmail: (email) => {
      const accounts = JSON.parse(localStorage.getItem('ff_accounts') || '{}');
      const key = email.toLowerCase();
      if (!accounts[key]) { console.error('Account not found:', email); return; }
      accounts[key].emailVerified = true;
      localStorage.setItem('ff_accounts', JSON.stringify(accounts));
      console.log('✅ Email verified for:', email);
    },

    // Reset password for any account (sets it to "password123")
    resetPassword: async (email, newPassword = 'password123') => {
      const accounts = JSON.parse(localStorage.getItem('ff_accounts') || '{}');
      const key = email.toLowerCase();
      if (!accounts[key]) { console.error('Account not found:', email); return; }
      const encoder = new TextEncoder();
      const data = encoder.encode(email + newPassword);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2,'0')).join('');
      accounts[key].hash = hash;
      accounts[key].emailVerified = true;
      localStorage.setItem('ff_accounts', JSON.stringify(accounts));
      console.log(`✅ Password for ${email} reset to: "${newPassword}"`);
    },

    // Nuke all accounts and app data — fresh start
    resetAll: () => {
      const keys = Object.keys(localStorage).filter(k => k.startsWith('ff_'));
      keys.forEach(k => localStorage.removeItem(k));
      console.log(`🗑 Cleared ${keys.length} FitFlow keys. Refresh the page.`);
    },

    // Create a verified account directly (no OTP needed)
    createAccount: async (name, email, password) => {
      const accounts = JSON.parse(localStorage.getItem('ff_accounts') || '{}');
      const key = email.toLowerCase();
      if (accounts[key]) { console.warn('Account already exists for:', email); return; }
      const encoder = new TextEncoder();
      const data = encoder.encode(email + password);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2,'0')).join('');
      accounts[key] = { name, hash, emailVerified: true };
      localStorage.setItem('ff_accounts', JSON.stringify(accounts));
      console.log(`✅ Account created: ${email} / ${password}`);
    },

    help: () => {
      console.log(`
🛠 FitFlow Dev Tools
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
fitflowDev.listAccounts()              — show all accounts
fitflowDev.verifyEmail('you@x.com')   — force-verify email
fitflowDev.resetPassword('you@x.com') — reset to "password123"
fitflowDev.createAccount('Name', 'you@x.com', 'pass') — bypass OTP
fitflowDev.resetAll()                  — wipe everything, fresh start
      `);
    }
  };

  console.log('%c🛠 FitFlow Dev Tools ready. Type fitflowDev.help() to see commands.', 'color:#d4ff3f;font-weight:bold;font-size:13px');
}
