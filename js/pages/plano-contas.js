// pages/plano-contas.js
const PagePlanoContas = (() => {
  let expandidos = new Set(['1','2','3','4','1.1','1.2','2.1','2.2','2.3','3.1','3.2','3.3','4.1','4.2','4.3']);

  function render() {
    const { contas } = Store.getState();
    const raizes = contas.filter(c => !c.parentId).sort((a,b) => a.codigo.localeCompare(b.codigo));
    return `
    <div class="card-header">
      <div>
        <div class="card-title">📊 Plano de Contas</div>
        <div class="card-subtitle">${contas.length} conta(s) cadastrada(s)</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-ghost btn-sm" onclick="PagePlanoContas.resetar()">🔄 Restaurar Padrão</button>
        <button class="btn btn-primary" onclick="PagePlanoContas.abrirModalNovaConta(null)">＋ Nova Conta</button>
      </div>
    </div>
    <div style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;">
      <span class="badge badge-ativo">ATIVO</span>
      <span class="badge badge-passivo">PASSIVO</span>
      <span class="badge badge-pl">PATRIMÔNIO LÍQUIDO</span>
      <span class="badge badge-receita">RECEITA</span>
      <span class="badge badge-despesa">DESPESA</span>
      <span style="margin-left:12px;"><span class="natureza-D" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:12px;">D DEVEDORA</span></span>
      <span><span class="natureza-C" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:12px;">C CREDORA</span></span>
    </div>
    <div class="tree">${raizes.map(c => renderNode(c, contas)).join('')}</div>`;
  }

  function renderNode(conta, todas) {
    const filhos = todas.filter(c => c.parentId === conta.id).sort((a,b) => a.codigo.localeCompare(b.codigo));
    const temFilhos = filhos.length > 0;
    const aberto = expandidos.has(conta.id);
    const tipoBadge = { ATIVO:'badge-ativo', PASSIVO:'badge-passivo', PATRIMONIO_LIQUIDO:'badge-pl', RECEITA:'badge-receita', DESPESA:'badge-despesa' }[conta.tipo] || '';
    return `
    <div class="tree-node">
      <div class="tree-row nivel-${conta.nivel}" onclick="PagePlanoContas.toggleExpand('${conta.id}')">
        <span class="tree-toggle">${temFilhos ? (aberto ? '▾' : '▸') : '·'}</span>
        <span class="tree-code">${escape(conta.codigo)}</span>
        <span class="tree-name">${escape(conta.nome)}</span>
        ${conta.nivel === 1 ? `<span class="badge ${tipoBadge}" style="font-size:9px;">${conta.tipo.replace('_',' ')}</span>` : ''}
        <span class="natureza-${conta.natureza[0]}" style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:10px;">${conta.natureza[0]}</span>
        ${conta.aceitaLancamento ? '<span style="font-size:10px;color:#10b981;font-weight:700;" title="Conta analítica">●</span>' : ''}
        <div onclick="event.stopPropagation()" style="display:flex;gap:2px;margin-left:4px;">
          <button class="btn-icon" style="font-size:13px;padding:4px;" title="Adicionar subconta" onclick="PagePlanoContas.abrirModalNovaConta('${conta.id}')">＋</button>
          <button class="btn-icon" style="font-size:13px;padding:4px;" title="Editar" onclick="PagePlanoContas.abrirModalEditar('${conta.id}')">✏️</button>
          ${conta.nivel > 1 ? `<button class="btn-icon danger" style="font-size:13px;padding:4px;" title="Excluir" onclick="PagePlanoContas.excluir('${conta.id}')">🗑️</button>` : ''}
        </div>
      </div>
      ${temFilhos && aberto ? `<div class="tree-children">${filhos.map(f => renderNode(f, todas)).join('')}</div>` : ''}
    </div>`;
  }

  function toggleExpand(id) {
    if (expandidos.has(id)) expandidos.delete(id); else expandidos.add(id);
    App.renderPage('plano-contas');
  }

  function abrirModalNovaConta(parentId) {
    const { contas } = Store.getState();
    const parent = parentId ? contas.find(c => c.id === parentId) : null;
    const tipos = ['ATIVO','PASSIVO','PATRIMONIO_LIQUIDO','RECEITA','DESPESA'];
    
    let sugCodigo = '';
    if (parent) {
      const filhos = contas.filter(c => c.parentId === parent.id);
      let max = 0;
      filhos.forEach(c => {
        const parts = c.codigo.split('.');
        const num = parseInt(parts[parts.length - 1], 10);
        if (num > max && !isNaN(num)) max = num;
      });
      const nextNum = max + 1;
      sugCodigo = parent.nivel >= 3 ? parent.codigo + '.' + String(nextNum).padStart(3, '0') : parent.codigo + '.' + nextNum;
    } else {
      const raizes = contas.filter(c => !c.parentId);
      let max = 0;
      raizes.forEach(c => { const n = parseInt(c.codigo, 10); if (n > max && !isNaN(n)) max = n; });
      sugCodigo = String(max + 1);
    }
    Modal.open('Nova Conta', `
    <form onsubmit="PagePlanoContas.salvar(event,'')">
      ${parent ? `<div style="background:#f0f4ff;border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:12px;color:#4338ca;">
        <strong>Subconta de:</strong> ${escape(parent.codigo)} — ${escape(parent.nome)}
      </div>` : ''}
      <input type="hidden" id="conta-parentId" value="${parentId||''}">
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">Código *</label>
          <input class="form-control" id="conta-codigo" value="${sugCodigo}" required>
        </div>
        <div class="form-group">
          <label class="form-label">Nível</label>
          <input class="form-control" id="conta-nivel" type="number" min="1" max="5" value="${parent ? parent.nivel + 1 : 1}" readonly style="background:#f8fafc;">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Nome da Conta *</label>
        <input class="form-control" id="conta-nome" placeholder="Ex: Receita com Locações" required>
      </div>
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">Tipo *</label>
          <select class="form-control" id="conta-tipo" ${parent ? 'disabled' : ''}>
            ${tipos.map(t => `<option value="${t}" ${parent?.tipo===t?'selected':''}>${t.replace('_',' ')}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Natureza *</label>
          <select class="form-control" id="conta-natureza" ${parent ? 'disabled' : ''}>
            <option value="DEVEDORA" ${parent?.natureza==='DEVEDORA'?'selected':''}>DEVEDORA (Débito soma)</option>
            <option value="CREDORA" ${parent?.natureza==='CREDORA'?'selected':''}>CREDORA (Crédito soma)</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="conta-analitica" style="width:16px;height:16px;">
          <span>Conta Analítica (aceita lançamentos)</span>
        </label>
      </div>
      <div class="modal-footer" style="padding:0;margin-top:8px;">
        <button type="button" class="btn btn-ghost" onclick="Modal.close()">Cancelar</button>
        <button type="submit" class="btn btn-primary">💾 Salvar</button>
      </div>
    </form>`);
  }

  function abrirModalEditar(id) {
    const { contas } = Store.getState();
    const c = contas.find(x => x.id === id);
    if (!c) return;
    Modal.open('Editar Conta', `
    <form onsubmit="PagePlanoContas.salvar(event,'${id}')">
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">Código</label>
          <input class="form-control" id="conta-codigo" value="${escape(c.codigo)}" readonly style="background:#f8fafc;">
        </div>
        <div class="form-group">
          <label class="form-label">Nível</label>
          <input class="form-control" id="conta-nivel" value="${c.nivel}" readonly style="background:#f8fafc;">
        </div>
      </div>
      <input type="hidden" id="conta-parentId" value="${c.parentId||''}">
      <div class="form-group">
        <label class="form-label">Nome da Conta *</label>
        <input class="form-control" id="conta-nome" value="${escape(c.nome)}" required>
      </div>
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">Tipo</label>
          <input class="form-control" value="${c.tipo.replace('_',' ')}" readonly style="background:#f8fafc;">
          <input type="hidden" id="conta-tipo" value="${c.tipo}">
        </div>
        <div class="form-group">
          <label class="form-label">Natureza</label>
          <select class="form-control" id="conta-natureza">
            <option value="DEVEDORA" ${c.natureza==='DEVEDORA'?'selected':''}>DEVEDORA (Débito soma)</option>
            <option value="CREDORA" ${c.natureza==='CREDORA'?'selected':''}>CREDORA (Crédito soma)</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="conta-analitica" ${c.aceitaLancamento?'checked':''} style="width:16px;height:16px;">
          <span>Conta Analítica (aceita lançamentos)</span>
        </label>
      </div>
      <div class="modal-footer" style="padding:0;margin-top:8px;">
        <button type="button" class="btn btn-ghost" onclick="Modal.close()">Cancelar</button>
        <button type="submit" class="btn btn-primary">💾 Salvar</button>
      </div>
    </form>`);
  }

  function salvar(e, id) {
    e.preventDefault();
    const parentId = document.getElementById('conta-parentId').value || null;
    const conta = {
      ...(id ? { id } : {}),
      codigo: document.getElementById('conta-codigo').value.trim(),
      nome: document.getElementById('conta-nome').value.trim(),
      tipo: document.getElementById('conta-tipo').value,
      natureza: document.getElementById('conta-natureza').value,
      nivel: parseInt(document.getElementById('conta-nivel').value),
      parentId,
      aceitaLancamento: document.getElementById('conta-analitica').checked
    };
    Store.salvarConta(conta);
    if (parentId) expandidos.add(parentId);
    Modal.close();
    toast('Conta salva!', 'success');
    App.renderPage('plano-contas');
  }

  function excluir(id) {
    if (!confirm('Deseja excluir esta conta?')) return;
    if (Store.excluirConta(id)) { toast('Conta excluída.', 'info'); App.renderPage('plano-contas'); }
  }

  function resetar() {
    if (!confirm('Restaurar o Plano de Contas padrão? Contas personalizadas serão perdidas.')) return;
    Store.resetarPlano();
    toast('Plano de Contas restaurado.', 'info');
    App.renderPage('plano-contas');
  }

  return { render, toggleExpand, abrirModalNovaConta, abrirModalEditar, salvar, excluir, resetar };
})();
