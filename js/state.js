// state.js - Central State Management & Cloud Sync

// Inicialização segura da instância global
// Usamos window.supabaseClient para centralizar e evitar sombreamento da lib global 'supabase'
const supabaseUrl = 'https://swkndgqclkbujxlosjgd.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3a25kZ3FjbGtidWp4bG9zamdkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM5NDcwMjAsImV4cCI6MjA4OTUyMzAyMH0.YV2fHwuxBgJwaC5qHe-qvxF5cVqP5edDWgqKh54PrMM';

if (!window.supabase) {
  console.error('Supabase library not loaded! Check index.html script order.');
}

const _supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
window.supabaseClient = _supabase; 

const Store = (() => {
  let state = {
    empresas: [], contadores: [], contas: [], lancamentos: [],
    usuarios_criados: [], // Para o admin ver quem ele cadastrou
    empresaSelecionadaId: null, exercicio: new Date().getFullYear()
  };
  const listeners = [];

  async function saveCloud() {
    try {
      const { data: { session } } = await _supabase.auth.getSession();
      if (!session) return;
      // Garante que não estamos salvando um estado vazio por erro de carregamento
      if (state.contas.length === 0) return; 
      
      const { error } = await _supabase.from('user_data').upsert({ 
        id: session.user.id, 
        state,
        updated_at: new Date().toISOString()
      });
      if (error) throw error;
    } catch(e) { console.error('Cloud Sync Error', e); }
  }

  function save() { 
    try { localStorage.setItem('contasync_cache', JSON.stringify(state)); } catch(e) {} 
    saveCloud();
  }
  
  function notify() { listeners.forEach(fn => fn(state)); }
  function subscribe(fn) { listeners.push(fn); }
  function getState() { return state; }


  async function initDb(user) {
    // Reset inicial para garantir que não haja vazamento de dados de sessão anterior
    state = { empresas: [], contadores: [], contas: [], lancamentos: [], usuarios_criados: [] };
    
    try {
      const { data, error } = await _supabase.from('user_data').select('state').eq('id', user.id).single();
      
      if (data && data.state) {
        state = { ...state, ...data.state };
      } else {
        // Usuário novo: Inicia com o Plano de Contas padrão limpo (de data.js)
        state.contas = JSON.parse(JSON.stringify(PLANO_CONTAS_PADRAO));
        await saveCloud();
      }
    } catch (err) {
      console.error('Erro ao carregar dados do usuário:', err);
      // Se der erro (ex: tabela não existe), ainda assim inicia o plano padrão
      if (typeof PLANO_CONTAS_PADRAO !== 'undefined') {
        state.contas = JSON.parse(JSON.stringify(PLANO_CONTAS_PADRAO));
      }
    }
    notify();
  }

  // Multi-Tenant Admin Features via REST to not mess up current session
  async function cloudCreateUser(email, password) {
    const res = await fetch(`${supabaseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: { 'apikey': supabaseKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const parsed = await res.json();
    if (!res.ok) throw new Error(parsed.msg || 'Erro na criação do usuário');
    
    // Store reference in Admin profile
    if (!state.usuarios_criados) state.usuarios_criados = [];
    state.usuarios_criados.push({ id: parsed.id || gerarId(), email, createdAt: dataHoje() });
    save();
  }

  function cloudDeleteUserRef(id) {
    if (!state.usuarios_criados) return;
    state.usuarios_criados = state.usuarios_criados.filter(u => u.id !== id);
    save();
  }

  // ── EMPRESAS ──────────────────────────────────────────────
  function salvarEmpresa(emp) {
    if (emp.id && state.empresas.find(e => e.id === emp.id)) {
      state.empresas = state.empresas.map(e => e.id === emp.id ? emp : e);
    } else { emp.id = gerarId(); state.empresas.push(emp); }
    save(); notify(); return emp;
  }
  function excluirEmpresa(id) {
    state.empresas = state.empresas.filter(e => e.id !== id);
    if (state.empresaSelecionadaId === id) state.empresaSelecionadaId = null;
    save(); notify();
  }

  // ── CONTADORES ────────────────────────────────────────────
  function salvarContador(c) {
    if (c.id && state.contadores.find(x => x.id === c.id)) {
      state.contadores = state.contadores.map(x => x.id === c.id ? c : x);
    } else { c.id = gerarId(); state.contadores.push(c); }
    save(); notify(); return c;
  }
  function excluirContador(id) {
    state.contadores = state.contadores.filter(c => c.id !== id);
    save(); notify();
  }

  // ── CONTAS ────────────────────────────────────────────────
  function salvarConta(conta) {
    // inherit tipo/natureza from parent
    if (conta.parentId && !conta.tipo) {
      const p = state.contas.find(c => c.id === conta.parentId);
      if (p) { conta.tipo = p.tipo; conta.natureza = p.natureza; }
    }
    if (conta.id && state.contas.find(c => c.id === conta.id)) {
      state.contas = state.contas.map(c => c.id === conta.id ? conta : c);
    } else { if (!conta.id) conta.id = gerarId(); state.contas.push(conta); }
    save(); notify(); return conta;
  }
  function excluirConta(id) {
    const target = state.contas.find(c => c.id === id);
    if (!target) return false;
    const hasChildren = state.contas.some(c => c.parentId === id);
    if (hasChildren) { alert('Não é possível excluir uma conta que possui subcontas.'); return false; }
    const temLanc = state.lancamentos.some(l => l.partidas && l.partidas.some(p => p.contaId === id));
    if (temLanc) { alert('Não é possível excluir uma conta que possui lançamentos.'); return false; }
    
    const parentId = target.parentId;
    state.contas = state.contas.filter(c => c.id !== id);
    
    if (parentId) {
      const parent = state.contas.find(c => c.id === parentId);
      const siblings = state.contas.filter(c => c.parentId === parentId).sort((a,b) => {
         const numA = parseInt(a.codigo.split('.').pop(), 10);
         const numB = parseInt(b.codigo.split('.').pop(), 10);
         return numA - numB;
      });
      siblings.forEach((sib, index) => {
        const nextNum = index + 1;
        const oldCode = sib.codigo;
        let newCode = '';
        if (parent.nivel >= 3) {
           newCode = parent.codigo + '.' + String(nextNum).padStart(3, '0');
        } else {
           newCode = parent.codigo + '.' + nextNum;
        }
        
        if (sib.codigo !== newCode) {
           sib.codigo = newCode;
           updateChildrenPrefix(sib.id, newCode, oldCode);
        }
      });
    }
    
    save(); notify(); return true;
  }

  function updateChildrenPrefix(parentId, newParentCode, oldParentCode) {
    const children = state.contas.filter(c => c.parentId === parentId);
    children.forEach(c => {
      const oldCode = c.codigo;
      if (c.codigo.startsWith(oldParentCode + '.')) {
         c.codigo = newParentCode + c.codigo.substring(oldParentCode.length);
         updateChildrenPrefix(c.id, c.codigo, oldCode);
      }
    });
  }
  function resetarPlano() {
    if (typeof PLANO_CONTAS_PADRAO !== 'undefined') {
      state.contas = JSON.parse(JSON.stringify(PLANO_CONTAS_PADRAO));
      save(); notify();
    }
  }

  // ── LANÇAMENTOS ───────────────────────────────────────────
  function salvarLancamento(lanc) {
    const totalDeb = lanc.partidas.filter(p => p.tipo === 'DEBITO').reduce((a,p)=>a+p.valor,0);
    const totalCred = lanc.partidas.filter(p => p.tipo === 'CREDITO').reduce((a,p)=>a+p.valor,0);
    if (Math.abs(totalDeb - totalCred) > 0.01) {
      alert(`Lançamento desequilibrado!\nDébitos: ${formatarMoeda(totalDeb)}\nCréditos: ${formatarMoeda(totalCred)}`);
      return false;
    }
    if (lanc.id && state.lancamentos.find(l => l.id === lanc.id)) {
      state.lancamentos = state.lancamentos.map(l => l.id === lanc.id ? lanc : l);
    } else { lanc.id = gerarId(); lanc.numero = state.lancamentos.length + 1; state.lancamentos.push(lanc); }
    save(); notify(); return lanc;
  }
  function excluirLancamento(id) {
    state.lancamentos = state.lancamentos.filter(l => l.id !== id);
    save(); notify();
  }

  // ── REPORTS: Account Balance ──────────────────────────────
  function calcularDRE(ate, de, empresaId) {
    // Calcula Receitas (3) - Despesas (4) no período
    let receitas = 0;
    let despesas = 0;
    state.lancamentos.forEach(l => {
      if (!l.data) return;
      if (empresaId && String(l.empresaId) !== String(empresaId)) return;
      if (ate && l.data > ate) return;
      if (de && l.data < de) return;
      (l.partidas || []).forEach(p => {
        const conta = state.contas.find(c => c.id === p.contaId);
        if (!conta) return;
        if (conta.tipo === 'RECEITA') {
          receitas += (conta.natureza === 'CREDORA') ? (p.tipo === 'CREDITO' ? p.valor : -p.valor) : (p.tipo === 'DEBITO' ? p.valor : -p.valor);
        } else if (conta.tipo === 'DESPESA') {
          despesas += (conta.natureza === 'DEVEDORA') ? (p.tipo === 'DEBITO' ? p.valor : -p.valor) : (p.tipo === 'CREDITO' ? p.valor : -p.valor);
        }
      });
    });
    return receitas - despesas;
  }

  function calcularSaldoConta(contaId, ate, de, empresaId) {
    const conta = state.contas.find(c => c.id === contaId);
    if (!conta) return 0;
    
    let deb = 0, cred = 0;
    state.lancamentos.forEach(l => {
      if (!l.data) return;
      if (empresaId && String(l.empresaId) !== String(empresaId)) return;
      if (ate && l.data > ate) return;
      if (de && l.data < de) return;
      (l.partidas || []).forEach(p => {
        if (p.contaId === contaId) {
          if (p.tipo === 'DEBITO') deb += p.valor;
          else cred += p.valor;
        }
      });
    });
    
    let saldo = conta.natureza === 'DEVEDORA' ? deb - cred : cred - deb;
    
    // Inject DRE result into Lucros Acumulados (Account 2.3.2.001)
    if (contaId === '2.3.2.001') {
      const resultadoDRE = calcularDRE(ate, de, empresaId);
      saldo += resultadoDRE; // Nature in 2.3.2.001 is CREDORA. Positive result (profit) = + Credit, Negative (loss) = - Credit (Debit equivalent)
    }

    return saldo;
  }

  function calcularSaldoGrupo(parentId, ate, de, empresaId) {
    // Recursively sum balances of all leaf accounts under parentId
    const children = state.contas.filter(c => c.parentId === parentId);
    if (children.length === 0) return calcularSaldoConta(parentId, ate, de, empresaId);
    return children.reduce((sum, c) => sum + calcularSaldoGrupo(c.id, ate, de, empresaId), 0);
  }

  function getMovimentos(contaId, de, ate, empresaId) {
    let deb = 0, cred = 0;
    state.lancamentos.forEach(l => {
      if (!l.data) return;
      if (empresaId && String(l.empresaId) !== String(empresaId)) return;
      if (de && l.data < de) return;
      if (ate && l.data > ate) return;
      (l.partidas || []).forEach(p => {
        if (p.contaId === contaId) {
          if (p.tipo === 'DEBITO') deb += p.valor;
          else cred += p.valor;
        }
      });
    });
    return { debitos: deb, creditos: cred };
  }

  return {
    getState, subscribe, initDb, save,
    cloudCreateUser, cloudDeleteUserRef,
    salvarEmpresa, excluirEmpresa,
    salvarContador, excluirContador,
    salvarConta, excluirConta, resetarPlano,
    salvarLancamento, excluirLancamento,
    calcularSaldoConta, calcularSaldoGrupo, getMovimentos
  };
})();

