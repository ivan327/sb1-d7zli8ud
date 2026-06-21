import { useState, useEffect } from 'react';
import { supabase, Secret } from '../lib/supabase';
import { Plus, LogOut, Trash2, Edit2, Eye, EyeOff, Search } from 'lucide-react';
import SecretForm from './SecretForm';

export default function SecretManager() {
  const [secrets, setSecrets] = useState<Secret[]>([]);
  const [filteredSecrets, setFilteredSecrets] = useState<Secret[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSecret, setEditingSecret] = useState<Secret | null>(null);
  const [visibleSecrets, setVisibleSecrets] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadSecrets();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = secrets.filter(
        (secret) =>
          secret.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          secret.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          secret.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredSecrets(filtered);
    } else {
      setFilteredSecrets(secrets);
    }
  }, [searchQuery, secrets]);

  const loadSecrets = async () => {
    try {
      const { data, error } = await supabase
        .from('secrets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSecrets(data || []);
      setFilteredSecrets(data || []);
    } catch (error) {
      console.error('Error loading secrets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Вы уверены, что хотите удалить этот секрет?')) return;

    try {
      const { error } = await supabase.from('secrets').delete().eq('id', id);
      if (error) throw error;
      await loadSecrets();
    } catch (error) {
      console.error('Error deleting secret:', error);
    }
  };

  const toggleSecretVisibility = (id: string) => {
    setVisibleSecrets((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingSecret(null);
    loadSecrets();
  };

  const categories = Array.from(new Set(secrets.map((s) => s.category)));

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Загрузка...</div>
      </div>
    );
  }

  if (showForm) {
    return (
      <SecretForm
        secret={editingSecret}
        onSuccess={handleFormSuccess}
        onCancel={() => {
          setShowForm(false);
          setEditingSecret(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8 pt-8">
          <h1 className="text-4xl font-bold text-white">Мои Секреты</h1>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Выйти
          </button>
        </div>

        <div className="mb-6 flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск секретов..."
              className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
          >
            <Plus className="w-5 h-5" />
            Добавить Секрет
          </button>
        </div>

        {categories.length > 0 && (
          <div className="mb-6 flex gap-2 flex-wrap">
            <button
              onClick={() => setSearchQuery('')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                !searchQuery
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              Все
            </button>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSearchQuery(category)}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  searchQuery === category
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {filteredSecrets.length === 0 ? (
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-12 text-center">
            <p className="text-slate-400 text-lg mb-4">
              {searchQuery ? 'Секреты не найдены' : 'У вас пока нет секретов'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                <Plus className="w-5 h-5" />
                Создать первый секрет
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredSecrets.map((secret) => (
              <div
                key={secret.id}
                className="bg-slate-800 border border-slate-700 rounded-xl p-6 hover:border-slate-600 transition-colors"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-white mb-1">
                      {secret.name}
                    </h3>
                    <span className="inline-block px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded">
                      {secret.category}
                    </span>
                  </div>
                </div>

                {secret.description && (
                  <p className="text-slate-400 text-sm mb-4">{secret.description}</p>
                )}

                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-slate-400 text-sm">Значение:</span>
                    <button
                      onClick={() => toggleSecretVisibility(secret.id)}
                      className="text-slate-400 hover:text-white transition-colors"
                    >
                      {visibleSecrets.has(secret.id) ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <div className="bg-slate-900 rounded p-3 font-mono text-sm text-white break-all">
                    {visibleSecrets.has(secret.id) ? secret.value : '••••••••••••'}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingSecret(secret);
                      setShowForm(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                    Изменить
                  </button>
                  <button
                    onClick={() => handleDelete(secret.id)}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 text-xs text-slate-500">
                  Создан: {new Date(secret.created_at).toLocaleDateString('ru-RU')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
