// Array local e elementos da interface (DOM).
const formulario = document.getElementById('formTransacao');
const lista = document.getElementById('listaTransacoes');
const estado = document.getElementById('estado');
const adicionar = document.getElementById('adicionar');
const chaveUsuario = 'findash-usuario';
let usuario = localStorage.getItem(chaveUsuario);
if (!usuario) {
  usuario = crypto.randomUUID();
  localStorage.setItem(chaveUsuario, usuario);
}
const chaveCache = `findash-transacoes-${usuario}`;
let transacoes = [];
try { transacoes = JSON.parse(localStorage.getItem(chaveCache) || '[]'); } catch { transacoes = []; }
if (!Array.isArray(transacoes)) transacoes = [];

function moeda(centavos) {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function mensagem(texto, erro = false) {
  estado.textContent = texto;
  estado.classList.toggle('erro', erro);
}

// RF02 e RF03: lista dinâmica e totais calculados com filter e reduce.
function renderizar() {
  const receitas = transacoes.filter(t => t.tipo === 'receita').reduce((total, t) => total + t.valor, 0);
  const despesas = transacoes.filter(t => t.tipo === 'despesa').reduce((total, t) => total + t.valor, 0);
  document.getElementById('totalReceitas').textContent = moeda(receitas);
  document.getElementById('totalDespesas').textContent = moeda(despesas);
  const saldo = document.getElementById('saldoTotal');
  saldo.textContent = moeda(receitas - despesas);
  saldo.classList.toggle('negativo', receitas < despesas);
  document.getElementById('quantidade').textContent = `${transacoes.length} registro(s)`;
  lista.replaceChildren();
  if (transacoes.length === 0) {
    const li = document.createElement('li');
    li.className = 'vazio';
    li.textContent = 'Nenhuma transação cadastrada.';
    lista.append(li);
  }
  transacoes.forEach(t => {
    const li = document.createElement('li');
    li.className = t.tipo;
    const info = document.createElement('div');
    info.className = 'info';
    const descricao = document.createElement('strong');
    descricao.textContent = t.descricao;
    const tipo = document.createElement('small');
    tipo.textContent = t.tipo === 'receita' ? 'Receita' : 'Despesa';
    info.append(descricao, tipo);
    const valor = document.createElement('span');
    valor.className = 'valor';
    valor.textContent = `${t.tipo === 'receita' ? '+' : '−'} ${moeda(t.valor)}`;
    const excluir = document.createElement('button');
    excluir.className = 'btn-excluir';
    excluir.textContent = 'Excluir';
    excluir.setAttribute('aria-label', `Excluir ${t.descricao}`);
    excluir.addEventListener('click', () => excluirTransacao(t.id, excluir));
    li.append(info, valor, excluir);
    lista.append(li);
  });
}

// RF05: cache no navegador e persistência principal no banco de dados pela API.
function salvar() {
  localStorage.setItem(chaveCache, JSON.stringify(transacoes));
  renderizar();
}
async function api(rota = '', metodo = 'GET', corpo) {
  const resposta = await fetch(`/api/transacoes${rota}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-Usuario': usuario },
    body: corpo === undefined ? undefined : JSON.stringify(corpo)
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || 'Falha na API.');
  return dados;
}
async function carregar() {
  adicionar.disabled = true;
  mensagem('Carregando transações...');
  try {
    transacoes = await api();
    salvar();
    mensagem('');
  } catch {
    mensagem('Não foi possível conectar. Exibindo dados salvos neste navegador.', true);
  } finally { adicionar.disabled = false; }
}

// RF01: captura o envio do formulário sem recarregar a página.
formulario.addEventListener('submit', async evento => {
  evento.preventDefault();
  const descricao = document.getElementById('descricao').value.trim();
  const valor = Math.round(Number(document.getElementById('valor').value) * 100);
  const tipo = document.getElementById('tipo').value;
  if (!descricao || !Number.isInteger(valor) || valor <= 0) return mensagem('Informe uma descrição e um valor positivo.', true);
  adicionar.disabled = true;
  try {
    const nova = await api('', 'POST', { descricao, valor, tipo });
    transacoes.unshift(nova);
    salvar();
    formulario.reset();
    mensagem('Transação cadastrada.');
  } catch (erro) { mensagem(erro.message, true); }
  finally { adicionar.disabled = false; }
});

// RF04: exclui pelo ID e atualiza os totais.
async function excluirTransacao(id, botao) {
  if (!confirm('Deseja excluir esta transação?')) return;
  botao.disabled = true;
  try {
    await api(`/${id}`, 'DELETE');
    transacoes = transacoes.filter(t => t.id !== id);
    salvar();
    mensagem('Transação excluída.');
  } catch (erro) { mensagem(erro.message, true); botao.disabled = false; }
}
renderizar();
carregar();
