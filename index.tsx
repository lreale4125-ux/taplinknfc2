
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Wallet, BarChart3, LogOut, ScanLine } from 'lucide-react';

// --- COMPONENTS ---

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);
      
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('userData', JSON.stringify(data.user));
      
      if (data.user.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
      
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 p-4">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">NFC Analytics</h1>
        <p className="text-center text-gray-500 mb-6">Accedi al tuo pannello</p>
        
        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm text-center">{error}</div>}
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input 
              type="email" 
              required 
              className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input 
              type="password" 
              required 
              className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
            Accedi
          </button>
        </form>
        <div className="mt-4 text-center">
            <a href="/api/auth/google" className="text-sm text-blue-600 hover:underline">Accedi con Google</a>
        </div>
      </div>
    </div>
  );
};

const DashboardLayout = ({ children }: { children?: React.ReactNode }) => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('userData') || '{}');

  const logout = () => {
    localStorage.clear();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-indigo-600 flex items-center gap-2">
          <ScanLine /> TAPLINK
        </h1>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">Ciao, {user.username}</span>
          <button onClick={logout} className="text-gray-500 hover:text-red-600">
            <LogOut size={20} />
          </button>
        </div>
      </nav>
      <main className="p-6 max-w-7xl mx-auto">
        {children}
      </main>
    </div>
  );
};

const UserDashboard = () => {
  return (
    <DashboardLayout>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-gray-500 text-sm font-medium">Link Attivi</h2>
          <p className="text-3xl font-bold mt-2">12</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-gray-500 text-sm font-medium">Click Totali</h2>
          <p className="text-3xl font-bold mt-2">1,240</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-gray-500 text-sm font-medium">Saldo TAP</h2>
          <p className="text-3xl font-bold mt-2 text-green-600">50.00</p>
        </div>
      </div>
      {/* Chart components would go here */}
    </DashboardLayout>
  );
};

const AdminPanel = () => {
    return (
        <DashboardLayout>
            <h2 className="text-2xl font-bold mb-6">Pannello Amministrazione</h2>
            <div className="bg-white p-6 rounded-xl shadow">
                <p>Gestione Utenti, Aziende e Link (Coming soon in React implementation)</p>
            </div>
        </DashboardLayout>
    )
}

// --- APP ROUTING ---

const ProtectedRoute = ({ children, role }: { children: React.ReactElement, role?: string }) => {
  const token = localStorage.getItem('authToken');
  const user = JSON.parse(localStorage.getItem('userData') || '{}');
  
  if (!token) return <Navigate to="/" replace />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />; // Redirect if unauthorized
  
  return children;
};

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <UserDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute role="admin">
              <AdminPanel />
            </ProtectedRoute>
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
