import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'
  }`;

export function Nav() {
  const { user, logout } = useAuth();
  if (!user) return null;

  return (
    <header className="border-b border-white/10 bg-navy-900/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <div className="flex items-center gap-6">
          <span className="text-lg font-extrabold tracking-tight text-white">
            🌅 Sunset<span className="text-teal-400">Sail</span>
          </span>
          <nav className="flex gap-1">
            <NavLink to="/competitions" className={linkClass}>
              Competitions
            </NavLink>
            <NavLink to="/boats" className={linkClass}>
              Boats
            </NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-white/40 sm:inline">{user.name}</span>
          <button onClick={() => logout()} className="rounded-lg px-3 py-1.5 text-sm font-medium text-white/50 hover:bg-white/10 hover:text-white">
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
