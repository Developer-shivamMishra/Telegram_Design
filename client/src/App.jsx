import React from "react";
import { useState } from "react";
import { socket } from "./config/socket";
import { useEffect } from "react";
import { api } from "./config/api";
import Login from "./components/Login";
import Chat from "./components/Chat";
import ProfileSetup from "./components/ProfileSetup";

const App = () => {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [connectId, setConnectId] = useState(false);
  const [socketId, setSocketId] = useState("");
  const [reply, setReply] = useState(null);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch((err) => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (!user) return;

    const onConnect = () => {
      setConnectId(true);
      setSocketId(socket.id);
    };
    const onDisconnect = () => {
      setConnectId(false);
      setSocketId("");
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, [user]);

  const handlePing = () => {
    socket.emit(
      "ping:server",
      { msg: "hellow from client side" },
      (serverReply) => {
        setReply(serverReply);
      },
    );
  };

  const handleLogout = async () => {
    await api.post("/auth/logout").catch(()=>{})
    setUser(null)
  }
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0e1621] text-[#708499] flex items-center justify-center">
        Loading...
      </div>
    );
  }
  if(!user){
    return <Login onLogin={setUser} />
  }
  if(!user.name){
    return  <ProfileSetup user={user} onComplete={setUser}/>
  }
 return <Chat user={user} onLogout={handleLogout} connected={connectId} />
};

export default App;
