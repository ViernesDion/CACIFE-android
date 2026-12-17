import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { bancoDisponivel, lerConfiguracao, salvarConfiguracao } from './db.js'

const PIX = './pix-symbol.svg'
const ACCOUNTS = ['Nubank Conta', 'Inter Reserva']
const CARDS = ['Nubank Ultravioleta', 'C6 Carbon Mastercard']
const CATEGORIES = ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Lazer', 'Salário', 'Outros']

const initialTransactions = [
  { id: 1, description: 'Salário mensal', type: 'entrada', value: 6200, category: 'Salário', account: 'Nubank Conta', method: 'Pix', date: '2024-10-05', time: '09:00', status: 'confirmado' },
  { id: 2, description: 'Supermercado Pão de Açúcar', type: 'despesa', value: 386.42, category: 'Alimentação', account: 'Nubank Conta', method: 'Cartão de débito', date: '2024-10-14', time: '18:32', status: 'confirmado' },
  { id: 3, description: 'Aluguel e condomínio', type: 'despesa', value: 1850, category: 'Moradia', account: 'Nubank Conta', method: 'Pix', date: '2024-10-10', time: '08:15', status: 'confirmado' },
  { id: 4, description: 'Farmácia', type: 'despesa', value: 94.9, category: 'Saúde', account: 'Nubank Conta', method: 'Cartão de crédito', card: 'Nubank Ultravioleta', date: '2024-10-12', time: '16:20', status: 'confirmado' },
  { id: 5, description: 'Freelance de design', type: 'entrada', value: 850, category: 'Salário', account: 'Inter Reserva', method: 'Pix', date: '2024-10-11', time: '14:00', status: 'confirmado' },
  { id: 6, description: 'Internet fibra óptica', type: 'despesa', value: 129.9, category: 'Moradia', account: 'Nubank Conta', method: 'Cartão de crédito', card: 'C6 Carbon Mastercard', date: '2024-10-25', time: '09:00', status: 'previsto' },
]

const initialRecurrences = [
  { id: 1, title: 'Fatura Cartão C6', type: 'despesa', value: 620, date: '2024-10-18', time: '09:00', frequency: 'Mensal', method: 'Cartão de crédito' },
  { id: 2, title: 'Aluguel e condomínio', type: 'despesa', value: 1850, date: '2024-10-20', time: '08:00', frequency: 'Mensal', method: 'Pix' },
  { id: 3, title: 'Internet fibra óptica', type: 'despesa', value: 129.9, date: '2024-10-25', time: '09:00', frequency: 'Mensal', method: 'Cartão de crédito' },
  { id: 4, title: 'Salário mensal', type: 'entrada', value: 6200, date: '2024-11-05', time: '09:00', frequency: 'Mensal', method: 'Pix' },
]

const initialGoals = [{ id: 1, name: 'Viagem de fim de ano', target: 6000, saved: 4200, deadline: '2024-12-15' }]
const initialWishes = [{ id: 1, name: 'Fone com cancelamento de ruído', value: 1299, priority: 'Média' }]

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

function FinancialOverview({ hidden }) {
  const weeks = [
    { label: '1–6', income: 46, expense: 24 },
    { label: '7–13', income: 88, expense: 41 },
    { label: '14–20', income: 32, expense: 70 },
    { label: '21–27', income: 58, expense: 36 },
    { label: '28–31', income: 72, expense: 29 },
  ]
  const categories = [
    { name: 'Moradia', value: 'R$ 1.850', color: 'violet' },
    { name: 'Alimentação', value: 'R$ 740', color: 'coral' },
    { name: 'Transporte', value: 'R$ 410', color: 'blue' },
    { name: 'Outros', value: 'R$ 420,80', color: 'amber' },
  ]
  return <section className="analytics-card">
    <div className="analytics-head"><div><span>Leitura rápida</span><h3>Fluxo e categorias</h3></div><span className="period-chip">Este mês</span></div>
    <div className="analytics-grid">
      <div className="weekly-chart" aria-label="Comparativo semanal de entradas e despesas">
        <div className="chart-scale"><span>6 mil</span><span>3 mil</span><span>0</span></div>
        <div className="bar-area">{weeks.map((week) => <div className="week-column" key={week.label}><div className="bar-pair"><i className="bar-income" style={{ height: `${week.income}%` }} /><i className="bar-expense" style={{ height: `${week.expense}%` }} /></div><span>{week.label}</span></div>)}</div>
        <div className="chart-legend"><span><i className="income-dot" />Entradas</span><span><i className="expense-dot" />Despesas</span></div>
      </div>
      <div className="category-chart">
        <div className="donut" role="img" aria-label="Distribuição das despesas por categoria"><span><strong>{hidden ? '••' : '54%'}</strong><small>Moradia</small></span></div>
        <div className="category-legend">{categories.map((item) => <div key={item.name}><i className={item.color} /><span>{item.name}</span><b>{hidden ? '••••' : item.value}</b></div>)}</div>
      </div>
    </div>
  </section>
}

function Home({ onNew, onNavigate, recurrences, goals, userName }) {
  const [hidden, setHidden] = useState(false)
  const display = (value) => hidden ? '••••••' : value
  const goal = goals[0] || initialGoals[0]
  const percent = Math.min(100, Math.round((goal.saved / goal.target) * 100))
  return <div className="page home-page">
    <div className="welcome"><div><span className="eyebrow-pill">Outubro 2024</span><span className="microcopy">Manual / OFX</span><h1>Olá, {userName}!</h1><p>Aqui está seu panorama financeiro consolidado.</p></div><button className="icon-button elevated" onClick={() => setHidden(!hidden)} aria-label="Ocultar ou mostrar valores"><Icon name="eye" /></button></div>
    <section className="balance-card">
      <div className="balance-top"><span><i />Saldo total disponível</span><small>Atualizado hoje</small></div>
      <strong>{display('R$ 4.850,20')}</strong>
      <p>Considera Nubank e reserva líquida no Inter. Não inclui limite de crédito nem duplica valores guardados.</p>
    </section>
    <SectionTitle aside={<span>01 a 31 de outubro</span>}>Resumo do mês</SectionTitle>
    <div className="summary-grid">
      <article className="summary-card income"><span>Entradas</span><strong>{display('R$ 6.200,00')}</strong><small>Realizadas e confirmadas</small><div className="metric-line"><i /><i /><i /><i /><i /></div></article>
      <article className="summary-card expense"><span>Despesas pagas</span><strong>{display('R$ 3.420,80')}</strong><small>Lançamentos liquidados</small><div className="metric-line"><i /><i /><i /><i /><i /></div></article>
      <article className="summary-card leftover"><span>Sobra do mês</span><strong>{display('+ R$ 2.779,20')}</strong><small>Entradas menos despesas</small><div className="metric-line"><i /><i /><i /><i /><i /></div></article>
    </div>
    <SectionTitle aside={<span>Valores confirmados</span>}>Visão financeira</SectionTitle>
    <FinancialOverview hidden={hidden} />
    <SectionTitle aside={<button className="text-button" onClick={() => onNavigate('calendario')}>Ver calendário</button>}>Próximos vencimentos</SectionTitle>
    <div className="stack">
      {recurrences.slice(0, 3).map((item) => <article className="due-row" key={item.id}><span className={`category-icon ${item.type}`}>{item.method === 'Pix' ? <PixMark /> : <Icon name="calendar" />}</span><div><strong>{item.title}</strong><small>{shortDate(item.date)} às {item.time}</small></div><div className="due-value"><strong>{display(money(item.value))}</strong><span>Previsto</span></div></article>)}
    </div>
    <SectionTitle>Contas cadastradas</SectionTitle>
    <div className="account-grid"><article><span className="bank-badge nubank">Nu</span><div><strong>Nubank Conta</strong><small>Conta corrente</small></div><b>{display('R$ 1.850,20')}</b></article><article><span className="bank-badge inter">In</span><div><strong>Inter Reserva</strong><small>Reserva de emergência</small></div><b>{display('R$ 3.000,00')}</b></article></div>
    <SectionTitle aside={<span>Limites separados do saldo</span>}>Cartões de crédito</SectionTitle>
    <div className="card-grid"><article><span className="bank-badge uv">UV</span><div><strong>Nubank Ultravioleta</strong><small>Vence em 15 de novembro</small></div><b>R$ 1.480,50<small>Fatura aberta</small></b></article><article><span className="bank-badge c6">C6</span><div><strong>C6 Carbon Mastercard</strong><small>Vence em 18 de outubro</small></div><b>R$ 620,00<small>Fatura fechada</small></b></article></div>
    <SectionTitle aside={<button className="text-button" onClick={() => onNavigate('economias')}>Ver economias</button>}>Meta em destaque</SectionTitle>
    <article className="goal-card"><div className="goal-head"><span className="goal-icon"><Icon name="target" /></span><div><strong>{goal.name}</strong><small>Objetivo: {money(goal.target)}</small></div><b>{percent}%</b></div><div className="progress"><i style={{ width: `${percent}%` }} /></div><div className="goal-values"><span>Guardado: <b>{money(goal.saved)}</b></span><span>Faltam: <b>{money(Math.max(0, goal.target - goal.saved))}</b></span></div></article>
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
    <div className="analytics-head"><div><span>Onde você mais gastou</span><h3>Despesas por categoria</h3></div><span className="period-chip">{totals.length} categorias</span></div>
    <div className="category-bars">{totals.map(([name, value], index) => <div className="category-bar-row" key={name}><div><span><i className={colors[index]} />{name}</span><b>{money(value)}</b></div><span className="bar-track"><i className={colors[index]} style={{ width: `${Math.max(8, value / max * 100)}%` }} /></span></div>)}</div>
  </section>
}

function Movements({ transactions, onNew, onImport }) {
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
      <Field label="Período"><select value={filters.period} onChange={(e) => update('period', e.target.value)}><option value="todos">Todos</option><option value="2024-10">Outubro 2024</option><option value="2024-11">Novembro 2024</option></select></Field>
      <Field label="Categoria"><select value={filters.category} onChange={(e) => update('category', e.target.value)}><option value="todas">Todas</option>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Conta"><select value={filters.account} onChange={(e) => update('account', e.target.value)}><option value="todas">Todas</option>{ACCOUNTS.map((item) => <option key={item}>{item}</option>)}</select></Field>
      <Field label="Forma"><select value={filters.method} onChange={(e) => update('method', e.target.value)}><option value="todas">Todas</option>{['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito'].map((item) => <option key={item}>{item}</option>)}</select></Field>
    </section>}
    <div className="movement-summary"><span><small>Entradas encontradas</small><strong>{money(filtered.filter((i) => i.type === 'entrada').reduce((sum, i) => sum + i.value, 0))}</strong></span><span><small>Despesas encontradas</small><strong>{money(filtered.filter((i) => i.type === 'despesa').reduce((sum, i) => sum + i.value, 0))}</strong></span></div>
    <CategoryBars transactions={filtered} />
    <SectionTitle aside={<Button variant="quiet" icon="upload" onClick={onImport}>Importar arquivo</Button>}>{filtered.length} lançamentos</SectionTitle>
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

function Economies({ goals, setGoals, wishes, setWishes, openModal, notify }) {
  const [tab, setTab] = useState('metas')
  const addSaved = (goal) => openModal('save', goal)
  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0)
  const totalPercentage = totalTarget ? Math.min(100, Math.round(totalSaved / totalTarget * 100)) : 0
  return <div className="page">
    <div className="page-title"><div><span className="eyebrow">Planos que cabem na vida</span><h1>Economias</h1><p>Separe seus objetivos do que você deseja comprar.</p></div></div>
    <div className="segmented"><button className={tab === 'metas' ? 'active' : ''} onClick={() => setTab('metas')}><Icon name="target" />Metas</button><button className={tab === 'desejos' ? 'active' : ''} onClick={() => setTab('desejos')}><Icon name="gift" />Lista de desejos</button></div>
    {tab === 'metas' ? <>
      <div className="economy-hero"><div><span>Guardado em metas</span><strong>{money(totalSaved)}</strong><small>Esse valor já faz parte do saldo das suas contas.</small></div><div className="economy-ring" style={{ '--progress': `${totalPercentage * 3.6}deg` }}><span>{totalPercentage}%</span></div></div>
      <SectionTitle aside={<button className="text-button" onClick={() => openModal('goal')}>+ Adicionar meta</button>}>Suas metas</SectionTitle>
      <div className="stack">{goals.length ? goals.map((goal) => {
        const percentage = Math.min(100, Math.round(goal.saved / goal.target * 100))
        return <article className="saving-card" key={goal.id}><div className="saving-top"><span className="goal-icon"><Icon name="target" /></span><div><strong>{goal.name}</strong><small>Até {new Intl.DateTimeFormat('pt-BR').format(new Date(`${goal.deadline}T12:00:00`))}</small></div><b>{percentage}%</b></div><div className="progress"><i style={{ width: `${percentage}%` }} /></div><div className="saving-values"><span><small>Guardado</small><b>{money(goal.saved)}</b></span><span><small>Objetivo</small><b>{money(goal.target)}</b></span></div><Button variant="secondary" onClick={() => addSaved(goal)}>Registrar valor guardado</Button></article>
      }) : <EmptyState icon="target" title="Crie sua primeira meta" text="Escolha um objetivo e acompanhe seu progresso sem contar o valor duas vezes." action={<Button onClick={() => openModal('goal')}>Adicionar meta</Button>} />}</div>
    </> : <>
      <SectionTitle aside={<button className="text-button" onClick={() => openModal('wish')}>+ Novo desejo</button>}>Itens desejados</SectionTitle>
      <div className="stack">{wishes.length ? wishes.map((wish) => <article className="wish-card" key={wish.id}><span className="wish-icon"><Icon name="gift" /></span><div><strong>{wish.name}</strong><small>Prioridade {wish.priority.toLowerCase()}</small></div><b>{money(wish.value)}</b></article>) : <EmptyState icon="gift" title="Sua lista está vazia" text="Anote itens desejados e compare com suas prioridades antes de comprar." action={<Button onClick={() => openModal('wish')}>Adicionar desejo</Button>} />}</div>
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
  const confirm = () => { onConfirm(preview); setStep(3); notify(`${preview.length} lançamentos importados com sucesso`) }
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
      <section className="file-summary"><span><Icon name="file" /></span><div><strong>{fileName}</strong><small>{preview.length} lançamentos encontrados</small></div><button className="text-button" onClick={() => { setStep(1); setPreview([]) }}>Trocar</button></section>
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

function TransactionForm({ onClose, onSave, recurrenceOnly = false }) {
  const [form, setForm] = useState({ type: recurrenceOnly ? 'despesa' : 'despesa', description: '', value: '', category: 'Alimentação', account: 'Nubank Conta', date: '2024-10-16', time: '09:00', method: 'Pix', card: 'Nubank Ultravioleta', recurring: recurrenceOnly, frequency: 'Mensal', endDate: '' })
  const [errors, setErrors] = useState({})
  const update = (key, value) => setForm({ ...form, [key]: value })
  const submit = (event) => {
    event.preventDefault()
    const next = {}
    if (!form.description.trim()) next.description = 'Digite uma descrição.'
    if (!form.value || Number(String(form.value).replace(',', '.')) <= 0) next.value = 'Informe um valor maior que zero.'
    if (!form.date) next.date = 'Escolha uma data.'
    if (!form.time) next.time = 'Escolha um horário.'
    setErrors(next)
    if (Object.keys(next).length) return
    onSave({ ...form, value: Number(String(form.value).replace(',', '.')) })
  }
  return <Modal title={recurrenceOnly ? 'Nova recorrência' : 'Nova movimentação'} subtitle={recurrenceOnly ? 'Programe um lembrete, sem débito automático.' : 'Registro manual, sem vínculo bancário.'} onClose={onClose}>
    <form className="form" onSubmit={submit}>
      {!recurrenceOnly && <div className="type-switch"><button type="button" className={form.type === 'despesa' ? 'active expense' : ''} onClick={() => update('type', 'despesa')}>Despesa</button><button type="button" className={form.type === 'entrada' ? 'active income' : ''} onClick={() => update('type', 'entrada')}>Entrada</button></div>}
      <div className="form-grid two"><Field label="Descrição" error={errors.description}><input value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Ex.: Mercado da semana" /></Field><Field label="Valor" error={errors.value}><div className="money-input"><span>R$</span><input inputMode="decimal" value={form.value} onChange={(e) => update('value', e.target.value.replace(/[^0-9,.]/g, ''))} placeholder="0,00" /></div></Field></div>
      <div className="form-grid two"><Field label="Categoria"><select value={form.category} onChange={(e) => update('category', e.target.value)}>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Conta"><select value={form.account} onChange={(e) => update('account', e.target.value)}>{ACCOUNTS.map((item) => <option key={item}>{item}</option>)}</select></Field></div>
      <div className="form-grid two"><Field label="Data" error={errors.date}><input type="date" value={form.date} onChange={(e) => update('date', e.target.value)} /></Field><Field label="Hora" error={errors.time}><input type="time" value={form.time} onChange={(e) => update('time', e.target.value)} /></Field></div>
      <fieldset className="payment-field"><legend>Forma de movimentação</legend><div className="payment-grid">{['Pix', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito'].map((method) => <button type="button" key={method} className={form.method === method ? 'active' : ''} onClick={() => update('method', method)}>{method === 'Pix' ? <PixMark /> : <Icon name={method === 'Dinheiro' ? 'wallet' : 'list'} />}{method}</button>)}</div></fieldset>
      {form.method === 'Cartão de crédito' && <Field label="Cartão usado" hint="A compra será incluída na fatura escolhida."><select value={form.card} onChange={(e) => update('card', e.target.value)}>{CARDS.map((item) => <option key={item}>{item}</option>)}</select></Field>}
      {!recurrenceOnly && <label className="toggle-row"><div><strong>Repetir movimentação</strong><small>Crie lembretes para os próximos lançamentos</small></div><input type="checkbox" checked={form.recurring} onChange={(e) => update('recurring', e.target.checked)} /><i /></label>}
      {(form.recurring || recurrenceOnly) && <section className="recurrence-box"><div className="form-grid two"><Field label="Frequência"><select value={form.frequency} onChange={(e) => update('frequency', e.target.value)}><option>Semanal</option><option>Mensal</option><option>Anual</option></select></Field><Field label="Termina em (opcional)"><input type="date" value={form.endDate} onChange={(e) => update('endDate', e.target.value)} /></Field></div><p>Você receberá apenas um lembrete. Nenhum pagamento será feito automaticamente.</p></section>}
      <div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit">{recurrenceOnly ? 'Criar recorrência' : 'Salvar movimentação'}</Button></div>
    </form>
  </Modal>
}

function SimpleForm({ mode, goal, onClose, onSave }) {
  const config = {
    goal: { title: 'Nova meta de economia', fields: [['name', 'Nome da meta', 'Ex.: Curso de especialização'], ['target', 'Valor do objetivo', '0,00'], ['deadline', 'Data desejada', '']] },
    wish: { title: 'Adicionar à lista de desejos', fields: [['name', 'Nome do item', 'Ex.: Notebook novo'], ['value', 'Valor estimado', '0,00'], ['priority', 'Prioridade', 'Média']] },
    save: { title: 'Registrar valor guardado', fields: [['value', `Quanto você guardou para “${goal?.name}”?`, '0,00']] },
  }[mode]
  const [data, setData] = useState(mode === 'wish' ? { priority: 'Média' } : {})
  const [error, setError] = useState('')
  const submit = (event) => {
    event.preventDefault()
    if ((mode !== 'save' && !data.name?.trim()) || !(Number(String(data.target || data.value || '').replace(',', '.')) > 0) || (mode === 'goal' && !data.deadline)) { setError('Preencha os campos obrigatórios para continuar.'); return }
    onSave(data)
  }
  return <Modal title={config.title} onClose={onClose}><form className="form" onSubmit={submit}>
    {config.fields.map(([key, label, placeholder]) => <Field key={key} label={label}>{key === 'deadline' ? <input type="date" value={data[key] || ''} onChange={(e) => setData({ ...data, [key]: e.target.value })} /> : key === 'priority' ? <select value={data[key] || 'Média'} onChange={(e) => setData({ ...data, [key]: e.target.value })}><option>Baixa</option><option>Média</option><option>Alta</option></select> : <input inputMode={key === 'name' ? undefined : 'decimal'} value={data[key] || ''} placeholder={placeholder} onChange={(e) => setData({ ...data, [key]: e.target.value })} />}</Field>)}
    {error && <p className="form-error">{error}</p>}<div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit">Salvar</Button></div>
  </form></Modal>
}

function BottomNav({ view, onChange, onNew }) {
  const items = [['inicio', 'home', 'Início'], ['movimentacoes', 'list', 'Movimentos'], ['calendario', 'calendar', 'Calendário'], ['economias', 'savings', 'Economias']]
  return <nav className="bottom-nav" aria-label="Navegação principal">{items.slice(0,2).map(([id, icon, label]) => <button key={id} className={view === id ? 'active' : ''} onClick={() => onChange(id)}><Icon name={icon} /><span>{label}</span></button>)}<button className="nav-add" onClick={onNew} aria-label="Nova movimentação"><Icon name="plus" size={25} /></button>{items.slice(2).map(([id, icon, label]) => <button key={id} className={view === id ? 'active' : ''} onClick={() => onChange(id)}><Icon name={icon} /><span>{label}</span></button>)}</nav>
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
  const [transactions, setTransactions] = useStoredState('cacife-transactions', initialTransactions)
  const [recurrences, setRecurrences] = useStoredState('cacife-recurrences', initialRecurrences)
  const [goals, setGoals] = useStoredState('cacife-goals', initialGoals)
  const [wishes, setWishes] = useStoredState('cacife-wishes', initialWishes)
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
  const saveName = async (valor) => {
    if (bancoDisponivel()) await salvarConfiguracao('nome', valor)
    else localStorage.setItem('cacife-nome', valor)
    setNome(valor)
  }
  const notify = (message) => { setToast(message); window.clearTimeout(window.__toastTimer); window.__toastTimer = window.setTimeout(() => setToast(''), 3200) }
  const navigate = (next) => { setView(next); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openImport = () => { setPreviousView(view === 'importar' ? 'movimentacoes' : view); navigate('importar') }
  const saveTransaction = (form) => {
    const item = { ...form, id: Date.now(), status: 'confirmado' }
    setTransactions((current) => [item, ...current])
    if (form.recurring) setRecurrences((current) => [{ id: Date.now(), title: form.description, type: form.type, value: form.value, date: form.date, time: form.time, frequency: form.frequency, method: form.method }, ...current])
    setModal(null); notify(form.recurring ? 'Movimentação e recorrência salvas' : 'Movimentação salva com sucesso')
  }
  const saveRecurrence = (form) => {
    setRecurrences((current) => [{ id: Date.now(), title: form.description, type: form.type, value: form.value, date: form.date, time: form.time, frequency: form.frequency, method: form.method }, ...current])
    setModal(null); notify('Recorrência criada com sucesso')
  }
  const saveSimple = (mode, data) => {
    if (mode === 'goal') setGoals((current) => [...current, { id: Date.now(), name: data.name, target: Number(String(data.target).replace(',', '.')), saved: 0, deadline: data.deadline }])
    if (mode === 'wish') setWishes((current) => [...current, { id: Date.now(), name: data.name, value: Number(String(data.value).replace(',', '.')), priority: data.priority }])
    if (mode === 'save') setGoals((current) => current.map((item) => item.id === modal.data.id ? { ...item, saved: item.saved + Number(String(data.value).replace(',', '.')) } : item))
    setModal(null); notify(mode === 'save' ? 'Valor guardado registrado' : mode === 'goal' ? 'Meta criada com sucesso' : 'Desejo adicionado à lista')
  }
  const importItems = (items) => setTransactions((current) => [...items, ...current])
  if (nome === undefined) return null
  if (!nome) return <Welcome onDone={saveName} />
  return <div className="app-shell">
    <AppHeader onImport={openImport} />
    <main>
      {view === 'inicio' && <Home onNew={() => setModal({ type: 'transaction' })} onNavigate={navigate} recurrences={recurrences} goals={goals} userName={nome} />}
      {view === 'movimentacoes' && <Movements transactions={transactions} onNew={() => setModal({ type: 'transaction' })} onImport={openImport} />}
      {view === 'calendario' && <Calendar recurrences={recurrences} onNewRecurrence={() => setModal({ type: 'recurrence' })} />}
      {view === 'economias' && <Economies goals={goals} setGoals={setGoals} wishes={wishes} setWishes={setWishes} openModal={(type, data) => setModal({ type, data })} notify={notify} />}
      {view === 'importar' && <ImportPage onBack={() => navigate(previousView === 'inicio' ? 'movimentacoes' : previousView)} onConfirm={importItems} notify={notify} />}
    </main>
    {view !== 'importar' && <BottomNav view={view} onChange={navigate} onNew={() => setModal({ type: 'transaction' })} />}
    {modal?.type === 'transaction' && <TransactionForm onClose={() => setModal(null)} onSave={saveTransaction} />}
    {modal?.type === 'recurrence' && <TransactionForm recurrenceOnly onClose={() => setModal(null)} onSave={saveRecurrence} />}
    {['goal', 'wish', 'save'].includes(modal?.type) && <SimpleForm mode={modal.type} goal={modal.data} onClose={() => setModal(null)} onSave={(data) => saveSimple(modal.type, data)} />}
    <Toast message={toast} />
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
