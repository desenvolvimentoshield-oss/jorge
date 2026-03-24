// pages/empresas.js
const PageEmpresas = (() => {

  function render() {
    const { empresas } = Store.getState();
    return `
    <div class="card-header">
      <div>
        <div class="card-title">🏢 Empresas Cadastradas</div>
        <div class="card-subtitle">${empresas.length} empresa(s) no sistema</div>
      </div>
      <button class="btn btn-primary" onclick="PageEmpresas.abrirModal()">＋ Nova Empresa</button>
    </div>
    ${empresas.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon">🏢</div>
        <h3>Nenhuma empresa cadastrada</h3>
        <p>Clique em "Nova Empresa" para começar</p>
      </div>` : `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>CNPJ</th><th>Razão Social</th><th>CNAE</th><th>Cidade/UF</th><th>Sócios</th><th></th>
          </tr>
        </thead>
        <tbody>
          ${empresas.map(e => `
          <tr>
            <td class="td-code">${escape(formatarCNPJ(e.cnpj))}</td>
            <td><strong>${escape(e.razaoSocial)}</strong></td>
            <td>${escape(e.cnae || '—')}</td>
            <td>${escape((e.endereco?.cidade || '—') + (e.endereco?.uf ? '/' + e.endereco.uf : ''))}</td>
            <td>${(e.socios||[]).map(s=>`<span style="font-size:11px;background:#f1f5f9;border-radius:4px;padding:2px 8px;">${escape(s.nome)}</span>`).join(' ')}</td>
            <td>
              <div class="td-actions">
                <button class="btn-icon" title="Editar" onclick="PageEmpresas.abrirModal('${e.id}')">✏️</button>
                <button class="btn-icon danger" title="Excluir" onclick="PageEmpresas.excluir('${e.id}')">🗑️</button>
              </div>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`}`;
  }

  function abrirModal(id) {
    const { empresas } = Store.getState();
    const emp = id ? empresas.find(e => e.id === id) : null;
    const socios = emp?.socios || [{ nome:'', cpf:'' }];
    const sociosHtml = socios.map((s, i) => socioRow(s, i)).join('');

    Modal.open(`${emp ? 'Editar' : 'Nova'} Empresa`,`
    <form id="form-empresa" onsubmit="PageEmpresas.salvar(event,'${id||''}')">
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label" style="display:flex;justify-content:space-between">
            <span>CNPJ *</span>
            <span id="emp-cnpj-status" style="color:#4f46e5;font-size:10px;"></span>
          </label>
          <input class="form-control" id="emp-cnpj" maxlength="18" placeholder="00.000.000/0000-00"
            oninput="this.value=maskCNPJ(this.value); if(this.value.length===18) PageEmpresas.buscarCNPJ(this.value);"
            value="${escape(emp?.cnpj||'')}" required>
        </div>
        <div class="form-group">
          <label class="form-label">CNAE</label>
          <input class="form-control" id="emp-cnae" placeholder="Ex: 6920-6/01" value="${escape(emp?.cnae||'')}">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Razão Social *</label>
        <input class="form-control" id="emp-razao" placeholder="Razão Social da empresa" value="${escape(emp?.razaoSocial||'')}" required>
      </div>
      <div style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.4px;margin-bottom:8px;margin-top:4px;">📍 Endereço</div>
      <div class="form-row form-row-3">
        <div class="form-group">
          <label class="form-label">CEP</label>
          <input class="form-control" id="emp-cep" maxlength="9" placeholder="00000-000" value="${escape(emp?.endereco?.cep||'')}">
        </div>
        <div class="form-group" style="grid-column:2/4">
          <label class="form-label">Logradouro</label>
          <input class="form-control" id="emp-logradouro" placeholder="Rua, Av..." value="${escape(emp?.endereco?.logradouro||'')}">
        </div>
      </div>
      <div class="form-row form-row-3">
        <div class="form-group">
          <label class="form-label">Número</label>
          <input class="form-control" id="emp-numero" value="${escape(emp?.endereco?.numero||'')}">
        </div>
        <div class="form-group">
          <label class="form-label">Complemento</label>
          <input class="form-control" id="emp-complemento" value="${escape(emp?.endereco?.complemento||'')}">
        </div>
        <div class="form-group">
          <label class="form-label">Bairro</label>
          <input class="form-control" id="emp-bairro" value="${escape(emp?.endereco?.bairro||'')}">
        </div>
      </div>
      <div class="form-row form-row-2">
        <div class="form-group">
          <label class="form-label">Cidade</label>
          <input class="form-control" id="emp-cidade" value="${escape(emp?.endereco?.cidade||'')}">
        </div>
        <div class="form-group">
          <label class="form-label">UF</label>
          <input class="form-control" id="emp-uf" maxlength="2" style="text-transform:uppercase" value="${escape(emp?.endereco?.uf||'')}">
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;margin-top:4px;">
        <div style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.4px;">👥 Sócios</div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="PageEmpresas.adicionarSocio()">＋ Sócio</button>
      </div>
      <div id="socios-container">${sociosHtml}</div>
      <div class="modal-footer" style="padding:0;margin-top:16px;">
        <button type="button" class="btn btn-ghost" onclick="Modal.close()">Cancelar</button>
        <button type="submit" class="btn btn-primary">💾 Salvar</button>
      </div>
    </form>`,'modal-lg');
  }

  function socioRow(s, i) {
    return `<div class="form-row form-row-2" id="socio-${i}" style="margin-bottom:8px;align-items:center;">
      <div class="form-group" style="margin:0">
        <input class="form-control" placeholder="Nome do sócio" value="${escape(s.nome||'')}" id="socio-nome-${i}">
      </div>
      <div style="display:flex;gap:8px;">
        <div class="form-group" style="margin:0;flex:1">
          <input class="form-control" placeholder="CPF" maxlength="14" oninput="this.value=maskCPF(this.value)" value="${escape(s.cpf||'')}" id="socio-cpf-${i}">
        </div>
        <button type="button" class="btn-icon danger" onclick="PageEmpresas.removerSocio(${i})" style="align-self:center">🗑️</button>
      </div>
    </div>`;
  }

  function adicionarSocio() {
    const c = document.getElementById('socios-container');
    const i = c.children.length;
    c.insertAdjacentHTML('beforeend', socioRow({nome:'',cpf:''}, i));
  }

  function removerSocio(i) {
    const el = document.getElementById(`socio-${i}`);
    if (el) el.remove();
  }

  function coletarSocios() {
    const c = document.getElementById('socios-container');
    const socios = [];
    c.querySelectorAll('[id^="socio-nome-"]').forEach((el, i) => {
      const nome = el.value.trim();
      const cpf = document.getElementById(`socio-cpf-${i}`)?.value.trim() || '';
      if (nome) socios.push({ nome, cpf });
    });
    return socios;
  }

  function salvar(e, id) {
    e.preventDefault();
    const cnpj = document.getElementById('emp-cnpj').value.replace(/\D/g,'');
    if (!validarCNPJ(cnpj)) { alert('CNPJ inválido!'); return; }
    const emp = {
      ...(id ? { id } : {}),
      cnpj,
      razaoSocial: document.getElementById('emp-razao').value.trim(),
      cnae: document.getElementById('emp-cnae').value.trim(),
      endereco: {
        cep: document.getElementById('emp-cep').value.trim(),
        logradouro: document.getElementById('emp-logradouro').value.trim(),
        numero: document.getElementById('emp-numero').value.trim(),
        complemento: document.getElementById('emp-complemento').value.trim(),
        bairro: document.getElementById('emp-bairro').value.trim(),
        cidade: document.getElementById('emp-cidade').value.trim(),
        uf: document.getElementById('emp-uf').value.trim().toUpperCase(),
      },
      socios: coletarSocios()
    };
    Store.salvarEmpresa(emp);
    Modal.close();
    toast('Empresa salva com sucesso!', 'success');
    App.renderPage('empresas');
  }

  function excluir(id) {
    if (!confirm('Deseja excluir esta empresa?')) return;
    Store.excluirEmpresa(id);
    toast('Empresa excluída.', 'info');
    App.renderPage('empresas');
  }

  async function buscarCNPJ(cnpjFormatado) {
    const cnpj = cnpjFormatado.replace(/\D/g, '');
    if (!validarCNPJ(cnpj)) return;

    const statusEl = document.getElementById('emp-cnpj-status');
    if (statusEl) statusEl.textContent = 'Buscando dados...';

    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`);
      if (!response.ok) throw new Error('CNPJ não encontrado na base pública');
      
      const data = await response.json();
      preencherDadosCNPJ(data, 'brasilapi');

    } catch (error) {
      console.error('Erro ao buscar CNPJ:', error);
      if (statusEl) {
        statusEl.textContent = 'CNPJ não encontrado';
        statusEl.style.color = '#ef4444';
        setTimeout(() => { if (statusEl.textContent === 'CNPJ não encontrado') statusEl.textContent = ''; }, 3000);
      }
    }
  }

  function preencherDadosCNPJ(data, source) {
    const statusEl = document.getElementById('emp-cnpj-status');
    if (statusEl) {
      statusEl.textContent = '✅ Dados encontrados';
      statusEl.style.color = '#10b981';
      setTimeout(() => { if (statusEl.textContent === '✅ Dados encontrados') statusEl.textContent = ''; }, 3000);
    }

    if (source === 'receitaws') {
      const razaoEl = document.getElementById('emp-razao');
      if (razaoEl && !razaoEl.value) razaoEl.value = data.nome || '';

      const cnaeEl = document.getElementById('emp-cnae');
      if (cnaeEl && !cnaeEl.value && data.atividade_principal && data.atividade_principal[0]) {
        cnaeEl.value = data.atividade_principal[0].code || '';
      }

      const cepEl = document.getElementById('emp-cep');
      if (cepEl && !cepEl.value) cepEl.value = (data.cep || '').replace(/\D/g, '').replace(/^(\d{5})(\d{3})$/, '$1-$2');

      const logradouroEl = document.getElementById('emp-logradouro');
      if (logradouroEl && !logradouroEl.value) logradouroEl.value = data.logradouro || '';

      const numeroEl = document.getElementById('emp-numero');
      if (numeroEl && !numeroEl.value) numeroEl.value = data.numero || '';

      const complementoEl = document.getElementById('emp-complemento');
      if (complementoEl && !complementoEl.value) complementoEl.value = data.complemento || '';

      const bairroEl = document.getElementById('emp-bairro');
      if (bairroEl && !bairroEl.value) bairroEl.value = data.bairro || '';

      const cidadeEl = document.getElementById('emp-cidade');
      if (cidadeEl && !cidadeEl.value) cidadeEl.value = data.municipio || '';

      const ufEl = document.getElementById('emp-uf');
      if (ufEl && !ufEl.value) ufEl.value = data.uf || '';

      // Sócios
      if (data.qsa && data.qsa.length > 0) {
        const sociosNomeInputs = document.querySelectorAll('[id^="socio-nome-"]');
        // Se só tem 1 sócio em branco, podemos preencher, senão não sobrescrevemos
        if (sociosNomeInputs.length === 1 && !sociosNomeInputs[0].value) {
          sociosNomeInputs[0].value = data.qsa[0].nome || '';
          
          // Adicionar os demais
          for (let i = 1; i < data.qsa.length; i++) {
            const container = document.getElementById('socios-container');
            const idx = container.children.length;
            container.insertAdjacentHTML('beforeend', socioRow({nome: data.qsa[i].nome, cpf: ''}, idx));
          }
        }
      }
    } else if (source === 'brasilapi') {
      const razaoEl = document.getElementById('emp-razao');
      if (razaoEl && !razaoEl.value) razaoEl.value = data.razao_social || '';

      const cnaeEl = document.getElementById('emp-cnae');
      if (cnaeEl && !cnaeEl.value) cnaeEl.value = data.cnae_fiscal_descricao || data.cnae_fiscal || '';

      const cepEl = document.getElementById('emp-cep');
      if (cepEl && !cepEl.value) cepEl.value = (String(data.cep) || '').replace(/\D/g, '').replace(/^(\d{5})(\d{3})$/, '$1-$2');

      const logradouroEl = document.getElementById('emp-logradouro');
      if (logradouroEl && !logradouroEl.value) logradouroEl.value = data.logradouro || '';

      const numeroEl = document.getElementById('emp-numero');
      if (numeroEl && !numeroEl.value) numeroEl.value = data.numero || '';

      const complementoEl = document.getElementById('emp-complemento');
      if (complementoEl && !complementoEl.value) complementoEl.value = data.complemento || '';

      const bairroEl = document.getElementById('emp-bairro');
      if (bairroEl && !bairroEl.value) bairroEl.value = data.bairro || '';

      const cidadeEl = document.getElementById('emp-cidade');
      if (cidadeEl && !cidadeEl.value) cidadeEl.value = data.municipio || '';

      const ufEl = document.getElementById('emp-uf');
      if (ufEl && !ufEl.value) ufEl.value = data.uf || '';
      
      // BrasilAPI retorna sócios em data.qsa também
      if (data.qsa && data.qsa.length > 0) {
        const sociosNomeInputs = document.querySelectorAll('[id^="socio-nome-"]');
        if (sociosNomeInputs.length === 1 && !sociosNomeInputs[0].value) {
          sociosNomeInputs[0].value = data.qsa[0].nome_socio || '';
          for (let i = 1; i < data.qsa.length; i++) {
            const container = document.getElementById('socios-container');
            const idx = container.children.length;
            container.insertAdjacentHTML('beforeend', socioRow({nome: data.qsa[i].nome_socio, cpf: ''}, idx));
          }
        }
      }
    }
  }

  return { render, abrirModal, salvar, excluir, adicionarSocio, removerSocio, buscarCNPJ };
})();
