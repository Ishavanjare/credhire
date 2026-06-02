import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { ethers } from "ethers";
import credhire from "../contract";

function Login() {
  const navigate = useNavigate();
  const [account, setAccount] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [signatureStatus, setSignatureStatus] = useState("");

  useEffect(() => {
    connectWallet();
  }, []);

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({
          method: "eth_requestAccounts",
        });
        setAccount(accounts[0]);
      } catch (error) {
        console.error("Wallet connection failed:", error);
        alert("Failed to connect wallet");
      }
    } else {
      alert("Install MetaMask");
    }
  };

  const handleLogin = async () => {
    if (!account) {
      alert("Please connect your wallet first");
      return;
    }

    try {
      setIsVerifying(true);
      setSignatureStatus("Requesting signature...");

      // STEP 1: Request MetaMask signature for blockchain verification
      const message = `Login to CredHire\n\nWallet: ${account}\nTimestamp: ${new Date().toISOString()}\n\nSign this message to verify you own this wallet.`;

      let signature;
      try {
        signature = await window.ethereum.request({
          method: "personal_sign",
          params: [message, account],
        });
        setSignatureStatus("✅ Signature received! Verifying...");
      } catch (signError) {
        console.error("User rejected signature:", signError);
        setSignatureStatus("❌ Signature rejected");
        alert("You must sign the message to verify wallet ownership");
        setIsVerifying(false);
        return;
      }

      // STEP 2: Verify the signature (proves wallet ownership)
      try {
        const recoveredAddress = ethers.utils.verifyMessage(message, signature);

        if (recoveredAddress.toLowerCase() !== account.toLowerCase()) {
          setSignatureStatus("❌ Signature verification failed");
          alert("Invalid signature! Wallet verification failed.");
          setIsVerifying(false);
          return;
        }

        setSignatureStatus("✅ Signature verified! Checking registration...");
        console.log("✅ Blockchain verification successful!");
      } catch (verifyError) {
        console.error("Signature verification error:", verifyError);
        setSignatureStatus("❌ Verification error");
        alert("Failed to verify signature");
        setIsVerifying(false);
        return;
      }

      // STEP 3: ADMIN CHECK FIRST
      const wallet = account.toLowerCase();

      // 🔥 Get admin from blockchain
      const contractAdmin = await credhire.methods.admin().call();

      const isAdmin = account.toLowerCase() === contractAdmin.toLowerCase();

      // ✅ If admin → skip Firebase
      if (isAdmin) {
        localStorage.setItem(
          "credhire_user",
          JSON.stringify({
            wallet,
            role: "admin",
          }),
        );

        setSignatureStatus("✅ Admin login successful!");

        navigate("/admin");
        return;
      }

      // 🔥 Then check Firebase for normal users
      const docRef = doc(db, "users", wallet);
      const user = await getDoc(docRef);

      if (user.exists()) {
        // 🔥 Get role from blockchain
        const userOnChain = await credhire.methods.getUser(account).call();

        console.log("USER:", userOnChain);

        if (!userOnChain[4]) {
          alert("User not registered on blockchain");
          return;
        }

        const roleNum = Number(userOnChain[2]);

        // userOnChain.role will be number (enum)
        let role;

        if (roleNum === 2) role = "student";
        else if (roleNum === 1) role = "university";
        else if (roleNum === 0) role = "admin";
        else {
          alert("Invalid role from blockchain");
          return;
        }
        //console.log("ROLE FROM CONTRACT:", userOnChain.role);
        console.log("ROLE RAW:", userOnChain[2]);

        setSignatureStatus("✅ Login successful! Redirecting...");

        // Optional: Store login session in localStorage
        localStorage.setItem(
          "credhire_user",
          JSON.stringify({
            wallet: wallet,
            role: role,
            loginTime: new Date().toISOString(),
            signatureVerified: true,
          }),
        );

        // Redirect based on role
        //isha

        setTimeout(() => {
          // if (isAdmin) {
          //   navigate("/admin");
          // }
          // else
          if (role === "student") {
            navigate("/student");
          } else if (role === "university") {
            navigate("/university");
          } else {
            alert("Invalid role");
          }
          //isha
        }, 500);
      } else {
        setSignatureStatus("❌ User not registered");
        alert("User not registered. Please signup.");
      }
    } catch (error) {
      console.error("Login error:", error);
      setSignatureStatus("❌ Login failed");
      alert("Login failed: " + error.message);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020b18] flex items-center justify-center px-6">
      {/* glow background */}
      <div className="fixed top-[-200px] left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[radial-gradient(ellipse,rgba(59,130,246,0.12)_0%,transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-md bg-[rgba(6,18,34,0.85)] border border-[rgba(59,130,246,0.2)] rounded-2xl p-10 backdrop-blur-xl">
        <h2 className="text-2xl font-semibold text-white mb-2 text-center">
          Welcome Back
        </h2>

        <p className="text-center text-[#7ca3cc] text-sm mb-6">
          Login with blockchain verification
        </p>

        <label className="text-xs text-blue-400 tracking-widest font-mono">
          WALLET ADDRESS
        </label>

        <input
          type="text"
          value={account}
          disabled
          className="w-full mt-2 mb-4 bg-[#061222] border border-[rgba(59,130,246,0.2)] rounded-lg p-3 text-sm text-[#7ca3cc]"
        />

        {/* Blockchain Verification Status */}
        {signatureStatus && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm ${
              signatureStatus.includes("✅")
                ? "bg-green-900/30 border border-green-600 text-green-400"
                : signatureStatus.includes("❌")
                  ? "bg-red-900/30 border border-red-600 text-red-400"
                  : "bg-blue-900/30 border border-blue-600 text-blue-400"
            }`}>
            <div className="flex items-center gap-2">
              {isVerifying && (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-400 border-t-transparent"></div>
              )}
              <span>{signatureStatus}</span>
            </div>
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={isVerifying || !account}
          className={`w-full py-3 rounded-lg transition transform hover:-translate-y-1 ${
            isVerifying || !account
              ? "bg-gray-600 cursor-not-allowed"
              : "bg-blue-500 hover:bg-blue-600 text-white"
          }`}>
          {isVerifying ? "Verifying..." : "Login with Blockchain"}
        </button>

        <div className="mt-4 p-3 bg-[#061222] rounded-lg border border-[rgba(59,130,246,0.2)]">
          <p className="text-xs text-[#7ca3cc] text-center">
            🔒 You'll be asked to sign a message to prove wallet ownership
          </p>
        </div>

        <p className="text-center text-sm text-[#7ca3cc] mt-6">
          Don't have an account?
          <a href="/signup" className="text-blue-400 ml-1 hover:text-blue-300">
            Create one
          </a>
        </p>
      </div>
    </div>
  );
}

export default Login;
