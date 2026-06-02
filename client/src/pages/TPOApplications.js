import { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { updateDoc, doc } from "firebase/firestore";
import credhire from "../contract";

function TPOApplications() {
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [applicationCounts, setApplicationCounts] = useState({});
  const [expandedSkills, setExpandedSkills] = useState(null);

  const [isSaving, setIsSaving] = useState(false);

  const [isFinalized, setIsFinalized] = useState(false);

  const [account, setAccount] = useState("");

  //to adownload Applicant's List
  const downloadCSV = () => {
    const rows = [
      [
        "Name",
        "Email",
        "CGPA",
        "Branch",
        "10th %",
        "12th/Diploma",
        "Year",
        "Skills",
        "Resume Link",
      ],
    ];

    applications.forEach((app) => {
      rows.push([
        app.studentSnapshot.fullName,
        app.studentSnapshot.email,
        app.studentSnapshot.cgpa,
        app.studentSnapshot.branch,
        app.studentSnapshot.tenthPercentage,
        app.studentSnapshot.twelfthOrDiploma?.percentage,
        app.studentSnapshot.yearOfPassing,
        app.studentSnapshot.skills.join(" | "),
        app.studentSnapshot.resumeUrl
          ? app.studentSnapshot.resumeUrl.startsWith("http")
            ? app.studentSnapshot.resumeUrl
            : `https://gateway.pinata.cloud/ipfs/${app.studentSnapshot.resumeUrl}`
          : "No Resume",
      ]);
    });

    const csvContent =
      "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");

    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "applicants.csv");
    document.body.appendChild(link);
    link.click();
  };

  useEffect(() => {
    const connectWallet = async () => {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      const wallet = accounts[0].toLowerCase();
      setAccount(wallet);
    };

    connectWallet();
  }, []);

  useEffect(() => {
    if (!account) return;

    fetchJobs();
    fetchApplicationCounts();
  }, [account]);

  const fetchJobs = async () => {
    try {
      if (!account) return;

      const q = query(
        collection(db, "jobs"),
        where("universityWallet", "==", account),
      );

      const snapshot = await getDocs(q);
      const jobList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setJobs(jobList);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchApplications = async (jobId) => {
    try {
      const q = query(
        collection(db, "job_applications"),
        where("jobId", "==", jobId),
        where("universityWallet", "==", account),
      );

      const snapshot = await getDocs(q);

      const apps = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setApplications(apps);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchApplicationCounts = async () => {
    try {
      const q = query(
        collection(db, "job_applications"),
        where("universityWallet", "==", account),
      );
      const snapshot = await getDocs(q);

      const counts = {};

      snapshot.docs.forEach((doc) => {
        const jobId = doc.data().jobId;

        if (!counts[jobId]) counts[jobId] = 0;
        counts[jobId]++;
      });

      setApplicationCounts(counts);
    } catch (err) {
      console.error(err);
    }
  };

  const updateRoundStatus = async (app, action) => {
    let newRound = app.currentRound || 0;
    let updatedRounds = app.roundStatus || [];

    if (action === "clear") {
      updatedRounds[newRound] = "cleared";
      newRound += 1;
    }

    if (action === "reject") {
      updatedRounds[newRound] = "rejected";
    }

    let finalStatus = "in-progress";

    if (updatedRounds.includes("rejected")) {
      finalStatus = "rejected";
    }

    const totalRounds =
      selectedJob?.rounds?.steps?.length || selectedJob?.rounds?.total || 1;

    if (newRound >= totalRounds && !updatedRounds.includes("rejected")) {
      finalStatus = "selected";
    }

    try {
      await updateDoc(doc(db, "job_applications", app.id), {
        currentRound: newRound,
        roundStatus: updatedRounds,
        status: finalStatus,
      });

      fetchApplications(selectedJob.id); // refresh
    } catch (err) {
      console.error(err);
    }
  };

  const handleFinalizePlacement = async () => {
    if (isSaving) return;

    if (!window.confirm(`Finalize ${selectedStudents.length} students?`))
      return;

    if (selectedStudents.length === 0) {
      alert("No students selected");
      return;
    }

    try {
      setIsSaving(true);

      const studentWallets = selectedStudents.map((s) => s.studentWallet);

      const company = selectedJob.companyName;
      const pkg = selectedJob.package?.min;

      await credhire.methods
        .addPlacementsBulk(studentWallets, company, pkg)
        .send({ from: account });

      alert("✅ Placement saved on blockchain");
      await updateDoc(doc(db, "jobs", selectedJob.id), {
        isFinalized: true,
      });
      setIsFinalized(true);
    } catch (err) {
      console.error(err);
      alert("❌ Blockchain transaction failed");
    } finally {
      setIsSaving(false);
    }
  };

  const selectedStudents = applications.filter(
    (app) => app.status === "selected",
  );

  return (
    <div>
      {!selectedJob ? (
        <div>
          <h1 className="text-3xl font-bold mb-6">Job Applications</h1>

          <div className="grid md:grid-cols-2 gap-5">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="bg-[#061222] p-5 rounded-xl cursor-pointer hover:bg-[#0d1a2b]"
                onClick={() => {
                  setSelectedJob(job);
                  setIsFinalized(job.isFinalized || false); // 🔥 ADD THIS
                  fetchApplications(job.id);
                }}>
                <h2 className="text-lg font-semibold">{job.title}</h2>
                <p className="text-gray-400 text-sm">{job.companyName}</p>
                <p className="text-sm mt-2">
                  📊 Applicants: {applicationCounts[job.id] || 0}
                </p>
                <p className="text-xs text-yellow-400 mt-1">
                  ⏳ Deadline:{" "}
                  {job.applicationDeadline?.toDate().toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <button
            onClick={() => setSelectedJob(null)}
            className="mb-4 bg-gray-600 px-4 py-2 rounded">
            ← Back
          </button>

          <h1 className="text-2xl font-bold mb-4">
            <div className="flex justify-between mb-4">
              <button
                onClick={() => downloadCSV()}
                className="bg-green-600 px-4 py-2 rounded-lg hover:bg-green-700">
                Download List ⬇
              </button>

              <button
                onClick={handleFinalizePlacement}
                disabled={
                  selectedStudents.length === 0 || isSaving || isFinalized
                }
                className={`px-4 py-2 rounded-lg ${
                  selectedStudents.length > 0
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-gray-600 cursor-not-allowed"
                }`}>
                {isFinalized
                  ? "✔ Saved On-Chain"
                  : isSaving
                    ? "Saving..."
                    : `Finalize Placement (${selectedStudents.length})`}
              </button>
            </div>
            Applicants - {selectedJob.title}
          </h1>

          <div className="bg-[#061222] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#0d1a2b]">
                <tr>
                  <th className="p-3 text-center">Name</th>
                  <th className="p-3 text-center">Email</th>
                  <th className="p-3 text-center">Year</th>
                  <th className="p-3 text-center">CGPA</th>
                  <th className="p-3 text-center">10th %</th>
                  <th className="p-3 text-center">12th/Diploma</th>
                  <th className="p-3 text-center">Branch</th>
                  <th className="p-3 text-center">Skills</th>
                  <th className="p-3 text-center">Resume</th>
                  <th className="p-3 text-center">Round</th>
                  <th className="p-3 text-center">Action</th>
                  <th className="p-3 text-center">Final</th>
                </tr>
              </thead>

              <tbody>
                {[...applications]
                  .sort(
                    (a, b) =>
                      (b.studentSnapshot.cgpa || 0) -
                      (a.studentSnapshot.cgpa || 0),
                  )
                  .map((app) => (
                    <tr
                      key={app.id}
                      className={`border-b border-gray-700 ${
                        app.status === "selected" ? "bg-green-900/20" : ""
                      }`}>
                      <td className="p-3 text-center">
                        {app.studentSnapshot.fullName}
                      </td>

                      <td className="p-3 text-center">
                        {app.studentSnapshot.email || "-"}
                      </td>

                      <td className="p-3 text-center">
                        {app.studentSnapshot.yearOfPassing || "-"}
                      </td>

                      <td className="p-3 text-center">
                        {app.studentSnapshot.cgpa || "-"}
                      </td>

                      <td className="p-3 text-center">
                        {app.studentSnapshot.tenthPercentage || "-"}
                      </td>

                      <td className="p-3 text-center">
                        {app.studentSnapshot.twelfthOrDiploma?.percentage ||
                          "-"}
                      </td>

                      <td className="p-3 text-center">
                        {app.studentSnapshot.branch || "-"}
                      </td>

                      <td className="p-3 text-center">
                        <div className="flex flex-wrap justify-center gap-1">
                          {(expandedSkills === app.id
                            ? app.studentSnapshot.skills
                            : app.studentSnapshot.skills.slice(0, 2)
                          ).map((skill, index) => (
                            <span
                              key={index}
                              className="bg-blue-600 text-xs px-2 py-1 rounded">
                              {skill}
                            </span>
                          ))}

                          {app.studentSnapshot.skills.length > 2 && (
                            <button
                              onClick={() =>
                                setExpandedSkills(
                                  expandedSkills === app.id ? null : app.id,
                                )
                              }
                              className="text-xs text-gray-400 underline">
                              {expandedSkills === app.id
                                ? "Show less"
                                : `+${app.studentSnapshot.skills.length - 2} more`}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="p-3 text-center">
                        {app.studentSnapshot.resumeUrl ? (
                          <a
                            href={app.studentSnapshot.resumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-400">
                            View
                          </a>
                        ) : (
                          "-"
                        )}
                      </td>

                      <td className="p-3 text-center">
                        Round {app.currentRound + 1}
                      </td>

                      <td className="p-3 text-center">
                        <button
                          onClick={() => updateRoundStatus(app, "clear")}
                          disabled={
                            app.status === "rejected" ||
                            app.status === "selected"
                          }
                          className="bg-green-600 px-2 py-1 rounded mr-2 disabled:opacity-50">
                          ✅ Clear
                        </button>

                        <button
                          onClick={() => updateRoundStatus(app, "reject")}
                          disabled={
                            app.status === "rejected" ||
                            app.status === "selected"
                          }
                          className="bg-red-600 px-2 py-1 rounded disabled:opacity-50">
                          ❌ Reject
                        </button>
                      </td>

                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            app.status === "selected"
                              ? "bg-green-700"
                              : app.status === "rejected"
                                ? "bg-red-700"
                                : "bg-yellow-600"
                          }`}>
                          {app.status}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default TPOApplications;
