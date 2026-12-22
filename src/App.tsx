import { useEffect, useMemo, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import {
  Backpack, ChevronLeft, Dices, Heart, Home, Info, Layers3, Search,
  Settings, Shield, Shuffle, Sparkles, Swords, Target, UserRound, Wrench,
} from 'lucide-react'
import { calculateDamage, calculateGearPower } from './lib/calculations'
import { readJson, validateBackup, writeJson } from './lib/storage'
import { fetchExternalCatalog, readExternalCache, type ExternalDataStatus, type ExternalGear, type ExternalStage } from './lib/externalData'
import './App.css'

type Item = { id: string; name: string; type: string; sub?: string; special?: string; brand?: string; rarity?: number; icon: string; color: string }

const weapons: Item[] = [
  { id:'w1', name:'スプラシューター', type:'シューター', sub:'スプラッシュボム', special:'ウルトラショット', icon:'🔫', color:'#ff7163' },
  { id:'w2', name:'スプラローラー', type:'ローラー', sub:'カーリングボム', special:'グレートバリア', icon:'🖌️', color:'#42c8c8' },
  { id:'w3', name:'スプラチャージャー', type:'チャージャー', sub:'スプラッシュボム', special:'キューインキ', icon:'🎯', color:'#a97df2' },
  { id:'w4', name:'スプラマニューバー', type:'マニューバー', sub:'キューバンボム', special:'カニタンク', icon:'⚔️', color:'#ffad33' },
  { id:'w5', name:'スプラスピナー', type:'スピナー', sub:'クイックボム', special:'ウルトラチャクチ', icon:'🌀', color:'#43ba74' },
  { id:'w6', name:'パブロ', type:'ローラー', sub:'スプラッシュボム', special:'メガホンレーザー5.1ch', icon:'🖌️', color:'#f15f9a' },
]
const gear: Item[] = [
  { id:'g1', name:'スクールバンド', type:'アタマ', brand:'ジモン', rarity:3, icon:'🎧', color:'#ff7163' },
  { id:'g2', name:'レイザーカスタム', type:'フク', brand:'フォーリマ', rarity:2, icon:'👕', color:'#42c8c8' },
  { id:'g3', name:'キャンバスシューズ', type:'クツ', brand:'クラーゲス', rarity:3, icon:'👟', color:'#a97df2' },
]
const stages: Item[] = [
  { id:'s1', name:'ユノハナ大渓谷', type:'ナワバリ対応', icon:'🏜️', color:'#f3b22f' },
  { id:'s2', name:'ゴンズイ地区', type:'ガチエリア・ホコ', icon:'🏙️', color:'#55b9e9' },
  { id:'s3', name:'ヤガラ市場', type:'ガチヤグラ・アサリ', icon:'🏪', color:'#ee7fa7' },
]
const subs: Item[] = [
  { id:'sub1', name:'スプラッシュボム', type:'サブ', icon:'💣', color:'#f56a5d' },
  { id:'sub2', name:'カーリングボム', type:'サブ', icon:'🧹', color:'#4cc4bd' },
]
const specials: Item[] = [
  { id:'special1', name:'ウルトラショット', type:'スペシャル', icon:'✨', color:'#a87aef' },
  { id:'special2', name:'カニタンク', type:'スペシャル', icon:'🦀', color:'#f0b33d' },
]

function useExternalCatalog() {
  const cached = readExternalCache()
  const [externalGear,setExternalGear] = useState<ExternalGear[]>(cached?.gear ?? [])
  const [externalStages,setExternalStages] = useState<ExternalStage[]>(cached?.stages ?? [])
  const [status,setStatus] = useState<ExternalDataStatus>(cached
    ? { state:'cached', updatedAt:cached.updatedAt, message:'保存済みデータを使用中' }
    : { state:'idle', message:'外部データ未取得' })

  const refresh = async () => {
    setStatus({ state:'loading', updatedAt:status.updatedAt, message:'データを取得中...' })
    const controller = new AbortController()
    try {
      const result = await fetchExternalCatalog(controller.signal)
      setExternalGear(result.gear)
      setExternalStages(result.stages)
      setStatus({ state:'updated', updatedAt:result.updatedAt, message:'最新データを取得しました' })
    } catch (error) {
      const fallback = readExternalCache()
      setStatus({
        state:'error',
        updatedAt:fallback?.updatedAt,
        message:error instanceof Error ? error.message : 'データ取得に失敗しました',
      })
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    void fetchExternalCatalog(controller.signal).then(result => {
      setExternalGear(result.gear)
      setExternalStages(result.stages)
      setStatus({ state:'updated', updatedAt:result.updatedAt, message:'最新データを取得しました' })
    }).catch(error => {
      setStatus({
        state:'error',
        updatedAt:readExternalCache()?.updatedAt,
        message:error instanceof Error ? error.message : 'データ取得に失敗しました',
      })
    })
    return () => controller.abort()
  }, [])

  return { gear:externalGear, stages:externalStages, status, refresh }
}

function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>(() => readJson<string[]>('favorites', []))
  const toggle = (id: string) => setFavorites(prev => {
    const next = prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]
    writeJson('favorites', next)
    return next
  })
  return { favorites, toggle }
}

function AppShell() {
  const navigate = useNavigate()
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate('/')} aria-label="ホームへ"><span className="brand-mark">S3</span><span>Splatoon Utility</span></button>
        <nav aria-label="メインナビゲーション">
          <NavLink to="/"><Home />ホーム</NavLink>
          <NavLink to="/catalog"><Layers3 />図鑑</NavLink>
          <NavLink to="/tools"><Wrench />ツール</NavLink>
          <NavLink to="/mydata"><UserRound />マイデータ</NavLink>
        </nav>
        <button className="settings-link" onClick={() => navigate('/settings')}><Settings />設定</button>
      </aside>
      <main className="main"><Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/weapons" element={<WeaponCatalog />} />
        <Route path="/gear" element={<GearCatalog />} />
        <Route path="/stages" element={<StageCatalog />} />
        <Route path="/abilities" element={<AbilityCatalog />} />
        <Route path="/tools" element={<Tools />} />
        <Route path="/simulator" element={<Simulator />} />
        <Route path="/roulette" element={<Roulette />} />
        <Route path="/damage" element={<Damage />} />
        <Route path="/mydata" element={<MyData />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes></main>
      <nav className="bottom-nav" aria-label="モバイルナビゲーション">
        <NavLink to="/"><Home /><span>ホーム</span></NavLink>
        <NavLink to="/catalog"><Layers3 /><span>図鑑</span></NavLink>
        <NavLink to="/tools"><Wrench /><span>ツール</span></NavLink>
        <NavLink to="/mydata"><UserRound /><span>マイデータ</span></NavLink>
      </nav>
    </div>
  )
}

function PageHeader({ title, subtitle, back = true }: { title:string; subtitle?:string; back?:boolean }) {
  const navigate = useNavigate()
  return <header className="page-header">
    {back && <button className="icon-button back" onClick={() => navigate(-1)} aria-label="戻る"><ChevronLeft /></button>}
    <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
  </header>
}

function HomePage() {
  const navigate = useNavigate()
  const features = [
    { name:'ブキ図鑑', icon:Swords, path:'/weapons', className:'orange' },
    { name:'ギアシミュレーター', icon:Backpack, path:'/simulator', className:'cyan' },
    { name:'ブキルーレット', icon:Dices, path:'/roulette', className:'purple' },
    { name:'ステージ図鑑', icon:Layers3, path:'/stages', className:'yellow' },
    { name:'ギア図鑑', icon:Shield, path:'/gear', className:'pink' },
    { name:'サブ・スペシャル', icon:Sparkles, path:'/abilities', className:'blue' },
    { name:'ダメージ計算', icon:Target, path:'/damage', className:'green' },
    { name:'マイデータ', icon:UserRound, path:'/mydata', className:'gray' },
  ]
  return <>
    <header className="topbar"><div><span className="eyebrow">Splatoon 3 Utility</span><h1>おはよう、プレイヤー！</h1></div><button className="avatar" onClick={()=>navigate('/settings')} aria-label="設定"><UserRound /></button></header>
    <section className="hero-panel">
      <div><span className="tag">今日のユーティリティ</span><h2>イカした装備を<br/>見つけよう！</h2><button onClick={()=>navigate('/weapons')}>ブキを見る <ChevronLeft className="flip" /></button></div>
      <div className="hero-art" aria-hidden="true"><span>🦑</span></div>
    </section>
    <section className="section-block"><div className="section-title"><h2>機能一覧</h2><span>8 tools</span></div>
      <div className="feature-grid">{features.map(({name, icon:Icon, path, className}) =>
        <button key={name} className={`feature-card ${className}`} onClick={()=>navigate(path)}><span className="feature-icon"><Icon /></span><strong>{name}</strong><ChevronLeft className="feature-arrow" /></button>
      )}</div>
    </section>
  </>
}

function Catalog() {
  const navigate = useNavigate()
  const items = [
    {name:'ブキ図鑑', detail:'全ブキを検索・絞り込み', path:'/weapons', icon:Swords, color:'orange'},
    {name:'ステージ図鑑', detail:'ステージと対応ルール', path:'/stages', icon:Layers3, color:'yellow'},
    {name:'ギア図鑑', detail:'ギアパワー・ブランド', path:'/gear', icon:Shield, color:'pink'},
    {name:'サブ・スペシャル', detail:'効果と関連ブキ', path:'/abilities', icon:Sparkles, color:'blue'},
  ]
  return <><PageHeader title="図鑑" subtitle="データベース" /><div className="catalog-grid">{items.map(({name,detail,path,icon:Icon,color})=><button key={name} className="catalog-card" onClick={()=>navigate(path)}><span className={`catalog-icon ${color}`}><Icon /></span><div><h2>{name}</h2><p>{detail}</p></div><ChevronLeft className="feature-arrow" /></button>)}</div></>
}

function ItemGrid({ items, onFavorite, favorites }: { items:Item[]; onFavorite:(id:string)=>void; favorites:string[] }) {
  return <div className="item-grid">{items.map(item =>
    <article className="item-card" key={item.id}>
      <button className={`favorite ${favorites.includes(item.id)?'active':''}`} onClick={()=>onFavorite(item.id)} aria-label="お気に入り"><Heart /></button>
      <div className="item-visual" style={{background:`linear-gradient(135deg, ${item.color}22, ${item.color}66)`}}><span>{item.icon}</span></div>
      <div className="item-copy"><h3>{item.name}</h3><p>{item.type}{item.brand ? ` · ${item.brand}` : ''}</p>{item.sub && <div className="meta"><span>{item.sub}</span><span>{item.special}</span></div>}</div>
    </article>
  )}</div>
}

function WeaponCatalog() {
  const [query,setQuery] = useState('')
  const [type,setType] = useState('すべて')
  const {favorites,toggle}=useFavorites()
  const types=['すべて',...new Set(weapons.map(w=>w.type))]
  const filtered=weapons.filter(w=>(type==='すべて'||w.type===type)&&w.name.includes(query))
  return <><PageHeader title="ブキ図鑑" subtitle="武器データベース" /><div className="toolbar"><label className="search-box"><Search /><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ブキ名で検索" /></label><select value={type} onChange={e=>setType(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select></div>{filtered.length?<ItemGrid items={filtered} favorites={favorites} onFavorite={toggle}/>:<Empty />}</>
}

function GearCatalog() {
  const [query,setQuery]=useState('')
  const {favorites,toggle}=useFavorites()
  const external=useExternalCatalog()
  const gearItems=(external.gear.length ? external.gear : gear) as Item[]
  const filtered=gearItems.filter(g=>g.name.includes(query))
  return <><PageHeader title="ギア図鑑" subtitle="ギアパーツ一覧" /><div className="toolbar"><label className="search-box"><Search /><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ギア名で検索" /></label></div><p className="data-status">{external.status.message}</p><ItemGrid items={filtered} favorites={favorites} onFavorite={toggle}/></>
}
function StageCatalog() {
  const [query,setQuery]=useState('')
  const {favorites,toggle}=useFavorites()
  const external=useExternalCatalog()
  const stageItems=(external.stages.length ? external.stages : stages) as Item[]
  const filtered=stageItems.filter(s=>s.name.includes(query))
  return <><PageHeader title="ステージ図鑑" subtitle="ステージと対応ルール" /><div className="toolbar"><label className="search-box"><Search /><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ステージ名で検索" /></label></div><p className="data-status">{external.status.message}</p><ItemGrid items={filtered} favorites={favorites} onFavorite={toggle}/></>
}
function AbilityCatalog() {
  const [tab,setTab]=useState<'サブ'|'スペシャル'>('サブ')
  const {favorites,toggle}=useFavorites()
  const items=tab==='サブ'?subs:specials
  return <><PageHeader title="サブ・スペシャル" subtitle="ギア以外の攻撃データ" /><div className="tabs"><button className={tab==='サブ'?'active':''} onClick={()=>setTab('サブ')}>サブウェポン</button><button className={tab==='スペシャル'?'active':''} onClick={()=>setTab('スペシャル')}>スペシャルウェポン</button></div><ItemGrid items={items} favorites={favorites} onFavorite={toggle}/></>
}
function Tools() {
  const navigate=useNavigate()
  const tools=[
    {title:'ギアシミュレーター',text:'ギア構成とギアパワーを作成',path:'/simulator',icon:Backpack,color:'cyan'},
    {title:'ブキルーレット',text:'条件を指定してブキを抽選',path:'/roulette',icon:Dices,color:'purple'},
    {title:'ダメージ計算',text:'攻撃回数とダメージを確認',path:'/damage',icon:Target,color:'green'},
  ]
  return <><PageHeader title="ツール" subtitle="装備とバトルをサポート" /><div className="catalog-grid">{tools.map(({title,text,path,icon:Icon,color})=><button className="catalog-card" key={title} onClick={()=>navigate(path)}><span className={`catalog-icon ${color}`}><Icon /></span><div><h2>{title}</h2><p>{text}</p></div><ChevronLeft className="feature-arrow"/></button>)}</div></>
}
function Simulator() {
  const [loadout,setLoadout]=useState({head:gear[0].name,body:gear[1].name,feet:gear[2].name})
  const gp=calculateGearPower(3,1)
  const saved=useMemo(()=>`アタマ：${loadout.head}\nフク：${loadout.body}\nクツ：${loadout.feet}`,[loadout])
  const save=()=>{const list=readJson<Array<{id:number;text:string;gp:number}>>('gear-loadouts',[]); const savedOk=writeJson('gear-loadouts',[...list,{id:Date.now(),text:saved,gp}].slice(-5)); alert(savedOk?'ギア構成を保存しました':'保存容量が不足しているか、ブラウザで保存が制限されています')}
  return <><PageHeader title="ギアシミュレーター" subtitle="最大57GPまでの構成を作成" /><div className="sim-grid">
    {(['head','body','feet'] as const).map((part,i)=><section className="panel" key={part}><h2>{['アタマ','フク','クツ'][i]}</h2><div className="gear-preview">{gear[i].icon}<strong>{loadout[part]}</strong></div><select value={loadout[part]} onChange={e=>setLoadout({...loadout,[part]:e.target.value})}>{gear.map(g=><option key={g.id}>{g.name}</option>)}</select></section>)}
    <section className="panel gp-panel"><h2>ギアパワー合計</h2><div className="gp-ring" style={{'--gp':`${gp/57*100}%`} as React.CSSProperties}><strong>{gp}</strong><span>GP</span></div><p>メイン10GP × 3＋サブ3GP × 9 を目安に設定できます。</p><button className="primary" onClick={save}>構成を保存</button></section>
  </div></>
}
function Roulette() {
  const [result,setResult]=useState<Item|null>(null)
  const [spinning,setSpinning]=useState(false)
  const [preventRepeat,setPreventRepeat]=useState(true)
  const spin=()=>{if(spinning)return;setSpinning(true);let n=0;const timer=setInterval(()=>{setResult(weapons[n++%weapons.length]);if(n>18){clearInterval(timer);let candidates=preventRepeat&&result?weapons.filter(w=>w.id!==result.id):weapons;setResult(candidates[Math.floor(Math.random()*candidates.length)]);setSpinning(false)}},55)}
  return <><PageHeader title="ブキルーレット" subtitle="次のブキをランダムに決定" /><div className="roulette">
    <div className={`roulette-display ${spinning?'spinning':''}`}><div className="roulette-icon">{result?.icon||<Shuffle/>}</div><strong>{result?.name||'抽選待ち'}</strong></div>
    <label className="toggle"><input type="checkbox" checked={preventRepeat} onChange={e=>setPreventRepeat(e.target.checked)} /><span>連続で同じブキを除外</span></label>
    <button className="primary spin-button" onClick={spin} disabled={spinning}>{spinning?'抽選中...':'ブキを抽選'}</button>
  </div></>
}
function Damage() {
  const [weapon,setWeapon]=useState(weapons[0])
  const [hits,setHits]=useState(4)
  const [hp,setHp]=useState(100)
  const damage=28
  const result=calculateDamage(damage,hits,hp)
  const total=result.damage
  return <><PageHeader title="ダメージ計算" subtitle="サンプル計算式（検証済みデータではありません）" /><div className="damage-layout">
    <section className="panel"><h2>攻撃条件</h2><label>メインウェポン<select value={weapon.id} onChange={e=>setWeapon(weapons.find(w=>w.id===e.target.value)!)}>{weapons.map(w=><option value={w.id} key={w.id}>{w.name}</option>)}</select></label><label>対象HP<input type="range" min="100" max="400" step="10" value={hp} onChange={e=>setHp(+e.target.value)} /><span>{hp} HP</span></label><label>攻撃回数<input type="range" min="1" max="12" value={hits} onChange={e=>setHits(+e.target.value)} /><span>{hits} 回</span></label></section>
    <section className="panel result-panel"><span>合計ダメージ</span><strong>{total}</strong><div className="hp-bar"><i style={{width:`${Math.max(0,100-total/hp*100)}%`}} /></div><p>残りHP：<b>{Math.max(0,hp-total)}</b> / {hp} HP</p><small>サンプル値：28ダメージ × 攻撃回数</small></section>
  </div></>
}
function MyData() {
  const {favorites}=useFavorites()
  const loadouts=readJson<Array<{id:number;text:string;gp:number}>>('gear-loadouts',[])
  const exportBackup=()=>{
    const keys=['favorites','gear-loadouts','theme']
    const data=Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)]))
    const backup={app:'Splatoon Utility',version:1,exportedAt:new Date().toISOString(),data}
    const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}))
    const anchor=document.createElement('a')
    anchor.href=url
    anchor.download='splatoon-utility-backup.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }
  const restoreBackup=(file:File)=>{
    const reader=new FileReader()
    reader.onload=()=>{
      try{
        const backup=JSON.parse(String(reader.result))
        if(!validateBackup(backup)) throw new Error('形式が不正です')
        for(const [key,value] of Object.entries(backup.data)){
          if(typeof value==='string') localStorage.setItem(key,value)
        }
        alert('バックアップを復元しました。復元内容を反映するため再読み込みします。')
        location.reload()
      }catch{
        alert('このバックアップは復元できません。ファイルと形式を確認してください。')
      }
    }
    reader.readAsText(file)
  }
  return <><PageHeader title="マイデータ" subtitle="端末内に保存される情報" /><div className="my-grid">
    <section className="profile-card"><div className="profile-avatar"><UserRound /></div><div><span>プレイヤー名</span><h2>イカしたプレイヤー</h2><p>#0001</p></div></section>
    <section className="stat-card"><Heart /><div><strong>{favorites.length}</strong><span>お気に入り</span></div></section>
    <section className="stat-card"><Backpack /><div><strong>{loadouts.length}</strong><span>保存ギア構成</span></div></section>
    <section className="panel wide backup-panel"><h2>バックアップ・復元</h2><p className="muted">個人情報が含まれる可能性があります。バックアップファイルは安全に管理してください。</p><div><button className="secondary" onClick={exportBackup}>バックアップを保存</button><label className="secondary file-button">バックアップから復元<input type="file" accept="application/json,.json" onChange={e=>e.target.files?.[0]&&restoreBackup(e.target.files[0])}/></label></div></section>
    <section className="panel wide"><h2>保存済みギア構成</h2>{loadouts.length?<ul className="saved-list">{loadouts.map((v:{id:number;text:string})=><li key={v.id}><Backpack/><pre>{v.text}</pre></li>)}</ul>:<p className="muted">まだ構成が保存されていません。</p>}</section>
  </div></>
}
function SettingsPage() {
  const [theme,setTheme]=useState(localStorage.getItem('theme')||'light')
  const external=useExternalCatalog()
  const apply=(v:string)=>{setTheme(v);localStorage.setItem('theme',v);document.documentElement.dataset.theme=v==='dark'?'dark':''}
  return <><PageHeader title="設定" subtitle="表示・データ・アプリ情報" /><div className="settings-list">
    <section><h2>テーマ</h2><div className="segmented"><button className={theme==='light'?'active':''} onClick={()=>apply('light')}>ライト</button><button className={theme==='dark'?'active':''} onClick={()=>apply('dark')}>ダーク</button></div></section>
    <section><h2>文字サイズ</h2><div className="segmented"><button>小</button><button className="active">標準</button><button>大</button></div></section>
    <section><h2>データ更新</h2><p className="muted">{external.status.message}{external.status.updatedAt?`（${new Date(external.status.updatedAt).toLocaleString('ja-JP')}）`:''}</p><button className="secondary" onClick={()=>void external.refresh()} disabled={external.status.state==='loading'}>{external.status.state==='loading'?'取得中...':'手動でデータを更新'}</button></section>
    <section className="info-row"><div><Info/><span><strong>アプリ情報</strong><small>バージョン 0.1.0（開発版）</small></span></div><ChevronLeft className="feature-arrow"/></section>
  </div></>
}
function Empty(){return <div className="empty"><Search/><h2>該当するデータがありません</h2><p>検索条件を変更してください。</p></div>}

function App() {
  return <HashRouter><AppShell /></HashRouter>
}
export default App
