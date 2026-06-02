import { useEffect, useState } from "react";
import { 
  collection, getDocs, doc, updateDoc, getDoc, 
  deleteDoc, query, where 
} from "firebase/firestore";
import { db } from "../firebase";
import credhire from "../contract"; //

function AdminDashboard(){

  const [users,setUsers] = useState([]);
  const [requests,setRequests] = useState([]);
  const [rejectText,setRejectText] = useState({});
  const [activeReject,setActiveReject] = useState(null);

  const [account, setAccount] = useState("");

  useEffect(()=>{
    checkAdmin();
  },[]);

  const checkAdmin = async ()=>{

  try {

    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts"
    });

    const account = accounts[0];
    setAccount(account);

    // 🔥 Get admin from blockchain
    const contractAdmin = await credhire.methods.admin().call();

    if (account.toLowerCase() !== contractAdmin.toLowerCase()) {
      alert("Access denied");
      window.location.href="/";
      return;
    }

    // ✅ Only admin reaches here
    fetchUsers();
    fetchRequests();

  } catch (err) {
    console.error(err);
    alert("Error checking admin");
  }
};

  const fetchUsers = async ()=>{

    const querySnapshot = await getDocs(collection(db,"users"));

    const data = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    setUsers(data);
  };

  const fetchRequests = async ()=>{

    const q = query(
      collection(db,"university_requests"),
      where("status","==","pending")
    );

    const querySnapshot = await getDocs(q);

    const data = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    setRequests(data);
  };

  const rejectUniversity = async (req)=>{

    const feedback = rejectText[req.id];

    if(!feedback){
      alert("Please enter feedback");
      return;
    }

    await updateDoc(doc(db,"university_requests",req.id),{
      status:"rejected",
      feedback:feedback
    });

    alert("Request rejected");

    setRejectText(prev => ({
      ...prev,
      [req.id]: ""
    }));

    setActiveReject(null); // ✅ reset textarea view

    fetchRequests();
  };

  const approveUniversity = async (req)=>{

    await updateDoc(doc(db,"users",req.universityWallet),{
      status:"verified"
    });

    await credhire.methods
  .verifyUniversity(req.universityWallet, true)
  .send({ from: account });

    await deleteDoc(doc(db,"university_requests",req.id));

    alert("University approved");

    fetchUsers();
    fetchRequests();
  };

  return(

    <div className="min-h-screen bg-[#020b18] text-white p-10">

      <h1 className="text-3xl font-bold mb-8">
        Admin Dashboard
      </h1>

      {/* Registered Users */}

      <div className="bg-[#061222] p-6 rounded-xl mb-10">

        <h2 className="text-xl mb-4">
          Registered Users
        </h2>

        <table className="w-full text-left">

          <thead>
            <tr className="border-b border-blue-900">
              <th className="py-2">Wallet</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>

            {users.map(user => (

              <tr
                key={user.id}
                className="border-b border-blue-900"
              >
                <td className="py-2">{user.wallet}</td>
                <td>{user.fullName}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>{user.status || "-"}</td>
              </tr>

            ))}

          </tbody>

        </table>

      </div>


      {/* University Verification Requests */}

      <div className="bg-[#061222] p-6 rounded-xl">

        <h2 className="text-xl mb-4">
          University Verification Requests
        </h2>

        <table className="w-full text-left">

          <thead>
            <tr className="border-b border-blue-900">
              <th className="py-2">University</th>
              <th>Wallet</th>
              <th>Document</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>

            {requests.map(req => (

              <tr
                key={req.id}
                className="border-b border-blue-900"
              >

                <td className="py-2">{req.universityName}</td>

                <td>{req.universityWallet}</td>

                <td>
                  <a
                    href={`https://gateway.pinata.cloud/ipfs/${req.ipfsDoc}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline"
                  >
                    View
                  </a>
                </td>

                <td>

                  {/* ✅ TEXTAREA ONLY WHEN REJECT CLICKED */}
                  {activeReject === req.id && (
                    <textarea
                      placeholder="Enter rejection reason"
                      className="w-full mt-2 text-black p-1 rounded"
                      value={rejectText[req.id] || ""}
                      onChange={(e)=>setRejectText({
                        ...rejectText,
                        [req.id]:e.target.value
                      })}
                    />
                  )}

                  <div className="flex gap-2 mt-2">

  {/* ✅ SHOW ONLY WHEN NOT IN REJECT MODE */}
  {activeReject !== req.id && (
    <>
      <button
        onClick={()=>approveUniversity(req)}
        className="bg-green-600 px-3 py-1 rounded"
      >
        Approve
      </button>

      <button
        onClick={()=>setActiveReject(req.id)}
        className="bg-red-600 px-3 py-1 rounded"
      >
        Reject
      </button>
    </>
  )}

  {/* ✅ SHOW ONLY WHEN REJECT MODE ACTIVE */}
  {activeReject === req.id && (
    <button
      onClick={()=>rejectUniversity(req)}
      className="bg-red-600 px-3 py-1 rounded"
    >
      Submit
    </button>
  )}

</div>

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </div>

  );

}

export default AdminDashboard;