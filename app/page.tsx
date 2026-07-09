'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import QRCode from 'qrcode.react';
import { Trophy, Download, ShieldCheck, CalendarDays, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getDeviceId } from '@/lib/device';
import type { Match, Player, Prediction, Leader } from '@/lib/types';

function todayRiyadh() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date()); }
function isLocked(match: Match) { return new Date(match.kickoff_time).getTime() <= Date.now(); }
function fmt(dt: string) { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }).format(new Date(dt)); }

export default function Page() {
  const [name, setName] = useState('');
  const [player, setPlayer] = useState<Player | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [pin, setPin] = useState('');
  const [admin, setAdmin] = useState(false);
  const shotRef = useRef<HTMLDivElement>(null);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== 'undefined' ? window.location.href : '');

  async function load() {
    const device_id = getDeviceId();
    const [p, m, pr] = await Promise.all([
      supabase.from('players').select('*').order('created_at'),
      supabase.from('matches').select('*').order('kickoff_time'),
      supabase.from('predictions').select('*')
    ]);
    setPlayers(p.data || []); setMatches(m.data || []); setPredictions(pr.data || []);
    const me = (p.data || []).find((x: Player) => x.device_id === device_id) || null;
    setPlayer(me); if (me) setName(me.name);
  }
  useEffect(() => { load(); }, []);

  async function register() {
    const device_id = getDeviceId();
    if (!name.trim()) return;
    const { data } = await supabase.from('players').upsert({ name: name.trim(), device_id }, { onConflict: 'device_id' }).select().single();
    setPlayer(data); await load();
  }

  async function pick(match: Match, team: string) {
    if (!player || isLocked(match)) return;
    await supabase.from('predictions').upsert({ player_id: player.id, match_id: match.id, pick: team }, { onConflict: 'player_id,match_id' });
    await load();
  }

  async function setWinner(match: Match, winner: string) {
    await supabase.from('matches').update({ winner, status: 'complete' }).eq('id', match.id); await load();
  }

  const leaders: Leader[] = useMemo(() => players.map(p => {
    const mine = predictions.filter(x => x.player_id === p.id);
    const correct = mine.filter(x => matches.find(m => m.id === x.match_id && m.winner && m.winner === x.pick)).length;
    return { player_id: p.id, name: p.name, points: correct, predictions: mine.length, correct, accuracy: mine.length ? Math.round((correct / mine.length) * 100) : 0 };
  }).sort((a,b) => b.points - a.points || b.accuracy - a.accuracy || a.name.localeCompare(b.name)), [players, predictions, matches]);

  const todays = matches.filter(m => m.match_date === todayRiyadh());
  const visibleMatches = todays.length ? todays : matches.filter(m => m.status !== 'complete').slice(0, 4);

  async function downloadSnapshot() {
    if (!shotRef.current) return;
    const dataUrl = await toPng(shotRef.current, { width: 1080, height: 1350, pixelRatio: 1, backgroundColor: '#08111f' });
    const a = document.createElement('a'); a.href = dataUrl; a.download = `leaderboard-${todayRiyadh()}.png`; a.click();
  }

  return <main className="min-h-screen bg-[radial-gradient(circle_at_top,#1d3b76,#070a12_42%)] p-4 md:p-8">
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur md:flex-row md:items-center md:justify-between">
        <div><p className="text-sm uppercase tracking-[0.3em] text-blue-200">Office League</p><h1 className="mt-2 text-3xl font-black md:text-5xl">World Cup Predictions</h1><p className="mt-2 text-white/70">Predict before kickoff. 1 correct pick = 1 point.</p></div>
        <div className="rounded-2xl bg-white p-3 text-black"><QRCode value={appUrl} size={92}/></div>
      </header>

      {!player && <section className="mb-6 rounded-3xl bg-white p-5 text-black"><h2 className="text-xl font-bold">Join the leaderboard</h2><p className="text-sm text-black/60">Enter your name once. This device will keep the same identity.</p><div className="mt-4 flex gap-2"><input className="flex-1 rounded-xl border p-3" placeholder="Your name" value={name} onChange={e=>setName(e.target.value)}/><button onClick={register} className="rounded-xl bg-black px-5 font-bold text-white">Start</button></div></section>}

      <div className="grid gap-6 md:grid-cols-[1.3fr_0.9fr]">
        <section className="rounded-3xl border border-white/10 bg-white/10 p-5">
          <div className="mb-4 flex items-center gap-2"><CalendarDays/><h2 className="text-2xl font-bold">Today's Matches</h2></div>
          <div className="space-y-3">{visibleMatches.map(m => {
            const myPick = predictions.find(p=>p.player_id===player?.id && p.match_id===m.id)?.pick;
            return <div key={m.id} className="rounded-2xl bg-black/30 p-4">
              <div className="mb-3 flex justify-between text-sm text-white/60"><span>{m.stage}</span><span>{fmt(m.kickoff_time)} KSA {isLocked(m) ? '• Locked' : ''}</span></div>
              <div className="grid grid-cols-2 gap-3">
                {[{t:m.team_a,f:m.team_a_flag},{t:m.team_b,f:m.team_b_flag}].map(x => <button key={x.t} disabled={!player || isLocked(m)} onClick={()=>pick(m,x.t)} className={`rounded-2xl border p-4 text-left transition ${myPick===x.t?'border-yellow-300 bg-yellow-300 text-black':'border-white/10 bg-white/10 hover:bg-white/20'} disabled:opacity-50`}><div className="text-3xl">{x.f}</div><div className="mt-2 font-bold">{x.t}</div></button>)}
              </div>
              {m.winner && <p className="mt-3 text-sm text-green-300">Official winner: {m.winner}</p>}
            </div>})}</div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/10 p-5">
          <div className="mb-4 flex items-center gap-2"><Trophy/><h2 className="text-2xl font-bold">Leaderboard</h2></div>
          <div className="space-y-2">{leaders.map((l,i)=><div key={l.player_id} className={`flex items-center justify-between rounded-2xl p-3 ${l.player_id===player?.id?'bg-yellow-300 text-black':'bg-black/30'}`}><div><b>#{i+1} {i===0?'👑 ':''}{l.name}</b><p className="text-xs opacity-70">{l.correct}/{l.predictions} correct • {l.accuracy}%</p></div><div className="text-2xl font-black">{l.points}</div></div>)}</div>
          <button onClick={downloadSnapshot} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 font-bold text-black"><Download size={18}/> Download daily leaderboard</button>
        </section>
      </div>

      <section className="mt-6 rounded-3xl border border-white/10 bg-white/10 p-5"><div className="flex items-center gap-2"><ShieldCheck/><h2 className="text-xl font-bold">Admin</h2></div><div className="mt-3 flex gap-2"><input className="rounded-xl border border-white/10 bg-black/30 p-3" placeholder="Admin PIN" value={pin} onChange={e=>setPin(e.target.value)}/><button onClick={()=>setAdmin(pin === (process.env.NEXT_PUBLIC_ADMIN_PIN || '1234'))} className="rounded-xl bg-white px-4 font-bold text-black">Unlock</button></div>{admin && <div className="mt-4 space-y-3">{matches.map(m=><div key={m.id} className="rounded-2xl bg-black/30 p-3"><p className="font-bold">{m.team_a} vs {m.team_b}</p><div className="mt-2 flex gap-2"><button onClick={()=>setWinner(m,m.team_a)} className="rounded-xl bg-green-500 px-3 py-2 text-sm">{m.team_a} won</button><button onClick={()=>setWinner(m,m.team_b)} className="rounded-xl bg-green-500 px-3 py-2 text-sm">{m.team_b} won</button></div></div>)}</div>}</section>

      <div className="fixed -left-[9999px] top-0"><div ref={shotRef} className="h-[1350px] w-[1080px] bg-[#08111f] p-16 text-white"><p className="text-3xl uppercase tracking-[0.35em] text-blue-200">Daily Leaderboard</p><h1 className="mt-6 text-7xl font-black">World Cup Predictions</h1><p className="mt-4 text-3xl text-white/70">{todayRiyadh()}</p><div className="mt-16 space-y-5">{leaders.slice(0,12).map((l,i)=><div key={l.player_id} className="flex items-center justify-between rounded-[32px] bg-white/10 p-8"><div className="flex items-center gap-8"><div className="text-5xl font-black">#{i+1}</div><div><div className="text-4xl font-bold">{i===0?'👑 ':''}{l.name}</div><div className="mt-2 text-2xl text-white/60">Accuracy {l.accuracy}%</div></div></div><div className="text-6xl font-black text-yellow-300">{l.points}</div></div>)}</div></div></div>
    </div>
  </main>;
}
