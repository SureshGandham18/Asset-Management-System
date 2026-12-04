import React from 'react'
import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import LoginPage from './pages/LoginPage'
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';

const PlaceholderPage = ({title}) => {
  return(
    <div className='bg-white p-6 rounded-xl border border-slate-200 shadow-sm'>
      <h2 className='text-xl font-semibold text-slate-800'>{title}</h2>
      <p className='text-slate-500 text-sm mt-1'>Ready for API data integration in the next step.</p>
    </div>
  )
}

const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path='/login' element={<LoginPage/>}/>
          <Route path='/assets' element = {
            <ProtectedRoute>
              <AppLayout>
                <PlaceholderPage title="Maintenance & Work Orders"/>
              </AppLayout>
            </ProtectedRoute>
          }/>
          <Route path='*' element={<Navigate to="/assets" replace/>}/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App