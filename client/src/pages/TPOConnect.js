import { useState, useEffect } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

// 🔹 Constants (same everywhere in project)
const SKILLS = [
  "React",
  "Node.js",
  "Python",
  "Java",
  "SQL",
  "QA",
  "Cybersecurity",
];
const BRANCHES = ["IT", "CS", "EXTC", "Mechanical", "Civil"];
const ROUND_TYPES = [
  "Screening",
  "Aptitude",
  "Group Discussion",
  "Technical Interview",
  "Managerial Round",
  "HR Interview",
  "Documentation & Offer",
];

function TPOConnect() {
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [packageType, setPackageType] = useState("lpa");
  const [packageMin, setPackageMin] = useState("");
  const [packageMax, setPackageMax] = useState("");

  const [selectedSkills, setSelectedSkills] = useState([]);
  const [selectedBranches, setSelectedBranches] = useState([]);

  const [minCGPA, setMinCGPA] = useState("");
  const [min10th, setMin10th] = useState("");
  const [min12th, setMin12th] = useState("");

  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineTime, setDeadlineTime] = useState("");

  const [roundCount, setRoundCount] = useState(1);
  const [rounds, setRounds] = useState([{ name: "", order: 1 }]);

  const [loading, setLoading] = useState(false);

  const [account, setAccount] = useState("");

  useEffect(() => {
    const connect = async () => {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0].toLowerCase());
    };

    connect();
  }, []);

  // 🔹 Handle skill select
  const toggleSkill = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  // 🔹 Handle branch select
  const toggleBranch = (branch) => {
    setSelectedBranches((prev) =>
      prev.includes(branch)
        ? prev.filter((b) => b !== branch)
        : [...prev, branch],
    );
  };

  // 🔹 Handle rounds change
  const handleRoundCountChange = (count) => {
    setRoundCount(count);
    const newRounds = Array.from({ length: count }, (_, i) => ({
      name: "",
      order: i + 1,
    }));
    setRounds(newRounds);
  };

  const handleRoundNameChange = (index, value) => {
    const updated = [...rounds];
    updated[index].name = value;
    setRounds(updated);
  };

  // 🔥 CREATE JOB
  const createJob = async () => {
    if (
      !jobTitle ||
      !company ||
      !packageMin ||
      !deadlineDate ||
      !deadlineTime
    ) {
      alert("Fill required fields");
      return;
    }

    const deadline = new Date(`${deadlineDate}T${deadlineTime}`);

    setLoading(true);

    try {
      if (!account) {
        alert("Wallet not connected");
        return;
      }

      await addDoc(collection(db, "jobs"), {
        title: jobTitle,
        companyName: company,

        package: {
          type: packageType,
          min: Number(packageMin),
          max: Number(packageMax || packageMin),
        },

        requiredSkills: selectedSkills,

        eligibility: {
          cgpa: { min: Number(minCGPA) || 0 },
          tenth: { min: Number(min10th) || 0 },
          twelfth: { min: Number(min12th) || 0 },
          branches: selectedBranches,
        },

        rounds: {
          total: roundCount,
          steps: rounds.filter((r) => r.name !== ""),
        },

        applicationDeadline: deadline,

        status: "active",
        createdAt: serverTimestamp(),
        universityWallet: account,
        createdBy: account,
      });

      alert("✅ Job Created Successfully");

      // reset
      setJobTitle("");
      setCompany("");
      setPackageMin("");
      setPackageMax("");
      setSelectedSkills([]);
      setSelectedBranches([]);
      setMinCGPA("");
      setMin10th("");
      setMin12th("");
      setDeadlineDate("");
      setDeadlineTime("");
      setRounds([{ name: "", order: 1 }]);
      setRoundCount(1);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to create job");
    }

    setLoading(false);
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">TPO Connect</h1>

      <div className="bg-[#061222] p-6 rounded-xl max-w-3xl space-y-4">
        {/* BASIC */}
        <input
          placeholder="Job Title"
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        <input
          placeholder="Company Name"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        {/* PACKAGE */}
        <div className="flex gap-2">
          <select
            value={packageType}
            onChange={(e) => setPackageType(e.target.value)}
            className="p-3 bg-[#0d1a2b] rounded">
            <option value="lpa">LPA</option>
            <option value="monthly">Monthly</option>
          </select>

          <input
            placeholder="Min"
            value={packageMin}
            onChange={(e) => setPackageMin(e.target.value)}
            className="w-full p-3 rounded bg-[#0d1a2b]"
          />

          <input
            placeholder="Max (optional)"
            value={packageMax}
            onChange={(e) => setPackageMax(e.target.value)}
            className="w-full p-3 rounded bg-[#0d1a2b]"
          />
        </div>

        {/* SKILLS */}
        <div>
          <p className="mb-2">Select Skills:</p>
          <div className="flex flex-wrap gap-2">
            {SKILLS.map((skill) => (
              <button
                key={skill}
                onClick={() => toggleSkill(skill)}
                className={`px-3 py-1 rounded ${
                  selectedSkills.includes(skill) ? "bg-blue-600" : "bg-gray-700"
                }`}>
                {skill}
              </button>
            ))}
          </div>
        </div>

        {/* BRANCHES */}
        <div>
          <p className="mb-2">Allowed Branches:</p>
          <div className="flex flex-wrap gap-2">
            {BRANCHES.map((b) => (
              <button
                key={b}
                onClick={() => toggleBranch(b)}
                className={`px-3 py-1 rounded ${
                  selectedBranches.includes(b) ? "bg-green-600" : "bg-gray-700"
                }`}>
                {b}
              </button>
            ))}
          </div>
        </div>

        {/* ELIGIBILITY */}
        <input
          placeholder="Min CGPA"
          value={minCGPA}
          onChange={(e) => setMinCGPA(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        <input
          placeholder="Min 10th %"
          value={min10th}
          onChange={(e) => setMin10th(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        <input
          placeholder="Min 12th %"
          value={min12th}
          onChange={(e) => setMin12th(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        <div className="flex gap-3">
          {/* DATE */}
          <div className="flex-1">
            <label className="text-sm text-gray-300">
              Application Deadline Date
            </label>
            <input
              type="date"
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="w-full p-3 rounded bg-[#0d1a2b]"
            />
          </div>

          {/* TIME */}
          <div className="flex-1">
            <label className="text-sm text-gray-300">Time</label>
            <input
              type="time"
              value={deadlineTime}
              onChange={(e) => setDeadlineTime(e.target.value)}
              className="w-full p-3 rounded bg-[#0d1a2b]"
            />
          </div>
        </div>

        {/* ROUNDS */}
        <div>
          <p>Number of Rounds:</p>
          <select
            value={roundCount}
            onChange={(e) => handleRoundCountChange(Number(e.target.value))}
            className="p-2 bg-[#0d1a2b] rounded">
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>

          {rounds.map((r, i) => (
            <select
              key={i}
              value={r.name}
              onChange={(e) => handleRoundNameChange(i, e.target.value)}
              className="w-full mt-2 p-2 bg-[#0d1a2b] rounded">
              <option value="">Select Round</option>
              {ROUND_TYPES.map((rt) => (
                <option key={rt}>{rt}</option>
              ))}
            </select>
          ))}
        </div>

        <button
          onClick={createJob}
          disabled={loading}
          className="w-full bg-blue-600 py-3 rounded-lg">
          {loading ? "Creating..." : "Create Job"}
        </button>
      </div>
    </div>
  );
}

export default TPOConnect;
