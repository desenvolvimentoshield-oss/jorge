// pages/saldos.js
const PageSaldos = (() => {

  let selectedEmpresaId = '';

  function render() {
    const { empresas, contas } = Store.getState();
    const empOpt = empresas.map(e => `<option value="${e.id}" ${selectedEmpresaId === e.id ? 'selected' : ''}>${escape(e.razaoSocial)}</option>`).join('');
    
    const analiticas = contas.filter(c => c.aceitaLancamento).sort((a,b) => a.codigo.localeCompare(b.codigo));

    return `
    <div class="card-header">
      <div>
        <div class="card-title">💰 Saldos Iniciais / Abertura</div>
        <div class="card-subtitle">Informe o saldo inicial das contas para a empresa selecionada</div>
      </div>
    </div>
    
    <div class="form-group" style="max-width:400px;margin-bottom:24px;">
      <label class="form-label">Selecionar Empresa</label>
      <select class="form-control" id="saldo-empresa" onchange="PageSaldos.mudarEmpresa(this.value)">
        <option value="">Selecione uma empresa...</option>
        ${empOpt}
      </select>
    </div>

    ${!selectedEmpresaId ? `
      <div class="empty-state">
        <div class="empty-icon">🏢</div>
        <h3>Selecione uma empresa</h3>
        <p>Escolha uma empresa acima para visualizar e editar os saldos iniciais.</p>
      </div>` : `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th style="width:150px">Código</th>
            <th>Conta</th>
            <th style="width:150px">Natureza</th>
            <th style="width:200px">Saldo Atual</th>
            <th style="width:200px">Novo Saldo Inicial</th>
          </tr>
        </thead>
        <tbody>
          ${analiticas.map(c => {
            const saldo = Store.calcularSaldoConta(c.id, null, null, selectedEmpresaId);
            return `
            <tr>
              <td class="td-code">${escape(c.codigo)}</td>
              <td>${escape(c.nome)}</td>
              <td><span class="badge ${c.natureza === 'DEVEDORA' ? 'badge-ativo' : 'badge-passivo'}">${c.natureza}</span></td>
              <td class="td-money">${formatarMoeda(saldo)}</td>
              <td>
                <div style="display:flex;gap:4px;align-items:center;">
                  <input type="number" step="0.01" class="form-control" id="input-saldo-${c.id}" placeholder="0,00" style="font-size:12px;text-align:right;">
                  <select class="form-control" id="input-tipo-${c.id}" style="width:60px;font-size:10px;padding:4px;">
                    <option value="D" ${c.natureza==='DEVEDORA'?'selected':''}>D</option>
                    <option value="C" ${c.natureza==='CREDORA'?'selected':''}>C</option>
                  </select>
                </div>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
    <div style="margin-top:24px;display:flex;justify-content:flex-end;gap:12px;background:#f8fafc;padding:16px;border-radius:8px;">
       <div style="flex:1;font-size:12px;color:#64748b;max-width:500px;">
         <strong>Nota:</strong> Ao salvar, o sistema criará um lançamento de ajuste automático contra a conta de Capital/Ajustes para equilibrar o balanço.
       </div>
       <button class="btn btn-primary" onclick="PageSaldos.salvarSaldos()">💾 Salvar Saldos Iniciais</button>
    </div>`}
    `;
  }

  function mudarEmpresa(id) {
    selectedEmpresaId = id;
    App.renderPage('saldos');
  }

  function salvarSaldos() {
    const { contas } = Store.getState();
    const analiticas = contas.filter(c => c.aceitaLancamento);
    const partidas = [];
    
    analiticas.forEach(c => {
      const val = parseFloat(document.getElementById(`input-saldo-${c.id}`).value) || 0;
      if (val > 0) {
        const tipo = document.getElementById(`input-tipo-${c.id}`).value === 'D' ? 'DEBITO' : 'CREDITO';
        partidas.push({ contaId: c.id, tipo, valor: val });
      }
    });

    if (partidas.length === 0) {
      toast('Nenhum saldo informado.', 'warning');
      return;
    }

    // Calcular contrapartida
    let totalDeb = partidas.filter(p => p.tipo === 'DEBITO').reduce((a,p) => a + p.valor, 0);
    let totalCred = partidas.filter(p => p.tipo === 'CREDITO').reduce((a,p) => a + p.valor, 0);
    const diff = totalDeb - totalCred;

    if (Math.abs(diff) > 0.01) {
      // Contrapartida em Capital Social (ou conta de ajuste)
      const contraContaId = '2.3.1.001'; 
      partidas.push({
        contaId: contraContaId,
        tipo: diff > 0 ? 'CREDITO' : 'DEBITO',
        valor: Math.abs(diff)
      });
    }

    const lancamento = {
      empresaId: selectedEmpresaId,
      data: dataHoje().slice(0,4) + '-01-01',
      historico: 'SALDO INICIAL / ABERTURA DE EXERCÍCIO',
      documento: 'ABERTURA',
      partidas
    };

    if (Store.salvarLancamento(lancamento)) {
      toast('Saldos iniciais registrados com sucesso!', 'success');
      App.renderPage('saldos');
    }
  }

  return { render, mudarEmpresa, salvarSaldos };
})();
