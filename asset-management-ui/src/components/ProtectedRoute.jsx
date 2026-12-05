import React from 'react'
import { useAuth } from '../context/AuthContext'
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({children, requireAdmin = false}) => {
    const {isAuthenticated, isAdmin} = useAuth();
    if(!isAuthenticated){
        return <Navigate to='/login' replace/>
    }
    if (requireAdmin && !isAdmin) {
    return <Navigate to="/assets" replace />;
  }
  return children;
}

export default ProtectedRoute