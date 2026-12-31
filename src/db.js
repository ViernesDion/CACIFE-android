// src/db.js
// Camada de banco de dados do Cacife (SQLite local, dentro do celular).
//
// Regras de ouro deste arquivo:
//  1. Dinheiro é sempre guardado em CENTAVOS, como número inteiro (R$ 19,90 = 1990).
//  2. O saldo de uma conta NUNCA é guardado: ele é calculado a partir do saldo
//     inicial somado às receitas e subtraído das despesas.
//  3. Nenhuma tela é alterada por este arquivo. Ele só oferece funções.

import { Capacitor } from '@capacitor/core'
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'

const NOME_DO_BANCO = 'cacife'
const VERSAO_DO_ESQUEMA = 1

// Erros com mensagem pronta para mostrar à pessoa (os demais são erros técnicos).
export class ErroCacife extends Error {}

export const FORMAS_DE_MOVIMENTACAO = ['pix', 'dinheiro', 'debito', 'credito']
export const TIPOS_DE_MOVIMENTACAO = ['receita', 'despesa']

// As tabelas. "IF NOT EXISTS" faz o comando ser seguro de rodar toda vez que o
// app abre: se a tabela já existe, nada acontece.
// Obs.: para tabelas NOVAS no futuro (cartões, metas...) basta acrescentar aqui.
// Mudar colunas de tabelas já existentes exigirá uma migração, que faremos quando precisar.
const ESQUEMA = `
CREATE TABLE IF NOT EXISTS instituicoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cor TEXT,
  icone TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS contas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  instituicao_id INTEGER REFERENCES instituicoes(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL DEFAULT 'corrente',
  saldo_inicial_centavos INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS categorias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'despesa' CHECK (tipo IN ('receita', 'despesa', 'ambos')),
  cor TEXT,
  icone TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS movimentacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  descricao TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
  tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE RESTRICT,
  categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
  data TEXT NOT NULL,
  hora TEXT NOT NULL DEFAULT '00:00',
  forma TEXT NOT NULL CHECK (forma IN ('pix', 'dinheiro', 'debito', 'credito')),
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS configuracoes (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS metas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  objetivo_centavos INTEGER NOT NULL CHECK (objetivo_centavos > 0),
  prazo TEXT,
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS aportes_meta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  meta_id INTEGER NOT NULL REFERENCES metas(id) ON DELETE CASCADE,
  conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE RESTRICT,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos <> 0),
  data TEXT NOT NULL,
  hora TEXT NOT NULL DEFAULT '00:00',
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS desejos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
  prioridade TEXT NOT NULL DEFAULT 'media' CHECK (prioridade IN ('alta', 'media', 'baixa')),
  criado_em TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_aporte_meta ON aportes_meta(meta_id);
CREATE INDEX IF NOT EXISTS idx_aporte_conta ON aportes_meta(conta_id);
CREATE INDEX IF NOT EXISTS idx_mov_data ON movimentacoes(data);
CREATE INDEX IF NOT EXISTS idx_mov_conta ON movimentacoes(conta_id);
`

const CATEGORIAS_PADRAO = [
  ['Alimentação', 'despesa'],
  ['Moradia', 'despesa'],
  ['Transporte', 'despesa'],
  ['Saúde', 'despesa'],
  ['Lazer', 'despesa'],
  ['Salário', 'receita'],
  ['Outros', 'ambos'],
]

// ---------------------------------------------------------------------------
// Conexão
// ---------------------------------------------------------------------------

let conexao = null
let abrindo = null

// Usado apenas nos testes automáticos, para trocar o banco do celular por um de mentira.
export function definirConexaoParaTeste(nova) {
  conexao = nova
}

async function abrir() {
  if (conexao) return conexao
  if (!abrindo) {
    abrindo = (async () => {
      if (Capacitor.getPlatform() === 'web') {
        throw new Error('O banco SQLite só funciona no app Android. Teste pelo celular.')
      }
      const sqlite = new SQLiteConnection(CapacitorSQLite)
      // Se o app recarregar, a conexão pode já existir: reaproveitamos em vez de criar outra.
      const consistente = (await sqlite.checkConnectionsConsistency()).result
      const jaExiste = (await sqlite.isConnection(NOME_DO_BANCO, false)).result
      const db =
        consistente && jaExiste
          ? await sqlite.retrieveConnection(NOME_DO_BANCO, false)
          : await sqlite.createConnection(NOME_DO_BANCO, false, 'no-encryption', VERSAO_DO_ESQUEMA, false)
      await db.open()
      // Liga a checagem de ligações entre tabelas (ex.: não apagar conta que tem movimentações).
      await db.execute('PRAGMA foreign_keys = ON;', false)
      await db.execute(ESQUEMA)
      conexao = db
      return db
    })()
  }
  try {
    return await abrindo
  } finally {
    abrindo = null
  }
}

async function executar(sql, valores = []) {
  const db = await abrir()
  const resposta = await db.run(sql, valores)
  return resposta.changes ?? {}
}

async function consultar(sql, valores = []) {
  const db = await abrir()
  const resposta = await db.query(sql, valores)
  return resposta.values ?? []
}

export async function iniciarBanco() {
  await abrir()
}

// Verdadeiro dentro do app Android; falso se a página for aberta num navegador comum.
export function bancoDisponivel() {
  return Capacitor.getPlatform() !== 'web'
}

// ---------------------------------------------------------------------------
// Configurações simples (chave e valor), como o nome da pessoa
// ---------------------------------------------------------------------------

export async function lerConfiguracao(chave) {
  const linhas = await consultar('SELECT valor FROM configuracoes WHERE chave = ?', [chave])
  return linhas[0] ? linhas[0].valor : null
}

export async function salvarConfiguracao(chave, valor) {
  await executar(
    `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`,
    [chave, String(valor)],
  )
}

// ---------------------------------------------------------------------------
// Dinheiro e datas
// ---------------------------------------------------------------------------

// Converte o que a pessoa digitou ("1.234,56", "386,42", "19.9", 19.9) em centavos inteiros.
// Devolve NaN se não for um valor válido.
export function reaisParaCentavos(entrada) {
  if (typeof entrada === 'number') return Number.isFinite(entrada) ? Math.round(entrada * 100) : NaN
  let texto = String(entrada ?? '').trim().replace(/[^\d.,]/g, '')
  if (!texto) return NaN
  if (texto.includes(',')) {
    texto = texto.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(texto)) {
    texto = texto.replace(/\./g, '')
  }
  const numero = Number(texto)
  return Number.isFinite(numero) ? Math.round(numero * 100) : NaN
}

export function centavosParaReais(centavos) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((centavos ?? 0) / 100)
}

const doisDigitos = (n) => String(n).padStart(2, '0')

// Data e hora de HOJE no fuso do celular (não em UTC).
export function hojeISO() {
  const d = new Date()
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

export function horaAgora() {
  const d = new Date()
  return `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
}

// ---------------------------------------------------------------------------
// Instituições (bancos, carteiras... com nome livre)
// ---------------------------------------------------------------------------

const paraInstituicao = (l) => ({ id: l.id, nome: l.nome, cor: l.cor ?? null, icone: l.icone ?? null })

export async function criarInstituicao({ nome, cor = null, icone = null }) {
  const limpo = String(nome ?? '').trim()
  if (!limpo) throw new Error('Digite o nome da instituição.')
  const r = await executar('INSERT INTO instituicoes (nome, cor, icone) VALUES (?, ?, ?)', [limpo, cor, icone])
  return r.lastId
}

// Devolve o id da instituição com esse nome (sem diferenciar maiúsculas de minúsculas),
// criando-a se ainda não existir. Nome vazio devolve nulo.
export async function obterOuCriarInstituicao(nome) {
  const limpo = String(nome ?? '').trim()
  if (!limpo) return null
  const achadas = await consultar('SELECT id FROM instituicoes WHERE nome = ? COLLATE NOCASE', [limpo])
  if (achadas[0]) return achadas[0].id
  return criarInstituicao({ nome: limpo })
}

export async function listarInstituicoes() {
  const linhas = await consultar('SELECT * FROM instituicoes ORDER BY nome COLLATE NOCASE')
  return linhas.map(paraInstituicao)
}

export async function excluirInstituicao(id) {
  // As contas ligadas a ela continuam existindo, apenas ficam sem instituição.
  await executar('DELETE FROM instituicoes WHERE id = ?', [id])
}

// ---------------------------------------------------------------------------
// Contas
// ---------------------------------------------------------------------------

const paraConta = (l) => ({
  id: l.id,
  nome: l.nome,
  instituicaoId: l.instituicao_id ?? null,
  instituicaoNome: l.instituicao_nome ?? null,
  tipo: l.tipo,
  saldoInicialCentavos: l.saldo_inicial_centavos,
  saldoCentavos: l.saldo_centavos,
})

const SQL_CONTAS = `
SELECT c.*, i.nome AS instituicao_nome,
  c.saldo_inicial_centavos + COALESCE((
    SELECT SUM(CASE WHEN m.tipo = 'receita' THEN m.valor_centavos ELSE -m.valor_centavos END)
    FROM movimentacoes m WHERE m.conta_id = c.id
  ), 0) - COALESCE((
    SELECT SUM(a.valor_centavos) FROM aportes_meta a WHERE a.conta_id = c.id
  ), 0) AS saldo_centavos
FROM contas c
LEFT JOIN instituicoes i ON i.id = c.instituicao_id
`

export async function criarConta({ nome, instituicaoId = null, tipo = 'corrente', saldoInicialCentavos = 0 }) {
  const limpo = String(nome ?? '').trim()
  if (!limpo) throw new Error('Digite o nome da conta.')
  if (!Number.isInteger(saldoInicialCentavos)) throw new Error('O saldo inicial precisa estar em centavos inteiros.')
  const r = await executar(
    'INSERT INTO contas (nome, instituicao_id, tipo, saldo_inicial_centavos) VALUES (?, ?, ?, ?)',
    [limpo, instituicaoId, tipo, saldoInicialCentavos],
  )
  return r.lastId
}

export async function listarContas() {
  const linhas = await consultar(`${SQL_CONTAS} ORDER BY c.nome COLLATE NOCASE`)
  return linhas.map(paraConta)
}

export async function buscarConta(id) {
  const linhas = await consultar(`${SQL_CONTAS} WHERE c.id = ?`, [id])
  return linhas[0] ? paraConta(linhas[0]) : null
}

export async function atualizarConta({ id, nome, instituicaoId = null, tipo = 'corrente', saldoInicialCentavos = 0 }) {
  const limpo = String(nome ?? '').trim()
  if (!limpo) throw new Error('Digite o nome da conta.')
  await executar(
    'UPDATE contas SET nome = ?, instituicao_id = ?, tipo = ?, saldo_inicial_centavos = ? WHERE id = ?',
    [limpo, instituicaoId, tipo, saldoInicialCentavos, id],
  )
}

export async function excluirConta(id) {
  const [{ total }] = await consultar(
    `SELECT (SELECT COUNT(*) FROM movimentacoes WHERE conta_id = ?) + (SELECT COUNT(*) FROM aportes_meta WHERE conta_id = ?) AS total`,
    [id, id],
  )
  if (total > 0) {
    throw new Error('Esta conta tem movimentações. Apague ou mova as movimentações antes de excluí-la.')
  }
  await executar('DELETE FROM contas WHERE id = ?', [id])
}

export async function saldoTotalCentavos() {
  const contas = await listarContas()
  return contas.reduce((soma, conta) => soma + conta.saldoCentavos, 0)
}

// ---------------------------------------------------------------------------
// Categorias (livres)
// ---------------------------------------------------------------------------

const paraCategoria = (l) => ({ id: l.id, nome: l.nome, tipo: l.tipo, cor: l.cor ?? null, icone: l.icone ?? null })

export async function criarCategoria({ nome, tipo = 'despesa', cor = null, icone = null }) {
  const limpo = String(nome ?? '').trim()
  if (!limpo) throw new Error('Digite o nome da categoria.')
  const r = await executar('INSERT INTO categorias (nome, tipo, cor, icone) VALUES (?, ?, ?, ?)', [limpo, tipo, cor, icone])
  return r.lastId
}

// Devolve o id da categoria com esse nome (sem diferenciar maiúsculas de minúsculas),
// criando-a se ainda não existir. Nome vazio devolve nulo.
export async function obterOuCriarCategoria(nome, tipo = 'despesa') {
  const limpo = String(nome ?? '').trim()
  if (!limpo) return null
  const achadas = await consultar('SELECT id FROM categorias WHERE nome = ? COLLATE NOCASE', [limpo])
  if (achadas[0]) return achadas[0].id
  return criarCategoria({ nome: limpo, tipo })
}

export async function listarCategorias() {
  const linhas = await consultar('SELECT * FROM categorias ORDER BY nome COLLATE NOCASE')
  return linhas.map(paraCategoria)
}

export async function excluirCategoria(id) {
  // As movimentações dessa categoria ficam "sem categoria".
  await executar('DELETE FROM categorias WHERE id = ?', [id])
}

// Opcional: cria as categorias iniciais só se a tabela estiver vazia.
export async function criarCategoriasPadrao() {
  const [{ total }] = await consultar('SELECT COUNT(*) AS total FROM categorias')
  if (total > 0) return false
  for (const [nome, tipo] of CATEGORIAS_PADRAO) await criarCategoria({ nome, tipo })
  return true
}

// ---------------------------------------------------------------------------
// Movimentações
// ---------------------------------------------------------------------------

const paraMovimentacao = (l) => ({
  id: l.id,
  descricao: l.descricao,
  valorCentavos: l.valor_centavos,
  tipo: l.tipo,
  contaId: l.conta_id,
  contaNome: l.conta_nome ?? null,
  categoriaId: l.categoria_id ?? null,
  categoriaNome: l.categoria_nome ?? null,
  data: l.data,
  hora: l.hora,
  forma: l.forma,
})

function validarMovimentacao({ descricao, valorCentavos, tipo, contaId, data, forma }) {
  if (!String(descricao ?? '').trim()) throw new Error('Digite uma descrição.')
  if (!Number.isInteger(valorCentavos) || valorCentavos <= 0) throw new Error('Informe um valor maior que zero.')
  if (!TIPOS_DE_MOVIMENTACAO.includes(tipo)) throw new Error('Escolha se é receita ou despesa.')
  if (!contaId) throw new Error('Escolha uma conta.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data ?? ''))) throw new Error('Escolha uma data.')
  if (!FORMAS_DE_MOVIMENTACAO.includes(forma)) throw new Error('Escolha a forma de movimentação.')
}

export async function criarMovimentacao(dados) {
  const m = { categoriaId: null, data: hojeISO(), hora: horaAgora(), forma: 'pix', ...dados }
  validarMovimentacao(m)
  const r = await executar(
    `INSERT INTO movimentacoes (descricao, valor_centavos, tipo, conta_id, categoria_id, data, hora, forma)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [m.descricao.trim(), m.valorCentavos, m.tipo, m.contaId, m.categoriaId, m.data, m.hora, m.forma],
  )
  return r.lastId
}

export async function atualizarMovimentacao(dados) {
  const m = { categoriaId: null, hora: '00:00', ...dados }
  validarMovimentacao(m)
  await executar(
    `UPDATE movimentacoes SET descricao = ?, valor_centavos = ?, tipo = ?, conta_id = ?,
       categoria_id = ?, data = ?, hora = ?, forma = ? WHERE id = ?`,
    [m.descricao.trim(), m.valorCentavos, m.tipo, m.contaId, m.categoriaId, m.data, m.hora, m.forma, m.id],
  )
}

export async function excluirMovimentacao(id) {
  await executar('DELETE FROM movimentacoes WHERE id = ?', [id])
}

// Todos os filtros são opcionais: { busca, de, ate, contaId, categoriaId, forma, tipo, limite }
// "de" e "ate" são datas no formato AAAA-MM-DD.
export async function listarMovimentacoes(filtros = {}) {
  const onde = []
  const valores = []
  if (filtros.busca) { onde.push('m.descricao LIKE ?'); valores.push(`%${filtros.busca}%`) }
  if (filtros.de) { onde.push('m.data >= ?'); valores.push(filtros.de) }
  if (filtros.ate) { onde.push('m.data <= ?'); valores.push(filtros.ate) }
  if (filtros.contaId) { onde.push('m.conta_id = ?'); valores.push(filtros.contaId) }
  if (filtros.categoriaId) { onde.push('m.categoria_id = ?'); valores.push(filtros.categoriaId) }
  if (filtros.forma) { onde.push('m.forma = ?'); valores.push(filtros.forma) }
  if (filtros.tipo) { onde.push('m.tipo = ?'); valores.push(filtros.tipo) }
  const clausula = onde.length ? `WHERE ${onde.join(' AND ')}` : ''
  const linhas = await consultar(
    `SELECT m.*, c.nome AS conta_nome, cat.nome AS categoria_nome
     FROM movimentacoes m
     JOIN contas c ON c.id = m.conta_id
     LEFT JOIN categorias cat ON cat.id = m.categoria_id
     ${clausula}
     ORDER BY m.data DESC, m.hora DESC, m.id DESC
     LIMIT ?`,
    [...valores, filtros.limite ?? 500],
  )
  return linhas.map(paraMovimentacao)
}

// ---------------------------------------------------------------------------
// Metas de economia: o valor guardado SAI do saldo da conta
// ---------------------------------------------------------------------------

const paraMeta = (l) => ({
  id: l.id,
  nome: l.nome,
  objetivoCentavos: l.objetivo_centavos,
  prazo: l.prazo ?? null,
  guardadoCentavos: l.guardado_centavos,
})

function validarMeta({ nome, objetivoCentavos }) {
  if (!String(nome ?? '').trim()) throw new ErroCacife('Digite o nome da meta.')
  if (!Number.isInteger(objetivoCentavos) || objetivoCentavos <= 0) {
    throw new ErroCacife('Informe um valor de objetivo maior que zero.')
  }
}

export async function criarMeta({ nome, objetivoCentavos, prazo = null }) {
  validarMeta({ nome, objetivoCentavos })
  const r = await executar('INSERT INTO metas (nome, objetivo_centavos, prazo) VALUES (?, ?, ?)', [nome.trim(), objetivoCentavos, prazo || null])
  return r.lastId
}

export async function atualizarMeta({ id, nome, objetivoCentavos, prazo = null }) {
  validarMeta({ nome, objetivoCentavos })
  await executar('UPDATE metas SET nome = ?, objetivo_centavos = ?, prazo = ? WHERE id = ?', [nome.trim(), objetivoCentavos, prazo || null, id])
}

export async function listarMetas() {
  const linhas = await consultar(
    `SELECT m.*, COALESCE((SELECT SUM(a.valor_centavos) FROM aportes_meta a WHERE a.meta_id = m.id), 0) AS guardado_centavos
     FROM metas m
     ORDER BY m.prazo IS NULL, m.prazo, m.id`,
  )
  return linhas.map(paraMeta)
}

// Apagar a meta também apaga os aportes dela, e o dinheiro volta ao saldo das contas de onde saiu.
export async function excluirMeta(id) {
  await executar('DELETE FROM metas WHERE id = ?', [id])
}

// valorCentavos positivo = guardar (sai da conta); negativo = retirar (volta para a conta).
export async function registrarAporte({ metaId, contaId, valorCentavos, data = hojeISO(), hora = horaAgora() }) {
  if (!Number.isInteger(valorCentavos) || valorCentavos === 0) throw new ErroCacife('Informe um valor maior que zero.')
  const conta = await buscarConta(contaId)
  if (!conta) throw new ErroCacife('Escolha uma conta.')
  const [meta] = await consultar(
    'SELECT COALESCE((SELECT SUM(valor_centavos) FROM aportes_meta WHERE meta_id = ?), 0) AS guardado FROM metas WHERE id = ?',
    [metaId, metaId],
  )
  if (!meta) throw new ErroCacife('Meta não encontrada.')
  if (valorCentavos > 0 && conta.saldoCentavos < valorCentavos) {
    throw new ErroCacife(`Saldo insuficiente nessa conta. Disponível: ${centavosParaReais(conta.saldoCentavos)}.`)
  }
  if (valorCentavos < 0 && meta.guardado < -valorCentavos) {
    throw new ErroCacife(`Esse valor é maior do que o guardado na meta (${centavosParaReais(meta.guardado)}).`)
  }
  const r = await executar(
    'INSERT INTO aportes_meta (meta_id, conta_id, valor_centavos, data, hora) VALUES (?, ?, ?, ?, ?)',
    [metaId, contaId, valorCentavos, data, hora],
  )
  return r.lastId
}

// ---------------------------------------------------------------------------
// Lista de desejos
// ---------------------------------------------------------------------------

export const PRIORIDADES = ['alta', 'media', 'baixa']

const paraDesejo = (l) => ({ id: l.id, nome: l.nome, valorCentavos: l.valor_centavos, prioridade: l.prioridade })

function validarDesejo({ nome, valorCentavos, prioridade }) {
  if (!String(nome ?? '').trim()) throw new ErroCacife('Digite o nome do item.')
  if (!Number.isInteger(valorCentavos) || valorCentavos <= 0) throw new ErroCacife('Informe um valor maior que zero.')
  if (!PRIORIDADES.includes(prioridade)) throw new ErroCacife('Escolha a prioridade.')
}

export async function criarDesejo({ nome, valorCentavos, prioridade = 'media' }) {
  validarDesejo({ nome, valorCentavos, prioridade })
  const r = await executar('INSERT INTO desejos (nome, valor_centavos, prioridade) VALUES (?, ?, ?)', [nome.trim(), valorCentavos, prioridade])
  return r.lastId
}

export async function atualizarDesejo({ id, nome, valorCentavos, prioridade }) {
  validarDesejo({ nome, valorCentavos, prioridade })
  await executar('UPDATE desejos SET nome = ?, valor_centavos = ?, prioridade = ? WHERE id = ?', [nome.trim(), valorCentavos, prioridade, id])
}

export async function listarDesejos() {
  const linhas = await consultar(
    `SELECT * FROM desejos ORDER BY CASE prioridade WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END, id`,
  )
  return linhas.map(paraDesejo)
}

export async function excluirDesejo(id) {
  await executar('DELETE FROM desejos WHERE id = ?', [id])
}

// ---------------------------------------------------------------------------
// Resumos para o painel inicial
// ---------------------------------------------------------------------------

function limitesDoMes(ano, mes) {
  const inicio = `${ano}-${doisDigitos(mes)}-01`
  const proximo = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${doisDigitos(mes + 1)}-01`
  return [inicio, proximo]
}

// mes: 1 a 12
export async function resumoDoMes(ano, mes) {
  const [inicio, proximo] = limitesDoMes(ano, mes)
  const [linha] = await consultar(
    `SELECT
       COALESCE(SUM(CASE WHEN tipo = 'receita' THEN valor_centavos END), 0) AS receitas,
       COALESCE(SUM(CASE WHEN tipo = 'despesa' THEN valor_centavos END), 0) AS despesas
     FROM movimentacoes WHERE data >= ? AND data < ?`,
    [inicio, proximo],
  )
  return {
    receitasCentavos: linha.receitas,
    despesasCentavos: linha.despesas,
    saldoDoMesCentavos: linha.receitas - linha.despesas,
  }
}

export async function despesasPorCategoria(ano, mes) {
  const [inicio, proximo] = limitesDoMes(ano, mes)
  const linhas = await consultar(
    `SELECT COALESCE(cat.nome, 'Sem categoria') AS nome, cat.cor AS cor, SUM(m.valor_centavos) AS total
     FROM movimentacoes m
     LEFT JOIN categorias cat ON cat.id = m.categoria_id
     WHERE m.tipo = 'despesa' AND m.data >= ? AND m.data < ?
     GROUP BY m.categoria_id
     ORDER BY total DESC`,
    [inicio, proximo],
  )
  return linhas.map((l) => ({ nome: l.nome, cor: l.cor ?? null, totalCentavos: l.total }))
}

// ---------------------------------------------------------------------------
// Diagnóstico: cria dados de teste, confere as contas e apaga tudo em seguida.
// Serve para confirmar, no celular, que o banco funciona. Não deixa lixo.
// ---------------------------------------------------------------------------

export async function diagnosticoDoBanco() {
  const passos = []
  const conferir = (descricao, esperado, obtido) => {
    const ok = esperado === obtido
    passos.push(`${ok ? 'OK ' : 'ERRO'} ${descricao}${ok ? '' : ` (esperado ${esperado}, obtido ${obtido})`}`)
    if (!ok) throw new Error(`Falhou: ${descricao}`)
  }
  let instituicaoId = null
  let contaId = null
  try {
    await iniciarBanco()
    passos.push('OK  banco aberto e tabelas criadas')

    await salvarConfiguracao('__teste__', 'a')
    await salvarConfiguracao('__teste__', 'b')
    conferir('configuração salva e atualizada', 'b', await lerConfiguracao('__teste__'))
    await executar("DELETE FROM configuracoes WHERE chave = '__teste__'")
    conferir('configuração inexistente devolve nulo', null, await lerConfiguracao('__teste__'))

    instituicaoId = await criarInstituicao({ nome: '__teste_instituicao__' })
    contaId = await criarConta({ nome: '__teste_conta__', instituicaoId, saldoInicialCentavos: 10000 })
    const categoriaId = await criarCategoria({ nome: '__teste_categoria__' })
    conferir('saldo inicial da conta', 10000, (await buscarConta(contaId)).saldoCentavos)

    const hoje = hojeISO()
    await criarMovimentacao({ descricao: 'Receita de teste', valorCentavos: 5000, tipo: 'receita', contaId, data: hoje })
    await criarMovimentacao({ descricao: 'Despesa de teste', valorCentavos: 1990, tipo: 'despesa', contaId, categoriaId, data: hoje, forma: 'debito' })
    conferir('saldo após receita e despesa (10000 + 5000 - 1990)', 13010, (await buscarConta(contaId)).saldoCentavos)

    const lista = await listarMovimentacoes({ contaId })
    conferir('quantidade de movimentações da conta', 2, lista.length)

    const [ano, mes] = hoje.split('-').map(Number)
    const resumo = await resumoDoMes(ano, mes)
    conferir('o resumo do mês inclui a despesa de teste', true, resumo.despesasCentavos >= 1990)

    let bloqueou = false
    try { await excluirConta(contaId) } catch { bloqueou = true }
    conferir('não deixa excluir conta que tem movimentações', true, bloqueou)

    for (const mov of lista) await excluirMovimentacao(mov.id)
    await excluirConta(contaId)
    contaId = null
    await excluirCategoria(categoriaId)
    await excluirInstituicao(instituicaoId)
    instituicaoId = null
    passos.push('OK  dados de teste apagados')
    return { ok: true, passos }
  } catch (erro) {
    passos.push(`FALHOU: ${erro.message}`)
    return { ok: false, passos }
  } finally {
    // Se algo falhou no meio, tenta limpar o que sobrou.
    try {
      if (contaId) {
        await executar('DELETE FROM movimentacoes WHERE conta_id = ?', [contaId])
        await executar('DELETE FROM contas WHERE id = ?', [contaId])
      }
      if (instituicaoId) await executar('DELETE FROM instituicoes WHERE id = ?', [instituicaoId])
      await executar("DELETE FROM categorias WHERE nome = '__teste_categoria__'")
    } catch { /* sem o que limpar */ }
  }
}
