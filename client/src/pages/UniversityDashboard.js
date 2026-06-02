import { useEffect, useState } from "react";
import {
  doc,
  getDoc,
  addDoc,
  setDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase";
import axios from "axios";
import credhire from "../contract";
import web3 from "../web3";
import TPOConnect from "./TPOConnect";
import TPOApplications from "./TPOApplications";
import {
  extractTextFromImage,
  parseCertificateData,
} from "../utils/ocrService";
import { validateCertificate } from "../utils/validationUtils";

function UniversityDashboard() {
  const [account, setAccount] = useState("");
  const [status, setStatus] = useState("");
  const [universityName, setUniversityName] = useState("");
  const [request, setRequest] = useState(null);
  const [file, setFile] = useState(null);

  const [studentWallet, setStudentWallet] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");

  const [credWallet, setCredWallet] = useState("");
  const [credTitle, setCredTitle] = useState("");
  const [credType, setCredType] = useState("degree");

  const [credCategory, setCredCategory] = useState("academic");
  const [credFile, setCredFile] = useState(null);

  const [externalCerts, setExternalCerts] = useState([]);
  const [certFeedback, setCertFeedback] = useState({});
  const [activeReject, setActiveReject] = useState(null);

  // NEW STATE VARIABLES
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [statistics, setStatistics] = useState({
    totalStudents: 0,
    credentialsIssued: 0,
    credentialRequests: 0,
    verifiedCredentials: 0,
  });
  const [issuedHistory, setIssuedHistory] = useState([]);
  const [verifyHash, setVerifyHash] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);
  const [contract, setContract] = useState(null);
  const [blockchainTxHash, setBlockchainTxHash] = useState("");

  const [loading, setLoading] = useState(false);
  const [ocrResults, setOcrResults] = useState({});
  const [ocrLoadingId, setOcrLoadingId] = useState(null);

  useEffect(() => {
    checkUniversity();
  }, []);

  // NEW: Fetch statistics and history when dashboard loads
  // useEffect(() => {
  //   if (status === "verified") {
  //     fetchStatistics();
  //     fetchIssuedHistory();
  //   }
  // }, [status]);
  useEffect(() => {
    if (status === "verified" && account) {
      fetchStatistics();
      fetchIssuedHistory();
    }
  }, [status, account, externalCerts]);

  const checkUniversity = async () => {
    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });

    const wallet = accounts[0].toLowerCase();
    setAccount(wallet);

    const docRef = doc(db, "users", wallet);
    const user = await getDoc(docRef);

    if (user.exists()) {
      setStatus(user.data().status);
      setUniversityName(user.data().fullName);
    }

    const q = query(
      collection(db, "university_requests"),
      where("universityWallet", "==", wallet),
    );

    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      setRequest({
        id: snapshot.docs[0].id,
        ...snapshot.docs[0].data(),
      });
    }

    await fetchExternalCerts(wallet);

    // Initialize blockchain contract
    try {
      setContract(credhire);
    } catch (error) {
      console.error("Blockchain init error:", error);
    }
  };

  const fetchStatistics = async () => {
    if (!account) return;
    const studentsQuery = query(
      collection(db, "students"),
      where("universityWallet", "==", account),
    );
    const studentsSnapshot = await getDocs(studentsQuery);
    const totalStudents = studentsSnapshot.size;

    const credentialsQuery = query(
      collection(db, "credentials"),
      where("universityWallet", "==", account),
    );
    const credentialsSnapshot = await getDocs(credentialsQuery);
    const totalIssued = credentialsSnapshot.size;

    const verifiedCredentials = credentialsSnapshot.docs.filter(
      (docSnapshot) => docSnapshot.data().status === "verified",
    ).length;

    setStatistics({
      totalStudents: totalStudents,
      credentialsIssued: totalIssued,
      credentialRequests: externalCerts.length,
      verifiedCredentials: verifiedCredentials,
    });
  };

  // NEW: Fetch issued credentials history
  const fetchIssuedHistory = async () => {
    if (!account) return;
    const credentialsQuery = query(
      collection(db, "credentials"),
      where("universityWallet", "==", account),
    );
    const credentialsSnapshot = await getDocs(credentialsQuery);

    const history = [];
    for (const document of credentialsSnapshot.docs) {
      const data = document.data();
      // Get student name
      //const studentDoc = await getDoc(doc(db, "students", cert.studentWallet));
      //       const studentDoc = await getDoc(
      //   doc(db, "students", data.studentWallet)
      // );
      // const isMatch =
      //   studentName &&
      //   parsed.name &&
      //   studentName.includes(parsed.name.toLowerCase());
      // const studentName = studentDoc.exists()
      //   ? studentDoc.data().fullName.toLowerCase()
      //   : "";

      const studentDoc = await getDoc(doc(db, "students", data.studentWallet));

      const studentName = studentDoc.exists()
        ? studentDoc.data().fullName
        : "Unknown";

      //const isMatch = parsed.name?.toLowerCase().includes(studentName);

      history.push({
        id: document.id,
        studentName: studentName,
        studentWallet: data.studentWallet,
        title: data.title,
        type: data.type,
        category: data.category,
        proof: data.proof,
        issuedAt: data.issuedAt,
        status: data.status,
        // FIX: Better handling of missing tx hash
        blockchainTxHash: data.blockchainTxHash || "Not on blockchain",
      });
    }
    // Sort on client side
    history.sort((a, b) => {
      if (!a.issuedAt) return 1;
      if (!b.issuedAt) return -1;
      return b.issuedAt.toDate() - a.issuedAt.toDate();
    });
    setIssuedHistory(history);
  };

  const verifyCredential = async () => {
    if (!verifyHash) {
      alert("Please enter a credential hash");
      return;
    }

    try {
      // First check Firebase
      const credentialsQuery = query(
        collection(db, "credentials"),
        where("proof", "==", verifyHash),
      );
      const snapshot = await getDocs(credentialsQuery);

      if (snapshot.empty) {
        setVerifyResult({
          found: false,
          message: "❌ Credential Not Found in Database",
        });
        return;
      }

      const cred = snapshot.docs[0].data();
      const studentDoc = await getDoc(doc(db, "students", cred.studentWallet));
      const studentName = studentDoc.exists()
        ? studentDoc.data().fullName
        : "Unknown";

      // Verify on Blockchain
      let blockchainVerified = false;

      if (contract && cred.blockchainTxHash) {
        try {
          const receipt = await web3.eth.getTransactionReceipt(
            cred.blockchainTxHash,
          );
          blockchainVerified = receipt !== null;
        } catch (error) {
          console.error("Blockchain verification error:", error);
        }
      }

      setVerifyResult({
        found: true,
        message: "✅ Credential Found!",
        blockchainVerified: blockchainVerified,
        credential: {
          title: cred.title,
          type: cred.type,
          category: cred.category,
          studentName: studentName,
          studentWallet: cred.studentWallet,
          issuedAt: cred.issuedAt.toDate().toLocaleDateString(),
          status: cred.status,
          blockchainTxHash: cred.blockchainTxHash,
          onChainVerified: blockchainVerified,
        },
      });
    } catch (error) {
      console.error(error);
      setVerifyResult({
        found: false,
        message: "❌ Error verifying credential",
      });
    }
  };

  const uploadToIPFS = async (customFile) => {
    const formData = new FormData();
    formData.append("file", customFile || file);

    const res = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      formData,
      {
        headers: {
          pinata_api_key: "1c5097cd51c5a9fe7ba7",
          pinata_secret_api_key:
            "c5b1d8541b0f0f2f56e0f8f521194c9c62199fec0f94c5aaa3f6e0a7a5aedb09",
        },
      },
    );

    return res.data.IpfsHash;
  };

  const submitVerification = async () => {
    if (!file) {
      alert("Please upload a file");
      return;
    }

    try {
      const ipfsHash = await uploadToIPFS();

      const docRef = doc(db, "university_requests", account);

      await setDoc(docRef, {
        universityWallet: account,
        universityName: universityName,
        ipfsDoc: ipfsHash,
        status: "pending",
        feedback: "",
        submittedAt: new Date(),
      });

      setFile(null);
      alert("Verification request sent");
      checkUniversity();
    } catch (error) {
      console.log(error);
      alert("Upload failed");
    }
  };

  const addStudent = async () => {
    if (!studentWallet || !studentName || !studentEmail) {
      alert("Fill all fields");
      return;
    }

    await setDoc(doc(db, "students", studentWallet.toLowerCase()), {
      fullName: studentName,
      email: studentEmail,
      universityWallet: account,
      status: "active",
      createdAt: new Date(),
    });

    try {
      //isha
      await contract.methods
        .verifyStudent(studentWallet.toLowerCase(), true)
        .send({ from: account });

      await contract.methods
        .assignStudentToUniversity(studentWallet.toLowerCase())
        .send({ from: account });

      console.log("Student assigned to university");

      //isha

      console.log("Student verified on blockchain");
    } catch (err) {
      console.error("Blockchain student verify failed", err);
    }

    alert("Student added");
    fetchStatistics();

    setStudentWallet("");
    setStudentName("");
    setStudentEmail("");
  };

  const issueCredential = async () => {
    if (!credWallet || !credTitle || !credFile) {
      alert("Fill all fields + upload document");
      return;
    }

    const studentDoc = await getDoc(
      doc(db, "students", credWallet.toLowerCase()),
    );

    if (!studentDoc.exists()) {
      alert("Student not found");
      return;
    }

    // 🔥 STEP 1: Upload to IPFS
    const ipfsHash = await uploadToIPFS(credFile);

    // 🔥 STEP 2: Convert to hash (WEB3)
    const certHash = web3.utils.keccak256(ipfsHash);

    let txHash = "";

    // 🔥 STEP 3: Blockchain first
    try {
      console.log(
        "University verified:",
        await contract.methods.verifiedUniversities(account).call(),
      );

      console.log(
        "Student verified:",
        await contract.methods.verifiedStudents(credWallet).call(),
      );

      const tx = await contract.methods
        .issueCertificate(
          credWallet.toLowerCase(),
          certHash,
          credTitle,
          credType,
          credCategory,
        )
        .send({ from: account });

      txHash = tx.transactionHash;

      console.log("✅ Blockchain TX:", txHash);
    } catch (error) {
      console.error("Blockchain failed:", error);
      alert("Blockchain failed ❌ → Not saving");
      return;
    }

    // 🔥 STEP 4: Firebase
    await addDoc(collection(db, "credentials"), {
      studentWallet: credWallet.toLowerCase(),
      universityWallet: account,
      title: credTitle,
      type: credType,
      category: credCategory,
      proof: ipfsHash,
      status: "verified",
      issuedAt: new Date(),
      blockchainTxHash: txHash,
      blockchainCertId: null,
    });

    // 🔥 UPDATE STUDENT SKILLS
    const skillRef = doc(db, "student_skills", credWallet.toLowerCase());
    const skillSnap = await getDoc(skillRef);

    let existingSkills = [];

    if (skillSnap.exists()) {
      existingSkills = skillSnap.data().skills || [];
    }

    // 👉 For now using title as skill (you can improve later)
    const newSkill = credTitle;

    if (!existingSkills.find((s) => s.name === newSkill)) {
      existingSkills.push({
        name: newSkill,
        verified: true,
        source: "credential",
      });
    }

    await setDoc(skillRef, {
      studentWallet: credWallet.toLowerCase(),
      skills: existingSkills,
      updatedAt: new Date(),
    });

    alert("Credential issued successfully ✅");

    fetchStatistics();
    fetchIssuedHistory();

    setCredWallet("");
    setCredTitle("");
    setCredFile(null);
  };

  const fetchExternalCerts = async (wallet) => {
    const q = query(
      collection(db, "external_certs"),
      where("universityWallet", "==", wallet),
      where("status", "==", "pending"),
    );

    const snapshot = await getDocs(q);

    const data = await Promise.all(
      snapshot.docs.map(async (docSnap) => {
        const cert = docSnap.data();

        const studentDoc = await getDoc(
          doc(db, "students", cert.studentWallet),
        );

        const studentName = studentDoc.exists()
          ? studentDoc.data().fullName
          : "Unknown";

        return {
          id: docSnap.id,
          ...cert,
          studentName, // ✅ ADD THIS
        };
      }),
    );

    setExternalCerts(data);

    // 🔥 AUTO RUN OCR FOR ALL CERTS
    data.forEach((cert) => {
      handleOCRVerify(cert);
    });
    // setExternalCerts(data);
  };

  const handleOCRVerify = async (cert) => {
    try {
      setOcrLoadingId(cert.id);

      const fileUrl = `https://gateway.pinata.cloud/ipfs/${cert.proof}`;

      // 🔹 OCR
      const text = await extractTextFromImage(fileUrl);
      const parsed = parseCertificateData(text);

      // 🔹 fetch student name
      const studentDoc = await getDoc(doc(db, "students", cert.studentWallet));
      const studentName = studentDoc.exists() ? studentDoc.data().fullName : "";

      // 🔥 VALIDATION (NEW)
      const result = validateCertificate(parsed, studentName);

      setOcrResults((prev) => ({
        ...prev,
        [cert.id]: {
          ...parsed,
          score: result.score,
          status: result.status,
          warnings: result.warnings,
          verified: result.valid,
        },
      }));

      setOcrLoadingId(null);
    } catch (err) {
      console.error("OCR failed:", err);
      setOcrLoadingId(null);
    }
  };

  const approveCert = async (cert) => {
    const ipfsHash = cert.proof;

    // 🔥 WEB3 HASH
    const certHash = web3.utils.keccak256(ipfsHash);

    let txHash = "";

    // 🔥 Blockchain first
    try {
      const tx = await contract.methods
        .issueCertificate(
          cert.studentWallet.toLowerCase(),
          certHash,
          cert.title,
          "external",
          "external",
        )
        .send({ from: account });

      txHash = tx.transactionHash;
    } catch (err) {
      console.error("Blockchain error:", err);
      alert("Blockchain failed ❌");
      return;
    }

    // 🔥 Firebase
    await addDoc(collection(db, "credentials"), {
      studentWallet: cert.studentWallet,
      universityWallet: account,
      title: cert.title,
      type: "external",
      category: "external",
      proof: ipfsHash,
      status: "verified",
      issuedAt: new Date(),
      blockchainTxHash: txHash,
    });

    //now
    // 🔥 UPDATE STUDENT SKILLS
    const skillRef = doc(db, "student_skills", cert.studentWallet);
    const skillSnap = await getDoc(skillRef);

    let existingSkills = [];

    if (skillSnap.exists()) {
      existingSkills = skillSnap.data().skills || [];
    }

    const newSkill = cert.title;

    if (!existingSkills.find((s) => s.name === newSkill)) {
      existingSkills.push({
        name: newSkill,
        verified: true,
        source: "credential",
      });
    }

    await setDoc(skillRef, {
      studentWallet: cert.studentWallet,
      skills: existingSkills,
      updatedAt: new Date(),
    });

    await setDoc(doc(db, "external_certs", cert.id), {
      ...cert,
      status: "approved",
    });

    alert("Certificate approved & stored on blockchain ✅");

    fetchStatistics();
    fetchIssuedHistory();
    fetchExternalCerts(account);
  };

  const rejectCert = async (cert) => {
    const feedback = certFeedback[cert.id];

    if (!feedback) {
      alert("Enter feedback");
      return;
    }

    await setDoc(doc(db, "external_certs", cert.id), {
      ...cert,
      status: "rejected",
      feedback: feedback,
    });

    alert("Certificate rejected");
    fetchStatistics();

    setActiveReject(null);
    fetchExternalCerts(account);
  };

  if (status !== "verified") {
    return (
      <div className="min-h-screen bg-[#020b18] text-white flex items-center justify-center">
        <div className="bg-[#061222] p-8 rounded-xl w-[450px] space-y-6">
          <h2 className="text-2xl font-bold text-center">
            University Verification
          </h2>

          {request && request.status === "pending" && (
            <p className="text-yellow-400 text-center">
              Verification Pending 🚧 <br />
              Document under review by admin
            </p>
          )}

          {request && request.status === "rejected" && (
            <>
              <p className="text-red-400 text-center">❌ Rejected by Admin</p>

              <p className="text-sm text-gray-300 text-center">
                Feedback: {request.feedback}
              </p>

              <input
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
                className="w-full bg-[#0d1a2b] p-2 rounded"
              />

              <button
                onClick={submitVerification}
                className="w-full bg-blue-600 py-2 rounded-lg">
                Resubmit Document
              </button>
            </>
          )}

          {!request && (
            <>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
                className="w-full bg-[#0d1a2b] p-2 rounded"
              />

              <button
                onClick={submitVerification}
                className="w-full bg-blue-600 py-2 rounded-lg">
                Submit Verification
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // Sidebar Navigation Items
  const menuItems = [
    { id: "dashboard", name: "Dashboard Overview", icon: "📊" },
    { id: "addstudent", name: "Add Student", icon: "👨‍🎓" },
    { id: "issue", name: "Issue Credential", icon: "🎓" },
    { id: "requests", name: "Credential Requests", icon: "📝" },
    { id: "history", name: "Issued History", icon: "📜" },
    { id: "verify", name: "Verify Credential", icon: "🔍" },
    { id: "tpo", name: "TPO Connect", icon: "💼" },
    { id: "applications", name: "Applications", icon: "📋" },
    ,
  ];

  return (
    <div className="h-screen bg-[#020b18] text-white flex overflow-hidden">
      {/* SIDEBAR */}
      <div
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-[#061222] transition-all duration-300 flex flex-col fixed h-full`}>
        <div className="p-4 border-b border-blue-900 flex justify-between items-center">
          <h2 className={`font-bold text-lg ${!sidebarOpen && "hidden"}`}>
            CredHire
          </h2>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-400 hover:text-white">
            {sidebarOpen ? "◀" : "▶"}
          </button>
        </div>

        <div className="p-4 border-b border-blue-900">
          <p className={`text-sm text-gray-400 ${!sidebarOpen && "hidden"}`}>
            {universityName}
          </p>
          <p className={`text-xs text-green-400 ${!sidebarOpen && "hidden"}`}>
            ✓ Verified University
          </p>
        </div>

        <nav className="flex-1 mt-6">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full text-left p-3 mb-2 rounded-lg transition-all flex items-center gap-3
                ${
                  activeTab === item.id
                    ? "bg-blue-600 text-white"
                    : "text-gray-300 hover:bg-[#0d1a2b]"
                }`}>
              <span className="text-xl">{item.icon}</span>
              <span className={`${!sidebarOpen && "hidden"}`}>{item.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* MAIN CONTENT */}
      <div
        className={`flex-1 overflow-y-auto p-8 ${
          sidebarOpen ? "ml-64" : "ml-20"
        }`}>
        {/* DASHBOARD OVERVIEW TAB */}
        {activeTab === "dashboard" && (
          <div>
            <h1 className="text-3xl font-bold mb-6">Dashboard Overview</h1>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-gradient-to-br from-blue-600 to-blue-800 p-6 rounded-xl">
                <div className="text-4xl mb-2">👨‍🎓</div>
                <div className="text-2xl font-bold">
                  {statistics.totalStudents}
                </div>
                <div className="text-sm opacity-90">Total Students</div>
              </div>

              <div className="bg-gradient-to-br from-green-600 to-green-800 p-6 rounded-xl">
                <div className="text-4xl mb-2">📜</div>
                <div className="text-2xl font-bold">
                  {statistics.credentialsIssued}
                </div>
                <div className="text-sm opacity-90">Credentials Issued</div>
              </div>

              <div className="bg-gradient-to-br from-yellow-600 to-yellow-800 p-6 rounded-xl">
                <div className="text-4xl mb-2">⏳</div>
                <div className="text-2xl font-bold">
                  {statistics.credentialRequests}
                </div>
                <div className="text-sm opacity-90">Pending Requests</div>
              </div>

              <div className="bg-gradient-to-br from-purple-600 to-purple-800 p-6 rounded-xl">
                <div className="text-4xl mb-2">✅</div>
                <div className="text-2xl font-bold">
                  {statistics.verifiedCredentials}
                </div>
                <div className="text-sm opacity-90">Verified Credentials</div>
              </div>
            </div>

            {/* Recent Activity Section */}
            <div className="bg-[#061222] p-6 rounded-xl">
              <h2 className="text-xl font-bold mb-4">
                Recent Issued Credentials
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-blue-900">
                    <tr className="text-left">
                      <th className="pb-2">Student</th>
                      <th className="pb-2">Title</th>
                      <th className="pb-2">Date</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issuedHistory.slice(0, 5).map((cred) => (
                      <tr key={cred.id} className="border-b border-blue-900/50">
                        <td className="py-2">{cred.studentName}</td>
                        <td className="py-2">{cred.title}</td>
                        <td className="py-2">
                          {cred.issuedAt?.toDate().toLocaleDateString()}
                        </td>
                        <td className="py-2">
                          <span className="px-2 py-1 bg-green-600 rounded-full text-xs">
                            {cred.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {issuedHistory.length === 0 && (
                      <tr>
                        <td
                          colSpan="4"
                          className="py-4 text-center text-gray-400">
                          No credentials issued yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ADD STUDENT TAB */}
        {activeTab === "addstudent" && (
          <div>
            <h1 className="text-3xl font-bold mb-6">Add New Student</h1>

            <div className="bg-[#061222] p-6 rounded-xl max-w-2xl">
              <input
                placeholder="Student Wallet Address"
                value={studentWallet}
                onChange={(e) => setStudentWallet(e.target.value)}
                className="w-full mb-3 p-3 rounded bg-[#0d1a2b]"
              />

              <input
                placeholder="Student Full Name"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full mb-3 p-3 rounded bg-[#0d1a2b]"
              />

              <input
                placeholder="Student Email"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className="w-full mb-4 p-3 rounded bg-[#0d1a2b]"
              />

              <button
                onClick={addStudent}
                className="w-full bg-blue-600 py-3 rounded-lg hover:bg-blue-700 transition text-lg font-semibold">
                + Add Student
              </button>
            </div>
          </div>
        )}

        {/* ISSUE CREDENTIAL TAB */}
        {activeTab === "issue" && (
          <div>
            <h1 className="text-3xl font-bold mb-6">Issue Credential</h1>

            <div className="bg-[#061222] p-6 rounded-xl max-w-2xl">
              <input
                placeholder="Student Wallet"
                value={credWallet}
                onChange={(e) => setCredWallet(e.target.value)}
                className="w-full mb-2 p-2 rounded bg-[#0d1a2b]"
              />

              <input
                placeholder="Credential Title"
                value={credTitle}
                onChange={(e) => setCredTitle(e.target.value)}
                className="w-full mb-2 p-2 rounded bg-[#0d1a2b]"
              />

              <select
                value={credType}
                onChange={(e) => setCredType(e.target.value)}
                className="w-full mb-2 p-2 rounded bg-[#0d1a2b]">
                <option value="degree">Degree</option>
                <option value="diploma">Diploma</option>
                <option value="certificate">Certificate</option>
                <option value="workshop">Workshop</option>
                <option value="internship">Internship</option>
                <option value="course">Course</option>
                <option value="achievement">Achievement</option>
              </select>

              <select
                value={credCategory}
                onChange={(e) => setCredCategory(e.target.value)}
                className="w-full mb-2 p-2 rounded bg-[#0d1a2b]">
                <option value="academic">Academic</option>
                <option value="external">External</option>
                <option value="co-curricular">Co-Curricular</option>
                <option value="professional">Professional</option>
              </select>

              <input
                type="file"
                onChange={(e) => setCredFile(e.target.files[0])}
                className="w-full mb-2 p-2 rounded bg-[#0d1a2b]"
              />

              <button
                onClick={issueCredential}
                disabled={loading}
                className="w-full bg-green-600 py-2 rounded-lg hover:bg-green-700 transition">
                {loading ? "Processing..." : "Issue Credential"}
              </button>
            </div>
          </div>
        )}

        {/* CREDENTIAL REQUESTS TAB */}
        {activeTab === "requests" && (
          <div>
            <h1 className="text-3xl font-bold mb-6">Credential Requests</h1>

            <div className="bg-[#061222] p-6 rounded-xl">
              {externalCerts.length === 0 ? (
                <p className="text-gray-400">No pending certificate requests</p>
              ) : (
                externalCerts.map((cert) => (
                  <div
                    key={cert.id}
                    className="bg-[#0b1a2d] p-5 rounded-xl mb-5 border border-blue-900 shadow-md">
                    {/* <div className="mb-2">
                      <h2 className="text-lg font-semibold text-white">
                        {cert.studentName}
                      </h2>

                      <p className="text-xs text-gray-400">
                        {cert.studentWallet.slice(0, 10)}...
                      </p>

                      <p className="text-sm text-blue-400 mt-1 font-medium">
                        🎓 {cert.title}
                      </p>
                    </div> */}
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h2 className="text-lg font-semibold text-white">
                          {cert.studentName}
                        </h2>
                        <p className="text-xs text-gray-400">
                          {cert.studentWallet.slice(0, 12)}...
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-blue-400 font-semibold text-md">
                          🎓 {cert.title}
                        </p>
                        <a
                          href={`https://gateway.pinata.cloud/ipfs/${cert.proof}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-blue-300 underline">
                          View Document
                        </a>
                      </div>
                    </div>
                    <a
                      href={`https://gateway.pinata.cloud/ipfs/${cert.proof}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-400 underline">
                      View Document
                    </a>
                    <div className="mt-2">
                      {activeReject === cert.id ? (
                        <>
                          <textarea
                            placeholder="Enter rejection reason"
                            className="w-full mt-2 text-black p-1 rounded"
                            value={certFeedback[cert.id] || ""}
                            onChange={(e) =>
                              setCertFeedback({
                                ...certFeedback,
                                [cert.id]: e.target.value,
                              })
                            }
                          />
                          <button
                            onClick={() => rejectCert(cert)}
                            className="bg-red-600 px-3 py-1 rounded mt-2">
                            Submit Rejection
                          </button>
                          <button
                            onClick={() => setActiveReject(null)}
                            className="bg-gray-600 px-3 py-1 rounded mt-2 ml-2">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <div className="flex justify-between items-start mt-4 gap-6 flex-wrap">
                          {/* LEFT SIDE: BUTTONS */}
                          <div className="flex gap-3">
                            <button
                              onClick={() => approveCert(cert)}
                              className="bg-green-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition">
                              ✔ Approve
                            </button>

                            <button
                              onClick={() => setActiveReject(cert.id)}
                              className="bg-red-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition">
                              ✖ Reject
                            </button>
                          </div>

                          {/* RIGHT SIDE: OCR CARD */}
                          {ocrResults[cert.id] && (
                            <div className="min-w-[260px] max-w-[320px] p-3 rounded-lg bg-[#0d1a2b] border border-blue-800 text-sm">
                              <p>
                                👤 <strong>{ocrResults[cert.id].name}</strong>
                              </p>
                              <p className="text-gray-300 text-xs">
                                {ocrResults[cert.id].course}
                              </p>

                              <p className="text-xs mt-1 text-gray-400">
                                🏢 {ocrResults[cert.id].issuer}
                              </p>

                              <p className="text-blue-400 mt-2 font-medium">
                                Score: {ocrResults[cert.id].score}%
                              </p>

                              {ocrResults[cert.id].warnings?.length > 0 && (
                                <div className="text-yellow-400 mt-1 text-xs">
                                  ⚠ {ocrResults[cert.id].warnings[0]}
                                </div>
                              )}

                              <p
                                className={`mt-2 text-xs font-semibold ${
                                  ocrResults[cert.id].status === "high"
                                    ? "text-green-400"
                                    : ocrResults[cert.id].status === "medium"
                                      ? "text-yellow-400"
                                      : "text-red-400"
                                }`}>
                                {ocrResults[cert.id].status === "high" &&
                                  "Approved Confidence"}
                                {ocrResults[cert.id].status === "medium" &&
                                  "Needs Review"}
                                {ocrResults[cert.id].status === "low" &&
                                  "Likely Invalid"}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ISSUED HISTORY TAB */}
        {activeTab === "history" && (
          <div>
            <h1 className="text-3xl font-bold mb-6">
              Issued Credentials History
            </h1>

            <div className="bg-[#061222] p-6 rounded-xl overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-blue-900">
                  <tr className="text-left">
                    <th className="pb-3">Student Name</th>
                    <th className="pb-3">Title</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">External</th>
                    <th className="pb-3">Date Issued</th>
                    <th className="pb-3">Certificate Link</th>
                    <th className="pb-3">Blockchain Tx Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {issuedHistory.map((cred) => (
                    <tr key={cred.id} className="border-b border-blue-900/50">
                      <td className="py-3">{cred.studentName}</td>
                      <td className="py-3">{cred.title}</td>
                      <td className="py-3">
                        <span className="px-2 py-1 bg-blue-600 rounded-full text-xs">
                          {cred.type}
                        </span>
                      </td>
                      <td className="py-3">{cred.category}</td>
                      <td className="py-3">
                        <span
                          className={
                            cred.category === "external"
                              ? "text-yellow-400"
                              : "text-gray-400"
                          }>
                          {cred.category === "external" ? "Yes" : "No"}
                        </span>
                      </td>
                      <td className="py-3">
                        {cred.issuedAt?.toDate().toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <a
                          href={`https://gateway.pinata.cloud/ipfs/${cred.proof}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-400 hover:underline">
                          View
                        </a>
                      </td>
                      <td className="py-3">
                        {cred.blockchainTxHash &&
                        cred.blockchainTxHash !== "Not on blockchain" ? (
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(
                                cred.blockchainTxHash,
                              );
                              alert(
                                "Transaction Hash copied to clipboard!\nYou can search this on Etherscan to verify.",
                              );
                            }}
                            className="text-green-400 hover:underline text-xs">
                            {cred.blockchainTxHash.slice(0, 10)}...
                          </button>
                        ) : (
                          <span className="text-gray-500 text-xs">
                            {cred.blockchainTxHash || "Not on chain"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {issuedHistory.length === 0 && (
                    <tr>
                      <td
                        colSpan="8"
                        className="py-4 text-center text-gray-400">
                        No credentials issued yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VERIFY CREDENTIAL TAB */}
        {activeTab === "verify" && (
          <div>
            <h1 className="text-3xl font-bold mb-6">Verify Credential</h1>

            <div className="bg-[#061222] p-6 rounded-xl max-w-2xl">
              <p className="text-gray-300 mb-4">
                Enter the credential hash (IPFS hash or Certificate ID) to
                verify authenticity
              </p>

              <input
                type="text"
                placeholder="Enter Certificate Hash / IPFS Hash"
                value={verifyHash}
                onChange={(e) => setVerifyHash(e.target.value)}
                className="w-full mb-4 p-3 rounded bg-[#0d1a2b]"
              />

              <button
                onClick={verifyCredential}
                className="w-full bg-blue-600 py-2 rounded-lg hover:bg-blue-700 transition">
                Verify Credential
              </button>

              {verifyResult && (
                <div
                  className={`mt-6 p-4 rounded-lg ${verifyResult.found ? "bg-green-900/30 border border-green-600" : "bg-red-900/30 border border-red-600"}`}>
                  <p className="font-bold mb-2">{verifyResult.message}</p>
                  {verifyResult.found && verifyResult.credential && (
                    <div className="mt-3 space-y-1 text-sm">
                      <p>
                        <strong>Title:</strong> {verifyResult.credential.title}
                      </p>
                      <p>
                        <strong>Type:</strong> {verifyResult.credential.type}
                      </p>
                      <p>
                        <strong>Category:</strong>{" "}
                        {verifyResult.credential.category}
                      </p>
                      <p>
                        <strong>Student:</strong>{" "}
                        {verifyResult.credential.studentName}
                      </p>
                      <p>
                        <strong>Student Wallet:</strong>{" "}
                        {verifyResult.credential.studentWallet}
                      </p>
                      <p>
                        <strong>Issued Date:</strong>{" "}
                        {verifyResult.credential.issuedAt}
                      </p>
                      <p>
                        <strong>Status:</strong>
                        <span className="ml-2 px-2 py-1 bg-green-600 rounded-full text-xs">
                          {verifyResult.credential.status}
                        </span>
                      </p>
                      <p>
                        <strong>Blockchain:</strong>
                        <span
                          className={`ml-2 px-2 py-1 rounded-full text-xs ${verifyResult.blockchainVerified ? "bg-green-600" : "bg-yellow-600"}`}>
                          {verifyResult.blockchainVerified
                            ? "✓ Verified on Chain"
                            : "⚠️ Only in Database"}
                        </span>
                      </p>
                      {verifyResult.credential.blockchainTxHash && (
                        <p>
                          <strong>Tx Hash:</strong>
                          <button
                            onClick={() =>
                              navigator.clipboard.writeText(
                                verifyResult.credential.blockchainTxHash,
                              )
                            }
                            className="ml-2 text-blue-400 hover:underline">
                            {verifyResult.credential.blockchainTxHash.slice(
                              0,
                              16,
                            )}
                            ...
                          </button>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TPO Connect tab */}
        {activeTab === "tpo" && <TPOConnect />}

        {/* TPOApplications */}
        {activeTab === "applications" && <TPOApplications />}
      </div>
    </div>
  );
}

export default UniversityDashboard;
