import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import credhire from "../contract";
import { db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";

function Signup() {
  const navigate = useNavigate();

  const [account, setAccount] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    connectWallet();
  }, []);

  const connectWallet = async () => {
    if (window.ethereum) {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      setAccount(accounts[0]);
    } else {
      alert("Install MetaMask");
    }
  };

  //isha
  const handleSignup = async () => {
    if (!name || !email || !role) {
      alert("Please fill all fields");
      return;
    }

    try {
      setLoading(true);

      const wallet = account.toLowerCase();

      // ✅ Check if already registered
      const user = await credhire.methods.getUser(account).call();

      if (user.registered) {
        alert("User already registered");
        setLoading(false);
        return;
      }

      if (role !== "student" && role !== "university") {
        alert("Invalid role selected");
        return;
      }

      // 🔥 Convert role string → enum value
      let roleValue;

      if (role === "student") roleValue = 2;
      else if (role === "university") roleValue = 1;
      else {
        alert("Invalid role");
        setLoading(false);
        return;
      }

      // ✅ Blockchain call
      const tx = await credhire.methods
        .registerUser(name, email, roleValue)
        .send({ from: account });

      console.log("TX:", tx);

      // ✅ Firebase save
      await setDoc(doc(db, "users", wallet), {
        fullName: name,
        email: email,
        role: role,
        wallet: wallet,
        status: role === "university" ? "pending" : "verified",
        createdAt: new Date(),
      });

      alert("User registered successfully");
      navigate("/login");
    } catch (error) {
      console.log(error);
      alert(error.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };
  //isha

  return (
    <div className="min-h-screen bg-[#020b18] flex items-center justify-center px-6">
      <div className="fixed top-[-200px] left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[radial-gradient(ellipse,rgba(59,130,246,0.12)_0%,transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-md bg-[rgba(6,18,34,0.85)] border border-[rgba(59,130,246,0.2)] rounded-2xl p-10 backdrop-blur-xl">
        <h2 className="text-2xl font-semibold text-white mb-2 text-center">
          Create Account
        </h2>

        <p className="text-center text-[#7ca3cc] text-sm mb-6">
          Join the blockchain credential network
        </p>

        <input
          type="text"
          placeholder="Full Name"
          onChange={(e) => setName(e.target.value)}
          className="w-full mb-4 bg-[#061222] border border-[rgba(59,130,246,0.2)] rounded-lg p-3 text-sm text-white focus:border-blue-400 outline-none"
        />

        <input
          type="email"
          placeholder="Email Address"
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mb-4 bg-[#061222] border border-[rgba(59,130,246,0.2)] rounded-lg p-3 text-sm text-white focus:border-blue-400 outline-none"
        />

        <select
          onChange={(e) => setRole(e.target.value)}
          className="w-full mb-4 bg-[#061222] border border-[rgba(59,130,246,0.2)] rounded-lg p-3 text-sm text-[#7ca3cc]">
          <option value="">Select Role</option>
          <option value="student">Student</option>
          <option value="university">University</option>
        </select>

        <label className="text-xs text-blue-400 font-mono tracking-widest">
          CONNECTED WALLET
        </label>

        <input
          type="text"
          value={account}
          disabled
          className="w-full mt-2 mb-6 bg-[#061222] border border-[rgba(59,130,246,0.2)] rounded-lg p-3 text-sm text-[#7ca3cc]"
        />

        <button
          //   onClick={handleSignup}
          //   className="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-lg transition transform hover:-translate-y-1"
          // >
          //   Register
          // </button>isha
          onClick={handleSignup}
          disabled={loading}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-lg transition transform hover:-translate-y-1 disabled:opacity-50">
          {loading ? "Registering..." : "Register"}
        </button>
        {/* isha */}

        <p className="text-center text-sm text-[#7ca3cc] mt-6">
          Already have an account?
          <a href="/login" className="text-blue-400 ml-1 hover:text-blue-300">
            Login
          </a>
        </p>
      </div>
    </div>
  );
}

export default Signup;
