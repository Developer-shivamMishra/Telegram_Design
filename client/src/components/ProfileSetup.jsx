import React, { useState } from 'react'
import { api } from '../config/api';

const ProfileSetup = ({user,onComplete}) => {
    const [name,setName] = useState("");
    const  [error,setError] = useState("")
    const  [loading,setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault();

        if(!name.trim()) return

        setError("")
        setLoading(true)
        try {
            const res  = await api.patch("/auth/me",{name})
            onComplete(res.data.user)
        } catch (error) {
            setError(error.response?.data?.messsage || "Failed  to  save name")
        }finally{
            setLoading(false)
        }
    }
  return (
     <div className="min-h-screen bg-[#0e1621] text-white flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[#17212b] rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-xl"
      >
        <div className="text-center space-y-1">
          <h1 className="text-xl font-bold text-[#6ab3f3]">Set Your Name</h1>
          <p className="text-xs text-[#708499]">Logged in as {user.phone}</p>
        </div>

        {error && (
          <p className="bg-red-500/15 text-red-400 text-sm px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Shivam"
          className="w-full rounded-lg bg-[#242f3d] px-4 py-2.5 text-white placeholder:text-[#708499] focus:outline-none focus:ring-2 focus:ring-[#5288c1]"
        />

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="w-full rounded-lg bg-[#5288c1] hover:bg-[#4677ab] disabled:opacity-50 py-2.5 font-medium cursor-pointer"
        >
          {loading ? "Saving..." : "Continue to Chats"}
        </button>
      </form>
    </div>
  )
}

export default ProfileSetup