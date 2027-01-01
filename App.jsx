import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Header, Footer } from './components/Header.jsx';
import Home from './pages/Home.jsx';
import CarDetail from './pages/CarDetail.jsx';
import { BookingSent, NotFound } from './pages/BookingSent.jsx';
import Admin from './pages/Admin.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<CustomerLayout><Home /></CustomerLayout>} />
        <Route path="/mobil/:slug" element={<CustomerLayout><CarDetail /></CustomerLayout>} />
        <Route path="/booking-terkirim/:code" element={<CustomerLayout><BookingSent /></CustomerLayout>} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<CustomerLayout><NotFound /></CustomerLayout>} />
      </Routes>
    </>
  );
}
function CustomerLayout({ children }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
