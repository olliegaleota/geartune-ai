'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Zap, History, Wrench, User, Camera, AlertCircle, Plus, ChevronRight, LogOut, Mail, Lock, Bike, Mountain, MessageCircle, Send, Sparkles } from 'lucide-react'

const COLORS = {
  bg: '#080D05',
  panelDark: '#15200E',
  panelLight: '#1C2A13',
  accent: '#E07520',
  text: '#EDE8D6',
  subtext: '#8A8570',
}

// Compress image client-side using canvas
async function compressImage(file: File, maxDim = 1568): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = (height / width) * maxDim
            width = maxDim
          } else {
            width = (width / height) * maxDim
            height = maxDim
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas not supported'))
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = () => reject(new Error('Image load failed'))
      img.src = e.target?.result as string
    }
    reader.onerror = () => reject(new Error('File read failed'))
    reader.readAsDataURL(file)
  })
}

// Call our secure backend that proxies Claude
async function analyzeImage(imageDataUri: string, type: 'bike' | 'trail') {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, image: imageDataUri }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Analysis failed' }))
    throw new Error(err.error || 'Analysis failed')
  }
  const data = await res.json()
  return data.analysis
}

// ============ LOGO ============
const Logo = ({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) => {
  const sizes = { sm: 32, md: 44, lg: 64 }
  const px = sizes[size]
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="rounded-md flex items-center justify-center"
        style={{ width: px, height: px, background: COLORS.accent }}
      >
        <svg viewBox="0 0 40 40" width={px * 0.7} height={px * 0.7} fill="none">
          <circle cx="20" cy="20" r="14" stroke={COLORS.bg} strokeWidth="2.5" />
          <path d="M20 6 L20 10 M20 30 L20 34 M6 20 L10 20 M30 20 L34 20" stroke={COLORS.bg} strokeWidth="2" strokeLinecap="round" />
          <polyline points="11,24 16,18 21,21 26,14 30,16" stroke={COLORS.bg} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {size !== 'sm' && (
        <div>
          <div className="font-display font-extrabold text-lg leading-none" style={{ color: COLORS.text }}>GEARTUNE</div>
          <div className="font-display text-[10px] tracking-widest leading-none mt-0.5" style={{ color: COLORS.subtext }}>AI • MTB</div>
        </div>
      )}
    </div>
  )
}

// ============ AUTH SCREEN ============
const AuthScreen = ({ onLogin }: { onLogin: () => void }) => {
  return (
    <div className="min-h-screen flex flex-col px-6 py-10" style={{ background: COLORS.bg }}>
      <div className="flex-1 flex flex-col justify-center max-w-sm w-full mx-auto">
        <div className="text-center mb-10">
          <div className="inline-block mb-5"><Logo size="lg" /></div>
          <h1 className="font-display text-3xl font-extrabold mb-2" style={{ color: COLORS.text }}>DIAL IN YOUR RIDE</h1>
          <p className="text-sm" style={{ color: COLORS.subtext }}>AI-powered setup for serious riders</p>
        </div>
        <div className="rounded-xl p-5 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
          <div className="space-y-3">
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: COLORS.subtext }} />
              <input type="email" defaultValue="rider@geartune.ai" className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm border outline-none font-body"
                style={{ background: COLORS.bg, borderColor: COLORS.panelLight, color: COLORS.text }} />
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: COLORS.subtext }} />
              <input type="password" defaultValue="DemoRider2026!" className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm border outline-none font-body"
                style={{ background: COLORS.bg, borderColor: COLORS.panelLight, color: COLORS.text }} />
            </div>
            <button onClick={onLogin}
              className="w-full py-3 rounded-lg font-display font-bold uppercase tracking-wider text-sm transition-transform active:scale-[0.98]"
              style={{ background: COLORS.accent, color: COLORS.bg }}>
              Enter Demo
            </button>
          </div>
          <div className="mt-4 pt-4 border-t text-center" style={{ borderColor: COLORS.panelLight }}>
            <p className="text-[10px] uppercase tracking-wider" style={{ color: COLORS.subtext }}>
              Demo • Tap button to enter
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============ ANALYZER SCREEN ============
const AnalyzerScreen = ({ onScanComplete }: { onScanComplete: (s: any) => void }) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [type, setType] = useState<'bike' | 'trail'>('bike')
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setResult(null)
    try {
      const compressed = await compressImage(file)
      setPreview(compressed)
      setLoading(true)
      const analysis = await analyzeImage(compressed, type)
      setResult(analysis)
      onScanComplete({ type, image: compressed, data: analysis, created_at: new Date().toISOString() })
    } catch (err: any) {
      setError(err.message || 'Analysis failed. Try a clearer photo.')
    } finally {
      setLoading(false)
    }
  }

  const reset = () => { setPreview(null); setResult(null); setError('') }
  const wearColor: Record<string, string> = { Good: '#5BC862', Fair: '#E0C520', Poor: '#E07520', Critical: '#E04A20' }
  const diffColor: Record<string, string> = { Green: '#5BC862', Blue: '#3B82F6', Black: COLORS.text, 'Double Black': '#E04A20' }

  return (
    <div className="pb-24 animate-fade">
      <div className="sticky top-0 z-10 px-5 pt-5 pb-3 border-b" style={{ background: COLORS.bg, borderColor: COLORS.panelLight }}>
        <div className="flex items-center gap-2 mb-4">
          <Zap size={20} style={{ color: COLORS.accent }} />
          <h1 className="font-display text-2xl font-extrabold uppercase" style={{ color: COLORS.text }}>Analyze</h1>
        </div>
        <div className="flex gap-1 rounded-lg p-1" style={{ background: COLORS.panelDark }}>
          {[
            { id: 'bike' as const, label: 'Bike Setup', icon: Bike },
            { id: 'trail' as const, label: 'Trail Feature', icon: Mountain }
          ].map(t => {
            const Icon = t.icon
            return (
              <button key={t.id} onClick={() => { setType(t.id); reset() }}
                className="flex-1 py-2.5 rounded-md text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all"
                style={{ background: type === t.id ? COLORS.accent : 'transparent', color: type === t.id ? COLORS.bg : COLORS.subtext }}>
                <Icon size={14} />{t.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="px-5 py-5">
        {!preview && !loading && (
          <div className="space-y-3">
            <button onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-xl p-10 border-2 border-dashed transition-all active:scale-[0.99]"
              style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-full flex items-center justify-center pulse-orange" style={{ background: COLORS.accent + '22' }}>
                  <Camera size={26} style={{ color: COLORS.accent }} />
                </div>
                <div>
                  <p className="font-display font-bold uppercase tracking-wider" style={{ color: COLORS.text }}>Capture Photo</p>
                  <p className="text-xs mt-1 font-body" style={{ color: COLORS.subtext }}>
                    {type === 'bike' ? 'Component, suspension, or drivetrain' : 'Trail feature, drop, or technical line'}
                  </p>
                </div>
              </div>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            {preview && <img src={preview} alt="" className="w-32 h-32 rounded-xl object-cover mb-5 opacity-50" />}
            <div className="w-10 h-10 rounded-full border-2 animate-spin mb-3" style={{ borderColor: COLORS.panelLight, borderTopColor: COLORS.accent }} />
            <p className="font-display uppercase tracking-wider text-sm font-bold" style={{ color: COLORS.text }}>Analyzing</p>
            <p className="text-xs mt-1 font-body" style={{ color: COLORS.subtext }}>Claude is dialing it in...</p>
          </div>
        )}

        {error && (
          <div className="rounded-xl p-4 mb-3 flex gap-3" style={{ background: '#3a1818', border: '1px solid #5a2828' }}>
            <AlertCircle size={18} style={{ color: '#E04A20' }} className="flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-body" style={{ color: '#FFD4D0' }}>{error}</p>
              <button onClick={reset} className="text-xs mt-2 font-display uppercase tracking-wider font-bold" style={{ color: COLORS.accent }}>Try again →</button>
            </div>
          </div>
        )}

        {result && !loading && (
          <div className="space-y-3 animate-fade">
            {preview && <img src={preview} alt="Analyzed" className="w-full rounded-xl border" style={{ borderColor: COLORS.panelLight }} />}

            {type === 'bike' && (
              <>
                <div className="rounded-xl p-4 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
                  <p className="font-display text-[10px] uppercase tracking-widest font-bold mb-1" style={{ color: COLORS.accent }}>Component</p>
                  <h3 className="font-display text-2xl font-extrabold uppercase" style={{ color: COLORS.text }}>{result.component}</h3>
                  {result.brandNotes && <p className="text-xs mt-2 font-body" style={{ color: COLORS.subtext }}>{result.brandNotes}</p>}
                </div>

                <div className="rounded-xl p-4 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
                  <p className="font-display text-[10px] uppercase tracking-widest font-bold mb-3" style={{ color: COLORS.accent }}>Recommended Setup</p>
                  <div className="grid grid-cols-2 gap-2">
                    {result.setup?.sag && <div className="rounded-lg p-3" style={{ background: COLORS.bg }}><p className="text-[10px] uppercase tracking-wider font-body" style={{ color: COLORS.subtext }}>Sag</p><p className="font-display text-lg font-bold mt-0.5" style={{ color: COLORS.text }}>{result.setup.sag}</p></div>}
                    {result.setup?.pressure && <div className="rounded-lg p-3" style={{ background: COLORS.bg }}><p className="text-[10px] uppercase tracking-wider font-body" style={{ color: COLORS.subtext }}>Pressure</p><p className="font-display text-lg font-bold mt-0.5" style={{ color: COLORS.text }}>{result.setup.pressure}</p></div>}
                    {result.setup?.rebound && <div className="rounded-lg p-3" style={{ background: COLORS.bg }}><p className="text-[10px] uppercase tracking-wider font-body" style={{ color: COLORS.subtext }}>Rebound</p><p className="font-display text-lg font-bold mt-0.5" style={{ color: COLORS.text }}>{result.setup.rebound}</p></div>}
                    {result.setup?.compression && <div className="rounded-lg p-3" style={{ background: COLORS.bg }}><p className="text-[10px] uppercase tracking-wider font-body" style={{ color: COLORS.subtext }}>Compression</p><p className="font-display text-lg font-bold mt-0.5" style={{ color: COLORS.text }}>{result.setup.compression}</p></div>}
                  </div>
                </div>

                {result.wear && (
                  <div className="rounded-xl p-4 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
                    <p className="font-display text-[10px] uppercase tracking-widest font-bold mb-2" style={{ color: COLORS.accent }}>Wear Status</p>
                    <div className="flex items-center gap-3">
                      <div className="px-3 py-1 rounded-md font-display font-bold uppercase text-xs tracking-wider"
                        style={{ background: (wearColor[result.wear.rating] || COLORS.accent) + '22', color: wearColor[result.wear.rating] || COLORS.accent }}>
                        {result.wear.rating}
                      </div>
                      <p className="text-xs flex-1 font-body" style={{ color: COLORS.text }}>{result.wear.notes}</p>
                    </div>
                  </div>
                )}

                {result.serviceInterval && (
                  <div className="rounded-xl p-4 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
                    <p className="font-display text-[10px] uppercase tracking-widest font-bold mb-1" style={{ color: COLORS.accent }}>Service Interval</p>
                    <p className="font-display text-lg font-bold uppercase" style={{ color: COLORS.text }}>{result.serviceInterval}</p>
                  </div>
                )}
              </>
            )}

            {type === 'trail' && (
              <>
                <div className="rounded-xl p-4 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
                  <p className="font-display text-[10px] uppercase tracking-widest font-bold mb-1" style={{ color: COLORS.accent }}>Feature</p>
                  <h3 className="font-display text-2xl font-extrabold uppercase mb-2" style={{ color: COLORS.text }}>{result.featureType}</h3>
                  <div className="inline-block px-3 py-1 rounded-md font-display font-bold uppercase text-xs tracking-wider"
                    style={{ background: (diffColor[result.difficulty] || COLORS.accent) + '22', color: diffColor[result.difficulty] || COLORS.accent }}>
                    ◆ {result.difficulty}
                  </div>
                </div>

                {result.technicalAdvice && (
                  <div className="rounded-xl p-4 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
                    <p className="font-display text-[10px] uppercase tracking-widest font-bold mb-3" style={{ color: COLORS.accent }}>Technical Advice</p>
                    <ul className="space-y-2.5">
                      {result.technicalAdvice.map((t: string, i: number) => (
                        <li key={i} className="flex gap-2 text-sm font-body" style={{ color: COLORS.text }}>
                          <span style={{ color: COLORS.accent }} className="font-bold">→</span><span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.progressionSteps && (
                  <div className="rounded-xl p-4 border" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
                    <p className="font-display text-[10px] uppercase tracking-widest font-bold mb-3" style={{ color: COLORS.accent }}>Progression Steps</p>
                    <ol className="space-y-2.5">
                      {result.progressionSteps.map((s: string, i: number) => (
                        <li key={i} className="flex gap-3 text-sm font-body" style={{ color: COLORS.text }}>
                          <span className="font-display font-extrabold flex-shrink-0 w-5" style={{ color: COLORS.accent }}>{i + 1}</span><span>{s}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}

            <button onClick={reset}
              className="w-full py-3 rounded-lg font-display font-bold uppercase tracking-wider text-sm transition-transform active:scale-[0.98]"
              style={{ background: COLORS.accent, color: COLORS.bg }}>
              Analyze Another →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ============ BOTTOM NAV ============
const BottomNav = ({ tab, onChange }: { tab: string; onChange: (t: string) => void }) => {
  const tabs = [
    { id: 'analyzer', label: 'Analyze', icon: Zap },
    { id: 'history', label: 'History', icon: History },
    { id: 'profile', label: 'Profile', icon: User }
  ]
  return (
    <div className="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto border-t" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
      <div className="flex">
        {tabs.map(t => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button key={t.id} onClick={() => onChange(t.id)}
              className="flex-1 flex flex-col items-center gap-1 py-3 transition-all relative">
              {active && <div className="absolute top-0 left-1/4 right-1/4 h-0.5" style={{ background: COLORS.accent }} />}
              <Icon size={20} style={{ color: active ? COLORS.accent : COLORS.subtext }} />
              <span className="font-display text-[9px] uppercase tracking-widest font-bold" style={{ color: active ? COLORS.accent : COLORS.subtext }}>{t.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ============ HISTORY ============
const HistoryScreen = ({ scans }: { scans: any[] }) => (
  <div className="pb-24 animate-fade">
    <div className="sticky top-0 z-10 px-5 pt-5 pb-3 border-b" style={{ background: COLORS.bg, borderColor: COLORS.panelLight }}>
      <div className="flex items-center gap-2"><History size={20} style={{ color: COLORS.accent }} />
        <h1 className="font-display text-2xl font-extrabold uppercase" style={{ color: COLORS.text }}>History</h1>
      </div>
    </div>
    <div className="px-5 py-5">
      {scans.length === 0 ? (
        <div className="text-center py-16">
          <History size={32} style={{ color: COLORS.subtext }} className="mx-auto mb-3" />
          <p className="font-display uppercase tracking-wider text-sm font-bold" style={{ color: COLORS.text }}>No scans yet</p>
        </div>
      ) : (
        <div className="space-y-2">{scans.map((s, i) => (
          <div key={i} className="rounded-xl p-3 border flex gap-3 items-center" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
            <img src={s.image} alt="" className="w-14 h-14 rounded-lg object-cover" />
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold uppercase text-sm truncate" style={{ color: COLORS.text }}>{s.type === 'bike' ? s.data.component : s.data.featureType}</p>
              <p className="text-[10px] font-body" style={{ color: COLORS.subtext }}>{new Date(s.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        ))}</div>
      )}
    </div>
  </div>
)

// ============ PROFILE ============
const ProfileScreen = ({ onLogout }: { onLogout: () => void }) => (
  <div className="pb-24 animate-fade">
    <div className="sticky top-0 z-10 px-5 pt-5 pb-3 border-b flex items-center justify-between" style={{ background: COLORS.bg, borderColor: COLORS.panelLight }}>
      <div className="flex items-center gap-2"><User size={20} style={{ color: COLORS.accent }} />
        <h1 className="font-display text-2xl font-extrabold uppercase" style={{ color: COLORS.text }}>Profile</h1>
      </div>
      <button onClick={onLogout} className="p-2 rounded-lg" style={{ background: COLORS.panelDark }}>
        <LogOut size={16} style={{ color: COLORS.subtext }} />
      </button>
    </div>
    <div className="px-5 py-5">
      <div className="rounded-xl p-4 border text-center" style={{ background: COLORS.panelDark, borderColor: COLORS.panelLight }}>
        <p className="font-display font-bold uppercase tracking-widest text-sm" style={{ color: COLORS.accent }}>Beta Demo</p>
        <p className="text-xs mt-1 font-body" style={{ color: COLORS.subtext }}>Full app launching soon 🤘</p>
      </div>
    </div>
  </div>
)

// ============ MAIN APP ============
export default function App() {
  const [authed, setAuthed] = useState(false)
  const [tab, setTab] = useState('analyzer')
  const [scans, setScans] = useState<any[]>([])

  if (!authed) {
    return (
      <div className="font-body min-h-screen mx-auto" style={{ background: COLORS.bg, maxWidth: 430 }}>
        <AuthScreen onLogin={() => setAuthed(true)} />
      </div>
    )
  }

  return (
    <div className="font-body min-h-screen mx-auto relative" style={{ background: COLORS.bg, maxWidth: 430, color: COLORS.text }}>
      {tab === 'analyzer' && <AnalyzerScreen onScanComplete={(s) => setScans([s, ...scans])} />}
      {tab === 'history' && <HistoryScreen scans={scans} />}
      {tab === 'profile' && <ProfileScreen onLogout={() => setAuthed(false)} />}
      <BottomNav tab={tab} onChange={setTab} />
    </div>
  )
}
