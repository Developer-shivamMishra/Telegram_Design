import React from "react";
import { useState } from "react";
import { socket } from "./config/socket";
import { useEffect } from "react";

const App = () => {
  const [connectId, setConnectId] = useState(false);
  const [socketId, setSocketId] = useState("");
  const [reply, setReply] = useState(null);

  useEffect(() => {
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
  }, []);

  const handlePing = () => {
    socket.emit(
      "ping:server",
      { msg: "hellow from client side" },
      (serverReply) => {
        setReply(serverReply);
      },
    );
  };

  return (
    <div className="min-h-screen bg-[#0e1621] text-white flex items-center justify-center p-4">
      <div className="bg-[#17212b] rounded-2xl p-6 w-full max-w-md space-y-4 shadow-lg">
        <h1 className="text-xl font-semibold">Telegram Clone — Socket Test</h1>

        <div className="flex items-center gap-2 text-sm">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              connectId ? "bg-green-500" : "bg-amber-400 animate-pulse"
            }`}
          />
          <span>{connectId ? `Connected (${socketId})` : "Connecting..."}</span>
        </div>

        <button
          onClick={handlePing}
          disabled={!connectId}
          className="w-full rounded-lg bg-[#5288c1] hover:bg-[#4677ab] disabled:opacity-50 py-2 font-medium cursor-pointer"
        >
          Ping Server
        </button>

        {reply && (
          <pre className="bg-[#0e1621] p-3 rounded-lg text-xs text-sky-300 overflow-x-auto">
            {JSON.stringify(reply, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
};

export default App;
