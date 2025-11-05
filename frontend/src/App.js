import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import LoginPage from './components/LoginPage';
import SignupChoice from './components/SignupChoice';
import ServiceProviderSignupPage from './serviceprovider/ServiceProviderSignupPage';
import ServiceSeekerSignupPage from './serviceseeker/ServiceSeekerSignupPage';
import AdminDashboard from './admin/AdminDashboard';
import ServiceProviderDashboard from './serviceprovider/ServiceProviderDashboard';
import ServiceSeekerDashboard from './serviceseeker/ServiceSeekerDashboard';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="App">
        <Routes>
          <Route path="/" element={<LandingPage />} />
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