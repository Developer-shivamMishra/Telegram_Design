import React, { useState } from "react";
import { api } from "../config/api";

const Login = ({ onLogin }) => {
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const hadnleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/auth/request-otp", { phone });
      setStep("otp");
    } catch (err) {
      setError(err.response?.data?.message) || "failed to send OTP";
    } finally {
      setLoading(false);
    }
  };
  const hadnleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("auth/verify-otp", { phone, code });
      onLogin(res.data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0e1621] text-white flex items-center justify-center p-4">
      <div className="bg-[#17212b] rounded-2xl p-6 w-full max-w-sm space-y-5 shadow-xl">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-[#6ab3f3]">Telegram Clone</h1>
          <p className="text-sm text-[#708499]">
            {step === "phone"
              ? "Enter your 10-digit phone number"
              : `Enter the OTP printed in your server console for ${phone}`}
          </p>
        </div>

        {error && (
          <p className="bg-red-500/15 text-red-400 text-sm px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        {step === "phone" ? (
          <form onSubmit={hadnleRequestOtp} className="space-y-4">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="1234567890"
              maxLength={10}
              className="w-full rounded-lg bg-[#242f3d] px-4 py-2.5 text-white placeholder:text-[#708499] focus:outline-none focus:ring-2 focus:ring-[#5288c1]"
            />
            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="w-full rounded-lg bg-[#5288c1] hover:bg-[#4677ab] disabled:opacity-50 py-2.5 font-medium cursor-pointer"
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={hadnleVerifyOtp} className="space-y-4">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter OTP from terminal"
              className="w-full rounded-lg bg-[#242f3d] px-4 py-2.5 text-center tracking-widest text-lg text-white placeholder:text-[#708499] focus:outline-none focus:ring-2 focus:ring-[#5288c1]"
            />
            <button
              type="submit"
              disabled={loading || !code}
              className="w-full rounded-lg bg-[#5288c1] hover:bg-[#4677ab] disabled:opacity-50 py-2.5 font-medium cursor-pointer"
            >
              {loading ? "Verifying..." : "Verify & Login"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setCode("");
                setError("");
              }}
              className="w-full text-sm text-[#6ab3f3] hover:underline cursor-pointer"
            >
              Change phone number
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Login;
