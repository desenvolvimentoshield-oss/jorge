// utils.js - Utility functions
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function validarCPF(cpf) {
  cpf = cpf.replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cpf[i]) * (10 - i);
  let r = (sum * 10) % 11; if (r >= 10) r = 0;
  if (r !== parseInt(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cpf[i]) * (11 - i);
  r = (sum * 10) % 11; if (r >= 10) r = 0;
  return r === parseInt(cpf[10]);
}

function validarCNPJ(cnpj) {
  cnpj = cnpj.replace(/\D/g, '');
  if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;
  let t = 12, n = cnpj.substring(0, t), d = cnpj.substring(t), s = 0, p = t - 7;
  for (let i = t; i >= 1; i--) { s += parseInt(n.charAt(t - i)) * p--; if (p < 2) p = 9; }
  let r = s % 11 < 2 ? 0 : 11 - s % 11;
  if (r !== parseInt(d.charAt(0))) return false;
  t++; n = cnpj.substring(0, t); s = 0; p = t - 7;
  for (let i = t; i >= 1; i--) { s += parseInt(n.charAt(t - i)) * p--; if (p < 2) p = 9; }
  r = s % 11 < 2 ? 0 : 11 - s % 11;
  return r === parseInt(d.charAt(1));
}

function formatarCNPJ(v) {
  v = v.replace(/\D/g, '');
  return v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}
function formatarCPF(v) {
  v = v.replace(/\D/g, '');
  return v.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
}
function formatarMoeda(v) {
  return new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format(v || 0);
}
function formatarData(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('pt-BR');
}
function dataHoje() {
  return new Date().toISOString().slice(0, 10);
}
function mesAno(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return `${String(dt.getMonth()+1).padStart(2,'0')}/${dt.getFullYear()}`;
}
function maskCNPJ(v) {
  v = v.replace(/\D/g,'');
  if (v.length > 14) v = v.slice(0,14);
  v = v.replace(/^(\d{2})(\d)/,'$1.$2');
  v = v.replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3');
  v = v.replace(/\.(\d{3})(\d)/,'.$1/$2');
  v = v.replace(/(\d{4})(\d)/,'$1-$2');
  return v;
}
function maskCPF(v) {
  v = v.replace(/\D/g,'');
  if (v.length > 11) v = v.slice(0,11);
  v = v.replace(/(\d{3})(\d)/,'$1.$2');
  v = v.replace(/(\d{3})\.(\d{3})(\d)/,'$1.$2.$3');
  v = v.replace(/\.(\d{3})(\d)/,'.$1-$2');
  return v;
}
function escape(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
