// app.js - Main Application: Router, Modal, Toast, Dashboard

// Ensure App is available globally immediately to avoid ReferenceError in HTML event handlers
window.App = {
  currentPage: 'home',
  session: null,

  pages: {
    home: { title: 'Home', icon: '🏠' },
    empresas: { title: 'Empresas', icon: '🏢', module: 'PageEmpresas' },
    contadores: { title: 'Contadores', icon: '👤', module: 'PageContadores' },
    'plano-contas': { title: 'Plano de Contas', icon: '📊', module: 'PagePlanoContas' },
    lancamentos: { title: 'Lançamentos', icon: '📒', module: 'PageLancamentos' },
    relatorios: { title: 'Relatórios', icon: '📈', module: 'PageRelatorios' },
    saldos: { title: 'Saldos Iniciais', icon: '💰', module: 'PageSaldos' },
    usuarios: { title: 'Controle de Acessos', icon: '👥', module: 'PageUsuarios' },
  },

  navigate(page) {
    if (page === 'usuarios' && (!this.session || this.session.role !== 'admin')) return;
    this.currentPage = page;
    // Update nav items
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
    // Update topbar title
    const info = this.pages[page];
    document.getElementById('topbar-title').textContent = (info?.icon || '') + ' ' + (info?.title || '');
    // Show/hide pages
    document.querySelectorAll('.page').forEach(el => el.classList.remove('active'));
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) {
      pageEl.classList.add('active');
      this.renderPage(page);
    }
  },

  renderPage(page) {
    const el = document.getElementById(`page-${page}`);
    if (!el) return;
    if (page === 'home') { renderHome(); return; }
    
    // Direct module map
    const MODULES = {
      empresas: typeof PageEmpresas !== 'undefined' ? PageEmpresas : null,
      contadores: typeof PageContadores !== 'undefined' ? PageContadores : null,
      'plano-contas': typeof PagePlanoContas !== 'undefined' ? PagePlanoContas : null,
      lancamentos: typeof PageLancamentos !== 'undefined' ? PageLancamentos : null,
      relatorios: typeof PageRelatorios !== 'undefined' ? PageRelatorios : null,
      saldos: typeof PageSaldos !== 'undefined' ? PageSaldos : null,
      usuarios: typeof PageUsuarios !== 'undefined' ? PageUsuarios : null
    };
    
    const mod = MODULES[page];
    if (mod && mod.render) {
      el.innerHTML = `<div class="card">${mod.render()}</div>`;
    } else {
      el.innerHTML = `<div style="padding:40px;text-align:center;color:#64748b;">Módulo ${page} em carregamento ou não disponível.</div>`;
    }
  },

  async login(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-senha').value.trim();
    
    try {
      const btn = e.target.querySelector('button');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Autenticando...';
      }
      
      const { data, error } = await window.supabaseClient.auth.signInWithPassword({ email, password });
      
      if (error) throw error;
      // startSession is handled by onAuthStateChange
    } catch (err) {
      alert('Erro no login: ' + (err.message || 'Verifique seus dados.'));
      const btn = e.target.querySelector('button');
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Entrar no Sistema';
      }
    }
  },

  async startSession(user) {
    if (!user) return;
    this.session = user;
    
    // UI Feedback
    document.getElementById('login-overlay').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';
    document.getElementById('logged-user-email').innerText = user.email;
    
    // Master check (Allan Ferrari)
    const isMaster = user.email === 'allan_ferrari@icloud.com';
    user.role = isMaster ? 'admin' : 'user';
    
    document.getElementById('logged-user-role').innerText = isMaster ? 'Administrador' : 'Contador';
    
    if (isMaster) {
      document.getElementById('menu-admin').style.display = 'block';
    } else {
      document.getElementById('menu-admin').style.display = 'none';
      if (this.currentPage === 'usuarios') this.currentPage = 'home';
    }
    
    // Carrega o "banco de dados" específico deste usuário
    await Store.initDb(user);
    this.navigate(this.currentPage || 'home');
  },

  async logout() {
    await window.supabaseClient.auth.signOut();
    window.location.reload();
  },

  async init() {
    // Escuta mudanças de autenticação (Login, Logout, Session Refresh)
    window.supabaseClient.auth.onAuthStateChange((event, session) => {
      console.log('Auth Event:', event);
      if (session && session.user) {
        this.startSession(session.user);
      } else {
        this.session = null;
        document.getElementById('login-overlay').style.display = 'flex';
        document.getElementById('app-container').style.display = 'none';
      }
    });

    // Check current session
    const { data: { session } } = await window.supabaseClient.auth.getSession();
    if (session && session.user) {
      this.startSession(session.user);
    }
  }
};

// ─── MODAL ────────────────────────────────────────────────────────────────
const Modal = {
  open(title, body, sizeClass) {
    const existing = document.getElementById('modal-overlay');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.className = 'modal-overlay';
    el.id = 'modal-overlay';
    el.innerHTML = `
      <div class="modal ${sizeClass||''}">
        <div class="modal-header">
          <div class="modal-title">${title}</div>
          <button class="btn-close" onclick="Modal.close()">×</button>
        </div>
        <div class="modal-body">${body}</div>
      </div>`;
    el.addEventListener('click', e => { if (e.target === el) Modal.close(); });
    document.body.appendChild(el);
  },
  close() {
    const el = document.getElementById('modal-overlay');
    if (el) el.remove();
  }
};
window.Modal = Modal; // Make it global

// ─── TOAST ────────────────────────────────────────────────────────────────
function toast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .4s'; setTimeout(() => el.remove(), 400); }, 2800);
}
window.toast = toast; // Make it global

// ─── HOME ───────────────────────────────────────────────────────────────
function renderHome() {
  document.getElementById('page-home').innerHTML = `
  <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;text-align:center;animation:fadeIn 0.6s ease-out;">
    <div style="width:100%;max-width:300px;margin-bottom:24px;">
      <img src="logo.png" alt="Extratus Logo" style="width:100%;height:auto;object-fit:contain;background:white;padding:16px;border-radius:12px;box-shadow:0 10px 25px -5px rgba(0,0,0,0.05);">
    </div>
    <h1 style="font-size:36px;font-weight:900;color:#0f172a;margin-bottom:12px;letter-spacing:-1px;">
      EXTRATUS
    </h1>
    <h2 style="font-size:20px;font-weight:500;color:#64748b;margin-bottom:32px;">
      Contabilidade Consultiva Avançada
    </h2>
    <p style="max-width:500px;color:#475569;line-height:1.6;margin-bottom:40px;">
      Bem-vindo ao sistema exclusivo da Extratus. Navegue pelo menu lateral para gerenciar as empresas dos seus clientes, lançamentos contábeis nas regras de partidas dobradas e geração de relatórios de Balanço e DRE em tempo real.
    </p>
    <div style="display:flex;gap:16px;">
      <button class="btn btn-primary" onclick="App.navigate('empresas')" style="padding:12px 24px;">
        🏢 Empresas Cadastradas
      </button>
      <button class="btn btn-outline" onclick="App.navigate('lancamentos')" style="padding:12px 24px;">
        📒 Lançamentos Contábeis
      </button>
    </div>
  </div>`;
}

// ─── INIT ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());

