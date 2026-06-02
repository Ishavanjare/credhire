**extra certificate in student credentials**

1. check the uni is verified, student is verified
2. issued by uni -> directly saved to ipfs

3. student request -> university accepts -> ipfs store
4. students requested certificates go through verification -> shows verification passing criteria -> accpeted by uni -> ipfs

5. student uploading resume

6. uni addding jobs with = skills, criteria for 10t 12th diploma, no. of rounds and their names, package

7. visible to students with matching criteria based on resume, skills uploaded, certificates uploaded(10th 12th) and can apply(application saved to blockchain may be)

8. if applieds then list will be created and can be downloaded with resume visible through downloaded list

9. uni can update the students profile as per rounds qualified for each student like check system/ individual students check it like the list and update at uni portal
10. finally selected get saved in blockchain with placement details and package, so that the student having gap in package more than 2 lpa can only sit to upcoming drive otherwise not

**💼 Job Posting (University/TPO)**
Add:
Company name
Package
Skills required
Minimum CGPA
Allowed branches
Number of rounds

{
"title": "Software Engineer",
"companyName": "ABC Tech",

"package": {
"type": "lpa",
"min": 5,
"max": 5
},

"requiredSkills": ["React", "Node.js"],

"eligibility": {
"cgpa": { "min": 6 },
"tenth": { "min": 60 },
"twelfth": { "min": 60 }, diploma saved as , year of passing need to be saved, description of job title
"branches": ["IT", "CS"]
},

"rounds": {
"total": 3,
"steps": [
{ "name": "Aptitude", "order": 1 },
{ "name": "Technical", "order": 2 },
{ "name": "HR", "order": 3 }
]
},

"status": "active",
"createdAt": "timestamp"
"applicationDeadline": "timestamp"
}

later will uni can select the no. of students which cleared the rounds and submit and then only the student get selected and rounds status at student profile will update
**✅ Task List**
Implement student schema
Add resume upload
Integrate basic OCR (Tesseract)
Build auto-fill UI
Store structured data

_student profile schema_
{
"createdAt": "timestamp",
"updatedAt": "timestamp",

"email": "s1@gmail.com",
"fullName": "s1",
"walletAddress": "0x123...",
"status": "active",
"universityWallet": "0x92cc...",

"gender": "female",

"profilePhoto": {
"url": "",
"uploaded": false
},

"branch": "IT",

"yearOfPassing": 2026,

"location": {
"city": "Mumbai",
"locality": "Andheri",
"pincode": "400053"
}

"cgpa": {
"value": 8.2,
"verified": false
},

"tenth": {
"percentage": 85,
"verified": false
},

"twelfth": {
"percentage": 78,
"verified": false
},

"diploma": {
"enabled": false,
"percentage": null,
"verified": false
},

"skills": [
{
"name": "React",
"source": "student",
"verified": false
},
{
"name": "Cybersecurity",
"source": "credential",
"verified": true
}
],

"projects": [
{
"title": "CredHire",
"techStack": ["React", "Node"],
"description": ""
}
],

"interests": ["AI", "Blockchain"],

"resume": {
"url": "",
"parsed": false
}
}

---

Student Side
Apply to job
Application saved
University Side
View applicants per job
Download list (after deadline)
Manage rounds
Select / reject students
Final selection → update student + blockchain

1. the download list name should be company name | job role
2. update the round status with update in student selection and rejection criteria (one by one)
3. update student profile(UI)
4. check box in front of students data to be add in selected for next round other freeze(keep in list)
5. after final round saved to blockchain
6. apply package related conditions
7. make UI better
8. avg placement calculation in uni dashboard for showing uni reputation
9. OCR apply for certifications,
10. check for verification of cgpa,10,12th marks scene in uni cerified side
11. fetching student cred from common skills data
