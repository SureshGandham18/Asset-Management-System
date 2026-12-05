import axios from "axios";
import axiosClient from "../api/axiosClient";
import { useContext, useState, createContext } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user,setUser] = useState(() => {
        const savedUser = localStorage.getItem("user");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [token, setToken] = useState(() => localStorage.getItem('token'));
    const isAuthenticated = Boolean(token && token !== 'null' && token !== 'undefined');

    const login = async(username, password) =>{
        const response = await axiosClient.post('/auth/login',{username, password});
        const {token: jwtToken, username: returnedUsername, role} = response.data;

        const userData = {username: returnedUsername, role};

        localStorage.setItem('token', jwtToken);
        localStorage.setItem('user', JSON.stringify(userData));

        setToken(jwtToken);
        setUser(userData);
        return userData;
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
    }

    const isAdmin = user?.role === 'ROLE_ADMIN';
    const isManager = user?.role === 'ROLE_ASSET_MANAGER' || isAdmin;
    const isTechnician = user?.role === 'ROLE_TECHNICIAN';
    const isEmployee = user?.role === 'ROLE_EMPLOYEE';

    return(
        <AuthContext.Provider value={{
            user,
            token,
            isAuthenticated,
            isAdmin,
            isManager,
            isTechnician,
            login,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth(){
    const context = useContext(AuthContext);
    if(!context){
        throw new Error('useAuth must be used inside an AuthProvider');
    }
    return context;
}