import { useCallback, useEffect, useRef, useState } from 'react'

import {
  Bot,
  CheckCircle2,
  ChevronRight,
  Image as ImageIcon,
  Smartphone,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { navigate } from '@redwoodjs/router'

import { AUTH_CHANGE_EVENT, loadAppState } from 'src/lib/appState'

type NotificationItem = {
  id: string
  title: string
  timeLabel: string
  headline: string
  description: string
  reward?: string
  action: string
  route: string
  audio: string
  Icon: LucideIcon
  iconWrap: string
  iconColor: string
  titleColor: string
}

const GAP_MS = 30_000
const FALLBACK_SECONDS = 8

const NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'ai-bot',
    title: 'AI BOT TRADING',
    timeLabel: '60s',
    headline: 'Liora Volatility 23',
    description: 'Balanced Dual Swing Signal',
    action: 'Trade',
    route: '/ai-robot',
    audio: '/Leora AI trading bot is ready to take profitable trades.mp3',
    Icon: Bot,
    iconWrap: 'border-[#10b981]/30 bg-[#10b981]/10',
    iconColor: 'text-[#34d399]',
    titleColor: 'text-[#34d399]',
  },
  {
    id: 'ads-status',
    title: 'Ads Status',
    timeLabel: '10s',
    headline: 'Liora Merchant Desk',
    description: 'Partner Status Campaign Live',
    reward: '+₦1,200',
    action: 'Watch',
    route: '/ads-status',
    audio: '/Brand adverts tasks is available for you, view and earn.mp3',
    Icon: ImageIcon,
    iconWrap: 'border-[#E8B94A]/30 bg-[#E8B94A]/10',
    iconColor: 'text-[#E8B94A]',
    titleColor: 'text-[#E8B94A]',
  },
  {
    id: 'product-review',
    title: 'Product Review',
    timeLabel: '15s',
    headline: 'Tecno X Infinix',
    description: 'Best Battery Endurance Under ₦300k',
    reward: '+₦2,500',
    action: 'Review',
    route: '/home',
    audio: '/New product recommendations tasks available on Leora..mp3',
    Icon: Smartphone,
    iconWrap: 'border-[#3b82f6]/30 bg-[#3b82f6]/10',
    iconColor: 'text-[#60a5fa]',
    titleColor: 'text-[#60a5fa]',
  },
]

const GlobalNotifier = () => {
  const [authed, setAuthed] = useState(false)
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(false)
  const [progress, setProgress] = useState(0)

  const waitTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const metaTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const wasAuthed = useRef(false)

  const clearTimers = useCallback(() => {
    if (waitTimer.current) {
      clearTimeout(waitTimer.current)
      waitTimer.current = null
    }
    if (tickTimer.current) {
      clearInterval(tickTimer.current)
      tickTimer.current = null
    }
    if (finishTimer.current) {
      clearTimeout(finishTimer.current)
      finishTimer.current = null
    }
    if (metaTimer.current) {
      clearTimeout(metaTimer.current)
      metaTimer.current = null
    }
  }, [])

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
  }, [])

  const scheduleNext = useCallback(() => {
    waitTimer.current = setTimeout(() => {
      setIndex((prev) => (prev + 1) % NOTIFICATIONS.length)
    }, GAP_MS)
  }, [])

  useEffect(() => {
    const syncAuth = () => {
      const next = Boolean(loadAppState().user)
      if (next && !wasAuthed.current) {
        setIndex(0)
      }
      wasAuthed.current = next
      setAuthed((prev) => (prev === next ? prev : next))
    }

    syncAuth()
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth)
    window.addEventListener('storage', syncAuth)

    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth)
      window.removeEventListener('storage', syncAuth)
    }
  }, [])

  useEffect(() => {
    if (!authed) {
      setVisible(false)
      setProgress(0)
      clearTimers()
      stopAudio()
      return
    }

    const item = NOTIFICATIONS[index]
    clearTimers()
    stopAudio()
    setVisible(true)
    setProgress(0)

    const audio = new Audio(item.audio)
    audio.preload = 'auto'
    audio.volume = 0.55
    audioRef.current = audio

    let started = false

    const finish = () => {
      clearTimers()
      setProgress(100)
      setVisible(false)
      stopAudio()
      scheduleNext()
    }

    const start = (seconds: number) => {
      if (started) return
      started = true

      const totalMs = Math.max(800, seconds * 1000)
      const startedAt = Date.now()

      tickTimer.current = setInterval(() => {
        const elapsed = Date.now() - startedAt
        setProgress(Math.min(100, (elapsed / totalMs) * 100))
      }, 50)

      finishTimer.current = setTimeout(finish, totalMs)
    }

    const beginFromAudio = () => {
      const seconds = audio.duration
      start(
        Number.isFinite(seconds) && seconds > 0 ? seconds : FALLBACK_SECONDS
      )
    }

    const onLoadedMetadata = () => beginFromAudio()
    const onError = () => start(FALLBACK_SECONDS)

    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('error', onError)

    if (audio.readyState >= 1) {
      beginFromAudio()
    }

    void audio.play().catch(() => undefined)

    metaTimer.current = setTimeout(() => {
      if (!started) start(FALLBACK_SECONDS)
    }, 3000)

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('error', onError)
      clearTimers()
      audio.pause()
      audio.currentTime = 0
      if (audioRef.current === audio) audioRef.current = null
    }
  }, [authed, index, clearTimers, scheduleNext, stopAudio])

  useEffect(() => () => stopAudio(), [stopAudio])

  const dismiss = useCallback(() => {
    clearTimers()
    setVisible(false)
    setProgress(0)
    stopAudio()

    if (authed) {
      scheduleNext()
    }
  }, [authed, clearTimers, scheduleNext, stopAudio])

  const open = useCallback(
    (route: string) => {
      dismiss()
      navigate(route)
    },
    [dismiss]
  )

  if (!visible) return null

  const item = NOTIFICATIONS[index]
  const { Icon } = item

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-16 z-[85] flex justify-center px-3"
    >
      <div className="notif-drop pointer-events-auto relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-[#2f263a] bg-[#16121c]/95 shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-md">
        <div
          className="pointer-events-none absolute left-0 top-0 z-10 h-[3px] bg-gradient-to-r from-[#FDE18B] via-[#E8B94A] to-[#C8961D] shadow-[0_0_10px_rgba(232,185,74,0.6)]"
          style={{ width: `${progress}%` }}
        />

        <button
          type="button"
          aria-label={`Open ${item.title}`}
          onClick={() => open(item.route)}
          className="absolute inset-0 z-0 cursor-pointer"
        />

        <div className="pointer-events-none relative z-10 flex items-center gap-3 p-3 pr-2.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${item.iconWrap}`}
          >
            <Icon size={21} className={item.iconColor} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`truncate text-[10px] font-extrabold uppercase tracking-[0.14em] ${item.titleColor}`}
              >
                {item.title}
              </span>
              <span className="h-1 w-1 rounded-full bg-[#5b6270]" />
              <span className="text-[10px] font-medium text-[#8b95a5]">
                {item.timeLabel}
              </span>
            </div>

            <div className="mt-0.5 flex items-center gap-1 text-[13px] font-semibold text-white">
              <span className="truncate">{item.headline}</span>
              <CheckCircle2
                size={13}
                className="shrink-0 text-[#10b981]"
                aria-hidden="true"
              />
            </div>

            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8b95a5]">
              <span className="truncate">{item.description}</span>
              {item.reward && (
                <>
                  <span className="h-0.5 w-0.5 shrink-0 rounded-full bg-[#5b6270]" />
                  <span className="shrink-0 font-bold text-[#10b981]">
                    {item.reward}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => open(item.route)}
              className="pointer-events-auto flex items-center gap-1 rounded-lg border border-[#A67C1D] bg-gradient-to-b from-[#FDE18B] via-[#E8B94A] to-[#C8961D] px-3 py-1.5 text-[11px] font-extrabold text-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.6)]"
            >
              {item.action}
              <ChevronRight size={13} strokeWidth={3} />
            </button>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={dismiss}
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full text-[#8b95a5] transition-colors hover:bg-white/5 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GlobalNotifier
