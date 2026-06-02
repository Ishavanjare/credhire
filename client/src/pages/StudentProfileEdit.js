import { useState } from "react";
import { useEffect } from "react";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
// import { storage } from "../firebase";
// import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { uploadToIPFS } from "../ipfs";

function StudentProfileEdit({ account, existingData, onClose }) {
  // 🔹 STATES

  const [gender, setGender] = useState(existingData?.gender || "");

  const [cgpa, setCgpa] = useState(existingData?.cgpa?.value || "");
  const [tenth, setTenth] = useState(existingData?.tenth?.percentage || "");
  const [twelfth, setTwelfth] = useState(
    existingData?.twelfth?.percentage || "",
  );

  const [diplomaEnabled, setDiplomaEnabled] = useState(
    existingData?.diploma?.enabled || false,
  );
  const [diploma, setDiploma] = useState(
    existingData?.diploma?.percentage || "",
  );

  const [branch, setBranch] = useState(existingData?.branch || "");
  const [yearOfPassing, setYearOfPassing] = useState(
    existingData?.yearOfPassing || "",
  );

  const [city, setCity] = useState(existingData?.location?.city || "");
  const [locality, setLocality] = useState(
    existingData?.location?.locality || "",
  );
  const [pincode, setPincode] = useState(existingData?.location?.pincode || "");

  const [skills, setSkills] = useState(existingData?.skills || []);

  const SKILLS = ["React", "Node.js", "Python", "Java", "QA"];

  const [resume, setResume] = useState(null);
  const [photo, setPhoto] = useState(null);

  //fetching student skills
  useEffect(() => {
    const fetchSkills = async () => {
      try {
        const skillRef = doc(db, "student_skills", account);
        const snap = await getDoc(skillRef);

        if (snap.exists()) {
          const data = snap.data();

          // merge verified skills with existing manual ones
          setSkills((prev) => {
            const verifiedSkills = data.skills || [];

            const merged = [...verifiedSkills];

            // keep already added manual skills
            prev.forEach((s) => {
              if (!merged.find((m) => m.name === s.name)) {
                merged.push(s);
              }
            });

            return merged;
          });
        }
      } catch (err) {
        console.error("Error fetching skills:", err);
      }
    };

    fetchSkills();
  }, [account]);

  // 🔥 SAVE PROFILE
  const saveProfile = async () => {
    try {
      let photoURL = existingData?.profilePhoto?.url || "";
      let resumeURL = existingData?.resume?.url || "";

      // 🔥 UPLOAD PHOTO TO IPFS
      if (photo) {
        const photoRes = await uploadToIPFS(photo);
        photoURL = photoRes.url;
      }

      // 🔥 UPLOAD RESUME TO IPFS
      if (resume) {
        const resumeRes = await uploadToIPFS(resume);
        resumeURL = resumeRes.url;
      }

      // 🔥 SAVE TO FIRESTORE
      await updateDoc(doc(db, "students", account), {
        gender,
        branch,
        yearOfPassing: Number(yearOfPassing),

        profilePhoto: {
          url: photoURL,
          uploaded: !!photoURL,
        },

        resume: {
          url: resumeURL,
          parsed: false,
        },

        cgpa: {
          value: Number(cgpa),
          verified: false,
        },

        tenth: {
          percentage: Number(tenth),
          verified: false,
        },

        twelfth: {
          percentage: diplomaEnabled ? null : Number(twelfth),
          verified: false,
        },

        diploma: {
          enabled: diplomaEnabled,
          percentage: diplomaEnabled ? Number(diploma) : null,
          verified: false,
        },

        location: {
          city,
          locality,
          pincode,
        },

        updatedAt: new Date(),
      });

      alert("Profile Updated ✅");
      onClose();
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert("Error updating profile");
    }
  };

  return (
    <div className="bg-[#061222] p-6 rounded-xl max-w-4xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="col-span-2 grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-400">Name</label>
            <input
              value={existingData?.fullName || ""}
              disabled
              className="w-full p-3 rounded bg-[#0d1a2b] opacity-70"
            />
          </div>
          <div>
            <label className="text-sm text-gray-400">Email</label>
            <input
              value={existingData?.email || ""}
              disabled
              className="w-full p-3 rounded bg-[#0d1a2b] opacity-70"
            />
          </div>
        </div>

        {/* GENDER */}
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]">
          <option value="">Select Gender</option>
          <option>Male</option>
          <option>Female</option>
          <option>Other</option>
        </select>

        {/* BRANCH */}
        <select
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]">
          <option value="">Select Branch</option>
          <option>IT</option>
          <option>CS</option>
          <option>EXTC</option>
          <option>Mechanical</option>
          <option>Civil</option>
        </select>

        {/* YEAR */}
        <select
          value={yearOfPassing}
          onChange={(e) => setYearOfPassing(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]">
          <option value="">Select Year</option>
          {[2025, 2026, 2027, 2028].map((year) => (
            <option key={year}>{year}</option>
          ))}
        </select>

        {/* CGPA */}
        <input
          placeholder="CGPA"
          value={cgpa}
          onChange={(e) => setCgpa(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        {/* 10TH FULL WIDTH */}
        <div className="col-span-2">
          <label className="text-sm text-gray-400">10th Percentage</label>
          <input
            value={tenth}
            onChange={(e) => setTenth(e.target.value)}
            className="w-full p-3 rounded bg-[#0d1a2b]"
          />
        </div>

        {/* DIPLOMA + 12TH SIDE BY SIDE */}
        <div>
          <div className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              checked={diplomaEnabled}
              onChange={(e) => setDiplomaEnabled(e.target.checked)}
            />
            <label className="text-sm">Diploma instead of 12th</label>
          </div>
        </div>

        <div>
          <label className="text-sm text-gray-400">
            {diplomaEnabled ? "Diploma %" : "12th %"}
          </label>
          <input
            value={diplomaEnabled ? diploma : twelfth}
            onChange={(e) =>
              diplomaEnabled
                ? setDiploma(e.target.value)
                : setTwelfth(e.target.value)
            }
            className="w-full p-3 rounded bg-[#0d1a2b]"
          />
        </div>

        {/* LOCATION */}
        <input
          placeholder="City (e.g., Mumbai)"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        <input
          placeholder="Locality (e.g., Andheri)"
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className="w-full p-3 rounded bg-[#0d1a2b]"
        />

        <div className="col-span-2">
          <input
            placeholder="Pincode"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            className="w-full p-3 rounded bg-[#0d1a2b]"
          />
        </div>

        {/* Skills     */}
        <div className="col-span-2">
          <p className="mb-2">Skills</p>

          <div className="flex flex-wrap gap-2 mb-3">
            {skills.map((skill) => (
              <span
                key={skill.name}
                className={`px-3 py-1 rounded text-sm ${
                  skill.verified
                    ? "bg-green-600"
                    : skill.source === "student"
                      ? "bg-blue-600"
                      : "bg-gray-600"
                }`}>
                {skill.name}
              </span>
            ))}
          </div>

          {/* ADD MORE SKILLS */}
          <select
            onChange={(e) => {
              const val = e.target.value;
              if (!skills.find((s) => s.name === val)) {
                setSkills([
                  ...skills,
                  { name: val, source: "student", verified: false },
                ]);
              }
            }}
            className="w-full p-3 rounded bg-[#0d1a2b]">
            <option>Add Skill</option>
            {SKILLS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {skills.some((s) => !s.verified) && (
            <div className="col-span-2 text-yellow-400 text-sm">
              ⚠ Some skills are not verified. Get them approved by your
              university.
            </div>
          )}
        </div>

        {/* Resume and profile photo */}
        <div className="col-span-2 grid grid-cols-2 gap-4">
          <div className="cursor-pointer">
            <p className="text-sm text-gray-400 mb-1">Profile Photo</p>

            <label className="block w-full p-3 rounded bg-[#0d1a2b] border border-gray-600 hover:border-blue-500 cursor-pointer text-sm">
              {photo ? photo.name : "Choose Profile Photo"}

              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={(e) => {
                  const file = e.target.files[0];

                  if (
                    file &&
                    !["image/jpeg", "image/png"].includes(file.type)
                  ) {
                    alert("Only JPG, JPEG, PNG formats allowed");
                    return;
                  }

                  setPhoto(file);
                }}
                className="hidden"
              />
            </label>

            <p className="text-xs text-gray-400 mt-1">
              Supported formats: JPG, JPEG, PNG
            </p>
          </div>

          {/* Resume */}
          <div className="cursor-pointer">
            <p className="text-sm text-gray-400 mb-1">Resume</p>

            <label className="block w-full p-3 rounded bg-[#0d1a2b] border border-gray-600 hover:border-blue-500 cursor-pointer text-sm">
              {resume ? resume.name : "Choose Resume"}

              <input
                type="file"
                accept=".pdf"
                onChange={(e) => {
                  const file = e.target.files[0];

                  if (file && file.type !== "application/pdf") {
                    alert("Only PDF format allowed for resume");
                    return;
                  }

                  setResume(file);
                }}
                className="hidden"
              />
            </label>

            <p className="text-xs text-gray-400 mt-1">
              Only PDF allowed • File name format: firstname_lastname.pdf
            </p>
          </div>
        </div>

        {/* BUTTONS */}
        <div className="col-span-2">
          <button
            onClick={saveProfile}
            className="w-full bg-green-600 py-3 rounded-lg">
            Save Profile
          </button>

          <button
            onClick={onClose}
            className="w-full bg-gray-600 py-3 rounded-lg mt-2">
            Cancel
          </button>
        </div>
      </div>{" "}
      {/* grid end */}
    </div>
  );
}

export default StudentProfileEdit;
