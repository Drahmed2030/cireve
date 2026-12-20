import { useCallback, useEffect, useState } from 'react'
import { BellRing, CalendarHeart, Send, Trash2 } from 'lucide-react'
import { usePrefs } from '../i18n'
import * as vault from '../core/lib/vault'
import { TEMPLATES } from '../core/schemas/templates'
import {
  cancelNotifications, notificationPermission, pendingNotificationIds, planCardNotifications, requestNotificationPermission,
  scheduleNotifications, testNotification, type PermissionState,
} from '../native/notifications'
import * as haptics from '../native/haptics'
import type { Notify } from '../App'

export default function Rituals({ notify, rev }: { notify: Notify; rev: number }) {
  const { t, l, lang, date } = usePrefs()
  const [perm, setPerm] = useState<PermissionState>('prompt')
  const [cards, setCards] = useState<vault.FolioEntry[]>([])
  const [pending, setPending] = useState<number[]>([])
  const [override, setOverride] = useState<Record<string, string>>({})

  const refresh = useCallback(async () => {
    setPerm(await notificationPermission())
    setCards(await vault.listFolio())
    setPending(await pendingNotificationIds())
  }, [])
  useEffect(() => { refresh().catch(() => undefined) }, [refresh, rev])

  async function ask() {
    void haptics.tap()
    const p = await requestNotificationPermission(); setPerm(p)
    if (p !== 'granted') notify(t('Notifications are off — enable them in Settings.', 'الإشعارات متوقفة — فعّليها من الإعدادات.'), 'error')
  }
  async function test() {
    void haptics.tap()
    try {
      await scheduleNotifications([testNotification(lang)])
      notify(t('Test scheduled — it arrives in 5 seconds. Lock the screen or leave the app.', 'تمت الجدولة — يصل خلال ٥ ثوانٍ. اقفلي الشاشة أو اخرجي من التطبيق.'))
      void haptics.success(); setTimeout(() => refresh().catch(() => undefined), 800)
    } catch (e) { notify(String((e as Error).message), 'error') }
  }
  async function schedule(e: vault.FolioEntry) {
    void haptics.tap()
    const plan = planCardNotifications(e.card, lang, override[e.id])
    if (!plan.length) { notify(t('Nothing upcoming to schedule for this card.', 'لا توجد تذكيرات قادمة لهذه البطاقة.'), 'error'); return }
    try { const n = await scheduleNotifications(plan); notify(t(`${n} reminders scheduled on this device.`, `تمت جدولة ${n} تذكيرات على هذا الجهاز.`)); void haptics.success(); await refresh() }
    catch (err) { notify(String((err as Error).message), 'error') }
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div>
        <h1 className="font-display text-3xl gold-text">{t('Rituals', 'التذكيرات')}</h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>{t('Local reminders from your device. No server, no account, no data sent.', 'تذكيرات محلية من جهازك. بلا خادم ولا حساب ولا إرسال بيانات.')}</p>
      </div>

      <div className="panel p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm"><BellRing className="w-5 h-5 gold-ink" />
          <span className="flex-1">{perm === 'granted' ? t('Notifications allowed', 'الإشعارات مسموحة') : perm === 'denied' ? t('Notifications blocked in Settings', 'الإشعارات محظورة من الإعدادات') : t('Permission needed', 'الإذن مطلوب')}</span>
          {perm !== 'granted' && perm !== 'denied' && <button className="btn !py-1.5" onClick={ask}>{t('Allow', 'سماح')}</button>}
        </div>
        <button className="btn btn-gold btn-block" onClick={test}><Send className="w-4 h-4" />{t('Send Test Notification (5s)', 'إرسال إشعار تجريبي (٥ ث)')}</button>
      </div>

      <h2 className="font-display text-xl">{t('Your saved occasions', 'مناسباتك المحفوظة')}</h2>
      {!cards.length && <p className="panel p-4 text-sm" style={{ color: 'var(--muted)' }}>{t('Save a card from the Scan tab to plan wedding countdowns and your 1st-anniversary care ritual.', 'احفظي بطاقة من تبويب المسح لجدولة العدّ التنازلي للمناسبة وطقس العناية بالذكرى السنوية الأولى.')}</p>}
      {cards.map((e) => {
        const plan = planCardNotifications(e.card, lang, override[e.id])
        const eventIso = typeof e.card.body.data.eventDate === 'string' ? e.card.body.data.eventDate : ''
        return (
          <div key={e.id} className="panel p-3 space-y-2">
            <div className="flex items-center gap-2"><CalendarHeart className="w-5 h-5 gold-ink" /><div className="flex-1"><b>{e.card.body.maison.name}</b><div className="text-xs" style={{ color: 'var(--muted)' }}>{l(TEMPLATES[e.card.body.t].name)}</div></div></div>
            <div><label className="lbl">{t('Occasion date', 'تاريخ المناسبة')}</label>
              <input className="input num" type="date" value={override[e.id] ?? eventIso} onChange={(ev) => setOverride({ ...override, [e.id]: ev.target.value })} /></div>
            <ul className="text-xs space-y-1" style={{ color: 'var(--muted)' }}>
              {plan.map((n) => <li key={n.id}>• {date(n.at.getTime())} — {n.title}</li>)}
              {!plan.length && <li>{t('No upcoming reminders.', 'لا تذكيرات قادمة.')}</li>}
            </ul>
            <div className="flex gap-2">
              <button className="btn flex-1" disabled={!plan.length} onClick={() => schedule(e)}>{t('Schedule reminders', 'جدولة التذكيرات')}</button>
              {plan.some((n) => pending.includes(n.id)) && <button className="btn" aria-label="cancel" onClick={async () => { await cancelNotifications(plan.map((n) => n.id)); await refresh() }}><Trash2 className="w-4 h-4" /></button>}
            </div>
          </div>
        )
      })}
    </div>
  )
}
