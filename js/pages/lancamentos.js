// pages/lancamentos.js
const PageLancamentos = (() => {

  function render() {
    const { lancamentos, empresas, contas } = Store.getState();
    const sorted = [...lancamentos].sort((a,b) => (b.data||'').localeCompare(a.data||''));
    return `
    <div class="card-header">
      <div>
        <div class="card-title">📒 Lançamentos Contábeis</div>
        <div class="card-subtitle">${lancamentos.length} lançamento(s) registrado(s)</div>
      </div>
      <button class="btn btn-primary" onclick="PageLancamentos.abrirModal()">＋ Novo Lançamento</button>
    </div>
    ${lancamentos.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon">📒</div>
        <h3>Nenhum lançamento registrado</h3>
        <p>Clique em "Novo Lançamento" para registrar uma operação contábil</p>
      </div>` : `
    <div class="table-wrapper">
    <div class="table-wrapper">
      <table>
        <thead><tr><th>Nº</th><th>Data</th><th>Empresa</th><th>Histórico</th><th>Débitos</th><th>Créditos</th><th></th></tr></thead>
        <tbody>
          ${sorted.map(l => {
            const deb = (l.partidas||[]).filter(p=>p.tipo==='DEBITO').reduce((a,p)=>a+p.valor,0);
            const cred = (l.partidas||[]).filter(p=>p.tipo==='CREDITO').reduce((a,p)=>a+p.valor,0);
            const empName = empresas.find(e => e.id === l.empresaId)?.razaoSocial || '—';
            return `<tr>
              <td><strong>#${l.numero||'—'}</strong></td>
              <td>${formatarData(l.data)}</td>
              <td style="max-width:140px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escape(empName)}"><strong>${escape(empName)}</strong></td>
              <td style="max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escape(l.historico)}</td>
              <td class="td-money" style="color:#1d4ed8">${formatarMoeda(deb)}</td>
              <td class="td-money" style="color:#065f46">${formatarMoeda(cred)}</td>
              <td>
                <div class="td-actions">
                  <button class="btn-icon" title="Visualizar / Editar" onclick="PageLancamentos.abrirModal('${l.id}')">✏️</button>
                  <button class="btn-icon danger" title="Excluir" onclick="PageLancamentos.excluir('${l.id}')">🗑️</button>
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`}`;
  }

  let partidaCount = 0;

  function abrirModal(id) {
    const { lancamentos, contas } = Store.getState();
    const l = id ? lancamentos.find(x => x.id === id) : null;
    const partidas = l?.partidas || Array.from({ length: 6 }, () => ({ contaId: '', tipo: 'CREDITO', valor: 0 }));
    // No caso de novo lançamento, vamos marcar os 3 primeiros como DEBITO e os 3 últimos como CREDITO por conveniência
    if (!l) {
      partidas[0].tipo = 'DEBITO';
      partidas[1].tipo = 'DEBITO';
      partidas[2].tipo = 'DEBITO';
    }
    partidaCount = partidas.length;
    const contasAnaliticas = contas.filter(c => c.aceitaLancamento).sort((a,b)=>a.codigo.localeCompare(b.codigo));
    const optContas = contasAnaliticas.map(c => `<option value="${c.id}">${escape(c.codigo)} — ${escape(c.nome)}</option>`).join('');

    Modal.open(`${l ? 'Editar' : 'Novo'} Lançamento`,`
    <form onsubmit="PageLancamentos.salvar(event,'${id||''}')">
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">Data *</label>
          <input class="form-control" id="lanc-data" type="date" value="${l?.data||dataHoje()}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Empresa *</label>
          <select class="form-control" id="lanc-empresa" required>
            <option value="">Selecione a empresa...</option>
            ${Store.getState().empresas.map(e => `<option value="${e.id}" ${l?.empresaId===e.id?'selected':''}>${escape(e.razaoSocial)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">Histórico / Descrição *</label>
          <input class="form-control" id="lanc-hist" placeholder="Descreva a operação contábil" value="${escape(l?.historico||'')}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Nº Documento</label>
          <input class="form-control" id="lanc-doc" placeholder="NF, REC, etc." value="${escape(l?.documento||'')}">
        </div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin:16px 0 8px;">
        <div style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.4px;">⚖️ Partidas (Débito = Crédito)</div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="PageLancamentos.adicionarPartida()">＋ Partida</button>
      </div>
      <div id="partidas-container">
        <table class="partidas-table" style="width:100%;border-collapse:collapse;">
          <thead>
            <tr>
              <th style="width:50%">Conta</th>
              <th style="width:20%">Tipo</th>
              <th style="width:20%">Valor</th>
              <th style="width:10%"></th>
            </tr>
          </thead>
          <tbody id="partidas-tbody">
            ${partidas.map((p, i) => partidaRow(p, i, optContas)).join('')}
          </tbody>
          <tfoot>
            <tr id="partidas-totais">
              <td colspan="2" style="font-weight:700;font-size:12px;text-transform:uppercase;color:#64748b;">TOTAIS</td>
              <td colspan="2" id="totais-display" style="font-size:12px;"></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div class="modal-footer" style="padding:0;margin-top:16px;">
        <button type="button" class="btn btn-ghost" onclick="Modal.close()">Cancelar</button>
        <button type="submit" class="btn btn-primary">💾 Registrar Lançamento</button>
      </div>
    </form>`, 'modal-xl');
    atualizarTotais();
  }

  function partidaRow(p, i, optContas) {
    if (!optContas) {
      const { contas } = Store.getState();
      const analiticas = contas.filter(c=>c.aceitaLancamento).sort((a,b)=>a.codigo.localeCompare(b.codigo));
      optContas = analiticas.map(c=>`<option value="${c.id}">${escape(c.codigo)} — ${escape(c.nome)}</option>`).join('');
    }
    return `<tr id="partida-row-${i}">
      <td><select class="form-control" id="p-conta-${i}" onchange="PageLancamentos.atualizarTotais()" style="font-size:12px;">
        <option value="">Selecione a conta...</option>${optContas.replace(`value="${p.contaId}"`,`value="${p.contaId}" selected`)}
      </select></td>
      <td><select class="form-control" id="p-tipo-${i}" onchange="PageLancamentos.atualizarTotais()" style="font-size:12px;">
        <option value="DEBITO" ${p.tipo==='DEBITO'?'selected':''}>DÉBITO</option>
        <option value="CREDITO" ${p.tipo==='CREDITO'?'selected':''}>CRÉDITO</option>
      </select></td>
      <td><input class="form-control" id="p-valor-${i}" type="number" step="0.01" min="0" value="${p.valor||''}" placeholder="0,00" oninput="PageLancamentos.atualizarTotais()" style="font-size:12px;"></td>
      <td style="text-align:center;"><button type="button" class="btn-icon danger" onclick="PageLancamentos.removerPartida(${i})">✕</button></td>
    </tr>`;
  }

  function adicionarPartida() {
    const tbody = document.getElementById('partidas-tbody');
    if (!tbody) return;
    const { contas } = Store.getState();
    const analiticas = contas.filter(c=>c.aceitaLancamento).sort((a,b)=>a.codigo.localeCompare(b.codigo));
    const optContas = analiticas.map(c=>`<option value="${c.id}">${escape(c.codigo)} — ${escape(c.nome)}</option>`).join('');
    tbody.insertAdjacentHTML('beforeend', partidaRow({contaId:'',tipo:'CREDITO',valor:0}, partidaCount++, optContas));
    atualizarTotais();
  }

  function removerPartida(i) {
    const el = document.getElementById(`partida-row-${i}`);
    if (el) { el.remove(); atualizarTotais(); }
  }

  function atualizarTotais() {
    const tbody = document.getElementById('partidas-tbody');
    if (!tbody) return;
    let deb = 0, cred = 0;
    tbody.querySelectorAll('tr[id^="partida-row-"]').forEach(tr => {
      const i = tr.id.split('-').pop();
      const tipo = document.getElementById(`p-tipo-${i}`)?.value;
      const val = parseFloat(document.getElementById(`p-valor-${i}`)?.value) || 0;
      if (tipo === 'DEBITO') deb += val; else cred += val;
    });
    const ok = Math.abs(deb - cred) < 0.01;
    const el = document.getElementById('totais-display');
    if (el) el.innerHTML = `<span style="color:#1d4ed8;">D: ${formatarMoeda(deb)}</span>
      &nbsp;|&nbsp;<span style="color:#065f46;">C: ${formatarMoeda(cred)}</span>
      &nbsp;<span class="lanc-status ${ok?'lanc-ok':'lanc-err'}">${ok?'✓ Equilíbrado':'✗ Desequilíbrado'}</span>`;
  }

  function coletarPartidas() {
    const tbody = document.getElementById('partidas-tbody');
    const partidas = [];
    tbody.querySelectorAll('tr[id^="partida-row-"]').forEach(tr => {
      const i = tr.id.split('-').pop();
      const contaId = document.getElementById(`p-conta-${i}`)?.value;
      const tipo = document.getElementById(`p-tipo-${i}`)?.value;
      const valor = parseFloat(document.getElementById(`p-valor-${i}`)?.value) || 0;
      if (contaId && valor > 0) partidas.push({ contaId, tipo, valor });
    });
    return partidas;
  }

  function salvar(e, id) {
    e.preventDefault();
    const partidas = coletarPartidas();
    if (partidas.length < 2) { alert('Um lançamento precisa de ao menos 2 partidas.'); return; }
    const lanc = {
      ...(id ? { id } : {}),
      data: document.getElementById('lanc-data').value,
      empresaId: document.getElementById('lanc-empresa').value,
      historico: document.getElementById('lanc-hist').value.trim(),
      documento: document.getElementById('lanc-doc').value.trim(),
      partidas
    };
    if (Store.salvarLancamento(lanc)) {
      Modal.close();
      toast('Lançamento registrado!', 'success');
      App.renderPage('lancamentos');
    }
  }

  function excluir(id) {
    if (!confirm('Deseja excluir este lançamento? Essa ação afetará os relatórios.')) return;
    Store.excluirLancamento(id);
    toast('Lançamento excluído.', 'info');
    App.renderPage('lancamentos');
  }

  return { render, abrirModal, adicionarPartida, removerPartida, atualizarTotais, salvar, excluir };
})();
