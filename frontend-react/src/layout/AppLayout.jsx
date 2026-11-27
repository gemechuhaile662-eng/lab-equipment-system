import { useEffect, useRef, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../auth/AuthContext';
import api from '../api/client';

export default function AppLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ equipment: [], components: [] });
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ equipment: [], components: [] });
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get(`/reports/search?q=${encodeURIComponent(trimmed)}`);
        setResults({
          equipment: data?.equipment || [],
          components: data?.components || [],
        });
        setOpen(true);
      } catch {
        setResults({ equipment: [], components: [] });
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const totalHits = results.equipment.length + results.components.length;

  return (
    <div className="min-h-screen flex bg-surface">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-ink/10 flex items-center justify-between gap-4 bg-surface">
          {/* Global Search Bar */}
          <div ref={boxRef} className="relative flex-1 max-w-md">
            <input
              type="text"
              value={query}
              onFocus={() => query.trim() && setOpen(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search equipment or components..."
              className="input py-1.5 text-sm pr-16"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setOpen(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-ink/50 hover:text-ink"
              >
                Clear
              </button>
            )}

            {open && (
              <div className="absolute left-0 right-0 mt-2 z-50 rounded-xl border border-ink/15 bg-surface shadow-lg max-h-96 overflow-y-auto p-2 space-y-2">
                {searching ? (
                  <div className="px-3 py-4 text-xs text-ink/60 text-center">Searching inventory...</div>
                ) : totalHits === 0 ? (
                  <div className="px-3 py-4 text-xs text-ink/60 text-center">
                    No matching equipment or components found.
                  </div>
                ) : (
                  <>
                    {results.equipment.length > 0 && (
                      <div>
                        <div className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-primary">
                          Equipment
                        </div>
                        {results.equipment.map((eq) => (
                          <button
                            key={`eq-${eq.id}`}
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              navigate('/equipment');
                            }}
                            className="w-full text-left rounded-lg px-2.5 py-2 hover:bg-primary/5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-ink truncate">{eq.name}</div>
                              <div className="text-xs text-ink/60 truncate">
                                <span className="font-mono text-primary">{eq.asset_code}</span>
                                {' • '}
                                {eq.lab_name || 'Unassigned'}
                              </div>
                            </div>
                            <span className="badge-primary shrink-0">{eq.available_qty} avail</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {results.components.length > 0 && (
                      <div>
                        <div className="px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-ink/60">
                          Components
                        </div>
                        {results.components.map((c) => (
                          <button
                            key={`cp-${c.id}`}
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              navigate('/components');
                            }}
                            className="w-full text-left rounded-lg px-2.5 py-2 hover:bg-primary/5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-ink truncate">{c.name}</div>
                              <div className="text-xs text-ink/60 truncate">
                                <span className="font-mono text-primary">{c.part_code}</span>
                                {' • '}
                                {c.lab_name || 'Unassigned'}
                              </div>
                            </div>
                            <span className="badge-ink shrink-0">
                              {c.quantity} {c.unit}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-sm text-ink/70">
              Signed in as <span className="font-semibold text-ink">{user.name}</span>
            </div>
            <span className="badge-primary capitalize">{user.role}</span>
          </div>
        </header>

        <section className="p-6 flex-1">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
