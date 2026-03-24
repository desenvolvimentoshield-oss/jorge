// pages/usuarios.js
const PageUsuarios = (() => {
  function render() {
    const { usuarios_criados } = Store.getState();
    const users = (usuarios_criados || []).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    
    return `
    <div class="card-header">
      <div>
        <div class="card-title">👥 Controle de Acessos</div>
        <div class="card-subtitle">Gerencie os sub-usuários do seu sistema cloud</div>
      </div>
      <div style="display:flex;gap:12px">
        <div style="background:#fff7ed;color:#9a3412;padding:8px 12px;border-radius:6px;font-size:11px;border:1px solid #ffedd5;max-width:300px;">
          <strong>Nota:</strong> Novos usuários começam com banco de dados limpo.
        </div>
        <button class="btn btn-primary" onclick="PageUsuarios.abrirModal()">＋ Novo Usuário</button>
      </div>
    </div>
    <div class="table-wrapper">
      <table>
        <thead><tr><th>Email</th><th>Senha</th><th>Criado em</th><th>Ações</th></tr></thead>
        <tbody>
          ${users.map(u => {
            return `<tr>
              <td><strong>${escape(u.email)}</strong></td>
              <td><span style="font-family:monospace;letter-spacing:2px;color:#94a3b8;">(Criptografada)</span></td>
              <td>${formatarData(u.createdAt) || '—'}</td>
              <td>
                <div class="td-actions">
                  <button class="btn-icon danger" title="Remover visualização" onclick="PageUsuarios.excluir('${u.id}')">🗑️</button>
                </div>
              </td>
            </tr>`;
          }).join('')}
          ${users.length === 0 ? '<tr><td colspan="4" style="text-align:center;color:#64748b;padding:24px;">Nenhum sub-usuário criado ainda.</td></tr>' : ''}
        </tbody>
      </table>
    </div>`;
  }

  function abrirModal() {
    Modal.open('Novo Usuário', `
    <form onsubmit="PageUsuarios.salvar(event)">
      <div class="form-group">
        <label class="form-label">Email do usuário (Login) *</label>
        <input class="form-control" type="email" id="user-email" required>
      </div>
      <div class="form-group">
        <label class="form-label">Senha de Acesso *</label>
        <input class="form-control" type="text" id="user-senha" required minlength="6">
      </div>
      <div class="modal-footer" style="padding:0;margin-top:16px;">
        <button type="button" class="btn btn-ghost" onclick="Modal.close()">Cancelar</button>
        <button type="submit" class="btn btn-primary">💾 Criar Usuário</button>
      </div>
    </form>`);
  }

  async function salvar(e) {
    e.preventDefault();
    const email = document.getElementById('user-email').value.trim();
    const senha = document.getElementById('user-senha').value.trim();
    
    try {
      const btn = document.querySelector('button[type="submit"]');
      if (btn) btn.textContent = 'Criando Cloud...';
      await Store.cloudCreateUser(email, senha);
      Modal.close();
      toast('Sub-usuário criado na Nuvem!', 'success');
      App.renderPage('usuarios');
    } catch(err) {
      alert(err.message);
      const btn = document.querySelector('button[type="submit"]');
      if (btn) btn.textContent = '💾 Criar Usuário';
    }
  }

  function excluir(id) {
    if (!confirm('ATENÇÃO: Deseja excluir a visibilidade deste usuário? O banco dele não será apagado, mas ele sairá desta lista.')) return;
    Store.cloudDeleteUserRef(id);
    toast('Acesso removido.', 'info');
    App.renderPage('usuarios');
  }

  return { render, abrirModal, salvar, excluir };
})();
