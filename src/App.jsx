import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './components/ThemeProvider';
import Dashboard from './pages/Dashboard';
import LiveSession from './pages/LiveSession';
import Register from './pages/Register';
import History from './pages/History';
import DemoRegister from './DemoRegister';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/live" element={<LiveSession />} />
          <Route path="/history" element={<History />} />
          <Route path="/register" element={<Register />} />
          <Route path="/demo-register" element={<DemoRegister />} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
