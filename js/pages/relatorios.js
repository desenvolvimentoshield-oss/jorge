// pages/relatorios.js - All 4 Financial Reports
const PageRelatorios = (() => {

  // ─── Shared helpers ───────────────────────────────────────────────────────
  function getFilters(prefix) {
    const ano = document.getElementById(`${prefix}-ano`)?.value || new Date().getFullYear();
    const mes = document.getElementById(`${prefix}-mes`)?.value || '';
    const empId = document.getElementById(`${prefix}-empresa`)?.value || null;
    return { ano: parseInt(ano), mes, empId };
  }

  function periodoLabel(ano, mes) {
    if (!mes) return `Exercício ${ano}`;
    const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
    return `${meses[parseInt(mes)-1]} / ${ano}`;
  }

  function dateFiltro(type, ano, mes) {
    if (type === 'de') return mes ? `${ano}-${mes.padStart(2,'0')}-01` : `${ano}-01-01`;
    if (type === 'ate') {
      if (mes) {
        const d = new Date(ano, parseInt(mes), 0);
        return `${ano}-${mes.padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      }
      return `${ano}-12-31`;
    }
  }

  function calcSaldo(conta, ate, de, empId) { return Store.calcularSaldoConta(conta.id, ate, de, empId); }
  function calcGrupo(parentId, ate, de, empId) { return Store.calcularSaldoGrupo(parentId, ate, de, empId); }

  function anoOptions(sel) {
    const anos = [];
    const { lancamentos } = Store.getState();
    lancamentos.forEach(l => { if (l.data) { const a = l.data.slice(0,4); if (!anos.includes(a)) anos.push(a); } });
    const cur = String(new Date().getFullYear());
    if (!anos.includes(cur)) anos.push(cur);
    anos.sort((a,b) => b-a);
    return anos.map(a => `<option value="${a}" ${a===sel?'selected':''}>${a}</option>`).join('');
  }

  function mesOptions(sel) {
    const m = ['','01','02','03','04','05','06','07','08','09','10','11','12'];
    const n = ['Todos os meses','Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    return m.map((v,i) => `<option value="${v}" ${v===sel?'selected':''}>${n[i]}</option>`).join('');
  }

  function filtrosHtml(prefix, label, onchange) {
    const yrSel = String(new Date().getFullYear());
    const { empresas, contadores } = Store.getState();
    const empOpt = empresas.map(e => `<option value="${e.id}">${escape(e.razaoSocial)}</option>`).join('');
    const contOpt = contadores.map(c => `<option value="${c.id}">${escape(c.nome)}</option>`).join('');
    
    return `<div class="report-filters" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-bottom:20px;">
      <div style="flex:1;min-width:200px;"><label class="form-label">Empresa</label>
        <select class="form-control" id="${prefix}-empresa" onchange="${onchange}">
          <option value="">Selecione a Empresa...</option>
          ${empOpt}
        </select>
      </div>
      <div style="flex:1;min-width:200px;"><label class="form-label">Contador</label>
        <select class="form-control" id="${prefix}-contador" onchange="${onchange}">
          <option value="">Selecione o Contador...</option>
          ${contOpt}
        </select>
      </div>
      <div><label class="form-label">Ano</label>
        <select class="form-control" id="${prefix}-ano" onchange="${onchange}">${anoOptions(yrSel)}</select>
      </div>
      <div><label class="form-label">${label||'Mês'}</label>
        <select class="form-control" id="${prefix}-mes" onchange="${onchange}">${mesOptions('')}</select>
      </div>
      <div style="display:flex;align-items:center;height:38px;padding:0 8px;">
        <label style="font-size:11px;display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap;">
          <input type="checkbox" id="${prefix}-show-all" onchange="${onchange}"> 
          Ocultar contas sem saldo
        </label>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="window.print()" style="align-self:flex-end;height:38px;">🖨️ Imprimir</button>
    </div>`;
  }

  function renderReportHeader(titulo, periodo, prefix) {
    const { empresas } = Store.getState();
    const empId = document.getElementById(`${prefix}-empresa`)?.value;
    const empresa = empresas.find(e => e.id === empId);

    if (!empresa) return `
      <div class="report-header">
        <h2>${titulo}</h2>
        <p>${periodo} &mdash; Gerado em ${new Date().toLocaleDateString('pt-BR')}</p>
        <p style="color:#ef4444;font-size:13px;margin-top:10px;padding:8px;background:#fee2e2;border-radius:4px;display:inline-block;">⚠ Selecione uma empresa acima para emitir o documento oficial.</p>
      </div>`;

    return `
      <div class="report-header" style="text-align:center;border-bottom:2px solid #1e293b;padding-bottom:16px;margin-bottom:24px;">
        <h2 style="margin:0;font-size:18px;font-weight:900;text-transform:uppercase;">${escape(empresa.razaoSocial)}</h2>
        <p style="margin:4px 0;font-size:12px;">CNPJ: ${escape(formatarCNPJ(empresa.cnpj))} | Endereço: ${escape(empresa.endereco?.logradouro||'')}${empresa.endereco?.numero?', '+escape(empresa.endereco.numero):''} - ${escape(empresa.endereco?.cidade||'')}/${escape(empresa.endereco?.uf||'')}</p>
        <h3 style="margin:16px 0 4px 0;font-size:16px;font-weight:700;">${titulo}</h3>
        <p style="margin:0;font-size:12px;">Período: ${periodo}</p>
      </div>`;
  }

  function renderReportFooter(prefix) {
    const { empresas, contadores } = Store.getState();
    const empId = document.getElementById(`${prefix}-empresa`)?.value;
    const contadorId = document.getElementById(`${prefix}-contador`)?.value;
    
    if (!empId) return '';
    const empresa = empresas.find(e => e.id === empId);
    const contador = contadores.find(c => c.id === contadorId);
    const socio = (empresa.socios && empresa.socios[0]) ? empresa.socios[0] : { nome: 'Assinatura do Responsável', cpf: '' };
    
    return `
      <div class="report-signatures" style="margin-top: 60px; display: flex; justify-content: space-around; page-break-inside: avoid; text-align:center; font-size:12px;">
        <div style="width: 40%;">
          <div style="border-top: 1px solid #000; padding-top: 8px; margin-top:40px;">
            <strong>${escape(socio.nome.toUpperCase())}</strong><br>
            ${socio.cpf ? `CPF: ${escape(socio.cpf)}<br>` : ''}
            Sócio Administrador / Responsável Legal
          </div>
        </div>
        <div style="width: 40%;">
          <div style="border-top: 1px solid #000; padding-top: 8px; margin-top:40px;">
            <strong>${escape(contador?.nome?.toUpperCase() || 'CONTADOR RESPONSÁVEL')}</strong><br>
            ${contador ? `CPF: ${escape(contador.cpf)} / CRC: ${escape(contador.crc)}<br>` : ''}
            Contador
          </div>
        </div>
      </div>`;
  }

  // ─── BALANÇO PATRIMONIAL ─────────────────────────────────────────────────
  function renderBalanco() {
    return `<div id="balanco-wrapper">
      ${filtrosHtml('bal','Até','PageRelatorios.atualizarBalanco()')}
      <div id="balanco-content">${gerarBalanco()}</div>
    </div>`;
  }

  function atualizarBalanco() {
    document.getElementById('balanco-content').innerHTML = gerarBalanco();
  }

  function gerarBalanco() {
    const { contas } = Store.getState();
    const ano = parseInt(document.getElementById('bal-ano')?.value || new Date().getFullYear());
    const mes = document.getElementById('bal-mes')?.value || '';
    const empId = document.getElementById('bal-empresa')?.value || null;
    const ate = dateFiltro('ate', ano, mes);
    const de = null;
    const hideZero = document.getElementById('bal-show-all')?.checked;

    function renderGrupo(parentId, indent) {
      const filhos = contas.filter(c => c.parentId === parentId).sort((a,b)=>a.codigo.localeCompare(b.codigo));
      return filhos.map(c => {
        const saldo = calcGrupo(c.id, ate, de, empId);
        if (hideZero && Math.abs(saldo) < 0.01) return '';
        const subFilhos = contas.filter(x => x.parentId === c.id);
        const hasKids = subFilhos.length > 0;
        let rows = `<tr class="${c.nivel<=2?'group-row':''}">
          <td style="padding-left:${(indent)*20+14}px">${c.nivel<=2?'<strong>':''}${escape(c.codigo)} — ${escape(c.nome)}${c.nivel<=2?'</strong>':''}</td>
          <td style="text-align:right;font-variant-numeric:tabular-nums;">${c.nivel>=2?formatarMoeda(saldo):''}</td>
        </tr>`;
        if (hasKids) rows += renderGrupo(c.id, indent+1);
        return rows;
      }).join('');
    }

    const saldoAtivo = calcGrupo('1', ate, de, empId);
    const saldoPassivo = calcGrupo('2', ate, de, empId);
    const diff = saldoAtivo - saldoPassivo;

    return `
    ${renderReportHeader('BALANÇO PATRIMONIAL', periodoLabel(ano, mes), 'bal')}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
      <div class="report-section">
        <div class="report-section-title">ATIVO</div>
        <table class="report-table">
          <tbody>${renderGrupo('1',0)}</tbody>
          <tbody><tr class="total-row"><td><strong>TOTAL DO ATIVO</strong></td><td>${formatarMoeda(saldoAtivo)}</td></tr></tbody>
        </table>
      </div>
      <div class="report-section">
        <div class="report-section-title">PASSIVO E PATRIMÔNIO LÍQUIDO</div>
        <table class="report-table">
          <tbody>${renderGrupo('2',0)}</tbody>
          <tbody><tr class="total-row"><td><strong>TOTAL PASSIVO + PL</strong></td><td>${formatarMoeda(saldoPassivo)}</td></tr></tbody>
        </table>
      </div>
    </div>
    <div style="margin-top:16px;padding:12px 16px;background:${Math.abs(diff)<0.01?'#d1fae5':'#fee2e2'};border-radius:8px;text-align:center;font-weight:700;font-size:13px;color:${Math.abs(diff)<0.01?'#065f46':'#991b1b'};">
      ${Math.abs(diff)<0.01 ? '✓ Balanço Confere — Ativo = Passivo + PL' : `⚠ Diferença: ${formatarMoeda(Math.abs(diff))}`}
    </div>
    ${renderReportFooter('bal')}`;
  }

  // ─── BALANCETE MENSAL ────────────────────────────────────────────────────
  function renderBalancete() {
    return `<div id="balancete-wrapper">
      ${filtrosHtml('balt','Mês','PageRelatorios.atualizarBalancete()')}
      <div id="balancete-content">${gerarBalancete()}</div>
    </div>`;
  }

  function atualizarBalancete() {
    document.getElementById('balancete-content').innerHTML = gerarBalancete();
  }

  function gerarBalancete() {
    const { contas } = Store.getState();
    const ano = parseInt(document.getElementById('balt-ano')?.value || new Date().getFullYear());
    const mes = document.getElementById('balt-mes')?.value || '';
    const empId = document.getElementById('balt-empresa')?.value || null;
    const ate = dateFiltro('ate', ano, mes);
    const de = dateFiltro('de', ano, mes);
    const ateAnterior = de ? new Date(de).toISOString().slice(0,10).replace(/\d+$/, d => String(parseInt(d)-1).padStart(2,'0')) : null;
    const hideZero = document.getElementById('balt-show-all')?.checked;

    const analiticas = contas.filter(c => c.aceitaLancamento).sort((a,b)=>a.codigo.localeCompare(b.codigo));
    if (analiticas.length === 0) return '<div class="empty-state"><div class="empty-icon">📋</div><h3>Sem contas analíticas</h3></div>';

    let totalSaldoAnteriorD=0, totalSaldoAnteriorC=0, totalDebMov=0, totalCredMov=0, totalFinalD=0, totalFinalC=0;
    const rows = analiticas.map(c => {
      const saldoAnt = calcSaldo(c, ateAnterior, null, empId);
      const { debitos, creditos } = Store.getMovimentos(c.id, de, ate, empId);
      const saldoFinal = calcSaldo(c, ate, null, empId);
      if ((hideZero || (saldoAnt===0 && debitos===0 && creditos===0)) && Math.abs(saldoFinal) < 0.01 && Math.abs(debitos) < 0.01 && Math.abs(creditos) < 0.01) return '';
      const sAnteriorD = c.natureza==='DEVEDORA' && saldoAnt>0 ? saldoAnt : 0;
      const sAnteriorC = c.natureza==='CREDORA' && saldoAnt>0 ? saldoAnt : 0;
      const sFinalD = c.natureza==='DEVEDORA' && saldoFinal>0 ? saldoFinal : 0;
      const sFinalC = c.natureza==='CREDORA' && saldoFinal>0 ? saldoFinal : 0;
      totalSaldoAnteriorD += sAnteriorD; totalSaldoAnteriorC += sAnteriorC;
      totalDebMov += debitos; totalCredMov += creditos;
      totalFinalD += sFinalD; totalFinalC += sFinalC;
      return `<tr>
        <td class="td-code">${escape(c.codigo)}</td>
        <td>${escape(c.nome)}</td>
        <td class="td-money">${sAnteriorD>0?formatarMoeda(sAnteriorD):''}</td>
        <td class="td-money">${sAnteriorC>0?formatarMoeda(sAnteriorC):''}</td>
        <td class="td-money" style="color:#1d4ed8">${debitos>0?formatarMoeda(debitos):''}</td>
        <td class="td-money" style="color:#065f46">${creditos>0?formatarMoeda(creditos):''}</td>
        <td class="td-money">${sFinalD>0?formatarMoeda(sFinalD):''}</td>
        <td class="td-money">${sFinalC>0?formatarMoeda(sFinalC):''}</td>
      </tr>`;
    }).join('');

    return `
    ${renderReportHeader('BALANCETE MENSAL DE VERIFICAÇÃO', periodoLabel(ano, mes), 'balt')}
    <div class="report-section">
      <div class="report-section-title">BALANCETE MENSAL DE VERIFICAÇÃO</div>
      <div class="table-wrapper">
        <table>
          <thead><tr>
            <th>Código</th><th>Conta</th>
            <th colspan="2" style="text-align:center;background:#f0f4ff;">Saldo Anterior</th>
            <th colspan="2" style="text-align:center;background:#f0fff4;">Movimentos do Período</th>
            <th colspan="2" style="text-align:center;background:#fef3f2;">Saldo Final</th>
          </tr>
          <tr>
            <th></th><th></th>
            <th style="background:#f0f4ff;">Devedor</th><th style="background:#f0f4ff;">Credor</th>
            <th style="background:#f0fff4;">Débitos</th><th style="background:#f0fff4;">Créditos</th>
            <th style="background:#fef3f2;">Devedor</th><th style="background:#fef3f2;">Credor</th>
          </tr></thead>
          <tbody>${rows || '<tr><td colspan="8" style="text-align:center;padding:20px;color:#94a3b8;">Nenhum lançamento no período</td></tr>'}</tbody>
          <tfoot><tr style="background:#1e293b;color:#fff;font-weight:700;">
            <td colspan="2" style="padding:10px 14px;">TOTAIS</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalSaldoAnteriorD)}</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalSaldoAnteriorC)}</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalDebMov)}</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalCredMov)}</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalFinalD)}</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalFinalC)}</td>
          </tr></tfoot>
        </table>
      </div>
    </div>
    ${renderReportFooter('balt')}`;
  }

  // ─── DRE ────────────────────────────────────────────────────────────────
  function renderDRE() {
    return `<div id="dre-wrapper">
      ${filtrosHtml('dre','Mês','PageRelatorios.atualizarDRE()')}
      <div id="dre-content">${gerarDRE()}</div>
    </div>`;
  }

  function atualizarDRE() {
    document.getElementById('dre-content').innerHTML = gerarDRE();
  }

  function gerarDRE() {
    const { contas } = Store.getState();
    const ano = parseInt(document.getElementById('dre-ano')?.value || new Date().getFullYear());
    const mes = document.getElementById('dre-mes')?.value || '';
    const empId = document.getElementById('dre-empresa')?.value || null;
    const ate = dateFiltro('ate', ano, mes);
    const de = dateFiltro('de', ano, mes);

    function calcGrupoP(id) { return calcGrupo(id, ate, de, empId); }

    // Receita Bruta (3.1)
    const recBruta = calcGrupoP('3.1');
    // Deduções (3.2) - estas são contas de natureza DEVEDORA, então saldo = débitos - créditos
    const deducoes = calcGrupoP('3.2');
    const recLiquida = recBruta - deducoes;
    // CMV/CSV (4.1)
    const cmv = calcGrupoP('4.1');
    const lucroBruto = recLiquida - cmv;
    // Despesas Operacionais (4.2.1 + 4.2.2 + 4.2.3)
    const despPessoal = calcGrupoP('4.2.1');
    const despAdmin = calcGrupoP('4.2.2');
    const despVendas = calcGrupoP('4.2.3');
    const totalDespOp = despPessoal + despAdmin + despVendas;
    const ebit = lucroBruto - totalDespOp;
    // Resultado Financeiro
    const recFinanc = calcGrupoP('3.3.1');
    const despFinanc = calcGrupoP('4.2.4');
    const resFinanc = recFinanc - despFinanc;
    // Outras Receitas/Despesas
    const outReceit = calcGrupoP('3.3.2');
    const outDesp = calcGrupoP('4.3');
    const resultadoLiquido = ebit + resFinanc + outReceit - outDesp;

    function row(label, valor, indent, highlight, negative) {
      const color = highlight ? '#fff' : valor >= 0 ? '' : '#ef4444';
      const prefix = negative && valor !== 0 ? '(-) ' : '';
      return `<tr ${highlight?'class="total-row"':''}>
        <td style="padding-left:${indent*20+14}px">${highlight?'<strong>':''}${prefix}${label}${highlight?'</strong>':''}</td>
        <td style="text-align:right;color:${color};font-variant-numeric:tabular-nums;white-space:nowrap;">${highlight?'<strong>':''}${formatarMoeda(Math.abs(valor))}${highlight?'</strong>':''}</td>
      </tr>`;
    }

    return `
    ${renderReportHeader('DRE — DEMONSTRAÇÃO DO RESULTADO DO EXERCÍCIO', periodoLabel(ano, mes), 'dre')}
    <div class="report-section">
      <div class="report-section-title">DEMONSTRAÇÃO DO RESULTADO</div>
      <table class="report-table">
        <tbody>
          ${row('RECEITA OPERACIONAL BRUTA', recBruta, 0, false, false)}
          ${row('Receitas com Vendas de Mercadorias', calcGrupoP('3.1.1'), 1, false, false)}
          ${row('Receitas com Prestação de Serviços', calcGrupoP('3.1.2'), 1, false, false)}
          ${row('(-) DEDUÇÕES DA RECEITA BRUTA', deducoes, 0, false, true)}
          ${row('Impostos sobre Receitas', calcGrupoP('3.2.1'), 1, false, true)}
          ${row('= RECEITA OPERACIONAL LÍQUIDA', recLiquida, 0, true, false)}
          ${row('(-) CUSTO DOS PRODUTOS/SERVIÇOS VENDIDOS', cmv, 0, false, true)}
          ${row('CMV — Custo das Mercadorias Vendidas', calcGrupoP('4.1.1'), 1, false, true)}
          ${row('CSV — Custo dos Serviços Vendidos', calcGrupoP('4.1.2'), 1, false, true)}
          ${row('= LUCRO BRUTO', lucroBruto, 0, true, false)}
          ${row('(-) DESPESAS OPERACIONAIS', totalDespOp, 0, false, true)}
          ${row('Despesas com Pessoal', despPessoal, 1, false, true)}
          ${row('Despesas Administrativas', despAdmin, 1, false, true)}
          ${row('Despesas com Vendas', despVendas, 1, false, true)}
          ${row('= RESULTADO ANTES FINANCEIRO (EBIT)', ebit, 0, true, false)}
          ${row('RESULTADO FINANCEIRO', resFinanc, 0, false, false)}
          ${row('(+) Receitas Financeiras', recFinanc, 1, false, false)}
          ${row('(-) Despesas Financeiras', despFinanc, 1, false, true)}
          ${row('(+) OUTRAS RECEITAS', outReceit, 0, false, false)}
          ${row('(-) OUTRAS DESPESAS', outDesp, 0, false, true)}
          ${row('= RESULTADO LÍQUIDO DO EXERCÍCIO', resultadoLiquido, 0, true, false)}
        </tbody>
      </table>
    </div>
    <div style="margin-top:16px;padding:16px;background:${resultadoLiquido>=0?'#d1fae5':'#fee2e2'};border-radius:8px;text-align:center;">
      <div style="font-size:24px;font-weight:800;color:${resultadoLiquido>=0?'#065f46':'#991b1b'};">
        ${resultadoLiquido>=0?'✓ LUCRO':'✗ PREJUÍZO'}: ${formatarMoeda(Math.abs(resultadoLiquido))}
      </div>
    </div>
    ${renderReportFooter('dre')}`;
  }

  // ─── LIVRO RAZÃO ─────────────────────────────────────────────────────────
  function renderRazao() {
    const { contas, empresas, contadores } = Store.getState();
    const analiticas = contas.filter(c=>c.aceitaLancamento).sort((a,b)=>a.codigo.localeCompare(b.codigo));
    const optContas = analiticas.map(c=>`<option value="${c.id}">${escape(c.codigo)} — ${escape(c.nome)}</option>`).join('');
    const empOpt = empresas.map(e => `<option value="${e.id}">${escape(e.razaoSocial)}</option>`).join('');
    const contOpt = contadores.map(c => `<option value="${c.id}">${escape(c.nome)}</option>`).join('');

    return `<div id="razao-wrapper">
      <div class="report-filters" style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;">
         <div style="flex:1;min-width:200px;"><label class="form-label">Empresa</label><select class="form-control" id="razao-empresa" onchange="PageRelatorios.atualizarRazao()"><option value="">Selecione...</option>${empOpt}</select></div>
         <div style="flex:1;min-width:200px;"><label class="form-label">Contador</label><select class="form-control" id="razao-contador" onchange="PageRelatorios.atualizarRazao()"><option value="">Selecione...</option>${contOpt}</select></div>
        <div><label class="form-label">Conta Contábil</label>
          <select class="form-control" id="razao-conta" onchange="PageRelatorios.atualizarRazao()" style="min-width:280px;">
            <option value="">Selecione uma conta...</option>${optContas}
          </select>
        </div>
        <div><label class="form-label">Ano</label>
          <select class="form-control" id="razao-ano" onchange="PageRelatorios.atualizarRazao()">${anoOptions(String(new Date().getFullYear()))}</select>
        </div>
        <div><label class="form-label">Mês</label>
          <select class="form-control" id="razao-mes" onchange="PageRelatorios.atualizarRazao()">${mesOptions('')}</select>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="window.print()" style="align-self:flex-end;height:38px;">🖨️ Imprimir</button>
      </div>
      <div id="razao-content"><div class="empty-state"><div class="empty-icon">📖</div><h3>Selecione uma conta</h3></div></div>
    </div>`;
  }

  function atualizarRazao() {
    const contaId = document.getElementById('razao-conta')?.value;
    if (!contaId) return;
    const { contas, lancamentos } = Store.getState();
    const conta = contas.find(c => c.id === contaId);
    if (!conta) return;
    const ano = parseInt(document.getElementById('razao-ano')?.value || new Date().getFullYear());
    const mes = document.getElementById('razao-mes')?.value || '';
    const de = dateFiltro('de', ano, mes);
    const ate = dateFiltro('ate', ano, mes);

    // Filter entries that have this account
    const lancsFiltrados = lancamentos
      .filter(l => l.data >= de && l.data <= ate && (l.partidas||[]).some(p => p.contaId === contaId))
      .sort((a,b) => a.data.localeCompare(b.data));

    let saldo = calcSaldo(conta, new Date(de).toISOString().slice(0,10).replace(/\d+$/, d => String(parseInt(d)-1).padStart(2,'0')), null);
    let totalDeb = 0, totalCred = 0;

    const rows = lancsFiltrados.map(l => {
      const partida = l.partidas.find(p => p.contaId === contaId);
      if (!partida) return '';
      const isDeb = partida.tipo === 'DEBITO';
      if (conta.natureza === 'DEVEDORA') { saldo += isDeb ? partida.valor : -partida.valor; }
      else { saldo += isDeb ? -partida.valor : partida.valor; }
      if (isDeb) totalDeb += partida.valor; else totalCred += partida.valor;
      return `<tr>
        <td>${formatarData(l.data)}</td>
        <td class="td-code">${escape(l.documento||'—')}</td>
        <td>${escape(l.historico)}</td>
        <td class="td-money" style="color:#1d4ed8">${isDeb?formatarMoeda(partida.valor):''}</td>
        <td class="td-money" style="color:#065f46">${!isDeb?formatarMoeda(partida.valor):''}</td>
        <td class="td-money" style="font-weight:700;color:${saldo>=0?'#1e293b':'#ef4444'}">${formatarMoeda(saldo)}</td>
      </tr>`;
    }).join('');

    document.getElementById('razao-content').innerHTML = `
    ${renderReportHeader('LIVRO RAZÃO (' + escape(conta.codigo) + ' - ' + escape(conta.nome) + ')', periodoLabel(ano, mes), 'razao')}
    <div class="report-section">
      <div class="report-section-title">RAZÃO DA CONTA: ${escape(conta.codigo)} — ${escape(conta.nome)}</div>
      <div class="table-wrapper">
        <table>
          <thead><tr><th>Data</th><th>Documento</th><th>Histórico</th><th style="text-align:right;">Débito</th><th style="text-align:right;">Crédito</th><th style="text-align:right;">Saldo</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="6" style="text-align:center;padding:20px;color:#94a3b8;">Nenhum lançamento no período</td></tr>'}</tbody>
          <tfoot><tr style="background:#1e293b;color:#fff;font-weight:700;">
            <td colspan="3" style="padding:10px 14px;">TOTAIS DO PERÍODO</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalDeb)}</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(totalCred)}</td>
            <td style="text-align:right;padding:10px 14px;">${formatarMoeda(saldo)}</td>
          </tr></tfoot>
        </table>
      </div>
    </div>
    ${renderReportFooter('razao')}`;
  }

  // ─── Tab rendering ────────────────────────────────────────────────────────
  let activeTab = 'balanco';

  function render() {
    const tabs = [
      { id:'balanco', label:'⚖️ Balanço Patrimonial' },
      { id:'balancete', label:'📋 Balancete Mensal' },
      { id:'dre', label:'📈 DRE' },
      { id:'razao', label:'📖 Livro Razão' },
    ];
    return `
    <div class="card-header" style="margin-bottom:0;">
      <div>
        <div class="card-title">📊 Relatórios Contábeis</div>
        <div class="card-subtitle">Selecione o relatório desejado</div>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="window.print()">🖨️ Imprimir</button>
    </div>
    <div class="tabs" style="margin-top:16px;">
      ${tabs.map(t=>`<button class="tab-btn ${activeTab===t.id?'active':''}" onclick="PageRelatorios.switchTab('${t.id}')">${t.label}</button>`).join('')}
    </div>
    <div id="relatorio-tab-content">
      ${renderTab(activeTab)}
    </div>`;
  }

  function renderTab(tab) {
    if (tab==='balanco') return renderBalanco();
    if (tab==='balancete') return renderBalancete();
    if (tab==='dre') return renderDRE();
    if (tab==='razao') return renderRazao();
    return '';
  }

  function switchTab(tab) {
    activeTab = tab;
    App.renderPage('relatorios');
  }
  return {
    render, switchTab,
    atualizarBalanco, atualizarBalancete, atualizarDRE, atualizarRazao
  };
})();
