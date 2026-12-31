import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import {
  bancoDisponivel, centavosParaReais, criarCategoriasPadrao, criarConta, criarMovimentacao, horaAgora, hojeISO,
  lerConfiguracao, listarCategorias, listarContas, listarInstituicoes, listarMovimentacoes,
  obterOuCriarCategoria, obterOuCriarInstituicao, reaisParaCentavos, salvarConfiguracao,
  atualizarDesejo, atualizarMeta, criarDesejo, criarMeta, excluirDesejo, excluirMeta, listarDesejos, listarMetas, registrarAporte, ErroCacife,
} from './db.js'

const PIX = './pix-symbol.svg'


const initialRecurrences = [
  { id: 1, title: 'Fatura Cartão C6', type: 'despesa', value: 620, date: '2024-10-18', time: '09:00', frequency: 'Mensal', method: 'Cartão de crédito' },
  { id: 2, title: 'Aluguel e condomínio', type: 'despesa', value: 1850, date: '2024-10-20', time: '08:00', frequency: 'Mensal', method: 'Pix' },
  { id: 3, title: 'Internet fibra óptica', type: 'despesa', value: 129.9, date: '2024-10-25', time: '09:00', frequency: 'Mensal', method: 'Cartão de crédito' },
  { id: 4, title: 'Salário mensal', type: 'entrada', value: 6200, date: '2024-11-05', time: '09:00', frequency: 'Mensal', method: 'Pix' },
]


function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved ? JSON.parse(saved) : fallback
    } catch {
      return fallback
    }
  })
  const update = (next) => {
    setValue((current) => {
      const resolved = typeof next === 'function' ? next(current) : next
      localStorage.setItem(key, JSON.stringify(resolved))
      return resolved
    })
  }
  return [value, update]
}

const money = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
const shortDate = (value) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(`${value}T12:00:00`)).replace('.', '')

const METHOD_LABEL = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Cartão de débito', credito: 'Cartão de crédito' }
const METHOD_CODE = { 'Pix': 'pix', 'Dinheiro': 'dinheiro', 'Cartão de débito': 'debito', 'Cartão de crédito': 'credito' }
const toTransaction = (m) => ({
  id: m.id, description: m.descricao, type: m.tipo === 'receita' ? 'entrada' : 'despesa', cents: m.valorCentavos, value: m.valorCentavos / 100,
  category: m.categoriaNome || 'Sem categoria', account: m.contaNome, method: METHOD_LABEL[m.forma] || m.forma, date: m.data, time: m.hora, status: 'confirmado',
})
const sumCents = (list, type) => list.filter((item) => item.type === type).reduce((sum, item) => sum + item.cents, 0)
const monthLabel = (key) => {
  const [year, month] = key.split('-').map(Number)
  const text = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1)).replace(' de ', ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
const compactMoney = (cents) => (cents === 0 ? '0' : new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(cents / 100))
const DONUT_COLORS = ['#7c3aed', '#f97316', '#0ea5e9', '#f59e0b', '#10b981']
const DONUT_CLASSES = ['violet', 'coral', 'blue', 'amber', 'mint']

function Icon({ name, size = 20 }) {
  const paths = {
    home: <><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10M9 20v-6h6v6"/></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    savings: <><path d="M4 10a8 8 0 1 0 16 0 7 7 0 0 0-14-1"/><path d="M12 7v6m2-4.5c-.5-.8-3.8-.9-3.8.7 0 2 3.8 1 3.8 3 0 1.6-3.3 1.5-4 .6"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    upload: <><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M4 15v5h16v-5"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    filter: <path d="M4 6h16M7 12h10M10 18h4"/>,
    file: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></>,
    target: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></>,
    gift: <><path d="M4 10h16v11H4zM3 7h18v4H3zM12 7v14"/><path d="M12 7H8.5a2.5 2.5 0 1 1 2.5-2.5L12 7Zm0 0h3.5A2.5 2.5 0 1 0 13 4.5L12 7Z"/></>,
    wallet: <><path d="M4 6h15v14H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13"/><path d="M15 11h6v5h-6z"/></>,
  }
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function PixMark({ size = 25 }) {
  return <img className="pix-mark" src={PIX} width={size} height={size} alt="Símbolo Pix" />
}

function Button({ children, variant = 'primary', icon, className = '', ...props }) {
  return <button className={`button ${variant} ${className}`} {...props}>{icon && <Icon name={icon} />}{children}</button>
}

function Field({ label, error, hint, children }) {
  return <label className={`field ${error ? 'has-error' : ''}`}><span>{label}</span>{children}{error && <small className="error">{error}</small>}{hint && !error && <small>{hint}</small>}</label>
}

function Modal({ title, subtitle, children, onClose, wide = false }) {
  return <div className="modal-layer" role="dialog" aria-modal="true" aria-label={title}>
    <button className="modal-backdrop" onClick={onClose} aria-label="Fechar janela" />
    <section className={`modal ${wide ? 'wide' : ''}`}>
      <div className="grabber" />
      <header className="modal-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
      <div className="modal-body">{children}</div>
    </section>
  </div>
}

function Toast({ message }) {
  return message ? <div className="toast"><span className="toast-check"><Icon name="check" size={15} /></span>{message}</div> : null
}

function AppHeader({ onImport }) {
  return <header className="app-header"><div className="brand"><img className="studio-logo" src="./logo-lunes-studio.svg" alt="Lunes Studio" /><span className="divider" /><strong>Cacife</strong></div><button className="header-action" onClick={onImport} aria-label="Importar arquivo"><Icon name="upload" size={18} /><span>Importar</span></button></header>
}

function SectionTitle({ children, aside }) {
  return <div className="section-title"><h2>{children}</h2>{aside}</div>
}

function FinancialOverview({ hidden, transactions, lastDay }) {
  const head = <div className="analytics-head"><div><span>Leitura rápida</span><h3>Fluxo e categorias</h3></div><span className="period-chip">Este mês</span></div>
  if (!transactions.length) return <section className="analytics-card">{head}<p style={{ color: 'var(--muted)', padding: '8px 2px 4px' }}>Registre uma movimentação para ver o fluxo e as categorias do mês.</p></section>
  const weeks = [[1, 7], [8, 14], [15, 21], [22, 28], [29, lastDay]].filter(([from]) => from <= lastDay).map(([from, to]) => {
    const inRange = transactions.filter((item) => { const day = Number(item.date.slice(8, 10)); return day >= from && day <= to })
    return { label: from >= to ? `${from}` : `${from}–${to}`, income: sumCents(inRange, 'entrada'), expense: sumCents(inRange, 'despesa') }
  })
  const max = Math.max(1, ...weeks.flatMap((week) => [week.income, week.expense]))
  const height = (value) => (value > 0 ? `${Math.max(4, Math.round((value / max) * 100))}%` : '0%')
  const expenses = transactions.filter((item) => item.type === 'despesa')
  const totalExpense = expenses.reduce((sum, item) => sum + item.cents, 0)
  const grouped = Object.entries(expenses.reduce((result, item) => { result[item.category] = (result[item.category] || 0) + item.cents; return result }, {})).sort((a, b) => b[1] - a[1])
  const categories = grouped.slice(0, 4).map(([name, cents]) => ({ name, cents }))
  const rest = grouped.slice(4).reduce((sum, [, cents]) => sum + cents, 0)
  if (rest > 0) categories.push({ name: 'Outros', cents: rest })
  let accumulated = 0
  const stops = categories.map((item, index) => { const from = accumulated; accumulated += (item.cents / totalExpense) * 100; return `${DONUT_COLORS[index]} ${from}% ${accumulated}%` }).join(', ')
  const topPercent = totalExpense ? Math.round((categories[0].cents / totalExpense) * 100) : 0
  return <section className="analytics-card">
    {head}
    <div className="analytics-grid">
      <div className="weekly-chart" aria-label="Comparativo semanal de entradas e despesas">
        <div className="chart-scale"><span>{compactMoney(max)}</span><span>{compactMoney(Math.round(max / 2))}</span><span>0</span></div>
        <div className="bar-area">{weeks.map((week) => <div className="week-column" key={week.label}><div className="bar-pair"><i className="bar-income" style={{ height: height(week.income) }} /><i className="bar-expense" style={{ height: height(week.expense) }} /></div><span>{week.label}</span></div>)}</div>
        <div className="chart-legend"><span><i className="income-dot" />Entradas</span><span><i className="expense-dot" />Despesas</span></div>
      </div>
      <div className="category-chart">
        {totalExpense ? <>
          <div className="donut" role="img" aria-label="Distribuição das despesas por categoria" style={{ background: `conic-gradient(${stops})` }}><span><strong>{hidden ? '••' : `${topPercent}%`}</strong><small>{categories[0].name}</small></span></div>
          <div className="category-legend">{categories.map((item, index) => <div key={item.name}><i className={DONUT_CLASSES[index]} style={{ background: DONUT_COLORS[index] }} /><span>{item.name}</span><b>{hidden ? '••••' : centavosParaReais(item.cents)}</b></div>)}</div>
        </> : <p style={{ color: 'var(--muted)' }}>Sem despesas neste mês.</p>}
      </div>
    </div>
  </section>
}

function Home({ onNew, onNavigate, recurrences, goals, userName, accounts, onAddAccount, transactions }) {
  const [hidden, setHidden] = useState(false)
  const display = (value) => hidden ? '••••••' : value
  const goal = goals[0]
  const percent = goal ? Math.min(100, Math.round((goal.savedCents / goal.targetCents) * 100)) : 0
  const realAccounts = accounts || []
  const totalCents = realAccounts.reduce((sum, account) => sum + account.saldoCentavos, 0)
  const monthKey = hojeISO().slice(0, 7)
  const [yearNow, monthNow] = monthKey.split('-').map(Number)
  const monthTransactions = (transactions || []).filter((item) => item.date.startsWith(monthKey))
  const incomeCents = sumCents(monthTransactions, 'entrada')
  const expenseCents = sumCents(monthTransactions, 'despesa')
  const leftoverCents = incomeCents - expenseCents
  const lastDay = new Date(yearNow, monthNow, 0).getDate()
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(yearNow, monthNow - 1, 1))
  return <div className="page home-page">
    <div className="welcome"><div><span className="eyebrow-pill">{monthLabel(monthKey)}</span><span className="microcopy">Manual / OFX</span><h1>Olá, {userName}!</h1><p>Aqui está seu panorama financeiro consolidado.</p></div><button className="icon-button elevated" onClick={() => setHidden(!hidden)} aria-label="Ocultar ou mostrar valores"><Icon name="eye" /></button></div>
    <section className="balance-card">
      <div className="balance-top"><span><i />Saldo total disponível</span><small>Atualizado hoje</small></div>
      <strong>{display(centavosParaReais(totalCents))}</strong>
      <p>Soma das suas contas. Não inclui o que está guardado em metas nem o limite de crédito.</p>
    </section>
    <SectionTitle aside={<span>{`01 a ${lastDay} de ${monthName}`}</span>}>Resumo do mês</SectionTitle>
    <div className="summary-grid">
      <article className="summary-card income"><span>Entradas</span><strong>{display(centavosParaReais(incomeCents))}</strong><small>Realizadas e confirmadas</small><div className="metric-line"><i /><i /><i /><i /><i /></div></article>
      <article className="summary-card expense"><span>Despesas pagas</span><strong>{display(centavosParaReais(expenseCents))}</strong><small>Lançamentos liquidados</small><div className="metric-line"><i /><i /><i /><i /><i /></div></article>
      <article className="summary-card leftover"><span>Sobra do mês</span><strong>{display(`${leftoverCents >= 0 ? '+' : '−'} ${centavosParaReais(Math.abs(leftoverCents))}`)}</strong><small>Entradas menos despesas</small><div className="metric-line"><i /><i /><i /><i /><i /></div></article>
    </div>
    <SectionTitle aside={<span>Valores confirmados</span>}>Visão financeira</SectionTitle>
    <FinancialOverview hidden={hidden} transactions={monthTransactions} lastDay={lastDay} />
    <SectionTitle aside={<button className="text-button" onClick={() => onNavigate('calendario')}>Ver calendário</button>}>Próximos vencimentos</SectionTitle>
    <div className="stack">
      {recurrences.slice(0, 3).map((item) => <article className="due-row" key={item.id}><span className={`category-icon ${item.type}`}>{item.method === 'Pix' ? <PixMark /> : <Icon name="calendar" />}</span><div><strong>{item.title}</strong><small>{shortDate(item.date)} às {item.time}</small></div><div className="due-value"><strong>{display(money(item.value))}</strong><span>Previsto</span></div></article>)}
    </div>
    <SectionTitle aside={<button className="text-button" onClick={onAddAccount}>Adicionar conta</button>}>Contas cadastradas</SectionTitle>
    <div className="account-grid">{realAccounts.map((account) => {
      const label = account.instituicaoNome || account.nome
      return <article key={account.id}><span className="bank-badge custom" style={{ background: badgeColor(label) }}>{badgeInitial(label)}</span><div><strong>{account.nome}</strong><small>{[account.instituicaoNome, accountTypeLabel(account.tipo)].filter(Boolean).join(' · ')}</small></div><b>{display(centavosParaReais(account.saldoCentavos))}</b></article>
    })}</div>
    <SectionTitle aside={<span>Limites separados do saldo</span>}>Cartões de crédito</SectionTitle>
    <div className="card-grid"><article><span className="bank-badge uv">UV</span><div><strong>Nubank Ultravioleta</strong><small>Vence em 15 de novembro</small></div><b>R$ 1.480,50<small>Fatura aberta</small></b></article><article><span className="bank-badge c6">C6</span><div><strong>C6 Carbon Mastercard</strong><small>Vence em 18 de outubro</small></div><b>R$ 620,00<small>Fatura fechada</small></b></article></div>
    <SectionTitle aside={<button className="text-button" onClick={() => onNavigate('economias')}>Ver economias</button>}>Meta em destaque</SectionTitle>
    {goal ? <article className="goal-card"><div className="goal-head"><span className="goal-icon"><Icon name="target" /></span><div><strong>{goal.name}</strong><small>Objetivo: {money(goal.target)}</small></div><b>{percent}%</b></div><div className="progress"><i style={{ width: `${percent}%` }} /></div><div className="goal-values"><span>Guardado: <b>{money(goal.saved)}</b></span><span>Faltam: <b>{money(Math.max(0, goal.target - goal.saved))}</b></span></div></article> : <article className="goal-card"><p style={{ color: 'var(--muted)' }}>Você ainda não tem metas. <button className="text-button" onClick={() => onNavigate('economias')}>Criar uma meta</button></p></article>}
    <Button className="home-add" icon="plus" onClick={onNew}>Adicionar movimentação manual</Button>
  </div>
}

function TransactionRow({ transaction }) {
  return <article className="transaction-row"><span className={`category-icon ${transaction.type}`}>{transaction.method === 'Pix' ? <PixMark /> : <Icon name={transaction.type === 'entrada' ? 'wallet' : 'list'} />}</span><div className="transaction-main"><strong>{transaction.description}</strong><small>{transaction.category} · {transaction.account}</small><span>{shortDate(transaction.date)} às {transaction.time} · {transaction.method}</span></div><b className={transaction.type}>{transaction.type === 'entrada' ? '+' : '−'} {money(transaction.value)}</b></article>
}

function CategoryBars({ transactions }) {
  const colors = ['violet', 'coral', 'blue', 'amber', 'mint']
  const totals = Object.entries(transactions.filter((item) => item.type === 'despesa').reduce((result, item) => {
    result[item.category] = (result[item.category] || 0) + item.value
    return result
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const max = Math.max(...totals.map(([, value]) => value), 1)
  return <section className="category-bars-card">
    <div className="analytics-head"><div><span>Onde você mais gastou</span><h3>Despesas por categoria</h3></div><span className="period-chip">{totals.length === 1 ? '1 categoria' : `${totals.length} categorias`}</span></div>
    <div className="category-bars">{totals.map(([name, value], index) => <div className="category-bar-row" key={name}><div><span><i className={colors[index]} />{name}</span><b>{money(value)}</b></div><span className="bar-track"><i className={colors[index]} style={{ width: `${Math.max(8, value / max * 100)}%` }} /></span></div>)}</div>
  </section>
}

function Movements({ transactions, accounts, onNew, onImport }) {
  const months = [...new Set(transactions.map((item) => item.date.slice(0, 7)))].sort().reverse()
  const categoryNames = [...new Set(transactions.map((item) => item.category))].sort()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filters, setFilters] = useState({ search: '', period: 'todos', category: 'todas', account: 'todas', method: 'todas' })
  const update = (key, value) => setFilters({ ...filters, [key]: value })
  const filtered = transactions.filter((item) => {
    const text = `${item.description} ${item.category}`.toLowerCase()
    return text.includes(filters.search.toLowerCase()) &&
      (filters.category === 'todas' || item.category === filters.category) &&
      (filters.account === 'todas' || item.account === filters.account) &&
      (filters.method === 'todas' || item.method === filters.method) &&
      (filters.period === 'todos' || item.date.startsWith(filters.period))
  })
  return <div className="page">
    <div className="page-title"><div><span className="eyebrow">Seu histórico</span><h1>Movimentações</h1><p>Veja tudo o que entrou e saiu das suas contas.</p></div><Button variant="icon" icon="plus" onClick={onNew} aria-label="Nova movimentação" /></div>
    <div className="search-row"><label className="search-box"><Icon name="search" /><input value={filters.search} onChange={(e) => update('search', e.target.value)} placeholder="Buscar lançamento" /></label><Button variant={filtersOpen ? 'filter active' : 'filter'} icon="filter" onClick={() => setFiltersOpen(!filtersOpen)}>Filtros</Button></div>
    {filtersOpen && <section className="filter-panel">
      <Field label="Período"><select value={filters.period} onChange={(e) => update('period', e.target.value)}><option value="todos">Todos</option>{months.map((key) => <option key={key} value={key}>{monthLabel(key)}</option>)}</select></Field>
      <Field label="Categoria"><select value={filters.category} onChange={(e) => update('category', e.target.value)}><option value="todas">Todas</option>{categoryNames.map((item) => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Conta"><select value={filters.account} onChange={(e) => update('account', e.target.value)}><option value="todas">Todas</option>{accounts.map((item) => <option key={item.id}>{item.nome}</option>)}</select></Field>
      <Field label="Forma"><select value={filters.method} onChange={(e) => update('method', e.target.value)}><option value="todas">Todas</option>{['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    </section>}
    <div className="movement-summary"><span><small>Entradas encontradas</small><strong>{money(filtered.filter((i) => i.type === 'entrada').reduce((sum, i) => sum + i.value, 0))}</strong></span><span><small>Despesas encontradas</small><strong>{money(filtered.filter((i) => i.type === 'despesa').reduce((sum, i) => sum + i.value, 0))}</strong></span></div>
    <CategoryBars transactions={filtered} />
    <SectionTitle aside={<Button variant="quiet" icon="upload" onClick={onImport}>Importar arquivo</Button>}>{filtered.length === 1 ? '1 lançamento' : `${filtered.length} lançamentos`}</SectionTitle>
    <div className="transaction-list">{filtered.length ? filtered.map((item) => <TransactionRow key={item.id} transaction={item} />) : <EmptyState icon="search" title="Nenhum lançamento encontrado" text="Tente limpar os filtros ou cadastre uma nova movimentação." action={<Button onClick={onNew}>Nova movimentação</Button>} />}</div>
  </div>
}

function Calendar({ recurrences, onNewRecurrence }) {
  const days = Array.from({ length: 31 }, (_, i) => i + 1)
  const marked = new Map(recurrences.filter((r) => r.date.startsWith('2024-10')).map((r) => [Number(r.date.slice(-2)), r.type]))
  return <div className="page">
    <div className="page-title"><div><span className="eyebrow">Organize-se com calma</span><h1>Calendário</h1><p>Vencimentos, pagamentos e recebimentos recorrentes.</p></div><Button variant="icon" icon="plus" onClick={onNewRecurrence} aria-label="Criar recorrência" /></div>
    <section className="calendar-card"><div className="calendar-head"><button aria-label="Mês anterior">‹</button><strong>Outubro de 2024</strong><button aria-label="Próximo mês">›</button></div><div className="weekdays">{['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={`${d}${i}`}>{d}</span>)}</div><div className="days">{[null, null, ...days].map((day, index) => <span key={index} className={`${day === 15 ? 'today' : ''} ${marked.get(day) || ''}`}>{day}{marked.has(day) && <i />}</span>)}</div><div className="calendar-legend"><span><i className="out" />Pagamento</span><span><i className="in" />Recebimento</span></div></section>
    <SectionTitle aside={<button className="text-button" onClick={onNewRecurrence}>+ Nova recorrência</button>}>Próximos compromissos</SectionTitle>
    <div className="timeline">{recurrences.length ? recurrences.map((item) => <article key={item.id}><div className="date-box"><strong>{item.date.slice(-2)}</strong><span>{shortDate(item.date).split(' ')[1]}</span></div><span className={`timeline-dot ${item.type}`} /><div><strong>{item.title}</strong><small>{item.frequency} · {item.time}{item.method === 'Pix' ? <span className="inline-pix"><PixMark size={24} />Pix</span> : ` · ${item.method}`}</small></div><b className={item.type}>{item.type === 'entrada' ? '+' : '−'} {money(item.value)}</b></article>) : <EmptyState icon="calendar" title="Nada programado" text="Crie uma recorrência para lembrar dos próximos compromissos." />}</div>
  </div>
}

function Economies({ goals, wishes, openModal, onDeleteGoal, onDeleteWish }) {
  const [tab, setTab] = useState('metas')
  const totalSavedCents = goals.reduce((sum, goal) => sum + goal.savedCents, 0)
  const totalTargetCents = goals.reduce((sum, goal) => sum + goal.targetCents, 0)
  const totalPercentage = totalTargetCents ? Math.min(100, Math.round((totalSavedCents / totalTargetCents) * 100)) : 0
  const linkStyle = { padding: 0, fontSize: 'inherit', minHeight: 0 }
  const dangerStyle = { ...linkStyle, color: '#b42318' }
  return <div className="page">
    <div className="page-title"><div><span className="eyebrow">Planos que cabem na vida</span><h1>Economias</h1><p>Separe seus objetivos do que você deseja comprar.</p></div></div>
    <div className="segmented"><button className={tab === 'metas' ? 'active' : ''} onClick={() => setTab('metas')}><Icon name="target" />Metas</button><button className={tab === 'desejos' ? 'active' : ''} onClick={() => setTab('desejos')}><Icon name="gift" />Lista de desejos</button></div>
    {tab === 'metas' ? <>
      <div className="economy-hero"><div><span>Guardado em metas</span><strong>{money(totalSavedCents / 100)}</strong><small>Esse valor já saiu do saldo das suas contas.</small></div><div className="economy-ring" style={{ '--progress': `${totalPercentage * 3.6}deg` }}><span>{totalPercentage}%</span></div></div>
      <SectionTitle aside={<button className="text-button" onClick={() => openModal('goal')}>+ Adicionar meta</button>}>Suas metas</SectionTitle>
      <div className="stack">{goals.length ? goals.map((goal) => {
        const percentage = Math.min(100, Math.round((goal.savedCents / goal.targetCents) * 100))
        return <article className="saving-card" key={goal.id}><div className="saving-top"><span className="goal-icon"><Icon name="target" /></span><div><strong>{goal.name}</strong><small>{goal.deadline ? `Até ${new Intl.DateTimeFormat('pt-BR').format(new Date(`${goal.deadline}T12:00:00`))}` : 'Sem data definida'}</small></div><b>{percentage}%</b></div><div className="progress"><i style={{ width: `${percentage}%` }} /></div><div className="saving-values"><span><small>Guardado</small><b>{money(goal.saved)}</b></span><span><small>Objetivo</small><b>{money(goal.target)}</b></span></div><Button variant="secondary" onClick={() => openModal('save', goal)}>Guardar ou retirar valor</Button><div style={{ display: 'flex', justifyContent: 'center', gap: 28, marginTop: 4 }}><button type="button" className="text-button" style={linkStyle} onClick={() => openModal('goal', goal)}>Editar meta</button><button type="button" className="text-button" style={dangerStyle} onClick={() => onDeleteGoal(goal)}>Remover meta</button></div></article>
      }) : <EmptyState icon="target" title="Crie sua primeira meta" text="Escolha um objetivo e acompanhe seu progresso. O valor que você guarda sai do saldo da conta, para não contar duas vezes." action={<Button onClick={() => openModal('goal')}>Adicionar meta</Button>} />}</div>
    </> : <>
      <SectionTitle aside={<button className="text-button" onClick={() => openModal('wish')}>+ Novo desejo</button>}>Itens desejados</SectionTitle>
      <div className="stack">{wishes.length ? wishes.map((wish) => <article className="wish-card" key={wish.id}><span className="wish-icon"><Icon name="gift" /></span><div><strong>{wish.name}</strong><small>{`Prioridade ${wish.priority.toLowerCase()}`} · <button type="button" className="text-button" style={linkStyle} onClick={() => openModal('wish', wish)}>Editar</button> · <button type="button" className="text-button" style={dangerStyle} onClick={() => onDeleteWish(wish)}>Remover</button></small></div><b>{money(wish.value)}</b></article>) : <EmptyState icon="gift" title="Sua lista está vazia" text="Anote itens desejados e compare com suas prioridades antes de comprar." action={<Button onClick={() => openModal('wish')}>Adicionar desejo</Button>} />}</div>
    </>}
  </div>
}

function ImportPage({ onBack, onConfirm, notify }) {
  const [step, setStep] = useState(1)
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState([])
  const [error, setError] = useState('')
  const example = `data,descricao,valor,tipo,categoria,conta,forma\n2024-10-08,Padaria do bairro,32.50,despesa,Alimentação,Nubank Conta,Pix\n2024-10-09,Projeto freelancer,480.00,entrada,Salário,Inter Reserva,Pix\n2024-10-13,Combustível,220.00,despesa,Transporte,Nubank Conta,Cartão de débito`
  const parseCsv = (text) => text.trim().split(/\r?\n/).slice(1).map((line, index) => {
    const [date, description, value, type, category, account, method] = line.split(',').map((v) => v?.trim())
    return { id: Date.now() + index, date, description, value: Number(value), type, category, account, method, time: '12:00', status: 'confirmado' }
  }).filter((item) => item.date && item.description && Number.isFinite(item.value))
  const parseOfx = (text) => [...text.matchAll(/<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi)].map((match, index) => {
    const block = match[1]
    const get = (tag) => block.match(new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i'))?.[1]?.trim()
    const raw = Number(get('TRNAMT'))
    const date = get('DTPOSTED')
    return { id: Date.now() + index, date: date ? `${date.slice(0,4)}-${date.slice(4,6)}-${date.slice(6,8)}` : '', description: get('MEMO') || get('NAME') || 'Lançamento importado', value: Math.abs(raw), type: raw >= 0 ? 'entrada' : 'despesa', category: 'Outros', account: 'Nubank Conta', method: 'Outros', time: '12:00', status: 'confirmado' }
  }).filter((item) => item.date && Number.isFinite(item.value))
  const loadText = (text, name) => {
    const items = name.toLowerCase().endsWith('.ofx') ? parseOfx(text) : parseCsv(text)
    if (!items.length) { setError('Não encontramos lançamentos válidos nesse arquivo. Confira o formato e tente novamente.'); return }
    setError(''); setFileName(name); setPreview(items); setStep(2)
  }
  const chooseFile = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!/\.(csv|ofx)$/i.test(file.name)) { setError('Escolha um arquivo OFX ou CSV.'); return }
    const reader = new FileReader()
    reader.onload = () => loadText(String(reader.result), file.name)
    reader.readAsText(file)
  }
  const confirm = async () => { try { await onConfirm(preview) } catch (problem) { console.error(problem); notify('Não foi possível importar agora. Tente novamente.'); return } setStep(3); notify(`${preview.length} lançamentos importados com sucesso`) }
  return <div className="page import-page">
    <div className="page-title"><div><button className="back-button" onClick={onBack}>‹ Voltar</button><span className="eyebrow">Importação manual</span><h1>Importar arquivo</h1><p>Traga lançamentos de OFX ou CSV. Nada é adicionado sem sua confirmação.</p></div></div>
    <div className="steps"><span className={step >= 1 ? 'active' : ''}>1 <b>Arquivo</b></span><i /><span className={step >= 2 ? 'active' : ''}>2 <b>Prévia</b></span><i /><span className={step >= 3 ? 'active' : ''}>3 <b>Concluído</b></span></div>
    {step === 1 && <>
      <section className="tutorial"><span className="tutorial-icon"><Icon name="file" /></span><div><h2>Antes de começar</h2><ol><li>Baixe o extrato OFX ou CSV no aplicativo do seu banco.</li><li>Escolha o arquivo aqui e confira a prévia.</li><li>Confirme apenas os lançamentos que deseja adicionar.</li></ol></div></section>
      <label className="dropzone"><input type="file" accept=".csv,.ofx" onChange={chooseFile} /><span><Icon name="upload" size={28} /></span><strong>Escolher arquivo OFX ou CSV</strong><small>Seus dados ficam somente neste aparelho</small></label>
      {error && <p className="form-error">{error}</p>}
      <div className="sample-box"><div><strong>Quer testar primeiro?</strong><small>Use um CSV fictício com três lançamentos.</small></div><Button variant="secondary" onClick={() => loadText(example, 'exemplo-outubro.csv')}>Usar exemplo</Button></div>
    </>}
    {step === 2 && <>
      <section className="file-summary"><span><Icon name="file" /></span><div><strong>{fileName}</strong><small>{preview.length === 1 ? '1 lançamento encontrado' : `${preview.length} lançamentos encontrados`}</small></div><button className="text-button" onClick={() => { setStep(1); setPreview([]) }}>Trocar</button></section>
      <div className="notice">Confira descrições e valores antes de confirmar. Você poderá editar os lançamentos depois.</div>
      <SectionTitle>Prévia dos lançamentos</SectionTitle>
      <div className="preview-table">{preview.map((item) => <article key={item.id}><span className={`category-icon ${item.type}`}>{item.method === 'Pix' ? <PixMark /> : <Icon name="list" />}</span><div><strong>{item.description}</strong><small>{shortDate(item.date)} · {item.category}</small></div><b className={item.type}>{item.type === 'entrada' ? '+' : '−'} {money(item.value)}</b></article>)}</div>
      <div className="sticky-action"><Button variant="secondary" onClick={() => setStep(1)}>Voltar</Button><Button onClick={confirm}>Confirmar importação</Button></div>
    </>}
    {step === 3 && <section className="success-state"><span><Icon name="check" size={32} /></span><h2>Importação concluída</h2><p>{preview.length} lançamentos foram adicionados às suas movimentações.</p><Button onClick={onBack}>Ver movimentações</Button></section>}
  </div>
}

function EmptyState({ icon, title, text, action }) {
  return <section className="empty-state"><span><Icon name={icon} size={26} /></span><h3>{title}</h3><p>{text}</p>{action}</section>
}

function TransactionForm({ onClose, onSave, accounts, categories, recurrenceOnly = false }) {
  const [form, setForm] = useState({ type: 'despesa', description: '', value: '', category: '', accountId: accounts[0]?.id ?? '', date: hojeISO(), time: horaAgora(), method: 'Pix', recurring: recurrenceOnly, frequency: 'Mensal', endDate: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const update = (key, value) => setForm({ ...form, [key]: value })
  const kind = form.type === 'entrada' ? 'receita' : 'despesa'
  const suggestions = categories.filter((item) => item.tipo === 'ambos' || item.tipo === kind)
  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    const valueCents = reaisParaCentavos(form.value)
    if (!form.description.trim()) next.description = 'Digite uma descrição.'
    if (!(valueCents > 0)) next.value = 'Informe um valor maior que zero.'
    if (!form.accountId) next.account = 'Escolha uma conta.'
    if (!form.date) next.date = 'Escolha uma data.'
    if (!form.time) next.time = 'Escolha um horário.'
    setErrors(next)
    if (Object.keys(next).length) return
    setSaving(true)
    try { await onSave({ ...form, valueCents, value: valueCents / 100 }) } finally { setSaving(false) }
  }
  return <Modal title={recurrenceOnly ? 'Nova recorrência' : 'Nova movimentação'} subtitle={recurrenceOnly ? 'Programe um lembrete, sem débito automático.' : 'Registro manual, sem vínculo bancário.'} onClose={onClose}>
    <form className="form" onSubmit={submit}>
      {!recurrenceOnly && <div className="type-switch"><button type="button" className={form.type === 'despesa' ? 'active expense' : ''} onClick={() => update('type', 'despesa')}>Despesa</button><button type="button" className={form.type === 'entrada' ? 'active income' : ''} onClick={() => update('type', 'entrada')}>Entrada</button></div>}
      <div className="form-grid two"><Field label="Descrição" error={errors.description}><input value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Ex.: Mercado da semana" /></Field><Field label="Valor" error={errors.value}><div className="money-input"><span>R$</span><input inputMode="decimal" value={form.value} onChange={(e) => update('value', e.target.value.replace(/[^0-9,.]/g, ''))} placeholder="0,00" /></div></Field></div>
      <div className="form-grid two"><Field label="Categoria (opcional)" hint="Escolha uma da lista ou digite uma nova."><input list="categories-list" value={form.category} onChange={(e) => update('category', e.target.value)} placeholder="Ex.: Alimentação" maxLength={40} /><datalist id="categories-list">{suggestions.map((item) => <option key={item.id} value={item.nome} />)}</datalist></Field><Field label="Conta" error={errors.account}><select value={form.accountId} onChange={(e) => update('accountId', Number(e.target.value))}>{accounts.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></Field></div>
      <div className="form-grid two"><Field label="Data" error={errors.date}><input type="date" value={form.date} onChange={(e) => update('date', e.target.value)} /></Field><Field label="Hora" error={errors.time}><input type="time" value={form.time} onChange={(e) => update('time', e.target.value)} /></Field></div>
      <fieldset className="payment-field"><legend>Forma de movimentação</legend><div className="payment-grid">{['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito'].map((method) => <button type="button" key={method} className={form.method === method ? 'active' : ''} onClick={() => update('method', method)}>{method === 'Pix' ? <PixMark /> : <Icon name={method === 'Dinheiro' ? 'wallet' : 'list'} />}{method}</button>)}</div></fieldset>
      {!recurrenceOnly && <label className="toggle-row"><div><strong>Repetir movimentação</strong><small>Crie lembretes para os próximos lançamentos</small></div><input type="checkbox" checked={form.recurring} onChange={(e) => update('recurring', e.target.checked)} /><i /></label>}
      {(form.recurring || recurrenceOnly) && <section className="recurrence-box"><div className="form-grid two"><Field label="Frequência"><select value={form.frequency} onChange={(e) => update('frequency', e.target.value)}><option>Semanal</option><option>Mensal</option><option>Anual</option></select></Field><Field label="Termina em (opcional)"><input type="date" value={form.endDate} onChange={(e) => update('endDate', e.target.value)} /></Field></div><p>Você receberá apenas um lembrete. Nenhum pagamento será feito automaticamente.</p></section>}
      <div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{recurrenceOnly ? 'Criar recorrência' : 'Salvar movimentação'}</Button></div>
    </form>
  </Modal>
}

const centsToInput = (cents) => (cents / 100).toFixed(2).replace('.', ',')
const PRIORITY_LABEL = { alta: 'Alta', media: 'Média', baixa: 'Baixa' }
const PRIORITY_CODE = { 'Alta': 'alta', 'Média': 'media', 'Baixa': 'baixa' }
const toGoal = (m) => ({ id: m.id, name: m.nome, targetCents: m.objetivoCentavos, savedCents: m.guardadoCentavos, target: m.objetivoCentavos / 100, saved: m.guardadoCentavos / 100, deadline: m.prazo || '' })
const toWish = (d) => ({ id: d.id, name: d.nome, valueCents: d.valorCentavos, value: d.valorCentavos / 100, priority: PRIORITY_LABEL[d.prioridade] })
const friendlyError = (problem) => (problem instanceof ErroCacife ? problem.message : 'Não foi possível salvar agora. Tente novamente.')

function GoalForm({ goal, onClose, onSave }) {
  const [data, setData] = useState({ name: goal?.name || '', target: goal ? centsToInput(goal.targetCents) : '', deadline: goal?.deadline || '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (key) => (event) => { setData({ ...data, [key]: event.target.value }); setError('') }
  const submit = async (event) => {
    event.preventDefault()
    const targetCents = reaisParaCentavos(data.target)
    if (!data.name.trim()) { setError('Digite o nome da meta.'); return }
    if (!(targetCents > 0)) { setError('Informe um valor de objetivo maior que zero.'); return }
    setSaving(true)
    try { await onSave({ name: data.name.trim(), targetCents, deadline: data.deadline || null }) } catch (problem) { console.error(problem); setError(friendlyError(problem)); setSaving(false) }
  }
  return <Modal title={goal ? 'Editar meta' : 'Nova meta de economia'} onClose={onClose}><form className="form" onSubmit={submit}>
    <Field label="Nome da meta"><input value={data.name} onChange={set('name')} placeholder="Ex.: Curso de especialização" maxLength={50} /></Field>
    <Field label="Valor do objetivo"><input inputMode="decimal" value={data.target} onChange={set('target')} placeholder="0,00" /></Field>
    <Field label="Data desejada (opcional)"><input type="date" value={data.deadline} onChange={set('deadline')} /></Field>
    {error && <p className="form-error">{error}</p>}
    <div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>Salvar</Button></div>
  </form></Modal>
}

function WishForm({ wish, onClose, onSave }) {
  const [data, setData] = useState({ name: wish?.name || '', value: wish ? centsToInput(wish.valueCents) : '', priority: wish?.priority || 'Média' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (key) => (event) => { setData({ ...data, [key]: event.target.value }); setError('') }
  const submit = async (event) => {
    event.preventDefault()
    const valueCents = reaisParaCentavos(data.value)
    if (!data.name.trim()) { setError('Digite o nome do item.'); return }
    if (!(valueCents > 0)) { setError('Informe um valor maior que zero.'); return }
    setSaving(true)
    try { await onSave({ name: data.name.trim(), valueCents, priority: PRIORITY_CODE[data.priority] }) } catch (problem) { console.error(problem); setError(friendlyError(problem)); setSaving(false) }
  }
  return <Modal title={wish ? 'Editar desejo' : 'Adicionar à lista de desejos'} onClose={onClose}><form className="form" onSubmit={submit}>
    <Field label="Nome do item"><input value={data.name} onChange={set('name')} placeholder="Ex.: Notebook novo" maxLength={60} /></Field>
    <Field label="Valor estimado"><input inputMode="decimal" value={data.value} onChange={set('value')} placeholder="0,00" /></Field>
    <Field label="Prioridade"><select value={data.priority} onChange={set('priority')}><option>Baixa</option><option>Média</option><option>Alta</option></select></Field>
    {error && <p className="form-error">{error}</p>}
    <div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>Salvar</Button></div>
  </form></Modal>
}

function SavingForm({ goal, accounts, onClose, onSave }) {
  const [data, setData] = useState({ kind: 'guardar', accountId: accounts[0]?.id ?? '', value: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const valueCents = reaisParaCentavos(data.value)
    if (!data.accountId) { setError('Crie uma conta antes de guardar valores.'); return }
    if (!(valueCents > 0)) { setError('Informe um valor maior que zero.'); return }
    setSaving(true)
    try { await onSave({ goalId: goal.id, accountId: data.accountId, cents: data.kind === 'guardar' ? valueCents : -valueCents }) } catch (problem) { console.error(problem); setError(friendlyError(problem)); setSaving(false) }
  }
  return <Modal title="Guardar ou retirar valor" subtitle={goal.name} onClose={onClose}><form className="form" onSubmit={submit}>
    <div className="type-switch"><button type="button" className={data.kind === 'guardar' ? 'active income' : ''} onClick={() => { setData({ ...data, kind: 'guardar' }); setError('') }}>Guardar</button><button type="button" className={data.kind === 'retirar' ? 'active expense' : ''} onClick={() => { setData({ ...data, kind: 'retirar' }); setError('') }}>Retirar</button></div>
    <Field label="Conta" hint={data.kind === 'guardar' ? 'O valor sai do saldo dessa conta e vai para a meta.' : 'O valor volta para o saldo dessa conta.'}><select value={data.accountId} onChange={(e) => { setData({ ...data, accountId: Number(e.target.value) }); setError('') }}>{accounts.map((item) => <option key={item.id} value={item.id}>{`${item.nome} · ${centavosParaReais(item.saldoCentavos)}`}</option>)}</select></Field>
    <Field label="Valor"><input inputMode="decimal" value={data.value} onChange={(e) => { setData({ ...data, value: e.target.value.replace(/[^0-9,.]/g, '') }); setError('') }} placeholder="0,00" /></Field>
    {error && <p className="form-error">{error}</p>}
    <div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{data.kind === 'guardar' ? 'Guardar valor' : 'Retirar valor'}</Button></div>
  </form></Modal>
}

function BottomNav({ view, onChange, onNew }) {
  const items = [['inicio', 'home', 'Início'], ['movimentacoes', 'list', 'Movimentos'], ['calendario', 'calendar', 'Calendário'], ['economias', 'savings', 'Economias']]
  return <nav className="bottom-nav" aria-label="Navegação principal">{items.slice(0,2).map(([id, icon, label]) => <button key={id} className={view === id ? 'active' : ''} onClick={() => onChange(id)}><Icon name={icon} /><span>{label}</span></button>)}<button className="nav-add" onClick={onNew} aria-label="Nova movimentação"><Icon name="plus" size={25} /></button>{items.slice(2).map(([id, icon, label]) => <button key={id} className={view === id ? 'active' : ''} onClick={() => onChange(id)}><Icon name={icon} /><span>{label}</span></button>)}</nav>
}

const ACCOUNT_TYPES = [['corrente', 'Conta corrente'], ['poupanca', 'Poupança'], ['carteira', 'Carteira / dinheiro'], ['investimento', 'Investimentos'], ['outro', 'Outro']]
const accountTypeLabel = (type) => (ACCOUNT_TYPES.find(([id]) => id === type) || [null, 'Conta'])[1]
const BADGE_COLORS = ['#7c3aed', '#0ea5e9', '#f97316', '#10b981', '#ec4899', '#6366f1', '#14b8a6', '#f59e0b']
const badgeColor = (text) => { let hash = 0; for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0; return BADGE_COLORS[hash % BADGE_COLORS.length] }
const badgeInitial = (text) => { const words = text.trim().split(/\s+/).filter((word) => word && !['de', 'da', 'do', 'das', 'dos', 'e'].includes(word.toLowerCase())); if (!words.length) return '?'; const letters = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2); return letters.charAt(0).toUpperCase() + letters.slice(1) }

function AccountForm({ institutions, submitLabel = 'Salvar conta', onCancel, onSave }) {
  const [data, setData] = useState({ name: '', institution: '', type: 'corrente', balance: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (key) => (event) => { setData({ ...data, [key]: event.target.value }); setError('') }
  const submit = async (event) => {
    event.preventDefault()
    const name = data.name.trim()
    if (!name) { setError('Digite um nome para a conta.'); return }
    const raw = data.balance.trim()
    const balanceCents = raw ? reaisParaCentavos(raw) : 0
    if (Number.isNaN(balanceCents) || balanceCents < 0) { setError('Digite um saldo válido, como 1.250,00.'); return }
    setSaving(true)
    try { await onSave({ name, institution: data.institution.trim(), type: data.type, balanceCents }) } catch (problem) { console.error(problem); setError('Não foi possível salvar agora. Tente novamente.'); setSaving(false) }
  }
  return <form className="form" onSubmit={submit}>
    <Field label="Nome da conta"><input value={data.name} onChange={set('name')} placeholder="Ex.: Conta principal" maxLength={40} /></Field>
    <Field label="Banco ou instituição (opcional)" hint="Escreva o nome que quiser, não precisa estar em nenhuma lista.">
      <input list="institutions-list" value={data.institution} onChange={set('institution')} placeholder="Ex.: Nubank, Caixa, cooperativa" maxLength={40} />
      <datalist id="institutions-list">{institutions.map((item) => <option key={item.id} value={item.nome} />)}</datalist>
    </Field>
    <Field label="Tipo"><select value={data.type} onChange={set('type')}>{ACCOUNT_TYPES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Field>
    <Field label="Saldo atual" hint="Quanto há nessa conta hoje. Pode deixar em branco se for zero."><input inputMode="decimal" value={data.balance} onChange={set('balance')} placeholder="0,00" /></Field>
    {error && <p className="form-error">{error}</p>}
    <div className="form-actions">{onCancel && <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>}<Button type="submit" disabled={saving}>{submitLabel}</Button></div>
  </form>
}

function FirstAccount({ userName, institutions, onSave }) {
  return <div className="welcome-screen"><div className="welcome-card">
    <h1>Prazer, {userName}!</h1>
    <p>Vamos criar a sua primeira conta. Pode ser a que você mais usa, e depois você adiciona as outras.</p>
    <AccountForm institutions={institutions} submitLabel="Criar conta e começar" onSave={onSave} />
  </div></div>
}

function Welcome({ onDone }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const clean = name.trim()
    if (!clean) { setError('Digite como podemos te chamar.'); return }
    setSaving(true)
    try { await onDone(clean) } catch (problem) { console.error(problem); setError('Não foi possível salvar agora. Tente novamente.'); setSaving(false) }
  }
  return <div className="welcome-screen">
    <form className="welcome-card" onSubmit={submit}>
      <img className="studio-logo" src="./logo-lunes-studio.svg" alt="Lunes Studio" />
      <h1>Bem-vindo ao Cacife</h1>
      <p>Organize seu dinheiro em um só lugar, sem planilhas e sem conectar seu banco. Para começar, como podemos te chamar?</p>
      <Field label="Seu nome" error={error}>
        <input value={name} onChange={(event) => { setName(event.target.value); setError('') }} placeholder="Seu primeiro nome" autoComplete="given-name" maxLength={40} />
      </Field>
      <Button type="submit" disabled={saving}>Continuar</Button>
      <small>Seus dados ficam guardados apenas neste celular.</small>
    </form>
  </div>
}

function App() {
  const [view, setView] = useState('inicio')
  const [previousView, setPreviousView] = useState('movimentacoes')
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [transactions, setTransactions] = useState([])
  const [categorias, setCategorias] = useState([])
  const [recurrences, setRecurrences] = useStoredState('cacife-recurrences', initialRecurrences)
  const [goals, setGoals] = useState([])
  const [wishes, setWishes] = useState([])
  const [nome, setNome] = useState(undefined)
  useEffect(() => {
    let ativo = true
    const carregar = async () => {
      try {
        const salvo = bancoDisponivel() ? await lerConfiguracao('nome') : localStorage.getItem('cacife-nome')
        if (ativo) setNome(salvo || '')
      } catch (problem) {
        console.error('Falha ao ler o nome', problem)
        if (ativo) setNome('')
      }
    }
    carregar()
    return () => { ativo = false }
  }, [])
  const [contas, setContas] = useState(undefined)
  const [instituicoes, setInstituicoes] = useState([])
  const recarregarContas = async () => {
    setContas(await listarContas())
    setInstituicoes(await listarInstituicoes())
  }
  const recarregarMovimentacoes = async () => {
    setTransactions((await listarMovimentacoes({ limite: 5000 })).map(toTransaction))
    setCategorias(await listarCategorias())
    setGoals((await listarMetas()).map(toGoal))
    setWishes((await listarDesejos()).map(toWish))
  }
  const recarregarTudo = async () => {
    await recarregarContas()
    await recarregarMovimentacoes()
  }
  useEffect(() => {
    if (!nome) return
    if (!bancoDisponivel()) { setContas(null); return }
    recarregarTudo().catch((problem) => { console.error('Falha ao ler os dados', problem); setContas(null) })
  }, [nome])
  const saveAccount = async ({ name, institution, type, balanceCents }) => {
    const institutionId = await obterOuCriarInstituicao(institution)
    await criarConta({ nome: name, instituicaoId: institutionId, tipo: type, saldoInicialCentavos: balanceCents })
    await criarCategoriasPadrao()
    await recarregarTudo()
    setModal(null)
    notify('Conta criada com sucesso')
  }
  const saveName = async (valor) => {
    if (bancoDisponivel()) await salvarConfiguracao('nome', valor)
    else localStorage.setItem('cacife-nome', valor)
    setNome(valor)
  }
  const notify = (message) => { setToast(message); window.clearTimeout(window.__toastTimer); window.__toastTimer = window.setTimeout(() => setToast(''), 3200) }
  const navigate = (next) => { setView(next); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openImport = () => { setPreviousView(view === 'importar' ? 'movimentacoes' : view); navigate('importar') }
  const saveTransaction = async (form) => {
    try {
      const kind = form.type === 'entrada' ? 'receita' : 'despesa'
      const categoriaId = await obterOuCriarCategoria(form.category, kind)
      await criarMovimentacao({ descricao: form.description.trim(), valorCentavos: form.valueCents, tipo: kind, contaId: form.accountId, categoriaId, data: form.date, hora: form.time, forma: METHOD_CODE[form.method] })
      await recarregarTudo()
    } catch (problem) {
      console.error(problem)
      notify('Não foi possível salvar a movimentação. Tente novamente.')
      return
    }
    if (form.recurring) setRecurrences((current) => [{ id: Date.now(), title: form.description, type: form.type, value: form.value, date: form.date, time: form.time, frequency: form.frequency, method: form.method }, ...current])
    setModal(null); notify(form.recurring ? 'Movimentação e recorrência salvas' : 'Movimentação salva com sucesso')
  }
  const saveRecurrence = (form) => {
    setRecurrences((current) => [{ id: Date.now(), title: form.description, type: form.type, value: form.value, date: form.date, time: form.time, frequency: form.frequency, method: form.method }, ...current])
    setModal(null); notify('Recorrência criada com sucesso')
  }
  const saveGoal = async (form, goal) => {
    if (goal) await atualizarMeta({ id: goal.id, nome: form.name, objetivoCentavos: form.targetCents, prazo: form.deadline })
    else await criarMeta({ nome: form.name, objetivoCentavos: form.targetCents, prazo: form.deadline })
    await recarregarTudo()
    setModal(null); notify(goal ? 'Meta atualizada' : 'Meta criada com sucesso')
  }
  const saveWish = async (form, wish) => {
    if (wish) await atualizarDesejo({ id: wish.id, nome: form.name, valorCentavos: form.valueCents, prioridade: form.priority })
    else await criarDesejo({ nome: form.name, valorCentavos: form.valueCents, prioridade: form.priority })
    await recarregarTudo()
    setModal(null); notify(wish ? 'Desejo atualizado' : 'Desejo adicionado à lista')
  }
  const saveSaving = async (form) => {
    await registrarAporte({ metaId: form.goalId, contaId: form.accountId, valorCentavos: form.cents })
    await recarregarTudo()
    setModal(null); notify(form.cents > 0 ? 'Valor guardado na meta' : 'Valor retirado da meta')
  }
  const deleteGoal = async (goal) => {
    const text = goal.savedCents > 0 ? `Remover a meta “${goal.name}”? Os ${money(goal.saved)} guardados voltam para as contas de onde saíram.` : `Remover a meta “${goal.name}”?`
    if (!window.confirm(text)) return
    try { await excluirMeta(goal.id); await recarregarTudo(); notify('Meta removida') } catch (problem) { console.error(problem); notify('Não foi possível remover agora.') }
  }
  const deleteWish = async (wish) => {
    if (!window.confirm(`Remover “${wish.name}” da lista de desejos?`)) return
    try { await excluirDesejo(wish.id); await recarregarTudo(); notify('Desejo removido') } catch (problem) { console.error(problem); notify('Não foi possível remover agora.') }
  }
  const importItems = async (items) => {
    const byName = new Map((contas || []).map((conta) => [conta.nome.toLowerCase(), conta.id]))
    const defaultAccount = contas[0].id
    for (const item of items) {
      const kind = item.type === 'entrada' ? 'receita' : 'despesa'
      const valueCents = reaisParaCentavos(item.value)
      if (!(valueCents > 0)) continue
      const categoriaId = await obterOuCriarCategoria(item.category, kind)
      await criarMovimentacao({ descricao: item.description, valorCentavos: valueCents, tipo: kind, contaId: byName.get(String(item.account || '').toLowerCase()) ?? defaultAccount, categoriaId, data: item.date, hora: item.time || '12:00', forma: METHOD_CODE[item.method] || (kind === 'despesa' ? 'debito' : 'pix') })
    }
    await recarregarTudo()
  }
  if (nome === undefined) return null
  if (!nome) return <Welcome onDone={saveName} />
  if (contas === undefined) return null
  if (contas !== null && contas.length === 0) return <FirstAccount userName={nome} institutions={instituicoes} onSave={saveAccount} />
  return <div className="app-shell">
    <AppHeader onImport={openImport} />
    <main>
      {view === 'inicio' && <Home onNew={() => setModal({ type: 'transaction' })} onNavigate={navigate} recurrences={recurrences} goals={goals} userName={nome} accounts={contas} onAddAccount={() => setModal({ type: 'account' })} transactions={transactions} />}
      {view === 'movimentacoes' && <Movements transactions={transactions} accounts={contas || []} onNew={() => setModal({ type: 'transaction' })} onImport={openImport} />}
      {view === 'calendario' && <Calendar recurrences={recurrences} onNewRecurrence={() => setModal({ type: 'recurrence' })} />}
      {view === 'economias' && <Economies goals={goals} wishes={wishes} openModal={(type, data) => setModal({ type, data })} onDeleteGoal={deleteGoal} onDeleteWish={deleteWish} />}
      {view === 'importar' && <ImportPage onBack={() => navigate(previousView === 'inicio' ? 'movimentacoes' : previousView)} onConfirm={importItems} notify={notify} />}
    </main>
    {view !== 'importar' && <BottomNav view={view} onChange={navigate} onNew={() => setModal({ type: 'transaction' })} />}
    {modal?.type === 'account' && <Modal title="Nova conta" onClose={() => setModal(null)}><AccountForm institutions={instituicoes} onCancel={() => setModal(null)} onSave={saveAccount} /></Modal>}
    {modal?.type === 'transaction' && <TransactionForm accounts={contas || []} categories={categorias} onClose={() => setModal(null)} onSave={saveTransaction} />}
    {modal?.type === 'recurrence' && <TransactionForm recurrenceOnly accounts={contas || []} categories={categorias} onClose={() => setModal(null)} onSave={saveRecurrence} />}
    {modal?.type === 'goal' && <GoalForm goal={modal.data} onClose={() => setModal(null)} onSave={(form) => saveGoal(form, modal.data)} />}
    {modal?.type === 'wish' && <WishForm wish={modal.data} onClose={() => setModal(null)} onSave={(form) => saveWish(form, modal.data)} />}
    {modal?.type === 'save' && <SavingForm goal={modal.data} accounts={contas || []} onClose={() => setModal(null)} onSave={saveSaving} />}
    <Toast message={toast} />
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
