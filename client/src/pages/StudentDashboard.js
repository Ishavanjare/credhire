import { useEffect, useState } from "react";
import {
  doc,
  getDoc,
  collection,
  getDocs,
  query,
  where,
  addDoc,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { onSnapshot } from "firebase/firestore";
import axios from "axios";
import StudentProfileEdit from "./StudentProfileEdit";
import {
  extractTextFromImage,
  parseCertificateData,
} from "../utils/ocrService";
import { validateCertificate } from "../utils/validationUtils";

function StudentDashboard() {
  const [account, setAccount] = useState("");
  const [studentData, setStudentData] = useState(null);
  const [credentials, setCredentials] = useState([]);
  const [reputationScore, setReputationScore] = useState(0);
  const [jobs, setJobs] = useState([]);
  const [studentSkills, setStudentSkills] = useState([]);
  const [jobMap, setJobMap] = useState({});

  // NEW: Credential history state
  const [credentialHistory, setCredentialHistory] = useState([]);

  // External certification request
  const [certTitle, setCertTitle] = useState("");
  const [certFile, setCertFile] = useState(null);
  const [showRequestForm, setShowRequestForm] = useState(false);

  // UI state
  const [activeTab, setActiveTab] = useState("profile");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  //Edit profile
  const [editMode, setEditMode] = useState(false);

  //apply for jobs
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [appliedJobsData, setAppliedJobsData] = useState([]);

  //OCR states
  const [ocrResult, setOcrResult] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  //const [matchScore, setMatchScore] = useState(0);
  const [certScore, setCertScore] = useState(0);
  const [warnings, setWarnings] = useState([]);

  useEffect(() => {
    connectWallet();
  }, []);

  const connectWallet = async () => {
    const accounts = await window.ethereum.request({
      method: "eth_requestAccounts",
    });
    const wallet = accounts[0].toLowerCase();
    setAccount(wallet);
    await fetchStudentData(wallet);
    await fetchStudentSkills(wallet);
    await fetchCredentials(wallet);
    await fetchAllCredentialsHistory(wallet); // NEW: Fetch history
    await calculateReputationScore(wallet);
    await fetchJobs(wallet);
    await fetchAppliedJobs(wallet);
    //await fetchAppliedJobsData(wallet);
    const unsubscribe = await fetchAppliedJobsData(wallet);
    await fetchJobDetails(wallet);
  };

  const fetchStudentData = async (wallet) => {
    const studentDoc = await getDoc(doc(db, "students", wallet));
    if (studentDoc.exists()) {
      setStudentData(studentDoc.data());
    } else {
      // Student not registered by university yet
      setStudentData({ fullName: "Not Registered", email: "Pending" });
    }
  };

  //fetch student skills
  const fetchStudentSkills = async (wallet) => {
    try {
      const ref = doc(db, "student_skills", wallet);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        setStudentSkills(snap.data().skills || []);
      } else {
        setStudentSkills([]);
      }
    } catch (err) {
      console.error("Error fetching student skills:", err);
    }
  };

  const fetchCredentials = async (wallet) => {
    const q = query(
      collection(db, "credentials"),
      where("studentWallet", "==", wallet),
      where("status", "==", "verified"),
    );
    const snapshot = await getDocs(q);
    const creds = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    setCredentials(creds);
  };

  // NEW: Fetch ALL credentials history (university + external)
  const fetchAllCredentialsHistory = async (wallet) => {
    // Fetch university-issued credentials
    const universityQuery = query(
      collection(db, "credentials"),
      where("studentWallet", "==", wallet),
      where("status", "==", "verified"),
    );
    const universitySnapshot = await getDocs(universityQuery);
    const universityCreds = universitySnapshot.docs.map((doc) => ({
      id: doc.id,
      source: "university",
      title: doc.data().title,
      type: doc.data().type,
      category: doc.data().category,
      issuedAt: doc.data().issuedAt,
      proof: doc.data().proof,
      issuer: doc.data().universityWallet,
      status: "verified",
    }));

    // Fetch external approved credentials (from external_certs that were approved)
    const externalQuery = query(
      collection(db, "external_certs"),
      where("studentWallet", "==", wallet),
      where("status", "in", ["approved", "verified"]),
    );
    const externalSnapshot = await getDocs(externalQuery);
    const externalCreds = externalSnapshot.docs.map((doc) => ({
      id: doc.id,
      source: "external",
      title: doc.data().title,
      type: "external certification",
      category: "external",
      issuedAt: doc.data().submittedAt || doc.data().issuedAt,
      proof: doc.data().proof,
      issuer: doc.data().universityWallet,
      status: doc.data().status,
    }));

    // Combine and sort by date (newest first)
    const allCreds = [...universityCreds, ...externalCreds];
    allCreds.sort((a, b) => {
      const dateA = a.issuedAt?.toDate?.() || new Date(a.issuedAt);
      const dateB = b.issuedAt?.toDate?.() || new Date(b.issuedAt);
      return dateB - dateA;
    });

    setCredentialHistory(allCreds);
  };

  const calculateReputationScore = async (wallet) => {
    const q = query(
      collection(db, "credentials"),
      where("studentWallet", "==", wallet),
      where("status", "==", "verified"),
    );
    const snapshot = await getDocs(q);
    const creds = snapshot.docs.map((doc) => doc.data());

    // Simple scoring algorithm
    let score = 0;
    creds.forEach((cred) => {
      if (cred.type === "degree") score += 40;
      else if (cred.type === "certificate") score += 15;
      else if (cred.type === "internship") score += 20;
      else if (cred.type === "workshop") score += 10;
      else if (cred.category === "external") score += 5;
    });

    // Cap at 100
    setReputationScore(Math.min(score, 100));
  };

  const fetchJobs = async (wallet) => {
    if (!wallet) return;

    const studentRef = doc(db, "students", wallet);
    const studentDoc = await getDoc(studentRef);

    if (!studentDoc.exists()) {
      console.log("❌ Student not found");
      return;
    }

    const universityWallet = studentDoc.data()?.universityWallet?.toLowerCase();

    console.log("Student University:", universityWallet);

    if (!universityWallet) {
      console.log("❌ No university assigned");
      return;
    }

    const q = query(
      collection(db, "jobs"),
      where("universityWallet", "==", universityWallet),
    );

    const snapshot = await getDocs(q);

    console.log("Jobs fetched:", snapshot.size);

    const jobList = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    setJobs(jobList);
  };

  const fetchJobDetails = async (wallet) => {
    if (!wallet) return;

    const studentDoc = await getDoc(doc(db, "students", wallet));

    if (!studentDoc.exists()) return;

    const universityWallet = studentDoc.data()?.universityWallet?.toLowerCase();

    const q = query(
      collection(db, "jobs"),
      where("universityWallet", "==", universityWallet),
    );

    const snapshot = await getDocs(q);

    const map = {};

    snapshot.docs.forEach((doc) => {
      const data = doc.data();

      map[doc.id] = {
        title: data.title,
        companyName: data.companyName,
        rounds:
          data.rounds?.steps
            ?.sort((a, b) => a.order - b.order)
            .map((r) => r.name) || [],
      };
    });

    setJobMap(map);
  };

  //check job eligibilty
  const checkEligibility = (job, student) => {
    if (!student) return { eligible: false, reasons: ["Profile incomplete"] };

    let reasons = [];

    // CGPA
    if (student.cgpa?.value < job.eligibility?.cgpa?.min) {
      reasons.push("Low CGPA");
    }

    // 10th
    if (student.tenth?.percentage < job.eligibility?.tenth?.min) {
      reasons.push("10th % below requirement");
    }

    // 12th / Diploma
    const twelfthOrDiploma = student.diploma?.enabled
      ? student.diploma?.percentage
      : student.twelfth?.percentage;

    if (twelfthOrDiploma < job.eligibility?.twelfth?.min) {
      reasons.push("12th/Diploma % below requirement");
    }

    // Branch
    if (
      job.eligibility?.branches &&
      !job.eligibility.branches.includes(student.branch)
    ) {
      reasons.push("Branch not allowed");
    }

    // Skills (at least 1 match)
    const normalize = (str) => str.toLowerCase();

    const studentSkillNames = studentSkills?.map((s) =>
      (typeof s === "string" ? s : s.name).toLowerCase(),
    );

    const hasSkillMatch =
      job.requiredSkills?.some((jobSkill) => {
        const job = normalize(jobSkill);

        return studentSkillNames.some((studentSkill) => {
          const words = studentSkill.split(" ");

          // 🔥 DEBUG
          console.log("Normalized Student Skills:", studentSkillNames);
          console.log("Normalized Job Skills:", jobSkill);

          return (
            studentSkill.includes(job) ||
            job.includes(studentSkill) ||
            words.includes(job)
          );
        });
      }) || false;

    if (!hasSkillMatch) {
      reasons.push("Skills not matching");
    }

    return {
      eligible: reasons.length === 0,
      reasons,
    };
  };

  //check match percentage for the job
  // const calculateMatchScore = (job, student) => {
  //   if (!student) return 0;

  //   let score = 0;

  //   // CGPA (25)
  //   if ((student.cgpa?.value || 0) < job.eligibility?.cgpa?.min) {
  //     score += 25;
  //   }

  //   // Branch (20)
  //   if (job.eligibility?.branches?.includes(student.branch)) {
  //     score += 20;
  //   }

  //   // 10th + 12th (20)
  //   const twelfthOrDiploma = student.diploma?.enabled
  //     ? student.diploma?.percentage || 0
  //     : student.twelfth?.percentage || 0;

  //   if (
  //     student.tenth?.percentage >= job.eligibility?.tenth?.min &&
  //     twelfthOrDiploma >= job.eligibility?.twelfth?.min
  //   ) {
  //     score += 20;
  //   }

  //   // Skills (35)
  //   const studentSkillNames = studentSkills.map((s) => s.name.toLowerCase());

  //   const matchedSkills =
  //     job.requiredSkills?.filter((skill) =>
  //       studentSkillNames.includes(skill),
  //     ) || [];

  //   const skillScore = (matchedSkills.length / job.requiredSkills.length) * 35;

  //   score += skillScore;

  //   return Math.round(score);
  // };

  const calculateMatchScore = (job, student) => {
    if (!student) return 0;

    let score = 0;

    // CGPA (25)
    if ((student.cgpa?.value || 0) >= job.eligibility?.cgpa?.min) {
      score += 25;
    }

    // Branch (20)
    if (job.eligibility?.branches?.includes(student.branch)) {
      score += 20;
    }

    // 10th + 12th (20)
    const twelfthOrDiploma = student.diploma?.enabled
      ? student.diploma?.percentage || 0
      : student.twelfth?.percentage || 0;

    if (
      student.tenth?.percentage >= job.eligibility?.tenth?.min &&
      twelfthOrDiploma >= job.eligibility?.twelfth?.min
    ) {
      score += 20;
    }

    // Skills (35)
    const studentSkillNames = studentSkills.map((s) =>
      (typeof s === "string" ? s : s.name).toLowerCase(),
    );

    const jobSkills = job.requiredSkills?.map((s) => s.toLowerCase()) || [];

    const matchedSkills = jobSkills.filter((skill) =>
      studentSkillNames.some((s) => s.includes(skill) || skill.includes(s)),
    );

    const skillScore =
      jobSkills.length > 0 ? (matchedSkills.length / jobSkills.length) * 35 : 0;

    score += skillScore;

    return Math.round(score);
  }; //isha

  //fetching applied jobs
  const fetchAppliedJobs = async (wallet) => {
    if (!wallet) return;

    const studentDoc = await getDoc(doc(db, "students", wallet));

    if (!studentDoc.exists()) return;

    const universityWallet = studentDoc.data()?.universityWallet;

    if (!universityWallet) {
      console.log("❌ No universityWallet");
      return;
    }

    const q = query(
      collection(db, "job_applications"),
      where("studentWallet", "==", wallet),
      where("universityWallet", "==", universityWallet.toLowerCase()), // ✅
    );

    const snapshot = await getDocs(q);

    const applied = snapshot.docs.map((doc) => doc.data().jobId);

    setAppliedJobs(applied);
  };

  const fetchAppliedJobsData = async (wallet) => {
    if (!wallet) return;

    const studentDoc = await getDoc(doc(db, "students", wallet));

    if (!studentDoc.exists()) return;

    const universityWallet = studentDoc.data()?.universityWallet?.toLowerCase();

    const q = query(
      collection(db, "job_applications"),
      where("studentWallet", "==", wallet),
      where("universityWallet", "==", universityWallet),
    );

    return onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setAppliedJobsData(apps);
    });
  };

  const uploadToIPFS = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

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

  const requestExternalCertification = async () => {
    if (!validationResult?.valid) {
      alert("❌ Fix issues before submitting");
      return;
    }

    if (!certTitle || !certFile) {
      alert("Please fill all fields");
      return;
    }

    const ipfsHash = await uploadToIPFS(certFile);

    // Get student's university
    const studentDoc = await getDoc(doc(db, "students", account));
    const universityWallet = studentDoc.data().universityWallet;

    await addDoc(collection(db, "external_certs"), {
      studentWallet: account,
      universityWallet: universityWallet,
      title: certTitle,
      proof: ipfsHash,
      status: "pending",
      submittedAt: new Date(),
    });

    alert("Certification request sent to university");
    setCertTitle("");
    setCertFile(null);
    setShowRequestForm(false);
  };

  const applyForJob = async (job) => {
    try {
      const applicationRef = doc(
        db,
        "job_applications",
        `${job.id}_${account}`,
      );

      const existing = await getDoc(applicationRef);

      if (existing.exists()) {
        alert("Already applied");
        return;
      }

      await setDoc(applicationRef, {
        jobId: job.id,
        jobTitle: job.title,
        companyName: job.companyName,
        studentWallet: account,
        universityWallet: job.universityWallet,
        appliedAt: new Date(),

        package: job.package?.min,
        packageType: job.package?.type,

        status: "applied",
        currentRound: 0,

        roundStatus: [],

        studentSnapshot: {
          fullName: studentData.fullName,
          email: studentData.email,

          cgpa: studentData.cgpa?.value,
          branch: studentData.branch,
          yearOfPassing: studentData.yearOfPassing,

          tenthPercentage: studentData.tenth?.percentage,

          // handle 12th / diploma properly
          twelfthOrDiploma: studentData.diploma?.enabled
            ? {
                type: "diploma",
                percentage: studentData.diploma?.percentage,
              }
            : {
                type: "twelfth",
                percentage: studentData.twelfth?.percentage,
              },

          skills: studentSkills.map((s) => s.name),

          resumeUrl: studentData.resume?.url || "",
        },
      });

      alert("Applied successfully ✅");
    } catch (err) {
      console.error(err);
      alert("Error applying");
    }
  };

  //get status of applied job rounds
  const getStatusText = (app) => {
    if (app.status === "selected") return "🎉 Selected";

    if (app.status === "rejected") {
      const rejectedRound = app.roundStatus?.findIndex((r) => r === "rejected");
      return `❌ Rejected in Round ${rejectedRound + 1}`;
    }

    return `⏳ Round ${app.currentRound + 1}`;
  };

  //headers
  const getHeaderTitle = () => {
    const current = menuItems.find((item) => item.id === activeTab);
    return current ? current.name : "Dashboard";
  };

  //to calculate package logic
  const getLPAValue = (pkg, type) => {
    if (!pkg) return 0;

    if (type === "lpa") return pkg;
    if (type === "monthly") return (pkg * 12) / 100000;

    return 0;
  };

  const getHighestPlacement = () => {
    if (!appliedJobsData.length) return null;

    const selectedApps = appliedJobsData.filter((a) => a.status === "selected");

    if (!selectedApps.length) return null;

    return selectedApps.reduce((max, curr) => {
      const maxVal = getLPAValue(max.package, max.packageType);
      const currVal = getLPAValue(curr.package, curr.packageType);

      return currVal > maxVal ? curr : max;
    });
  };

  const isEligibleForUpgrade = (job) => {
    const highest = getHighestPlacement();

    if (!highest) return true;

    const prevLPA = getLPAValue(highest.package, highest.packageType || "lpa");

    const newLPA = getLPAValue(job.package?.min, job.package?.type);

    return newLPA >= prevLPA + 2;
  };

  const menuItems = [
    { id: "profile", name: "My Profile", icon: "👤" },
    { id: "credentials", name: "My Credentials", icon: "📜" },
    { id: "history", name: "Credential History", icon: "📋" },
    { id: "reputation", name: "Reputation Score", icon: "⭐" },
    { id: "requests", name: "Request Certification", icon: "📝" },
    { id: "jobs", name: "Recommended Jobs", icon: "💼" },
    { id: "applied", name: "Applied Jobs", icon: "📌" },
  ];

  if (!account) {
    return (
      <div className="min-h-screen bg-[#020b18] text-white flex items-center justify-center">
        <button
          onClick={connectWallet}
          className="bg-blue-600 px-6 py-3 rounded-lg">
          Connect Wallet
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020b18] text-white flex">
      {/* SIDEBAR */}
      <div
        className={`fixed left-0 top-0 h-screen z-50 ${sidebarOpen ? "w-64" : "w-20"} bg-[#061222] transition-all duration-300 flex flex-col`}>
        <div className="p-4 border-b border-blue-900 flex justify-between items-center">
          <h2 className={`font-bold text-lg ${!sidebarOpen && "hidden"}`}>
            CredHire
          </h2>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-400">
            {sidebarOpen ? "◀" : "▶"}
          </button>
        </div>

        <div className="p-4 border-b border-blue-900">
          <p className={`text-sm font-semibold ${!sidebarOpen && "hidden"}`}>
            {studentData?.fullName || "Student"}
          </p>
          <p className={`text-xs text-gray-400 ${!sidebarOpen && "hidden"}`}>
            {account.slice(0, 6)}...{account.slice(-4)}
          </p>
        </div>

        <nav className="flex-1 mt-6">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full text-left p-3 mb-2 rounded-lg flex items-center gap-3
                ${activeTab === item.id ? "bg-blue-600" : "hover:bg-[#0d1a2b]"}`}>
              <span className="text-xl">{item.icon}</span>
              <span className={`${!sidebarOpen && "hidden"}`}>{item.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* MAIN CONTENT */}
      <div
        className={`flex-1 overflow-y-auto transition-all duration-300 ${sidebarOpen ? "ml-64" : "ml-20"}`}>
        <div className="sticky top-0 z-40 bg-[#020b18] px-6 py-4 border-b border-blue-900">
          <h1 className="text-2xl font-bold">{getHeaderTitle()}</h1>
        </div>
        {/* PROFILE TAB */}
        {activeTab === "profile" && (
          <div className="p-6">
            {/* <h1 className="text-3xl font-bold mb-6">My Profile</h1> */}
            {!editMode ? (
              <div className="bg-[#061222] p-6 rounded-xl max-w-5xl">
                {/* HEADER */}
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold">Basic Info</h2>

                  {studentData?.profilePhoto?.url ? (
                    <img
                      src={studentData.profilePhoto.url}
                      alt="Profile"
                      className="w-24 h-24 rounded-full object-cover border border-gray-600"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-gray-700 flex items-center justify-center text-gray-400 text-sm">
                      No Photo
                    </div>
                  )}
                </div>

                {/* BASIC GRID */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
                  <div>
                    <p className="text-gray-400 text-xs">Full Name</p>
                    <p className="text-sm">{studentData?.fullName || "-"}</p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Email</p>
                    <p className="text-sm">{studentData?.email || "-"}</p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Gender</p>
                    <p className="text-sm">{studentData?.gender || "-"}</p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Branch</p>
                    <p className="text-sm">{studentData?.branch || "-"}</p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Year of Passing</p>
                    <p className="text-sm">
                      {studentData?.yearOfPassing || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Wallet</p>
                    <p className="text-xs break-all">{account}</p>
                  </div>
                </div>

                {/* ACADEMIC */}
                <h2 className="text-lg font-semibold mb-4">Academic Info</h2>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
                  <div>
                    <p className="text-gray-400 text-xs">CGPA</p>
                    <p>
                      {studentData?.cgpa?.value || "-"}{" "}
                      {studentData?.cgpa?.verified && "✅"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">10th %</p>
                    <p>
                      {studentData?.tenth?.percentage || "-"}{" "}
                      {studentData?.tenth?.verified && "✅"}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">
                      {studentData?.diploma?.enabled ? "Diploma %" : "12th %"}
                    </p>
                    <p>
                      {studentData?.diploma?.enabled
                        ? studentData?.diploma?.percentage || "-"
                        : studentData?.twelfth?.percentage || "-"}
                    </p>
                  </div>
                </div>

                {/* LOCATION */}
                <h2 className="text-lg font-semibold mb-4">Location</h2>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
                  <div>
                    <p className="text-gray-400 text-xs">City</p>
                    <p>{studentData?.location?.city || "-"}</p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Locality</p>
                    <p>{studentData?.location?.locality || "-"}</p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-xs">Pincode</p>
                    <p>{studentData?.location?.pincode || "-"}</p>
                  </div>
                </div>

                {/* SKILLS */}
                <h2 className="text-lg font-semibold mb-4">Skills</h2>

                <div className="flex flex-wrap gap-2 mb-6">
                  {studentSkills.length > 0 ? (
                    studentSkills.map((skill) => (
                      <span
                        key={skill.name}
                        className={`px-3 py-1 rounded text-sm ${
                          skill.verified ? "bg-green-600" : "bg-blue-600"
                        }`}>
                        {skill.name}
                      </span>
                    ))
                  ) : (
                    <p className="text-gray-400">No skills added</p>
                  )}
                </div>

                {/* RESUME */}
                <h2 className="text-lg font-semibold mb-2">Resume</h2>

                {studentData?.resume?.url ? (
                  <a
                    href={studentData.resume.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-400 hover:underline mb-6 inline-block">
                    View Resume →
                  </a>
                ) : (
                  <p className="text-gray-400 mb-6">No resume uploaded</p>
                )}

                {/* STATUS + ACTION */}
                <div className="flex justify-between items-center mt-6">
                  <span className="px-3 py-1 bg-green-600 rounded-full text-xs">
                    ✓ Verified Student
                  </span>

                  <button
                    onClick={() => setEditMode(true)}
                    className="bg-blue-600 px-4 py-2 rounded-lg">
                    Edit Profile
                  </button>
                </div>
              </div>
            ) : (
              <StudentProfileEdit
                account={account}
                existingData={studentData}
                onClose={() => setEditMode(false)}
              />
            )}
          </div>
        )}

        {/* CREDENTIALS TAB (EXISTING - UNCHANGED) */}
        {activeTab === "credentials" && (
          <div className="p-6">
            {/* <h1 className="text-3xl font-bold mb-6">My Credentials</h1> */}

            <div className="space-y-4">
              {credentials.length === 0 ? (
                <div className="bg-[#061222] p-6 rounded-xl text-center text-gray-400">
                  No credentials issued yet
                </div>
              ) : (
                credentials.map((cred) => (
                  <div
                    key={cred.id}
                    className="bg-[#061222] p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-green-400">✓</span>
                        <h3 className="font-bold">{cred.title}</h3>
                      </div>
                      <p className="text-sm text-gray-400">
                        {cred.type} • {cred.category} • Issued:{" "}
                        {cred.issuedAt?.toDate().toLocaleDateString()}
                      </p>
                    </div>
                    <a
                      href={`https://gateway.pinata.cloud/ipfs/${cred.proof}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-400 hover:underline text-sm">
                      View Certificate →
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* NEW: CREDENTIAL HISTORY TAB */}
        {activeTab === "history" && (
          <div className="p-6">
            {/* <h1 className="text-3xl font-bold mb-6">Credential History</h1> */}

            <div className="bg-[#061222] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#0d1a2b] border-b border-blue-900">
                    <tr className="text-left">
                      <th className="p-4">Source</th>
                      <th className="p-4">Title</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Date Issued</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Certificate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {credentialHistory.length === 0 ? (
                      <tr>
                        <td
                          colSpan="7"
                          className="p-8 text-center text-gray-400">
                          No credential history found
                        </td>
                      </tr>
                    ) : (
                      credentialHistory.map((cred) => (
                        <tr
                          key={cred.id}
                          className="border-b border-blue-900/50 hover:bg-[#0d1a2b] transition">
                          <td className="p-4">
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                cred.source === "university"
                                  ? "bg-blue-600"
                                  : "bg-purple-600"
                              }`}>
                              {cred.source === "university"
                                ? "🏫 University"
                                : "🔗 External"}
                            </span>
                          </td>
                          <td className="p-4 font-medium">{cred.title}</td>
                          <td className="p-4">
                            <span className="px-2 py-1 bg-gray-700 rounded-full text-xs">
                              {cred.type}
                            </span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                cred.category === "academic"
                                  ? "bg-green-600"
                                  : cred.category === "external"
                                    ? "bg-purple-600"
                                    : "bg-yellow-600"
                              }`}>
                              {cred.category}
                            </span>
                          </td>
                          <td className="p-4 text-gray-300">
                            {cred.issuedAt?.toDate?.()
                              ? cred.issuedAt.toDate().toLocaleDateString()
                              : new Date(cred.issuedAt).toLocaleDateString()}
                          </td>
                          <td className="p-4">
                            <span className="px-2 py-1 bg-green-600 rounded-full text-xs">
                              ✓ {cred.status}
                            </span>
                          </td>
                          <td className="p-4">
                            <a
                              href={`https://gateway.pinata.cloud/ipfs/${cred.proof}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-400 hover:underline">
                              View →
                            </a>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary Section */}
            {credentialHistory.length > 0 && (
              <div className="mt-6 bg-[#061222] p-4 rounded-xl">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-blue-400">
                      {credentialHistory.length}
                    </p>
                    <p className="text-xs text-gray-400">Total Credentials</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-green-400">
                      {
                        credentialHistory.filter(
                          (c) => c.source === "university",
                        ).length
                      }
                    </p>
                    <p className="text-xs text-gray-400">University Issued</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-purple-400">
                      {
                        credentialHistory.filter((c) => c.source === "external")
                          .length
                      }
                    </p>
                    <p className="text-xs text-gray-400">External Verified</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-yellow-400">
                      {new Set(credentialHistory.map((c) => c.type)).size}
                    </p>
                    <p className="text-xs text-gray-400">Unique Types</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* REPUTATION TAB (EXISTING - UNCHANGED) */}
        {activeTab === "reputation" && (
          <div className="p-6">
            {/* <h1 className="text-3xl font-bold mb-6">Reputation Score</h1> */}

            <div className="bg-[#061222] p-6 rounded-xl max-w-2xl text-center">
              <div className="text-8xl font-bold text-blue-400 mb-4">
                {reputationScore}/100
              </div>

              <div className="w-full bg-gray-700 rounded-full h-4 mb-6">
                <div
                  className="bg-blue-600 h-4 rounded-full transition-all"
                  style={{ width: `${reputationScore}%` }}
                />
              </div>

              <div className="text-left space-y-2">
                <h3 className="font-bold mb-2">Score Breakdown:</h3>
                {credentials.map((cred) => (
                  <div key={cred.id} className="flex justify-between text-sm">
                    <span>
                      {cred.title} ({cred.type})
                    </span>
                    <span className="text-green-400">
                      +
                      {cred.type === "degree"
                        ? "40"
                        : cred.type === "internship"
                          ? "20"
                          : "15"}{" "}
                      points
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* REQUEST CERTIFICATION TAB (EXISTING - UNCHANGED) */}
        {activeTab === "requests" && (
          <div className="p-6">
            {/* <h1 className="text-3xl font-bold mb-6">
              Request External Certification
            </h1> */}

            {!showRequestForm ? (
              <div className="bg-[#061222] p-6 rounded-xl text-center">
                <p className="mb-4">
                  Upload external certificates for verification by your
                  university
                </p>
                <button
                  onClick={() => setShowRequestForm(true)}
                  className="bg-blue-600 px-6 py-2 rounded-lg">
                  + New Request
                </button>
              </div>
            ) : (
              <div className="bg-[#061222] p-6 rounded-xl max-w-2xl">
                <input
                  placeholder="Certificate Title (e.g., CEH Certification)"
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  className="w-full mb-3 p-2 rounded bg-[#0d1a2b]"
                />

                <input
                  type="file"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    setCertFile(file);

                    if (!file) return;

                    // 🔹 reset state
                    setWarnings([]);
                    // setMatchScore(0);
                    setCertScore(0);
                    setValidationResult(null);

                    const fileUrl = URL.createObjectURL(file);

                    const text = await extractTextFromImage(fileUrl);
                    const parsed = parseCertificateData(text);

                    setOcrResult(parsed);

                    if (!studentData?.fullName) {
                      console.log("Student data not ready");
                      return;
                    }

                    // ✅ ONLY ONE result
                    const validation = validateCertificate(
                      parsed,
                      studentData.fullName,
                    );

                    setValidationResult(validation);
                    // setMatchScore(validation.score);
                    setCertScore(validation.score);
                    setWarnings(validation.warnings);

                    URL.revokeObjectURL(fileUrl);
                  }}
                />

                {/* OCR result */}
                {ocrResult && (
                  <div className="mt-4 p-4 bg-[#0d1a2b] rounded-lg">
                    <h3 className="text-sm font-bold mb-2">🔍 OCR Analysis</h3>

                    <p>👤 Name: {ocrResult.name}</p>
                    <p>📘 Course: {ocrResult.course}</p>
                    {/* <p>🆔 Certificate ID: {ocrResult.certificateId}</p> */}
                    <p>🏢 Issuer: {ocrResult.issuer}</p>
                    {/* <p>📅 Date: {ocrResult.date}</p> */}

                    <div className="mt-3">
                      <p className="text-blue-400">
                        {/* Match Score: {matchScore}% */}
                        Certificate Score: {certScore}%
                      </p>
                    </div>

                    {warnings.length > 0 && (
                      <div className="mt-2 text-yellow-400 text-sm">
                        ⚠️ Possible Issues:
                        <ul>
                          {warnings.map((w, i) => (
                            <li key={i}>- {w}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {validationResult && validationResult.status === "low" && (
                      <div className="mt-2 text-red-400 text-sm">
                        ❌ Likely to be rejected
                      </div>
                    )}

                    {validationResult && (
                      <div className="mt-2 text-sm">
                        {validationResult.status === "high" && (
                          <span className="text-green-400">
                            ✅ High chance of approval
                          </span>
                        )}
                        {validationResult.status === "medium" && (
                          <span className="text-yellow-400">
                            ⚠️ Moderate chance (may need review)
                          </span>
                        )}
                        {validationResult.status === "low" && (
                          <span className="text-red-400">
                            ❌ Likely to be rejected
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    onClick={requestExternalCertification}
                    className="bg-green-600 px-4 py-2 rounded-lg flex-1">
                    Submit Request
                  </button>
                  <button
                    onClick={() => setShowRequestForm(false)}
                    className="bg-gray-600 px-4 py-2 rounded-lg">
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* JOBS TAB (EXISTING - UNCHANGED) */}
        {activeTab === "jobs" && (
          <div className="p-6">
            {/* <h1 className="text-3xl font-bold mb-6">Available Jobs</h1> */}
            {jobs.length === 0 ? (
              <p className="text-gray-400">No jobs available</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {[...jobs]
                  .sort(
                    (a, b) =>
                      calculateMatchScore(b, studentData) -
                      calculateMatchScore(a, studentData),
                  )
                  .map((job) => {
                    const upgradeEligible = isEligibleForUpgrade(job);
                    const result = checkEligibility(job, studentData);
                    const matchScore = calculateMatchScore(job, studentData);

                    const nextRounds =
                      job.rounds?.steps
                        ?.sort((a, b) => a.order - b.order)
                        .slice(0, 2)
                        .map((r) => r.name) || [];

                    return (
                      <div
                        key={job.id}
                        className="bg-[#061222] p-5 rounded-xl hover:bg-[#0d1a2b] transition">
                        {/* TITLE + BADGE */}
                        <div className="flex justify-between items-center mb-2">
                          <h2 className="text-lg font-semibold">{job.title}</h2>

                          {result.eligible ? (
                            <span className="bg-green-600 text-xs px-2 py-1 rounded">
                              Eligible
                            </span>
                          ) : (
                            <span className="bg-red-600 text-xs px-2 py-1 rounded">
                              Not Eligible
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-blue-400 mb-2">
                          🔥 Match: {matchScore}%
                        </p>

                        <p className="text-gray-400 text-sm mb-2">
                          {job.companyName}
                        </p>

                        <p className="text-sm mb-1">
                          💰 {job.package?.min} - {job.package?.max || "-"}{" "}
                          {job.package?.type}
                        </p>

                        <p className="text-sm mb-1">
                          🎯 CGPA ≥ {job.eligibility?.cgpa?.min}
                        </p>

                        <p className="text-sm mb-1">
                          🏫 Branches: {job.eligibility?.branches?.join(", ")}
                        </p>

                        <p className="text-sm mb-1">
                          🧠 Skills: {job.requiredSkills?.join(", ")}
                        </p>

                        <p className="text-sm mb-1">
                          📊 Rounds: {job.rounds?.total}
                        </p>

                        <p className="text-sm mb-1">
                          📍 Next Rounds: {nextRounds.join(" → ")}
                        </p>

                        <p className="text-xs text-yellow-400 mb-3">
                          ⏳ Apply Before:{" "}
                          {job.applicationDeadline?.toDate().toLocaleString()}
                        </p>

                        {result.eligible &&
                          !upgradeEligible &&
                          !appliedJobs.includes(job.id) && (
                            <div className="text-xs text-red-400 mb-2">
                              ❌ Requires +2 LPA from previous placement
                            </div>
                          )}

                        <button
                          disabled={
                            !result.eligible ||
                            appliedJobs.includes(job.id) ||
                            !upgradeEligible
                          }
                          onClick={() => applyForJob(job)}
                          className={`w-full py-2 rounded-lg ${
                            result.eligible && !appliedJobs.includes(job.id)
                              ? "bg-blue-600 hover:bg-blue-700"
                              : "bg-gray-600 cursor-not-allowed"
                          }`}>
                          {appliedJobs.includes(job.id)
                            ? "Applied ✅"
                            : result.eligible
                              ? upgradeEligible
                                ? "Apply →"
                                : "Package too low"
                              : "Not Eligible"}
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {activeTab === "applied" && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 p-6">
            {appliedJobsData.map((app) => {
              const job = jobMap[app.jobId] || {};
              const rounds = job.rounds || [];

              const getStatusText = () => {
                if (app.status === "selected") return "🎉 Selected";

                if (app.status === "rejected") {
                  const rejectedRound = app.roundStatus?.findIndex(
                    (r) => r === "rejected",
                  );
                  return `❌ Rejected in ${
                    rounds[rejectedRound] || `Round ${rejectedRound + 1}`
                  }`;
                }

                return `⏳ In ${
                  rounds[app.currentRound] || `Round ${app.currentRound + 1}`
                }`;
              };

              return (
                <div
                  key={app.id}
                  className="bg-[#061222] p-5 rounded-xl border border-blue-900 hover:border-blue-500 transition-all duration-300 shadow-md hover:shadow-blue-900/30 hover:scale-[1.02]">
                  {/* HEADER */}
                  <div className="mb-3">
                    <h2 className="text-md font-semibold">
                      {job.companyName || app.companyName}
                    </h2>
                    <p className="text-xs text-gray-400">
                      {job.title || app.jobTitle}
                    </p>
                  </div>

                  {/* PROGRESS */}
                  <div className="mb-3">
                    <p className="text-xs text-gray-400 mb-1">Progress</p>

                    <div className="text-xs flex flex-wrap gap-1">
                      {rounds.map((roundName, index) => {
                        let symbol = "⏳";

                        if (app.roundStatus?.[index] === "cleared")
                          symbol = "✅";
                        else if (app.roundStatus?.[index] === "rejected")
                          symbol = "❌";

                        return (
                          <span key={index}>
                            {roundName} {symbol}
                            {index !== rounds.length - 1 && " → "}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* STATUS */}
                  <div className="flex justify-between items-center mt-3">
                    <p className="text-xs">{getStatusText()}</p>

                    <span
                      className={`px-2 py-1 rounded text-[10px] ${
                        app.status === "selected"
                          ? "bg-green-600"
                          : app.status === "rejected"
                            ? "bg-red-600"
                            : "bg-yellow-600"
                      }`}>
                      {app.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentDashboard;
