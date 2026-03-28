import { createContext, useState, useEffect } from 'react';
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export const UserContext = createContext();

export const UserProvider = ({ children }) => {
    const navigate = useNavigate();
    const [user, setUser] = useState({});
    useEffect(() => {
        axios
            .get("/api/secure")
            .then((resp) => setUser(resp.data))
            .catch(() => {
            });
    }, [navigate]);

    const logout = async () => {
        await axios.get("/api/logout");
        setUser({});
        navigate("/");
    };

    return (
        <UserContext.Provider
            value={{
                user,
                logout,
            }}
        >
            {children}
        </UserContext.Provider>
    );
};

UserProvider.propTypes = {
    children: PropTypes.node.isRequired,
};
