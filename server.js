import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { conectarBanco } from './database.js';

const arquivos = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8']
};

function json(res, status, dados) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(dados));
}

async function lerCorpo(req) {
  let corpo = '';
  for await (const parte of req) {
    corpo += parte;
    if (corpo.length > 8192) throw new Error('Corpo muito grande');
  }
  return JSON.parse(corpo);
}

export function criarServidor(banco) {
  return http.createServer(async (req, res) => {
    const rota = (req.url || '/').split('?')[0];
    const metodo = req.method;
    try {
      if (metodo === 'GET' && Object.hasOwn(arquivos, rota)) {
        const [nome, tipo] = arquivos[rota];
        const conteudo = await readFile(new URL(`./public/${nome}`, import.meta.url));
        res.writeHead(200, { 'Content-Type': tipo, 'X-Content-Type-Options': 'nosniff' });
        return res.end(conteudo);
      }
      if (metodo === 'GET' && rota === '/api/health') {
        await banco.verificar();
        return json(res, 200, { status: 'ok' });
      }
      if (rota === '/api/transacoes' || /^\/api\/transacoes\/\d+$/.test(rota)) {
        // Identificador aleatório do navegador para separar dados de demonstração.
        const usuario = req.headers['x-usuario'];
        if (typeof usuario !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(usuario)) {
          return json(res, 400, { erro: 'Identificador inválido.' });
        }
        if (metodo === 'GET' && rota === '/api/transacoes') {
          return json(res, 200, await banco.listar(usuario));
        }
        if (metodo === 'POST' && rota === '/api/transacoes') {
          let dados;
          try { dados = await lerCorpo(req); } catch { return json(res, 400, { erro: 'JSON inválido.' }); }
          const descricao = typeof dados?.descricao === 'string' ? dados.descricao.trim() : '';
          const valor = dados?.valor;
          const tipo = dados?.tipo;
          // Guardamos dinheiro em centavos inteiros para evitar erros de arredondamento.
          if (!descricao || descricao.length > 120 || !Number.isInteger(valor) || valor <= 0 || valor > 999999999 || !['receita', 'despesa'].includes(tipo)) {
            return json(res, 400, { erro: 'Preencha descrição, valor positivo e tipo válido.' });
          }
          return json(res, 201, await banco.cadastrar(usuario, descricao, valor, tipo));
        }
        if (metodo === 'DELETE' && /^\/api\/transacoes\/\d+$/.test(rota)) {
          const id = Number(rota.split('/').pop());
          if (!Number.isInteger(id) || id < 1 || id > 2147483647) return json(res, 400, { erro: 'ID inválido.' });
          if (!await banco.excluir(usuario, id)) return json(res, 404, { erro: 'Transação não encontrada.' });
          return json(res, 200, { mensagem: 'Transação excluída.' });
        }
        return json(res, 405, { erro: 'Método não permitido.' });
      }
      return json(res, 404, { erro: 'Página não encontrada.' });
    } catch (erro) {
      console.error(erro.message);
      return json(res, 500, { erro: 'Erro interno. Tente novamente.' });
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const banco = await conectarBanco();
  const porta = Number(process.env.PORT || 3000);
  criarServidor(banco).listen(porta, '0.0.0.0', () => console.log(`FinDash disponível na porta ${porta}`));
}
