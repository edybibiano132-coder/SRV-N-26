import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conectarBanco } from '../database.js';
import { criarServidor } from '../server.js';

test('API: cadastro, listagem, exclusão, validação, isolamento e persistência', async () => {
  const pasta = await mkdtemp(join(tmpdir(), 'findash-'));
  process.env.SQLITE_PATH = join(pasta, 'teste.sqlite');
  delete process.env.DATABASE_URL;
  let banco = await conectarBanco();
  let servidor = criarServidor(banco);
  await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const usuario = randomUUID();
  const outro = randomUUID();
  const pedir = (rota = '', metodo = 'GET', dados, chave = usuario) => fetch(`${base}/api/transacoes${rota}`, {
    method: metodo, headers: { 'X-Usuario': chave, 'Content-Type': 'application/json' }, body: dados === undefined ? undefined : JSON.stringify(dados)
  });
  try {
    assert.equal((await fetch(base)).status, 200);
    assert.equal((await fetch(`${base}/app.js`)).status, 200);
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
    assert.equal((await pedir('', 'GET', undefined, 'errado')).status, 400);
    assert.deepEqual(await (await pedir()).json(), []);
    let res = await pedir('', 'POST', { descricao: 'Bolsa', valor: 100000, tipo: 'receita' });
    assert.equal(res.status, 201);
    const receita = await res.json();
    res = await pedir('', 'POST', { descricao: 'Material', valor: 2599, tipo: 'despesa' });
    assert.equal(res.status, 201);
    const despesa = await res.json();
    assert.equal((await pedir('', 'POST', { descricao: 'Inválido', valor: -1, tipo: 'despesa' })).status, 400);
    const lista = await (await pedir()).json();
    assert.equal(lista.length, 2);
    assert.equal(lista[0].valor, 2599);
    assert.deepEqual(await (await pedir('', 'GET', undefined, outro)).json(), []);
    assert.equal((await pedir(`/${receita.id}`, 'DELETE', undefined, outro)).status, 404);
    assert.equal((await pedir(`/${despesa.id}`, 'DELETE')).status, 200);
    assert.equal((await pedir(`/${despesa.id}`, 'DELETE')).status, 404);
    await new Promise(resolve => servidor.close(resolve));
    await banco.fechar();
    banco = await conectarBanco();
    assert.deepEqual(JSON.parse(JSON.stringify(await banco.listar(usuario))), [receita]);
  } finally {
    if (servidor.listening) await new Promise(resolve => servidor.close(resolve));
    await banco.fechar();
    await rm(pasta, { recursive: true, force: true });
  }
});
