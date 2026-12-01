// No Render usamos PostgreSQL. Localmente, SQLite facilita a execução.
const schema = (id) => `CREATE TABLE IF NOT EXISTS transacoes (
  id ${id},
  usuario VARCHAR(36) NOT NULL,
  descricao VARCHAR(120) NOT NULL,
  valor INTEGER NOT NULL CHECK (valor > 0),
  tipo VARCHAR(7) NOT NULL CHECK (tipo IN ('receita', 'despesa'))
)`;

export async function conectarBanco() {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query(schema('SERIAL PRIMARY KEY'));
    return {
      async listar(usuario) {
        const r = await pool.query('SELECT id, descricao, valor, tipo FROM transacoes WHERE usuario = $1 ORDER BY id DESC', [usuario]);
        return r.rows;
      },
      async cadastrar(usuario, descricao, valor, tipo) {
        const r = await pool.query('INSERT INTO transacoes (usuario, descricao, valor, tipo) VALUES ($1, $2, $3, $4) RETURNING id, descricao, valor, tipo', [usuario, descricao, valor, tipo]);
        return r.rows[0];
      },
      async excluir(usuario, id) {
        const r = await pool.query('DELETE FROM transacoes WHERE usuario = $1 AND id = $2', [usuario, id]);
        return r.rowCount > 0;
      },
      async verificar() { await pool.query('SELECT 1'); },
      async fechar() { await pool.end(); }
    };
  }
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(process.env.SQLITE_PATH || 'findash.sqlite');
  db.exec(schema('INTEGER PRIMARY KEY AUTOINCREMENT'));
  return {
    async listar(usuario) {
      return db.prepare('SELECT id, descricao, valor, tipo FROM transacoes WHERE usuario = ? ORDER BY id DESC').all(usuario);
    },
    async cadastrar(usuario, descricao, valor, tipo) {
      return db.prepare('INSERT INTO transacoes (usuario, descricao, valor, tipo) VALUES (?, ?, ?, ?) RETURNING id, descricao, valor, tipo').get(usuario, descricao, valor, tipo);
    },
    async excluir(usuario, id) {
      return db.prepare('DELETE FROM transacoes WHERE usuario = ? AND id = ?').run(usuario, id).changes > 0;
    },
    async verificar() { db.prepare('SELECT 1').get(); },
    async fechar() { db.close(); }
  };
}
