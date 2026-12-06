const express = require('express');
const sqlite3 = require('sqlite3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuração do EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'templates'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'static')));

// Banco de dados SQLite
const db = new sqlite3.Database(path.join(__dirname, 'clientes.db'), (err) => {
  if (err) {
    console.error('Erro ao abrir banco de dados:', err.message);
    process.exit(1);
  }
  console.log('Conectado ao banco de dados SQLite.');
});

// Criar tabela de clientes se não existir
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS clientes (
      id TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      data_limite_contrato TEXT NOT NULL,
      tipo_servico TEXT,
      orgao_responsavel TEXT,
      data_criacao TEXT DEFAULT (datetime('now')),
      data_atualizacao TEXT DEFAULT (datetime('now'))
    )
  `);

  // Inserir alguns dados de exemplo
  db.run(`INSERT OR IGNORE INTO clientes (id, nome, data_limite_contrato, tipo_servico, orgao_responsavel) VALUES (?, ?, ?, ?, ?)`, [
    uuidv4(),
    'Consultoria Verde Ltda',
    '2025-12-31',
    'Consultoria ambiental',
    'IBAMA'
  ]);

  db.run(`INSERT OR IGNORE INTO clientes (id, nome, data_limite_contrato, tipo_servico, orgao_responsavel) VALUES (?, ?, ?, ?, ?)`, [
    uuidv4(),
    'Eco Soluções S/A',
    '2026-03-15',
    'Impacto ambiental',
    'IBAMA'
  ]);
});

// Rotas

// Página inicial - lista de clientes
app.get('/', (req, res) => {
  db.all(`SELECT * FROM clientes ORDER BY data_limite_contrato ASC`, (err, rows) => {
    if (err) {
      res.status(500).send('Erro ao carregar clientes');
      return;
    }
    res.render('index', { title: 'Gerenciador de Clientes', clientes: rows });
  });
});

// Página de cadastro
app.get('/cadastrar', (req, res) => {
  res.render('cadastrar', { title: 'Cadastrar Novo Cliente', cliente: null });
});

// Processar cadastro
app.post('/cadastrar', (req, res) => {
  const { nome, data_limite_contrato, tipo_servico, orgao_responsavel } = req.body;
  const id = uuidv4();

  db.run(
    `INSERT INTO clientes (id, nome, data_limite_contrato, tipo_servico, orgao_responsavel) VALUES (?, ?, ?, ?, ?)`,
    [id, nome, data_limite_contrato, tipo_servico, orgao_responsavel],
    (err) => {
      if (err) {
        res.status(500).send('Erro ao cadastrar cliente');
        return;
      }
      res.redirect('/');
    }
  );
});

// Página de editar cliente
app.get('/editar/:id', (req, res) => {
  db.get(`SELECT * FROM clientes WHERE id = ?`, [req.params.id], (err, row) => {
    if (err || !row) {
      res.status(404).send('Cliente não encontrado');
      return;
    }
    res.render('cadastrar', { title: 'Editar Cliente', cliente: row });
  });
});

// Processar edição
app.post('/editar/:id', (req, res) => {
  const { nome, data_limite_contrato, tipo_servico, orgao_responsavel } = req.body;

  db.run(
    `UPDATE clientes SET nome = ?, data_limite_contrato = ?, tipo_servico = ?, orgao_responsavel = ?, data_atualizacao = datetime('now') WHERE id = ?`,
    [nome, data_limite_contrato, tipo_servico, orgao_responsavel, req.params.id],
    (err) => {
      if (err) {
        res.status(500).send('Erro ao atualizar cliente');
        return;
      }
      res.redirect('/');
    }
  );
});

// Excluir cliente
app.post('/excluir/:id', (req, res) => {
  db.run(`DELETE FROM clientes WHERE id = ?`, [req.params.id], (err) => {
    if (err) {
      res.status(500).send('Erro ao excluir cliente');
      return;
    }
    res.redirect('/');
  });
});

// Buscar cliente por ID (para API)
app.get('/api/clientes/:id', (req, res) => {
  db.get(`SELECT * FROM clientes WHERE id = ?`, [req.params.id], (err, row) => {
    if (err || !row) {
      res.status(404).json({ error: 'Cliente não encontrado' });
      return;
    }
    res.json(row);
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});