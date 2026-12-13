import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, Sparkles, Cloud, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'Email hoặc mật khẩu chưa đúng.';
  if (lower.includes('user already registered')) return 'Email này đã có tài khoản rồi. Hãy chuyển sang mục Đăng nhập.';
  if (lower.includes('password should be at least')) return 'Mật khẩu cần tối thiểu 6 ký tự.';
  if (lower.includes('invalid email') || lower.includes('unable to validate email')) return 'Định dạng email chưa hợp lệ.';
  if (lower.includes('email rate limit')) return 'Bạn thao tác hơi nhanh, vui lòng đợi chút rồi thử lại.';
  return message;
}

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    if (mode === 'signup') {
      if (password.length < 6) {
        setError('Mật khẩu cần tối thiểu 6 ký tự.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Mật khẩu nhập lại không khớp.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (err) setError(translateAuthError(err.message));
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (err) {
          setError(translateAuthError(err.message));
        } else if (!data.session) {
          setInfo('Tài khoản đã được tạo. Vui lòng kiểm tra email hoặc bấm Đăng nhập.');
          setMode('login');
        }
      }
    } catch {
      setError('Không thể kết nối đến máy chủ Cloud. Kiểm tra lại mạng giúp mình nhé.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[100dvh] w-full app-scroll bg-[#0A0B0E] flex flex-col items-center justify-center px-5 py-8 relative">
      {/* Ambient dark glow contained so it never creates phantom scroll */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[300px] rounded-full bg-indigo-600/15 blur-[120px]" />
        <div className="absolute -bottom-32 right-1/4 w-[420px] h-[260px] rounded-full bg-emerald-500/10 blur-[120px]" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1B1F2E] to-[#101218] border border-white/10 shadow-xl shadow-indigo-500/10 flex items-center justify-center mb-4">
            <img src="/icon.svg" alt="NLY Note" className="w-10 h-10 rounded-xl" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">NLY Note</h1>
          <p className="text-sm text-zinc-400 mt-1">Ghi chú cá nhân &amp; quản lý dòng tiền hằng ngày</p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#12141A]/95 backdrop-blur-xl p-6 shadow-2xl shadow-black/60">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0D0F14] border border-white/[0.06] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setInfo(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-[#1D202B] text-white shadow-sm border border-white/[0.08]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setInfo(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${
                mode === 'signup'
                  ? 'bg-[#1D202B] text-white shadow-sm border border-white/[0.08]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Tạo tài khoản
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@gmail.com"
                  className="w-full h-12 rounded-xl border border-white/[0.08] bg-[#181B23] pl-10 pr-3.5 text-base lg:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-400 mb-1.5">Mật khẩu</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full h-12 rounded-xl border border-white/[0.08] bg-[#181B23] pl-10 pr-12 text-base lg:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-zinc-400 mb-1.5">Nhập lại mật khẩu</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full h-12 rounded-xl border border-white/[0.08] bg-[#181B23] pl-10 pr-3.5 text-base lg:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 leading-relaxed">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300 leading-relaxed">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 mt-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm px-4 shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{mode === 'login' ? 'Đăng nhập vào NLY Note' : 'Tạo tài khoản & Bắt đầu'}</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-center gap-2 text-xs text-zinc-500">
            <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            <span>Đồng bộ riêng tư qua Supabase Cloud (ĐT ↔ PC)</span>
          </div>
        </div>

        <p className="text-center text-xs text-zinc-500 mt-4">
          {mode === 'login'
            ? 'Lần đầu mở app? Chọn "Tạo tài khoản" ở trên để khởi tạo không gian riêng của bạn.'
            : 'Các ví Tiền mặt, MB Bank, MoMo, Sacombank, Visa sẽ được tạo sẵn ngay sau khi đăng ký.'}
        </p>
      </div>
    </div>
  );
}
