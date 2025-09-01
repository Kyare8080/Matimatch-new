import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoginPage from './LoginPage';
import SignupChoice from './SignupChoice';
import ServiceProviderSignupPage from './ServiceProviderSignupPage';
import ServiceSeekerSignupPage from './ServiceSeekerSignupPage';
import AdminDashboard from './AdminDashboard';
import ServiceProviderDashboard from './ServiceProviderDashboard';
import ServiceSeekerDashboard from './ServiceSeekerDashboard';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="App">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupChoice />} />
          <Route path="/provider-signup" element={<ServiceProviderSignupPage />} />
          <Route path="/seeker-signup" element={<ServiceSeekerSignupPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/provider-dashboard" element={<ServiceProviderDashboard />} />
          <Route path="/seeker-dashboard" element={<ServiceSeekerDashboard />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;