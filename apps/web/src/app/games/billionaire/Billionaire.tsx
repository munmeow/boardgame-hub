import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { applyAction, BOARD, botAction, createGame, currentPlayer, getActions, getRent } from './engine'
import type { Action, Game } from './engine'
import './billionaire.css'

type Seat = { name: string; bot: boolean }
type Space = (typeof BOARD)[number]
type Draft = { to: number; give: number[]; take: number[]; giveCash: number; takeCash: number; giveCards: number; takeCards: number }

const saveKey = 'boardgame-hub:billionaire-classic:v1'
const phases: Record<Game['phase'], string> = {
  roll: 'Di chuyển', buy: 'Mua tài sản', auction: 'Đấu giá', debt: 'Thanh toán nợ',
  manage: 'Quản lý tài sản', trade: 'Thương lượng', won: 'Kết thúc', fee: 'Nhận tài sản thế chấp',
}
const kinds: Record<Space['kind'], string> = {
  start: 'Điểm xuất phát', property: 'Bất động sản', rail: 'Ga vận tải', utility: 'Hạ tầng',
  event: 'Biến động', community: 'Cộng đồng', tax: 'Thuế', jail: 'Khu tạm giữ',
  parking: 'Điểm nghỉ', goToJail: 'Chuyển đến khu tạm giữ',
}
const tokenColors = ['#ff9f77', '#61e5b1', '#a7b9ff', '#ffdd70', '#f7a5d9', '#80dfff']
const districtColors = ['#bf8a6e', '#8bc3ff', '#ef9bd4', '#ffa159', '#f77277', '#f2da71', '#54cf9c', '#839ffc']
const colorKeys = [...new Set(BOARD.map(s => s.color).filter(Boolean))]
const numberFormat = new Intl.NumberFormat('vi-VN')
const money = (value: number) => numberFormat.format(value) + ' B$'
const mark = (i: number) => ({ '--bn-token': tokenColors[i % tokenColors.length] }) as CSSProperties

function position(id: number): CSSProperties {
  // The city is a 15×7 circuit, not the traditional square board.
  if (id < 15) return { gridRow: 7, gridColumn: 15 - id }
  if (id < 20) return { gridRow: 21 - id, gridColumn: 1 }
  if (id < 35) return { gridRow: 1, gridColumn: id - 19 }
  return { gridRow: id - 33, gridColumn: 15 }
}

function parseSave(raw: string | null): Game | null {
  try {
    if (!raw) return null
    const envelope = JSON.parse(raw)
    if (!envelope || envelope.version !== 1) return null
    const g = envelope.game as Game
    const validId = (n: unknown) => Number.isInteger(n) && Number(n) >= 0 && Number(n) < g.players.length
    if (!g || g.version !== 1 || !Array.isArray(g.players) || g.players.length < 2 || g.players.length > 6 ||
      !Object.hasOwn(phases, g.phase) || !validId(g.turn) || !g.properties ||
      !Array.isArray(g.log) || g.log.some(line => typeof line !== 'string') ||
      !Number.isSafeInteger(g.houses) || g.houses < 0 || g.houses > 32 ||
      !Number.isSafeInteger(g.hotels) || g.hotels < 0 || g.hotels > 12 ||
      !Number.isInteger(g.rng) || g.rng < 0 || g.rng > 0xffffffff ||
      !Number.isInteger(g.doubles) || typeof g.reroll !== 'boolean' || !Array.isArray(g.queue) ||
      !g.decks || !g.cards ||
      [g.decks.event, g.decks.community].some(deck => !Array.isArray(deck) ||
        deck.some(n => !Number.isInteger(n) || n < 0 || n > 15)) ||
      (g.dice != null && (!Array.isArray(g.dice) || g.dice.length !== 2 ||
        g.dice.some(n => !Number.isInteger(n) || n < 1 || n > 6))) ||
      (g.phase === 'buy' && (g.pending == null || !g.properties[g.pending])) ||
      (g.phase === 'auction' && (!g.auction || !validId(g.auction.actor) || !Array.isArray(g.auction.passed))) ||
      (g.phase === 'trade' && (!g.trade || !validId(g.trade.from) || !validId(g.trade.to) ||
        !Array.isArray(g.trade.give) || !Array.isArray(g.trade.take))) ||
      (g.phase === 'debt' && (!g.debt || !validId(g.debt.from))) ||
      (g.phase === 'fee' && (!g.fee || !validId(g.fee.who) || !g.properties[g.fee.space])) ||
      (g.phase === 'won' && !validId(g.winner)) ||
      g.players.some((p, i) => !p || p.id !== i || typeof p.name !== 'string' ||
        typeof p.bot !== 'boolean' || !Number.isSafeInteger(p.cash) ||
        !Number.isInteger(p.position) || p.position < 0 || p.position >= BOARD.length ||
        typeof p.bankrupt !== 'boolean' || !Number.isInteger(p.jailCards) ||
        !Array.isArray(g.cards[i]) || (p.jailed != null &&
          (!Number.isInteger(p.jailed) || p.jailed < 0 || p.jailed > 3))) ||
      BOARD.some(s => s.price != null && (!g.properties[s.id] ||
        (g.properties[s.id].owner != null && !validId(g.properties[s.id].owner)) ||
        !Number.isInteger(g.properties[s.id].level) ||
        g.properties[s.id].level < 0 || g.properties[s.id].level > 5 ||
        typeof g.properties[s.id].mortgaged !== 'boolean'))) return null
    const actor = currentPlayer(g)
    if (!actor || !validId(actor.id) || !Array.isArray(getActions(g))) return null
    return g
  } catch { return null }
}

function loadGame() {
  try { return parseSave(localStorage.getItem(saveKey)) } catch { return null }
}

const actionLabel: Record<string, string> = {
  roll: 'Gieo xúc xắc', buy: 'Mua ngay', decline: 'Mở đấu giá', auction: 'Mở đấu giá',
  bid: 'Trả giá', pass: 'Bỏ lượt đấu giá', end: 'Kết thúc lượt', endTurn: 'Kết thúc lượt',
  build: 'Xây thêm', sell: 'Bán công trình', sellBuilding: 'Bán công trình',
  mortgage: 'Thế chấp', unmortgage: 'Chuộc tài sản', redeem: 'Chuộc tài sản',
  bankrupt: 'Tuyên bố phá sản', payDebt: 'Trả nợ', offerTrade: 'Đề nghị trao đổi',
  acceptTrade: 'Chấp nhận trao đổi', rejectTrade: 'Từ chối trao đổi',
  payJail: 'Nộp tiền để ra', useJailCard: 'Dùng thẻ miễn giữ',
}

function Board({ game, selected, onSelect }: { game: Game | null; selected: number; onSelect: (i: number) => void }) {
  return <div className="bn-board" aria-label="Bàn cờ Billionaire, 40 ô">
    <div className="bn-city" aria-hidden="true">
      <span className="bn-city-line bn-city-line-a" /><span className="bn-city-line bn-city-line-b" />
      <div className="bn-city-skyline">{[54, 80, 37, 94, 68, 47, 104, 56, 78].map((h, i) =>
        <i key={i} style={{ '--h': h + '%' } as CSSProperties} />)}</div>
      <span>HỒ SƠ KHU ĐÔ THỊ / 001</span>
      <strong>BILLIONAIRE</strong><small>THÀNH PHỐ VẠN TÂN</small>
    </div>
    {BOARD.map(s => {
      const holding = game?.properties[s.id]
      const occupants = game?.players.filter(p => p.position === s.id && !p.bankrupt) ?? []
      const district = s.color ? districtColors[colorKeys.indexOf(s.color) % districtColors.length] : (s.price != null ? '#aac3b4' : '#4d7868')
      return <button key={s.id} type="button" className="bn-tile" data-kind={s.kind}
        data-testid={'bgh-billionaire-space-' + s.id}
        aria-current={selected === s.id ? 'true' : undefined}
        aria-label={(s.id + 1) + '. ' + s.name + ', ' + kinds[s.kind]}
        onClick={() => onSelect(s.id)}
        style={{ ...position(s.id), '--bn-district': district, '--bn-owner': holding?.owner != null ? tokenColors[holding.owner] : 'transparent' } as CSSProperties}>
        <span className="bn-tile-top"><span>{String(s.id + 1).padStart(2, '0')}</span>{holding?.mortgaged ? '◇' : holding?.level ? holding.level === 5 ? '▣' : '▪' + holding.level : ''}</span>
        <span className="bn-tile-name">{s.name}</span>
        {occupants.length > 0 && <span className="bn-pins" aria-hidden="true">{occupants.map(p => <i key={p.id} style={mark(p.id)}>{p.id + 1}</i>)}</span>}
      </button>
    })}
  </div>
}

function TileDetail({ id, game }: { id: number; game: Game | null }) {
  const s = BOARD[id] ?? BOARD[0]
  const h = game?.properties[s.id]
  const owned = h?.owner != null ? game?.players[h.owner] : null
  return <section className="bn-tile-detail" aria-label="Thông tin ô đang xem">
    <div><span className="bn-kicker">Ô {String(s.id + 1).padStart(2, '0')} · {kinds[s.kind]}</span><h3>{s.name}</h3></div>
    <div className="bn-detail-values">
      {s.price != null && <span>Giá <b>{money(s.price)}</b></span>}
      {s.tax != null && <span>Thuế <b>{money(s.tax)}</b></span>}
      {s.cost != null && <span>Chi phí xây <b>{money(s.cost)}</b></span>}
      {s.rents && s.rents.length > 0 && s.kind === 'property' && <span>Thuê cơ bản <b>{money(s.rents[0])}</b></span>}
      {game && s.price != null && <span>Chủ sở hữu <b>{owned?.name ?? 'Chưa có chủ'}</b></span>}
      {h?.mortgaged && <span><b>Đang thế chấp</b></span>}
      {game && h?.owner != null && !h.mortgaged && s.kind !== 'utility' &&
        <span>Thuê hiện tại <b>{money(getRent(game, s.id))}</b></span>}
      {!!h?.level && <span><b>{h.level === 5 ? 'Có khách sạn' : h.level + ' nhà'}</b></span>}
    </div>
  </section>
}

function Rules() {
  return <details className="bn-rules">
    <summary>Cách chơi Classic</summary>
    <p>Gieo hai xúc xắc rồi thực hiện yêu cầu của ô bạn đến. Từ chối mua tài sản trống sẽ mở đấu giá, kể cả với người vừa từ chối mua. Ô nghỉ không trả thưởng.</p>
    <p>Sở hữu trọn nhóm màu để xây nhà đồng đều rồi nâng lên khách sạn. Bạn có thể đổi đất, bán công trình hoặc thế chấp để huy động tiền. Kiểm tra số nhà và khách sạn còn trong ngân hàng trước khi xây.</p>
    <p>Ba lần gieo đôi liên tiếp trong một lượt sẽ vào khu tạm giữ. Khi không thể trả nợ thì bị phá sản và rời ván. Người còn lại cuối cùng thắng.</p>
  </details>
}

function TradeEditor({ game, onClose, onOffer }: { game: Game; onClose: () => void; onOffer: (a: Action) => void }) {
  const actor = currentPlayer(game)
  const candidates = game.players.filter(p => p.id !== actor.id && !p.bankrupt)
  const [draft, setDraft] = useState<Draft>({ to: candidates[0]?.id ?? -1, give: [], take: [], giveCash: 0, takeCash: 0, giveCards: 0, takeCards: 0 })
  const byOwner = (owner: number) => BOARD.filter(s => game.properties[s.id]?.owner === owner && game.properties[s.id].level === 0)
  function propertyList(owner: number, key: 'give' | 'take') {
    const properties = byOwner(owner)
    return <div className="bn-trade-list">{properties.length ? properties.map(s =>
      <label key={s.id}><input type="checkbox" checked={draft[key].includes(s.id)}
        onChange={e => {
          const checked = e.currentTarget.checked
          setDraft(d => ({ ...d, [key]: checked ? [...d[key], s.id] : d[key].filter(x => x !== s.id) }))
        }} /> {s.name}</label>) : <span>Không có tài sản trống công trình</span>}</div>
  }
  return <form className="bn-trade-editor" onSubmit={e => { e.preventDefault(); onOffer({ type: 'offerTrade', ...draft } as Action) }}>
    <div className="bn-section-head"><h3>Đề nghị trao đổi</h3><button className="bn-link" type="button" onClick={onClose}>Đóng</button></div>
    <label>Trao đổi với <select value={draft.to} onChange={e => {
      const to = Number(e.currentTarget.value)
      setDraft(d => ({ ...d, to, take: [], takeCash: 0, takeCards: 0 }))
    }}>{candidates.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <div className="bn-trade-grid">
      <div><b>Bạn đưa</b>{propertyList(actor.id, 'give')}
        <label>Tiền mặt bạn đưa <input type="number" min="0" max={actor.cash} step="1" value={draft.giveCash}
          onChange={e => { const value = Number(e.currentTarget.value); setDraft(d => ({ ...d, giveCash: value })) }} /></label>
        {actor.jailCards > 0 && <label>Giấy miễn giữ bạn đưa <input type="number" min="0" max={actor.jailCards} step="1" value={draft.giveCards}
          onChange={e => { const value = Number(e.currentTarget.value); setDraft(d => ({ ...d, giveCards: value })) }} /></label>}
      </div>
      <div><b>Bạn nhận</b>{propertyList(draft.to, 'take')}
        <label>Tiền mặt bạn nhận <input type="number" min="0" max={game.players[draft.to]?.cash ?? 0} step="1" value={draft.takeCash}
          onChange={e => { const value = Number(e.currentTarget.value); setDraft(d => ({ ...d, takeCash: value })) }} /></label>
        {(game.players[draft.to]?.jailCards ?? 0) > 0 && <label>Giấy miễn giữ bạn nhận <input type="number" min="0" max={game.players[draft.to]?.jailCards ?? 0} step="1" value={draft.takeCards}
          onChange={e => { const value = Number(e.currentTarget.value); setDraft(d => ({ ...d, takeCards: value })) }} /></label>}
      </div>
    </div>
    <button type="submit" className="bn-primary" disabled={draft.to < 0 || !(draft.give.length || draft.take.length || draft.giveCash || draft.takeCash || draft.giveCards || draft.takeCards)}>Gửi đề nghị</button>
  </form>
}

function Status({ game }: { game: Game }) {
  const a = game.auction
  const d = game.debt
  const t = game.trade
  const row = (list: number[], cash: number, cards = 0) => [...list.map(id => BOARD[id]?.name ?? 'Tài sản'), ...(cash ? [money(cash)] : []), ...(cards ? [cards + ' giấy miễn giữ'] : [])].join(', ') || 'Không có'
  if (a && game.phase === 'auction') return <div className="bn-situation"><b>{BOARD[a.space]?.name}</b><span>Giá hiện tại: {money(a.bid)}{a.high == null ? ' · Chưa có giá' : ' · ' + game.players[a.high]?.name}</span></div>
  if (d && game.phase === 'debt') return <div className="bn-situation"><b>Cần thanh toán {money(d.amount)}</b><span>{game.players[d.from]?.name} → {d.to == null ? 'Ngân hàng' : game.players[d.to]?.name}</span><span>{d.reason}</span></div>
  if (t && game.phase === 'trade') return <div className="bn-situation"><b>{game.players[t.from]?.name} đề nghị với {game.players[t.to]?.name}</b><span>Đưa: {row(t.give, t.giveCash, t.giveCards)}</span><span>Nhận: {row(t.take, t.takeCash, t.takeCards)}</span></div>
  if (game.fee && game.phase === 'fee') return <div className="bn-situation">
    <b>{BOARD[game.fee.space]?.name}</b><span>Chọn giữ thế chấp và trả phí, hoặc chuộc tài sản ngay.</span>
  </div>
  if (game.pending != null && game.phase === 'buy') {
    const s = BOARD[game.pending]
    return <div className="bn-situation"><b>{s?.name}</b><span>Mua {money(s?.price ?? 0)} hoặc chuyển sang đấu giá.</span></div>
  }
  return null
}

function BidInput({ minimum, maximum, onBid, disabled }: { minimum: number; maximum: number; onBid: (n: number) => void; disabled: boolean }) {
  const [amount, setAmount] = useState(String(minimum))
  const value = Number(amount)
  const valid = Number.isSafeInteger(value) && value >= minimum && value <= maximum
  return <form className="bn-bid" onSubmit={e => { e.preventDefault(); if (valid && !disabled) onBid(value) }}>
    <label>Mức trả giá <input type="number" required min={minimum} max={maximum} step="1" value={amount}
      data-testid="bgh-billionaire-bid-amount" onChange={e => setAmount(e.currentTarget.value)} /></label>
    <button className="bn-primary" data-testid="bgh-billionaire-action-bid" type="submit" disabled={disabled || !valid}>Trả giá</button>
  </form>
}

export default function Billionaire() {
  const [game, setGame] = useState<Game | null>(loadGame)
  const [seats, setSeats] = useState<Seat[]>([{ name: 'Người chơi 1', bot: false }, { name: 'Bot 1', bot: true }])
  const [focus, setFocus] = useState<number | null>(null)
  const [fast, setFast] = useState(false)
  const [editor, setEditor] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [error, setError] = useState('')
  const [saveError, setSaveError] = useState(false)
  const actor = game ? currentPlayer(game) : null
  const available = game ? getActions(game) : []
  const selected = focus ?? game?.pending ?? actor?.position ?? 0

  useEffect(() => {
    try {
      if (game) localStorage.setItem(saveKey, JSON.stringify({ version: 1, game }))
      else localStorage.removeItem(saveKey)
    } catch { /* Browser may disable local saving. */ }
  }, [game])

  useEffect(() => {
    if (!game || !actor?.bot || game.phase === 'won' || confirmReset || error) return
    const timer = setTimeout(() => {
      try {
        const action = botAction(game)
        if (!action) { setError('Bot chưa chọn được hành động. Bạn có thể chơi thay bằng các nút bên dưới.'); return }
        const next = applyAction(game, action)
        setFocus(null)
        setGame(previous => previous === game ? next : previous)
      } catch { setError('Bot chưa thực hiện được lượt. Bạn có thể chơi thay bên dưới.') }
    }, fast ? 110 : 560)
    return () => clearTimeout(timer)
  }, [game, actor?.bot, confirmReset, error, fast])

  function apply(action: Action) {
    if (!game) return
    try {
      const next = applyAction(game, action)
      setGame(next)
      setFocus(null)
      setEditor(false)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể thực hiện hành động này.')
    }
  }

  function start() {
    try {
      const players = seats.map((s, i) => ({ ...s, name: s.name.trim() || 'Người chơi ' + (i + 1) }))
      if (players.every(s => s.bot)) { setError('Cần ít nhất một người chơi.'); return }
      try {
        localStorage.setItem(saveKey + ':probe', '1')
        localStorage.removeItem(saveKey + ':probe')
        setSaveError(false)
      } catch { setSaveError(true) }
      setGame(createGame(players, Math.floor(Math.random() * 0xffffffff)))
      setFocus(null)
      setError('')
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể bắt đầu ván.') }
  }

  function updateSeat(i: number, patch: Partial<Seat>) {
    setSeats(prev => prev.map((s, k) => k === i ? { ...s, ...patch } : s))
  }

  return <main className="billionaire">
    <header className="bn-heading">
      <div><span className="bn-kicker">BOARDGAME HUB / PHÒNG THỬ NGHIỆM</span>
        <h1>Billionaire<span>.</span></h1><p>Mua khu phố. Xây đế chế. Trụ lại cuối cùng.</p></div>
      <div className="bn-heading-right"><span className="bn-edition">CLASSIC / CHƠI TẠI MÁY</span>
        {game && <button type="button" className="bn-link" data-testid="bgh-billionaire-reset" onClick={() => setConfirmReset(true)}>Ván mới</button>}</div>
    </header>

    {confirmReset && <section className="bn-confirm" aria-label="Xác nhận bắt đầu ván mới">
      <div><b>Bỏ ván hiện tại?</b><p>Ván đang lưu trên trình duyệt sẽ bị xoá.</p></div>
      <button className="bn-link" type="button" onClick={() => setConfirmReset(false)}>Tiếp tục ván</button>
      <button className="bn-primary" data-testid="bgh-billionaire-reset-confirm" type="button" onClick={() => {
        setGame(null); setConfirmReset(false); setEditor(false); setFocus(null); setError('')
      }}>Bỏ ván và chơi mới</button>
    </section>}

    <div className="bn-layout">
      <div className="bn-map-panel">
        <div className="bn-section-head"><h2>Bản đồ thành phố</h2><span>40 Ô · BẤM ĐỂ XEM</span></div>
        <Board game={game} selected={selected} onSelect={setFocus} />
        <TileDetail game={game} id={selected} />
        <Rules />
      </div>

      <section className="bn-side" aria-label={game ? 'Điều khiển ván' : 'Thiết lập ván'}>
        {!game ? <form className="bn-panel bn-setup" onSubmit={e => { e.preventDefault(); start() }}>
          <span className="bn-kicker">01 / LẬP BÀN</span><h2>Ai sẽ làm chủ thành phố?</h2><p>2–6 người trên cùng thiết bị. Có thể thay ghế bằng bot.</p>
          <div className="bn-seats">
            {seats.map((seat, i) => <div className="bn-seat" key={i}>
              <span className="bn-token" style={mark(i)}>{i + 1}</span>
              <input type="text" aria-label={'Tên ghế ' + (i + 1)} maxLength={24} value={seat.name}
                data-testid={'bgh-billionaire-seat-' + i} onChange={e => updateSeat(i, { name: e.currentTarget.value })} />
              <select aria-label={'Loại ghế ' + (i + 1)} value={seat.bot ? 'bot' : 'person'}
                data-testid={'bgh-billionaire-seat-type-' + i} onChange={e => updateSeat(i, { bot: e.currentTarget.value === 'bot' })}>
                <option value="person">Người</option><option value="bot">Bot</option>
              </select>
              {seats.length > 2 && <button className="bn-remove" type="button" aria-label={'Xoá ghế ' + (i + 1)}
                onClick={() => setSeats(old => old.filter((_, k) => k !== i))}>×</button>}
            </div>)}
          </div>
          <button className="bn-link" type="button" disabled={seats.length >= 6}
            onClick={() => setSeats(old => [...old, { name: 'Bot ' + old.length, bot: true }])}>+ Thêm ghế</button>
          {error && <p className="bn-error" role="alert">{error}</p>}
          <button type="submit" className="bn-primary" data-testid="bgh-billionaire-start">Bắt đầu ván</button>
        </form> : <>
          <section className="bn-panel bn-turn" aria-label="Lượt hiện tại">
            <span className="bn-kicker" data-testid="bgh-billionaire-phase" data-phase={game.phase}>
              {game.phase === 'won' ? 'VÁN ĐÃ KẾT THÚC' : phases[game.phase]}
            </span>
            {game.phase === 'won' ? <>
              <h2>{game.winner == null ? 'Ván đã kết thúc' : game.players[game.winner]?.name + ' chiến thắng!'}</h2>
              <p>Người chơi cuối cùng còn trụ lại tại Vạn Tân.</p>
            </> : <>
              <div className="bn-turn-name"><span className="bn-token" style={mark(actor?.id ?? 0)}>{(actor?.id ?? 0) + 1}</span>
                <h2 data-testid="bgh-billionaire-actor" data-player-id={actor?.id}>{actor?.name}</h2>
                {actor?.bot && <span className="bn-edition">{error ? 'BOT' : 'BOT ĐANG CHƠI'}</span>}
              </div>
              {actor && <div className="bn-position">{BOARD[actor.position]?.name}<span>{money(actor.cash)}</span></div>}
              {game.dice && <div className="bn-dice" aria-label={'Xúc xắc: ' + game.dice.join(' và ')}>
                {game.dice.map((d, i) => <span key={i} aria-hidden="true">{'⚀⚁⚂⚃⚄⚅'[d - 1]}</span>)}<b>Tổng {game.dice[0] + game.dice[1]}</b>
              </div>}
            </>}
            <Status game={game} />
            {error && <p className="bn-error" role="alert">{error}</p>}
            {(!actor?.bot || error) && available.length > 0 && <div className="bn-actions" aria-label="Hành động khả dụng">
              {available.map((a, i) => {
                if (a.type === 'bid' && a.amount != null && actor) return <BidInput
                  key={'bid-' + actor.id + '-' + (game.auction?.high ?? 'x') + '-' + a.amount}
                  minimum={a.amount} maximum={actor.cash} onBid={amount => apply({ ...a, amount })} disabled={confirmReset} />
                const space = 'space' in a && typeof a.space === 'number' ? BOARD[a.space] : null
                const amount = 'amount' in a && typeof a.amount === 'number' ? a.amount : null
                const translated = actionLabel[a.type]
                const label = a.label ?? translated ?? a.type
                return <button key={a.type + i}
                  className={i === 0 ? 'bn-primary' : 'bn-secondary'} type="button"
                  data-testid={'bgh-billionaire-action-' + a.type} disabled={confirmReset}
                  onClick={() => a.type === 'offerTrade' ? setEditor(b => !b) : apply(a)}>
                  {label}{!a.label && space ? ' · ' + space.name : ''}{amount != null ? ' · ' + money(amount) : ''}
                </button>
              })}
            </div>}
            {editor && !confirmReset && game.phase !== 'won' && <TradeEditor game={game} onOffer={apply} onClose={() => setEditor(false)} />}
            {game.players.some(p => p.bot) && game.phase !== 'won' && <label className="bn-fast"><input type="checkbox" checked={fast} onChange={e => setFast(e.currentTarget.checked)} /> Tăng tốc lượt bot</label>}
          </section>
          <section className="bn-panel bn-roster" aria-label="Người chơi và tài sản">
            <div className="bn-section-head"><h2>Người chơi</h2><span>{game.houses} NHÀ · {game.hotels} KHÁCH SẠN TRONG KHO</span></div>
            {game.players.map(p => {
              const owned = BOARD.filter(s => game.properties[s.id]?.owner === p.id)
              return <details className="bn-roster-item" key={p.id}>
                <summary><span className="bn-token" style={mark(p.id)}>{p.id + 1}</span><span className="bn-roster-name">{p.name}
                  <small>{p.bankrupt ? 'Phá sản' : owned.length + ' tài sản'}</small></span><b>{money(p.cash)}</b></summary>
                {owned.length ? <div className="bn-owned">{owned.map(s => <button type="button" key={s.id} onClick={() => setFocus(s.id)}>{s.name}</button>)}</div> : <p>Chưa sở hữu tài sản.</p>}
              </details>
            })}
          </section>
          <details className="bn-panel bn-history"><summary>Nhật ký ván</summary>
            <ol>{game.log.slice(-14).reverse().map((line, index) => <li key={index}>{line}</li>)}</ol>
          </details>
          <p className="bn-save" data-testid="bgh-billionaire-save">{saveError ? 'Không lưu được trên trình duyệt này.' : 'Tự lưu trên thiết bị · Tải lại trang để tiếp tục.'}</p>
        </>}
      </section>
    </div>
  </main>
}

