import React, { useEffect, useState } from 'react';

type City = { id: string; name: string; lat: number; lon: number };
const CITIES: City[] = [
    { id: 'pts', name: 'بورسعيد', lat: 31.2653, lon: 32.3019 },
    { id: 'cai', name: 'القاهرة', lat: 30.0444, lon: 31.2357 },
    { id: 'alx', name: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
    { id: 'gza', name: 'الجيزة', lat: 30.0131, lon: 31.2089 },
    { id: 'man', name: 'المنصورة', lat: 31.0409, lon: 31.3785 },
    { id: 'tnt', name: 'طنطا', lat: 30.7865, lon: 31.0004 },
    { id: 'ism', name: 'الإسماعيلية', lat: 30.5965, lon: 32.2715 },
    { id: 'suz', name: 'السويس', lat: 29.9668, lon: 32.5498 },
    { id: 'lux', name: 'الأقصر', lat: 25.6872, lon: 32.6396 },
    { id: 'asw', name: 'أسوان', lat: 24.0889, lon: 32.8998 },
];

const PRAYERS = [
    { key: 'Fajr', label: 'الفجر' },
    { key: 'Sunrise', label: 'الشروق' },
    { key: 'Dhuhr', label: 'الظهر' },
    { key: 'Asr', label: 'العصر' },
    { key: 'Maghrib', label: 'المغرب' },
    { key: 'Isha', label: 'العشاء' },
] as const;

type Day = { timings: Record<string, string>; hijri: string; weekday: string };
const TZ = 'Africa/Cairo';
const nf = new Intl.NumberFormat('ar-EG', { minimumIntegerDigits: 2, useGrouping: false });
const nf1 = new Intl.NumberFormat('ar-EG', { useGrouping: false });

function cairoNow() {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
    return { y: g('year'), m: g('month'), d: g('day'), sec: g('hour') * 3600 + g('minute') * 60 + g('second') };
}
const dateStr = (y: number, m: number, d: number) => `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`;
const toSec = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 3600 + m * 60; };
function fmt12(t: string) {
    const [h, m] = t.split(':').map(Number);
    const suffix = h >= 12 ? 'م' : 'ص';
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${nf1.format(hh)}:${nf.format(m)} ${suffix}`;
}
function countdown(s: number) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${nf.format(h)}:${nf.format(m)}:${nf.format(sec)}`;
}

async function load(city: City, y: number, m: number, d: number): Promise<Day> {
    const url = `https://api.aladhan.com/v1/timings/${dateStr(y, m, d)}?latitude=${city.lat}&longitude=${city.lon}&method=5&timezonestring=${TZ}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const j = await res.json();
    const h = j.data.date.hijri;
    return { timings: j.data.timings, hijri: `${nf1.format(Number(h.day))} ${h.month.ar} ${nf1.format(Number(h.year))}`, weekday: h.weekday.ar };
}

export function App() {
    const [cityId, setCityId] = useState('pts');
    const [day, setDay] = useState<Day | null>(null);
    const [fajrTomorrow, setFajrTomorrow] = useState<string | null>(null);
    const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
    const [tick, setTick] = useState(0);
    const [retry, setRetry] = useState(0);
    const [now, setNow] = useState(cairoNow());
    const city = CITIES.find((c) => c.id === cityId)!;

    useEffect(() => {
        let dead = false;
        setState('loading');
        const n = cairoNow();
        load(city, n.y, n.m, n.d).then(async (t) => {
            if (dead) return;
            setDay(t);
            setFajrTomorrow(null);
            setState('ok');
            if (n.sec > toSec(t.timings.Isha)) {
                const next = new Date(Date.UTC(n.y, n.m - 1, n.d + 1));
                try { const tm = await load(city, next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate()); if (!dead) setFajrTomorrow(tm.timings.Fajr); } catch { /* keep today's list */ }
            }
        }).catch(() => { if (!dead) setState('error'); });
        return () => { dead = true; };
    }, [cityId, retry]);

    useEffect(() => { const id = window.setInterval(() => { setNow(cairoNow()); setTick((x) => x + 1); }, 1000); return () => window.clearInterval(id); }, []);

    let nextKey: string | null = null, wait = 0, nextTime = '';
    if (day) {
        const list = PRAYERS.filter((p) => p.key !== 'Sunrise');
        const upcoming = list.find((p) => toSec(day.timings[p.key]) > now.sec);
        if (upcoming) { nextKey = upcoming.key; nextTime = day.timings[upcoming.key]; wait = toSec(nextTime) - now.sec; }
        else if (fajrTomorrow) { nextKey = 'Fajr'; nextTime = fajrTomorrow; wait = 86400 - now.sec + toSec(fajrTomorrow); }
    }
    const nextLabel = PRAYERS.find((p) => p.key === nextKey)?.label;

    return <main className="p-root" dir="rtl" lang="ar">
        <header className="p-head">
            <h1>مواقيت الصلاة</h1>
            <label className="p-pick">المدينة
                <select value={cityId} onChange={(e) => setCityId(e.target.value)}>{CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </label>
        </header>

        {state === 'loading' && <div className="p-skel" aria-busy="true"><div /><div /><div /></div>}
        {state === 'error' && <div className="p-err" role="alert"><p>مقدرناش نجيب المواقيت. اتأكد من النت وجرب تاني.</p><button type="button" onClick={() => setRetry(retry + 1)}>إعادة المحاولة</button></div>}

        {state === 'ok' && day && <>
            <section className="p-next" aria-live="off">
                <span className="p-next-l">الصلاة الجاية</span>
                <strong className="p-next-n">{nextLabel ?? '—'}</strong>
                <span className="p-next-c" dir="ltr">{nextKey ? countdown(wait) : ''}</span>
                {nextKey && <span className="p-next-t">الساعة {fmt12(nextTime)}{fajrTomorrow && nextKey === 'Fajr' && wait > 3600 * 2 ? ' (بكرة)' : ''}</span>}
            </section>
            <p className="p-date">{day.weekday}، {day.hijri}</p>
            <ul className="p-list">
                {PRAYERS.map((p) => <li key={p.key} className={'p-item' + (p.key === nextKey ? ' is-next' : '') + (toSec(day.timings[p.key]) <= now.sec && p.key !== nextKey ? ' is-past' : '')}>
                    <span>{p.label}</span><b dir="ltr">{fmt12(day.timings[p.key])}</b>
                </li>)}
            </ul>
            <p className="p-src">المواقيت من واجهة <bdi>Aladhan API</bdi> بطريقة الهيئة المصرية العامة للمساحة، بتوقيت القاهرة. قد يختلف عن مواقيت المسجد القريب بدقائق.</p>
        </>}
        <span hidden>{tick}</span>
    </main>;
}
