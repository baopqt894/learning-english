'use client';

import { StudentContext, LanguageSelect, useStudent } from './student-support';
import { defaultStudent, type StudentSettings } from '@/lib/student-support';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { ACCOUNT_USERNAME, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, type AccountSession } from '@/lib/account';
import { restoreProgress, STORAGE_KEY, type Progress } from '@/lib/game';
import { MissionGuide } from './mission-guide';
import { Icon } from './icon';
import './campus-account.css';

const Game = dynamic(() => import('./campus-game').then(module => module.CampusGame), {
  ssr: false,
  loading: () => <div className="account-game-loading" role="status">Đang mở khuôn viên…</div>,
});
const Turntable = dynamic(() => import('./entry-turntable'), {
  ssr: false,
  loading: () => <div className="entry-preview-placeholder" aria-hidden="true"/>,
});
const IMPORTED = 'campus-local-progress-imported';

class RequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function accountRequest(payload?: Record<string, unknown>) {
  const signal = AbortSignal.timeout(12_000);
  const response = await fetch('/api/account', payload ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal,
  } : { cache: 'no-store', signal });
  const packet: { session?: AccountSession | null; error?: string } = await response.json();
  if (!response.ok) throw new RequestError(packet.error || 'Không kết nối được. Hãy thử lại.', response.status);
  return packet.session ? { ...packet.session, receivedAt: Date.now() } : null;
}

function legacyProgress() {
  try {
    if (localStorage.getItem(IMPORTED)) return null;
    const progress = restoreProgress(localStorage.getItem(STORAGE_KEY));
    return progress.name ? progress : null;
  } catch { return null; }
}

function clearRoomSeat() {
  try { sessionStorage.removeItem('campus-competition-seat'); } catch { /* Storage may be blocked. */ }
}

export function CampusAccount() {
  const [settings, setSettings] = useState(defaultStudent);
  useEffect(() => {
    try {
      if (localStorage.getItem('campus-interface-language') === 'en') {
        const frame = requestAnimationFrame(() => setSettings({...defaultStudent,language:'en'}));
        return () => cancelAnimationFrame(frame);
      }
    } catch { /* The language selector also works without device storage. */ }
  }, []);
  function change(value: StudentSettings) {
    setSettings(value);
    try { localStorage.setItem('campus-interface-language', value.language); } catch { /* Optional device default. */ }
  }
  return <StudentContext.Provider value={{settings, change, remember:()=>{}}}><AccountEntry/></StudentContext.Provider>;
}

function AccountEntry() {
  const { t, settings } = useStudent();
  const [session, setSession] = useState<AccountSession | null | undefined>(undefined);
  const [previous, setPrevious] = useState<Progress | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [choice, setChoice] = useState<number | null>(null);
  const avatar = choice ?? previous?.avatar ?? 0;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    accountRequest().then(account => {
      if (!active) return;
      setPrevious(account ? null : legacyProgress());
      setSession(account);
    }).catch(e => {
      if (active) setError(e instanceof RequestError ? e.message : 'Không kết nối được. Hãy thử lại.');
    });
    return () => { active = false; };
  }, [attempt]);

  const expire = useCallback(() => {
    clearRoomSeat();
    setSession(null);
    setError('Phiên đã hết hạn. Đăng nhập lại để tiếp tục.');
  }, []);
  const logout = useCallback(async () => {
    await accountRequest({ action: 'logout' });
    clearRoomSeat();
    setSession(null);
    setError('');
  }, []);

  useEffect(() => {
    if (!session) document.documentElement.lang = settings.language;
  }, [settings.language, session]);
  if (session) return <Game key={session.id} account={session} onExpired={expire} onLogout={logout}/>;
  return (
    <main className="cadet-entry">
      <header className="entry-festival-title"><Icon name="compass" size={26}/><h1 id="entry-brand">CampusQuest</h1>
        <details className="entry-guide"><summary>{t('How to play')}</summary><MissionGuide/></details>
      </header>
      <div className="entry-gates">
      <section className="entry-campus" aria-label={t('Character preview')}>
        <div className="entry-showroom" aria-label={t('Character preview')} role="group">
          {session === null ? <Turntable key={avatar} avatar={avatar}/> : <div className="entry-preview-placeholder" aria-hidden="true"/>}
          <AvatarOptions avatar={avatar} onChoose={setChoice} disabled={busy || session === undefined}/>
        </div>
        <div className="entry-campus-caption"><Icon name="flag" size={20}/><strong>{t('English Discovery Day')}</strong></div>
      </section>
      <section className="cadet-entry-panel" aria-label={t('Tài khoản học viên')}>
        <div className="entry-language"><LanguageSelect disabled={session === undefined && !error}/></div>
        {session === undefined ? (
          <div className="cadet-entry-form" role="status">
            <p>{error ? t(error) : t('Đang kiểm tra tài khoản…')}</p>
            {!!error && <button className="cadet-submit" onClick={() => { setError(''); setAttempt(attempt + 1); }}>{t("Thử lại")}</button>}
          </div>
        ) : (
          <AccountForm avatar={avatar} busy={busy} setBusy={setBusy} previous={previous} notice={error} onSession={(account, imported) => {
            if (imported) {
              try { localStorage.setItem(IMPORTED, '1'); } catch { /* Import is already saved on the server. */ }
              setPrevious(null);
            }
            setError('');
            setSession(account);
          }}/>
        )}
      </section>
      </div>
    </main>
  );
}

function AccountForm({ avatar, busy, setBusy, previous, notice, onSession }: {
  avatar: number;
  busy: boolean;
  setBusy: (value: boolean) => void;
  previous: Progress | null;
  notice: string;
  onSession: (account: AccountSession, imported: boolean) => void;
}) {
  const { t, settings } = useStudent();
  const [mode, setMode] = useState<'register' | 'login'>('login');
  const [username, setUsername] = useState('');
  const [nickname, setNickname] = useState(previous?.name ?? '');
  const [password, setPassword] = useState('');
  const [importPrevious, setImportPrevious] = useState(!!previous);
  const [error, setError] = useState(notice);
  const creating = mode === 'register';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const key = username.trim().toLowerCase();
    if (!ACCOUNT_USERNAME.test(key)) {
      setError('Tên đăng nhập dùng 3–24 chữ cái không dấu, số hoặc dấu gạch dưới.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const account = await accountRequest(creating
        ? { action: mode, username: key, nickname: nickname.trim() || key, password, avatar, language: settings.language, previous: importPrevious ? previous : undefined }
        : { action: mode, username: key, password });
      if (!account) throw new Error('Không mở được tài khoản.');
      onSession(account, creating && importPrevious && !!previous);
    } catch (e) {
      setError(e instanceof RequestError ? e.message : 'Không kết nối được. Hãy thử lại.');
    } finally { setBusy(false); }
  }

  return <form className="cadet-entry-form" onSubmit={submit}>
    <header className="entry-form-heading">
      <h2>{creating ? t('Tạo tài khoản') : t('Đăng nhập')}</h2>
      <p>{t(creating?'Chỉ cần tên đăng nhập và mật khẩu để chơi.':'Đăng nhập để tiếp tục hành trình của em.')}</p>
    </header>
    <div className="cadet-entry-field">
      <label htmlFor="account-username">{t("Tên đăng nhập")}</label>
      <input id="account-username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} maxLength={24} required disabled={busy} onChange={event => setUsername(event.target.value)}/>
      {creating && <small>{t("3–24 ký tự, dùng chữ cái không dấu, số hoặc dấu gạch dưới.")}</small>}
    </div>
    <div className="cadet-entry-field">
      <label htmlFor="account-password">{t("Mật khẩu")}</label>
      <input key={mode} id="account-password" type="password" autoComplete={creating ? 'new-password' : 'current-password'} value={password} minLength={MIN_PASSWORD_LENGTH} maxLength={MAX_PASSWORD_LENGTH} required disabled={busy} onChange={event => setPassword(event.target.value)}/>
      {creating && <small>{t("Ít nhất")} {MIN_PASSWORD_LENGTH} {t("ký tự.")}</small>}
    </div>
    {creating && <details className="entry-optional"><summary>{t('Choose a different display name')}</summary>
      <div className="cadet-entry-field"><label htmlFor="account-nickname">{t('Biệt danh trong game')}</label>
      <input id="account-nickname" autoComplete="nickname" value={nickname} placeholder={username} maxLength={24} disabled={busy} onChange={event=>setNickname(event.target.value)}/></div>
    </details>}
    {creating && previous && <label className="cadet-entry-import">
      <input type="checkbox" checked={importPrevious} disabled={busy} onChange={event => setImportPrevious(event.target.checked)}/>
      <span>{t("Chuyển tiến độ của")} <strong>{previous.name}</strong> {t("từ trình duyệt này")}</span>
    </label>}
    {error && <p className="cadet-entry-error" role="alert">{t(error)}</p>}
    <button className="cadet-submit" disabled={busy} type="submit">
      {busy ? t('Đang kết nối…') : creating ? t('Tạo tài khoản và chơi') : t('Vào khuôn viên')} <Icon name="arrow" size={18}/>
    </button>
    <p className="entry-mode-link">{t(creating?'Đã có tài khoản?':'Lần đầu đến trường?')} <button type="button" disabled={busy} onClick={()=>{
      setMode(creating?'login':'register');setPassword('');setError('');
    }}>{t(creating?'Đăng nhập':'Tạo tài khoản')}</button></p>
  </form>;
}

function AvatarOptions({avatar,onChoose,disabled}:{avatar:number;onChoose:(v:number)=>void;disabled:boolean}){
  const {t}=useStudent();
  const group=useId();
  return <fieldset className="cadet-entry-avatars" disabled={disabled}>
    <legend className="entry-sr-only">{t('Choose a character')}</legend>
    {['An','Linh'].map((name,i)=><label key={name}>
      <input type="radio" checked={avatar===i} name={group} onChange={()=>onChoose(i)}/>
      <span className={'cadet-portrait avatar-'+i} aria-hidden="true"/>{name}
      {avatar===i && <Icon name="check" size={15}/>}
    </label>)}
  </fieldset>;
}
