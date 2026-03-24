// pages/contadores.js
const PageContadores = (() => {

  function render() {
    const { contadores } = Store.getState();
    return `
    <div class="card-header">
      <div>
        <div class="card-title">👤 Contadores Responsáveis</div>
        <div class="card-subtitle">${contadores.length} contador(es) cadastrado(s)</div>
      </div>
      <button class="btn btn-primary" onclick="PageContadores.abrirModal()">＋ Novo Contador</button>
    </div>
    ${contadores.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon">👤</div>
        <h3>Nenhum contador cadastrado</h3>
        <p>Clique em "Novo Contador" para começar</p>
      </div>` : `
    <div class="table-wrapper">
      <table>
        <thead><tr><th>Nome</th><th>CPF</th><th>CRC</th><th></th></tr></thead>
        <tbody>
          ${contadores.map(c => `
          <tr>
            <td><strong>${escape(c.nome)}</strong></td>
            <td class="td-code">${escape(formatarCPF(c.cpf))}</td>
            <td><span style="font-size:12px;background:#e0e7ff;color:#3730a3;padding:3px 10px;border-radius:12px;font-weight:700;">${escape(c.crc)}</span></td>
            <td>
              <div class="td-actions">
                <button class="btn-icon" title="Editar" onclick="PageContadores.abrirModal('${c.id}')">✏️</button>
                <button class="btn-icon danger" title="Excluir" onclick="PageContadores.excluir('${c.id}')">🗑️</button>
              </div>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`}`;
  }

  function abrirModal(id) {
    const { contadores } = Store.getState();
    const c = id ? contadores.find(x => x.id === id) : null;
    Modal.open(`${c ? 'Editar' : 'Novo'} Contador`, `
    <form onsubmit="PageContadores.salvar(event,'${id||''}')">
      <div class="form-group">
        <label class="form-label">Nome Completo *</label>
        <input class="form-control" id="cnt-nome" placeholder="Nome do contador" value="${escape(c?.nome||'')}" required>
      </div>
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">CPF *</label>
          <input class="form-control" id="cnt-cpf" maxlength="14" placeholder="000.000.000-00"
            oninput="this.value=maskCPF(this.value)" value="${escape(c?.cpf||'')}" required>
        </div>
        <div class="form-group">
          <label class="form-label">CRC *</label>
          <input class="form-control" id="cnt-crc" placeholder="Ex: SP-123456/O-5" value="${escape(c?.crc||'')}" required>
          <div style="font-size:10px;color:#94a3b8;margin-top:3px;">Formato: UF-XXXXXX/O-X</div>
        </div>
      </div>
      <div class="modal-footer" style="padding:0;margin-top:8px;">
        <button type="button" class="btn btn-ghost" onclick="Modal.close()">Cancelar</button>
        <button type="submit" class="btn btn-primary">💾 Salvar</button>
      </div>
    </form>`);
  }

  function salvar(e, id) {
    e.preventDefault();
    const cpf = document.getElementById('cnt-cpf').value.replace(/\D/g,'');
    if (!validarCPF(cpf)) { alert('CPF inválido!'); return; }
    const c = {
      ...(id ? { id } : {}),
      nome: document.getElementById('cnt-nome').value.trim(),
      cpf,
      crc: document.getElementById('cnt-crc').value.trim().toUpperCase()
    };
    Store.salvarContador(c);
    Modal.close();
    toast('Contador salvo com sucesso!', 'success');
    App.renderPage('contadores');
  }

  function excluir(id) {
    if (!confirm('Deseja excluir este contador?')) return;
    Store.excluirContador(id);
    toast('Contador excluído.', 'info');
    App.renderPage('contadores');
  }

  return { render, abrirModal, salvar, excluir };
})();
