// ============================================
// ARQUIVO: auth.js - Sistema de Autenticacao
// Integrado com API FastAPI
// ============================================

class SessionManager {
  constructor() {
    this.tokenKey = 'trif_auth_token';
    this.userKey = 'trif_auth_user';
    this.init();
  }

  init() {
    const session = this.getSession();
    if (session && this.isExpired()) {
      this.clearSession();
    }
  }

  createSession(token, userData) {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.userKey, JSON.stringify(userData));
  }

  getSession() {
    const token = localStorage.getItem(this.tokenKey);
    const user = localStorage.getItem(this.userKey);
    if (token && user) {
      return { token: token, user: JSON.parse(user) };
    }
    return null;
  }

  isExpired() {
    const token = localStorage.getItem(this.tokenKey);
    if (!token) return true;

    try {
      const parts = token.split('.');
      if (parts.length !== 3) return true;

      // Fix Base64URL to standard Base64
      let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');

      // Add padding if needed
      while (base64.length % 4) {
        base64 += '=';
      }

      const payload = JSON.parse(atob(base64));
      return Date.now() / 1000 > payload.exp;
    } catch (e) {
      console.error('Token parse error:', e);
      return true;
    }
  }

  clearSession() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
  }

  isAuthenticated() {
    return this.getSession() && !this.isExpired();
  }

  requireAuth(allowedRoles = []) {
    if (!this.isAuthenticated()) {
      window.location.href = '/login.html';
      return false;
    }

    const session = this.getSession();

    if (allowedRoles.length > 0 && !allowedRoles.includes(session.user.role)) {
      alert('Acesso negado: permissao insuficiente');
      this.logout();
      return false;
    }

    return true;
  }

  logout() {
    this.clearSession();
    window.location.href = '/login.html';
  }
}

class AuthService {
  constructor() {
    this.sessionManager = new SessionManager();
  }

  async login(username, password) {
    if (!username || !password) {
      throw new Error('Usuario e senha sao obrigatorios');
    }

    const response = await apiPost('/auth/login', {
      username: username,
      password: password,
    });

    if (response.success) {
      this.sessionManager.createSession(response.token, response.user);

      return {
        success: true,
        session: response.user,
        redirectTo: this.getRedirectUrl(response.user.role),
      };
    }

    throw new Error('Erro ao realizar login');
  }

  getRedirectUrl(role) {
    if (role === 'admin') return '/admin.html';
    if (role === 'staff') return '/staff.html';
    if (role === 'jurado') return '/jurado.html';
    return '/login.html';
  }

  logout() {
    this.sessionManager.logout();
  }

  getSession() {
    const session = this.sessionManager.getSession();
    if (session) {
      return {
        username: session.user.username,
        role: session.user.role,
        name: session.user.name,
        juradoId: session.user.juradoId,
      };
    }
    return null;
  }

  requireAuth(allowedRoles) {
    return this.sessionManager.requireAuth(allowedRoles);
  }
}

window.authService = new AuthService();
window.sessionManager = window.authService.sessionManager;
