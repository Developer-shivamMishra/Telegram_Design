import React, { useEffect, useRef, useState } from 'react'
import { api } from '../config/api';
import { Search, Send, X } from "lucide-react";
import { socket } from "../config/socket";

const Chat = ({user,connected,onLogout}) => {

    const  [chats,setChats] = useState([]);
    const [searchQuery,setSearchQuery]  = useState("")
    const  [searchResult,setSearchResult] = useState([])
    const [selectedUser,setSelectedUser]=   useState(null);
    const[activeChat,setActiveChat] =  useState(null);
    const [messages,setMessages] = useState([]);
    const [text,setText] = useState("");
    const bottomRef = useRef(null);

    //fetch only my  exixting chats
    const loadMyChats = async()=>{
      try {
          const res = await api.get('/chats');
        setChats(res.data.chats)
      } catch (error) {
        console.log("load chat failed ",error);
        
      }
    }
// laod  my  chats on mount
    useEffect(()=>{
        loadMyChats()
    },[])

    //search userss when typing in  the searching bar
    useEffect(()=>{
       const  search = searchQuery.trim()
       if(!search){
        setSearchResult([])
        return
       }

       const timer  = setTimeout(() => {
        api.get(`/chats/search/?q=${encodeURIComponent(search)}`)
        .then((res)=> setSearchResult(res.data.users))
        .catch((err)=> console.log("search failed" ,  err)
        )
       }, 250);

       return () => clearTimeout(timer)
    },[searchQuery])

    //listen for live incoming messages + refresh sidebar other preeview

    useEffect(()=>{
        const onNewMessage = (msg)=>{
            if(msg.chat === activeChat?._id){
                setMessages((prev) =>
                prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]
                );
          }
        loadMyChats();
          }

        socket.on("message:new",onNewMessage);
        return ()=> socket.off("message:new",onNewMessage)
    },[activeChat])

    //auto scroll to latest message

    useEffect(()=>{
        bottomRef.current?.scrollIntoView({behavior:"smooth"})
    },[messages])

    const handleOpenChat = async (chatItem) => {
            setSelectedUser(chatItem.otherUser);
            setActiveChat(chatItem)

            const  msgRes= await api.get(`/chats/${chatItem._id}/messages`)
            setMessages(msgRes.data.messages)
            
    }  
    
    //click a user from search results -> create/get DM  -> clear search  -> refresh sidbar

    const handleStartChatWithUser = async(targetUser)=>{
        setSelectedUser(targetUser);
        const chatRes= await api.post('/chats/private',{
            targetUserId : targetUser._id
        })

        const chat = chatRes.data.chat;
        setActiveChat(chat)
        setSearchQuery("")
        loadMyChats()

        const msgRes = await api.get(`/chats/${chat._id}/messages`)
        setMessages(msgRes.data.messages
        )
    }

    const  handleSend = async (e) => {
        e.preventDefault();

        if(!text.trim() || !activeChat) return;

        socket.emit("message:send",{chatId:activeChat._id,text},(res)=>{
            if(!res?.ok) console.error("Send failed"  , res?.error)
        })

        setText("")
    }

    const isSearching = searchQuery.trim().length > 0
  return (
    <div className="flex h-screen bg-[#0e1621] text-white overflow-hidden">
      {/* LEFT SIDEBAR */}
      <aside className="w-80 border-r border-[#101921] bg-[#17212b] flex flex-col">
        {/* Logged-in user header */}
        <div className="p-4 border-b border-[#101921] flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-sm">{user.name || user.phone}</h2>
            <p className="text-[11px] text-[#708499] flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? "bg-green-500" : "bg-amber-400 animate-pulse"
                }`}
              />
              {user.phone}
            </p>
          </div>
          <button
            onClick={onLogout}
            className="text-xs text-red-400 hover:underline cursor-pointer"
          >
            Logout
          </button>
        </div>

        {/* Search bar */}
        <div className="p-2.5 border-b border-[#101921]">
          <div className="flex items-center gap-2 bg-[#242f3d] rounded-full px-3 py-1.5">
            <Search size={16} className="text-[#708499]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or phone..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-[#708499] focus:outline-none"
            />
            {isSearching && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-[#708499] hover:text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Sidebar List: Search Results OR My Chats */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isSearching ? (
            searchResult.length === 0 ? (
              <p className="text-center text-xs text-[#708499] mt-8">
                No users found for "{searchQuery}"
              </p>
            ) : (
              searchResult.map((u) => (
                <button
                  key={u._id}
                  onClick={() => handleStartChatWithUser(u)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left hover:bg-[#202b36] cursor-pointer"
                >
                  <div className="h-10 w-10 rounded-full bg-[#5288c1] flex items-center justify-center font-bold shrink-0">
                    {(u.name || u.phone).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{u.name || u.phone}</p>
                    <p className="text-xs text-[#708499] truncate">{u.phone}</p>
                  </div>
                </button>
              ))
            )
          ) : chats?.length === 0 ? (
            <p className="text-center text-xs text-[#708499] mt-8 px-4">
              No chats yet. Use the search bar above to find someone by name or phone!
            </p>
          ) : (
            chats?.map((c) => {
              const label = c.otherUser?.name || c.otherUser?.phone || "Unknown";
              return (
                <button
                  key={c._id}
                  onClick={() => handleOpenChat(c)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left cursor-pointer transition ${
                    activeChat?._id === c._id ? "bg-[#2b5278]" : "hover:bg-[#202b36]"
                  }`}
                >
                  <div className="h-10 w-10 rounded-full bg-[#5288c1] flex items-center justify-center font-bold shrink-0">
                    {label.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">{label}</p>
                    <p className="text-xs text-[#708499] truncate">
                      {c.lastMessage?.text || "No messages yet"}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* RIGHT PANE: Chat Area */}
      <main className="flex-1 flex flex-col">
        {!activeChat ? (
          <div className="flex-1 flex items-center justify-center">
            <span className="rounded-full bg-black/30 px-4 py-1.5 text-sm text-[#708499]">
              Search or select a chat to start messaging
            </span>
          </div>
        ) : (
          <>
            <header className="px-5 py-3 bg-[#17212b] border-b border-[#101921]">
              <h3 className="font-semibold">
                {selectedUser?.name || selectedUser?.phone}
              </h3>
              <p className="text-xs text-[#708499]">{selectedUser?.phone}</p>
            </header>

            <div className="flex-1 overflow-y-auto p-5 space-y-2">
              {messages.map((msg) => {
                const isMine = msg.sender === user._id;
                return (
                  <div
                    key={msg._id}
                    className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-md px-3.5 py-2 rounded-2xl text-sm ${
                        isMine
                          ? "bg-[#2b5278] rounded-br-sm"
                          : "bg-[#182533] rounded-bl-sm"
                      }`}
                    >
                      <p className="break-words">{msg.text}</p>
                      <span className="block text-[10px] text-white/50 text-right mt-1">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 bg-[#17212b] border-t border-[#101921] flex items-center gap-2"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 bg-[#242f3d] rounded-full px-4 py-2.5 text-sm text-white placeholder:text-[#708499] focus:outline-none focus:ring-2 focus:ring-[#5288c1]"
              />
              <button
                type="submit"
                disabled={!text.trim() || !connected}
                className="h-10 w-10 rounded-full bg-[#5288c1] hover:bg-[#4677ab] disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <Send size={18} />
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  )
}

export default Chat